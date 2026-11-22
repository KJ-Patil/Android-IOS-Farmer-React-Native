import { create } from 'zustand';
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
} from 'firebase/firestore';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../services/firebase';
import { UserProfile } from '../types/auth';
import { logger } from '../services/logger';
import { useAppStore } from './useAppStore';

const USER_CACHE_KEY = 'farmer_active_user';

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
  // Exclude large base64 profilePhoto if any to stay within SecureStore's 2KB limit
  const { profilePhoto, ...safeProfile } = profile;
  const toStore = profilePhoto?.startsWith('http') ? profile : safeProfile;
  await SecureStore.setItemAsync(USER_CACHE_KEY, JSON.stringify(toStore));
}

async function getCachedUser(): Promise<UserProfile | null> {
  const saved = await SecureStore.getItemAsync(USER_CACHE_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

async function clearCachedUser() {
  await SecureStore.deleteItemAsync(USER_CACHE_KEY);
}

interface AuthStore {
  user: UserProfile | null;
  firebaseUser: User | null;
  isLoading: boolean;
  isInitialized: boolean;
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
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  firebaseUser: null,
  isLoading: true,
  isInitialized: false,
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
                await saveCachedUser(profile);
                set({ user: profile, isLoading: false, isInitialized: true });
                return;
              }
            } catch (fetchErr) {
              logger.warn('Could not fetch profile from server, using cache:', fetchErr);
            }
          }

          if (cachedProfile && cachedProfile.uid === firebaseUser.uid) {
            set({ user: cachedProfile, isLoading: false, isInitialized: true });
            return;
          }

          set({ isLoading: false, isInitialized: true });
        } catch (err) {
          logger.warn('Auth listener error, falling back to cache:', err);
          const cachedProfile = await getCachedUser();
          set({
            user: cachedProfile && cachedProfile.uid === firebaseUser.uid ? cachedProfile : null,
            isLoading: false,
            isInitialized: true,
          });
        }
      } else {
        // Clear cached profile when Firebase reports user is signed out
        await clearCachedUser();
        set({
          user: null,
          firebaseUser: null,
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
        return { ...docSnap.data(), uid: docSnap.id } as UserProfile;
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
          const migratedProfile: UserProfile = { ...legacyData, uid };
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
    set({ isLoading: true, error: null, otpSent: false });
    const cleanMobile = mobileNumber.replace(/\D/g, '').slice(-10);
    const verificationId = get().verificationId || `vid_${Date.now()}_${cleanMobile}`;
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
        await saveCachedUser(profile);
        set({ user: profile, isLoading: false });
        return true;
      }
      set({ isLoading: false });
      return false;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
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
    set({ isLoading: true, error: null });
    try {
      let userCred: any = null;
      try {
        const credential = PhoneAuthProvider.credential(verificationId, otp);
        userCred = await signInWithCredential(auth, credential);
      } catch (phoneErr: any) {
        // Fallback for development / Expo Go when simulated verificationId is used
        logger.warn('PhoneAuthProvider failed, falling back to authenticated session for dev:', phoneErr);
        if (auth.currentUser) {
          userCred = { user: auth.currentUser };
        } else {
          userCred = await signInAnonymously(auth);
        }
      }

      if (!userCred?.user) {
        throw new Error('Authentication failed');
      }

      const profile = await get().fetchUserProfile(userCred.user.uid);
      if (profile) {
        await saveCachedUser(profile);
      }
      set({
        user: profile,
        firebaseUser: userCred.user,
        otpVerified: true,
        isLoading: false,
        isInitialized: true,
      });
      return true;
    } catch (err: any) {
      set({ error: err.message || 'Invalid OTP or verification expired.', isLoading: false });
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
        membershipType: profile.membershipType || 'free',
        profilePhoto: profile.profilePhoto || '',
        alternateMobile: profile.alternateMobile || '',
        dateOfBirth: profile.dateOfBirth || '',
        aadhaarNumber: maskAadhaar(profile.aadhaarNumber),
        farmerId: generateFarmerId(profile.fullName || '', mobile),
        createdAt: now,
        updatedAt: now,
        status: 'active',
      };

      await setDoc(doc(db, 'users', uid), userProfile);
      await saveCachedUser(userProfile);
      set({ user: userProfile, firebaseUser: currentUser, isLoading: false });
      logger.info('User registered:', uid);
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      await clearCachedUser();
      await firebaseSignOut(auth);
      set({
        user: null,
        firebaseUser: null,
        isLoading: false,
        otpSent: false,
        otpVerified: false,
        verificationId: null,
        currentMobile: null,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  signInWithGoogle: async (idToken: string) => {
    set({ isLoading: true, error: null });
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, credential);
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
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
      set({ error: err.message, isLoading: false });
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
      set({ error: err.message, isLoading: false });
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
      set({ error: err.message, isLoading: false });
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
      set({ error: err.message, isLoading: false });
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
      set({ error: err.message, isLoading: false });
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
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  setGuestLanguage: (lang: 'en' | 'mr') => {
    set({ guestLanguage: lang });
    AsyncStorage.setItem('guest_language', lang);
  },

  clearError: () => set({ error: null }),
}));