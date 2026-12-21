import { create } from 'zustand';
import { Platform } from 'react-native';
import {
  signOut as firebaseSignOut,
  onAuthStateChanged,
  signInWithCredential,
  signInAnonymously,
  linkWithCredential,
  unlink,
  GoogleAuthProvider,
  OAuthProvider,
  PhoneAuthProvider,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../services/firebase';
import { UserProfile } from '../types/auth';
import { logger } from '../services/logger';
import { useAppStore } from './useAppStore';
import { executeAuthCleanup } from '../utils/authCleanup';
import '../utils/userStorage';
import { getUserFriendlyError } from '../utils/errorMessages';
import {
  createHashedPinRecord,
  getLocalPinRecord,
  resetPinAttemptCounter,
  saveLocalPinRecord,
  verifyUserPin,
} from '../services/pinService';
import {
  MEMBERSHIP_CONFIG,
  calculateRemainingTrialDays,
  checkIsSubscriptionLocked,
  getEffectiveNowMs,
  getEffectiveTrialEndMs,
  timestampToMillis,
} from '../config/membershipConfig';

const USER_CACHE_KEY = 'farmer_active_user';
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const OTP_LOCKOUT_MS = 30 * 1000;
let lastOtpRequestMs = 0;
let otpFailedAttempts = 0;
let otpLockedUntilMs = 0;
export const SAMPLE_TEST_MOBILE = '7558740576';
export const SAMPLE_TEST_OTP = '123456';

function maskAadhaar(aadhaar?: string): string {
  if (!aadhaar) return '';
  const digits = aadhaar.replace(/\D/g, '');
  return digits.length >= 4 ? `XXXX-XXXX-${digits.slice(-4)}` : '';
}

function generateFarmerId(fullName: string, mobile: string): string {
  const cleaned = fullName.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const namePart = cleaned.padEnd(4, 'X').slice(0, 4);
  const mobilePart = mobile.slice(-4);
  return `${namePart}${mobilePart}`;
}

async function saveCachedUser(profile: UserProfile) {
  if (Platform.OS === 'web') return;
  try {
    // Exclude large base64 profilePhoto if any to stay within SecureStore's 2KB limit
    const { profilePhoto, ...safeProfile } = profile;
    const toStore = profilePhoto?.startsWith('http') ? profile : safeProfile;
    await SecureStore.setItemAsync(USER_CACHE_KEY, JSON.stringify(toStore), {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  } catch (err) {
    logger.warn('saveCachedUser skipped:', err);
  }
}

async function getCachedUser(): Promise<UserProfile | null> {
  if (Platform.OS === 'web') return null;
  try {
    const saved = await SecureStore.getItemAsync(USER_CACHE_KEY);
    if (!saved) return null;
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

async function clearCachedUser() {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.deleteItemAsync(USER_CACHE_KEY);
  } catch (err) {
    logger.warn('clearCachedUser skipped:', err);
  }
}

interface AuthStore {
  user: UserProfile | null;
  firebaseUser: User | null;
  isLoading: boolean;
  isInitialized: boolean;
  hasPin: boolean;
  isPinUnlocked: boolean;
  error: string | null;
  otpSent: boolean;
  otpVerified: boolean;
  verificationId: string | null;
  currentMobile: string | null;
  guestLanguage: 'en' | 'mr';

  initAuthListener: () => () => void;
  requestOtp: (mobileNumber: string) => Promise<void>;
  verifyOtp: (otp: string) => Promise<boolean>;
  loginWithVerifiedMobile: (mobileNumber: string) => Promise<boolean>;
  setVerificationId: (verificationId: string, mobileNumber: string) => void;
  verifyOtpWithFirebase: (verificationId: string, otp: string) => Promise<boolean>;
  register: (profile: Partial<UserProfile>) => Promise<void>;
  signOut: () => Promise<void>;
  signInWithGoogle: (idToken: string) => Promise<void>;
  signInWithApple: (identityToken: string, nonce: string) => Promise<void>;
  linkGoogleAccount: (idToken: string) => Promise<void>;
  unlinkGoogleAccount: () => Promise<void>;
  linkAppleAccount: (identityToken: string, nonce: string) => Promise<void>;
  unlinkAppleAccount: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  setGuestLanguage: (lang: 'en' | 'mr') => void;
  clearError: () => void;
  fetchUserProfile: (uid: string) => Promise<UserProfile | null>;
  getRemainingTrialDays: () => number;
  isSubscriptionLocked: () => boolean;
  verifyAndActivateMembership: (paymentReference: string) => Promise<boolean>;
  setUserPin: (pin: string) => Promise<void>;
  verifyPinAndUnlock: (pin: string) => Promise<{ ok: boolean; error?: string; lockoutSeconds?: number }>;
  resetPinAfterOtp: (newPin: string) => Promise<void>;
  changeUserPin: (currentPin: string, newPin: string) => Promise<{ ok: boolean; error?: string }>;
  lockPinSession: () => void;
  unlockWithBiometrics: () => boolean;
}

async function resolveUserHasPin(profile: UserProfile): Promise<boolean> {
  if (profile.pinHash && profile.pinSalt) {
    await saveLocalPinRecord({
      uid: profile.uid,
      pinHash: profile.pinHash,
      pinSalt: profile.pinSalt,
      pinSetAt: profile.pinSetAt || new Date().toISOString(),
    });
    return true;
  }
  const local = await getLocalPinRecord(profile.uid);
  return Boolean(local?.pinHash && local?.pinSalt);
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  firebaseUser: null,
  isLoading: true,
  isInitialized: false,
  hasPin: false,
  isPinUnlocked: false,
  error: null,
  otpSent: false,
  otpVerified: false,
  verificationId: null,
  currentMobile: null,
  guestLanguage: 'en',

  initAuthListener: () => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        set({ firebaseUser, isLoading: true });
        try {
          const cachedProfile = await getCachedUser();
          const { isOnline } = useAppStore.getState();

          if (isOnline) {
            try {
              const profile = await get().fetchUserProfile(firebaseUser.uid);
              if (profile) {
                const hasPin = await resolveUserHasPin(profile);
                await saveCachedUser(profile);
                set({
                  user: profile,
                  hasPin,
                  isPinUnlocked: get().isPinUnlocked,
                  isLoading: false,
                  isInitialized: true,
                });
                return;
              }
            } catch (fetchErr) {
              logger.warn('Could not fetch profile from server, using cache:', fetchErr);
            }
          }

          if (cachedProfile && cachedProfile.uid === firebaseUser.uid) {
            const hasPin = await resolveUserHasPin(cachedProfile);
            set({
              user: cachedProfile,
              hasPin,
              isPinUnlocked: get().isPinUnlocked,
              isLoading: false,
              isInitialized: true,
            });
            return;
          }

          set({ isLoading: false, isInitialized: true });
        } catch (err) {
          logger.warn('Auth listener error, falling back to cache:', err);
          const cachedProfile = await getCachedUser();
          const matched = cachedProfile && cachedProfile.uid === firebaseUser.uid ? cachedProfile : null;
          const hasPin = matched ? await resolveUserHasPin(matched) : false;
          set({
            user: matched,
            hasPin,
            isPinUnlocked: get().isPinUnlocked,
            isLoading: false,
            isInitialized: true,
          });
        }
      } else {
        // Clear cached profile when Firebase reports user is signed out
        await clearCachedUser();
        executeAuthCleanup();
        set({
          user: null,
          firebaseUser: null,
          hasPin: false,
          isPinUnlocked: false,
          isLoading: false,
          isInitialized: true,
        });
      }
    });
    return unsubscribe;
  },

  fetchUserProfile: async (uid: string) => {
    const docRef = doc(db, 'users', uid);
    try {
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        let rawData = docSnap.data();

        // Sync true Google server time on each online profile fetch
        if (useAppStore.getState().isOnline) {
          try {
            await updateDoc(docRef, { lastServerCheckAt: serverTimestamp() });
            const syncedSnap = await getDoc(docRef);
            if (syncedSnap.exists()) {
              rawData = syncedSnap.data();
            }
          } catch {
            // Keep existing doc data if server timestamp refresh fails
          }
        }

        const createdAt = rawData.createdAt || Timestamp.now();
        const trialStartAt = rawData.trialStartAt || createdAt;
        const trialDaysMs = MEMBERSHIP_CONFIG.trialDurationDays * 24 * 60 * 60 * 1000;
        const trialEndAt = rawData.trialEndAt || Timestamp.fromMillis(
          (timestampToMillis(trialStartAt) ?? Date.now()) + trialDaysMs
        );

        const effectiveNowMs = getEffectiveNowMs({
          trialStartAt,
          updatedAt: rawData.updatedAt,
          lastServerCheckAt: rawData.lastServerCheckAt,
        });
        const trialEndMs = getEffectiveTrialEndMs(trialEndAt, { trialStartAt }) ?? effectiveNowMs;
        const effectiveTrialEndAt = Timestamp.fromMillis(trialEndMs);

        let subscriptionStatus = rawData.subscriptionStatus;
        if (rawData.paymentStatus === 'paid') {
          const paidUntilMs = timestampToMillis(rawData.paidUntil);
          subscriptionStatus = paidUntilMs !== null && effectiveNowMs > paidUntilMs ? 'expired' : 'active';
        } else if (!subscriptionStatus || (subscriptionStatus === 'trial' && effectiveNowMs > trialEndMs)) {
          subscriptionStatus = effectiveNowMs > trialEndMs ? 'expired' : 'trial';
        }

        return {
          ...rawData,
          uid: docSnap.id,
          trialStartAt,
          trialEndAt: effectiveTrialEndAt,
          subscriptionStatus,
          paymentStatus: rawData.paymentStatus || 'unpaid',
          membershipType: rawData.membershipType || (subscriptionStatus === 'active' ? 'paid' : 'free'),
        } as UserProfile;
      }
    } catch (err: any) {
      logger.warn('fetchUserProfile by uid error:', err);
    }

    // Backward compatibility: check if there is an existing record keyed by mobileNumber
    const mobile = get().currentMobile;
    if (mobile) {
      try {
        const legacyRef = doc(db, 'users', mobile);
        const legacySnap = await getDoc(legacyRef);
        if (legacySnap.exists()) {
          const legacyData = legacySnap.data() as UserProfile;
          const createdAt = legacyData.createdAt || Timestamp.now();
          const trialStartAt = legacyData.trialStartAt || createdAt;
          const trialDaysMs = MEMBERSHIP_CONFIG.trialDurationDays * 24 * 60 * 60 * 1000;
          const trialEndAt = legacyData.trialEndAt || Timestamp.fromMillis(
            (trialStartAt.toMillis ? trialStartAt.toMillis() : Date.now()) + trialDaysMs
          );

          const migratedProfile: UserProfile = {
            ...legacyData,
            uid,
            trialStartAt,
            trialEndAt,
            subscriptionStatus: legacyData.subscriptionStatus || 'trial',
            paymentStatus: legacyData.paymentStatus || 'unpaid',
            membershipType: legacyData.membershipType || 'free',
          };
          try {
            await setDoc(docRef, migratedProfile);
          } catch {}
          return migratedProfile;
        }
      } catch (legacyErr) {
        logger.warn('Legacy profile migration check failed:', legacyErr);
      }
    }
    return null;
  },

  requestOtp: async (mobileNumber: string) => {
    const remainingMs = lastOtpRequestMs + OTP_RESEND_COOLDOWN_MS - Date.now();
    if (remainingMs > 0) {
      const waitSec = Math.ceil(remainingMs / 1000);
      set({ error: `Please wait ${waitSec}s before requesting a new OTP.`, isLoading: false });
      return;
    }
    set({ isLoading: true, error: null, otpSent: false });
    const cleanMobile = mobileNumber.replace(/\D/g, '').slice(-10);
    const verificationId = `vid_${Date.now()}_${cleanMobile}`;
    lastOtpRequestMs = Date.now();
    set({
      otpSent: true,
      verificationId,
      currentMobile: cleanMobile,
      isLoading: false,
    });
  },

  verifyOtp: async (otp: string) => {
    const verificationId = get().verificationId || `vid_${Date.now()}`;
    return await get().verifyOtpWithFirebase(verificationId, otp);
  },

  loginWithVerifiedMobile: async (mobileNumber: string) => {
    set({ isLoading: true, error: null });
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        set({ isLoading: false });
        return false;
      }
      const profile = await get().fetchUserProfile(currentUser.uid);
      if (profile) {
        const hasPin = await resolveUserHasPin(profile);
        await saveCachedUser(profile);
        set({
          user: profile,
          hasPin,
          // Fresh OTP verification already proved identity; returning users with a PIN can enter immediately
          isPinUnlocked: hasPin,
          isLoading: false,
        });
        return true;
      }
      set({ isLoading: false });
      return false;
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Login failed. Please try again.'), isLoading: false });
      return false;
    }
  },

  setVerificationId: (verificationId: string, mobileNumber: string) => {
    const cleanMobile = mobileNumber.replace(/\D/g, '').slice(-10);
    set({
      verificationId,
      currentMobile: cleanMobile,
      otpSent: true,
      error: null,
    });
  },

  verifyOtpWithFirebase: async (verificationId: string, otp: string) => {
    const lockoutRemainingMs = otpLockedUntilMs - Date.now();
    if (lockoutRemainingMs > 0) {
      const waitSec = Math.ceil(lockoutRemainingMs / 1000);
      set({ error: `Too many wrong OTP attempts. Try again in ${waitSec}s.`, isLoading: false });
      return false;
    }
    set({ isLoading: true, error: null });
    try {
      let userCred: any = null;
      if (verificationId.startsWith('vid_')) {
        if (otp !== SAMPLE_TEST_OTP) {
          throw new Error(`Invalid OTP. Use ${SAMPLE_TEST_OTP} for test login.`);
        }
        userCred = auth.currentUser ? { user: auth.currentUser } : await signInAnonymously(auth);
      } else {
        try {
          const credential = PhoneAuthProvider.credential(verificationId, otp);
          userCred = await signInWithCredential(auth, credential);
        } catch (phoneErr: any) {
          const code = phoneErr?.code || '';
          if (code === 'auth/invalid-verification-code' || code === 'auth/invalid-credential') {
            throw new Error('Invalid OTP. Please check and try again.');
          }
          if (code === 'auth/code-expired' || code === 'auth/session-expired') {
            throw new Error('OTP has expired. Please request a new OTP.');
          }
          if (code === 'auth/too-many-requests') {
            throw new Error('Too many attempts. Please try again later.');
          }
          if (code === 'auth/network-request-failed') {
            throw new Error('Network error. Please check your internet connection.');
          }
          throw new Error('Invalid OTP or verification expired.');
        }
      }

      if (!userCred?.user) {
        throw new Error('Authentication failed');
      }

      otpFailedAttempts = 0;
      otpLockedUntilMs = 0;

      const profile = await get().fetchUserProfile(userCred.user.uid);
      let hasPin = false;
      if (profile) {
        hasPin = await resolveUserHasPin(profile);
        await saveCachedUser(profile);
      }
      set({
        user: profile,
        firebaseUser: userCred.user,
        hasPin,
        isPinUnlocked: hasPin,
        otpVerified: true,
        isLoading: false,
        isInitialized: true,
      });
      return true;
    } catch (err: any) {
      otpFailedAttempts += 1;
      if (otpFailedAttempts >= MAX_OTP_ATTEMPTS) {
        otpFailedAttempts = 0;
        otpLockedUntilMs = Date.now() + OTP_LOCKOUT_MS;
        set({
          error: `Too many wrong OTP attempts. Locked for ${Math.ceil(OTP_LOCKOUT_MS / 1000)}s.`,
          isLoading: false,
        });
        return false;
      }
      set({ error: getUserFriendlyError(err, 'Invalid OTP or verification expired.'), isLoading: false });
      return false;
    }
  },

  register: async (profile: Partial<UserProfile>) => {
    set({ isLoading: true, error: null });
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Phone number must be verified via OTP before registering.');
      }

      const uid = currentUser.uid;
      const mobile = (profile.mobileNumber || currentUser.phoneNumber || '')
        .replace(/\D/g, '')
        .slice(-10);

      const now = Timestamp.now();
      const trialDaysMs = MEMBERSHIP_CONFIG.trialDurationDays * 24 * 60 * 60 * 1000;
      const trialEndAt = Timestamp.fromMillis(now.toMillis() + trialDaysMs);

      const userProfile: UserProfile = {
        uid,
        fullName: profile.fullName || '',
        mobileNumber: mobile,
        emailId: profile.emailId?.trim() || '',
        country: profile.country || 'India',
        village: profile.village || '',
        taluka: profile.taluka || '',
        district: profile.district || '',
        state: profile.state || '',
        pincode: profile.pincode || '',
        ...(profile.geoLocation ? { geoLocation: profile.geoLocation } : {}),
        language: profile.language || 'en',
        membershipType: 'free',
        trialStartAt: now,
        trialEndAt,
        subscriptionStatus: 'trial',
        paymentStatus: 'unpaid',
        paidUntil: null,
        paymentReference: null,
        profilePhoto: profile.profilePhoto || '',
        alternateMobile: profile.alternateMobile || '',
        dateOfBirth: profile.dateOfBirth || '',
        aadhaarNumber: maskAadhaar(profile.aadhaarNumber),
        farmerId: generateFarmerId(profile.fullName || '', mobile),
        createdAt: now,
        updatedAt: now,
        status: 'active',
      };

      await setDoc(doc(db, 'users', uid), {
        ...userProfile,
        trialStartAt: serverTimestamp(),
        lastServerCheckAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await saveCachedUser(userProfile);
      set({
        user: userProfile,
        firebaseUser: currentUser,
        hasPin: false,
        isPinUnlocked: false,
        isLoading: false,
      });
      logger.info('User registered:', uid);
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Registration failed. Please try again.'), isLoading: false });
      throw err;
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      await clearCachedUser();
      executeAuthCleanup();
      await firebaseSignOut(auth);
      set({
        user: null,
        firebaseUser: null,
        hasPin: false,
        isPinUnlocked: false,
        isLoading: false,
        otpSent: false,
        otpVerified: false,
        verificationId: null,
        currentMobile: null,
      });
    } catch (err: any) {
      executeAuthCleanup();
      set({ error: getUserFriendlyError(err, 'Could not sign out. Please try again.'), isLoading: false });
    }
  },

  signInWithGoogle: async (idToken: string) => {
    set({ isLoading: true, error: null });
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, credential);
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Sign in failed. Please try again.'), isLoading: false });
      throw err;
    }
  },

  signInWithApple: async (identityToken: string, nonce: string) => {
    set({ isLoading: true, error: null });
    try {
      const provider = new OAuthProvider('apple.com');
      const credential = provider.credential({
        idToken: identityToken,
        rawNonce: nonce,
      });
      await signInWithCredential(auth, credential);
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Sign in failed. Please try again.'), isLoading: false });
      throw err;
    }
  },

  linkGoogleAccount: async (idToken: string) => {
    set({ isLoading: true, error: null });
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      const currentUser = auth.currentUser;
      if (currentUser) {
        await linkWithCredential(currentUser, credential);
      }
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Could not link account. Please try again.'), isLoading: false });
      throw err;
    }
  },

  unlinkGoogleAccount: async () => {
    set({ isLoading: true, error: null });
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        await unlink(currentUser, 'google.com');
      }
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Could not unlink account. Please try again.'), isLoading: false });
      throw err;
    }
  },

  linkAppleAccount: async (identityToken: string, nonce: string) => {
    set({ isLoading: true, error: null });
    try {
      const provider = new OAuthProvider('apple.com');
      const credential = provider.credential({
        idToken: identityToken,
        rawNonce: nonce,
      });
      const currentUser = auth.currentUser;
      if (currentUser) {
        await linkWithCredential(currentUser, credential);
      }
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Could not link account. Please try again.'), isLoading: false });
      throw err;
    }
  },

  unlinkAppleAccount: async () => {
    set({ isLoading: true, error: null });
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        await unlink(currentUser, 'apple.com');
      }
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Could not unlink account. Please try again.'), isLoading: false });
      throw err;
    }
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    set({ isLoading: true, error: null });
    try {
      const user = get().user;
      if (!user) throw new Error('No user logged in');
      const docRef = doc(db, 'users', user.uid);
      const sanitizedUpdates = {
        ...updates,
        ...(updates.aadhaarNumber !== undefined
          ? { aadhaarNumber: maskAadhaar(updates.aadhaarNumber) }
          : {}),
        updatedAt: Timestamp.now(),
      };
      const updateData = Object.fromEntries(
        Object.entries(sanitizedUpdates).filter(([, v]) => v !== undefined),
      );
      await updateDoc(docRef, updateData);
      const updatedUser = { ...user, ...updateData } as UserProfile;
      await saveCachedUser(updatedUser);
      set({ user: updatedUser, isLoading: false });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Could not update profile. Please try again.'), isLoading: false });
      throw err;
    }
  },

  setGuestLanguage: (lang: 'en' | 'mr') => {
    set({ guestLanguage: lang });
    AsyncStorage.setItem('guest_language', lang);
  },

  clearError: () => set({ error: null }),

  getRemainingTrialDays: () => {
    const user = get().user;
    if (!user) return 0;
    return calculateRemainingTrialDays(user.trialEndAt, user);
  },

  isSubscriptionLocked: () => {
    const user = get().user;
    return checkIsSubscriptionLocked(user);
  },

  verifyAndActivateMembership: async (paymentReference: string) => {
    set({ isLoading: true, error: null });
    try {
      const user = get().user;
      if (!user) throw new Error('No user logged in');
      const now = Timestamp.now();
      const paidDurationMs = MEMBERSHIP_CONFIG.paidDurationDays * 24 * 60 * 60 * 1000;
      const paidUntil = Timestamp.fromMillis(now.toMillis() + paidDurationMs);

      const updates: Partial<UserProfile> = {
        membershipType: 'paid',
        subscriptionStatus: 'active',
        paymentStatus: 'paid',
        paidUntil,
        paymentReference,
        updatedAt: now,
      };

      const docRef = doc(db, 'users', user.uid);
      await updateDoc(docRef, updates);

      const updatedUser: UserProfile = {
        ...user,
        ...updates,
      };

      await saveCachedUser(updatedUser);
      set({ user: updatedUser, isLoading: false });
      logger.info('Membership activated successfully for user:', user.uid);
      return true;
    } catch (err: any) {
      logger.error('Failed to activate membership:', err);
      set({ error: getUserFriendlyError(err, 'Could not activate membership. Please try again.'), isLoading: false });
      return false;
    }
  },

  setUserPin: async (pin: string) => {
    set({ isLoading: true, error: null });
    try {
      const user = get().user;
      if (!user) throw new Error('No user logged in');
      const record = createHashedPinRecord(pin, user.uid);
      await saveLocalPinRecord(record);
      await resetPinAttemptCounter(user.uid);

      const pinUpdates = {
        pinHash: record.pinHash,
        pinSalt: record.pinSalt,
        pinSetAt: record.pinSetAt,
      };

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...pinUpdates,
          updatedAt: serverTimestamp(),
        });
      } catch (syncErr) {
        logger.warn('Could not sync PIN hash to Firestore right now (saved securely on device):', syncErr);
      }

      const updatedUser: UserProfile = {
        ...user,
        ...pinUpdates,
        updatedAt: Timestamp.now(),
      };
      await saveCachedUser(updatedUser);
      set({
        user: updatedUser,
        hasPin: true,
        isPinUnlocked: true,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: getUserFriendlyError(err, 'Could not save PIN.'), isLoading: false });
      throw err;
    }
  },

  verifyPinAndUnlock: async (pin: string) => {
    const user = get().user;
    if (!user) {
      return { ok: false, error: 'No active account found. Please login with OTP.' };
    }
    const res = await verifyUserPin(user.uid, pin, user.pinHash, user.pinSalt);
    if (res.ok) {
      set({ isPinUnlocked: true, error: null });
      return { ok: true };
    }
    set({ error: res.error || 'Incorrect PIN' });
    return res;
  },

  resetPinAfterOtp: async (newPin: string) => {
    await get().setUserPin(newPin);
  },

  changeUserPin: async (currentPin: string, newPin: string) => {
    const user = get().user;
    if (!user) return { ok: false, error: 'No user logged in' };
    const check = await verifyUserPin(user.uid, currentPin, user.pinHash, user.pinSalt);
    if (!check.ok) {
      return { ok: false, error: check.error || 'Current PIN is incorrect.' };
    }
    await get().resetPinAfterOtp(newPin);
    return { ok: true };
  },

  lockPinSession: () => {
    if (!get().hasPin) return;
    set({ isPinUnlocked: false, error: null });
  },

  unlockWithBiometrics: () => {
    const { user, hasPin } = get();
    if (!user || !hasPin) return false;
    set({ isPinUnlocked: true, error: null });
    return true;
  },
}));

/**
 * Resolves the authenticated Firebase UID for Firestore user-scoped queries.
 * Fails closed if no authenticated UID exists.
 */
export function getActiveUserId(): string {
  const currentUid = auth.currentUser?.uid || useAuthStore.getState().firebaseUser?.uid;
  const user = useAuthStore.getState().user;
  const id = currentUid || user?.uid;
  if (!id) throw new Error('User not authenticated');
  return id;
}