import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import {
  USER_STORAGE_KEYS,
  getUserStorageItem,
  setUserStorageItem,
} from '../utils/userStorage';
import { logger } from './logger';
import { getUserFriendlyError } from '../utils/errorMessages';

export interface BiometricCapability {
  isAvailable: boolean;
  hasFingerprint: boolean;
  isNativeLinked: boolean;
}

export async function getBiometricCapability(): Promise<BiometricCapability> {
  if (Platform.OS === 'web') {
    return { isAvailable: false, hasFingerprint: false, isNativeLinked: false };
  }

  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);

    const hasFingerprint = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
    return {
      isAvailable: Boolean(hasHardware && isEnrolled),
      hasFingerprint,
      isNativeLinked: true,
    };
  } catch (err) {
    logger.warn('Biometric hardware check unavailable:', err);
    return { isAvailable: false, hasFingerprint: false, isNativeLinked: false };
  }
}

export async function isBiometricEnabledForUser(uid?: string | null): Promise<boolean> {
  try {
    const stored = await getUserStorageItem(USER_STORAGE_KEYS.BIOMETRIC_LOCK_ENABLED, uid);
    return stored !== 'false';
  } catch {
    return true;
  }
}

export async function setBiometricEnabledForUser(
  enabled: boolean,
  uid?: string | null
): Promise<void> {
  await setUserStorageItem(
    USER_STORAGE_KEYS.BIOMETRIC_LOCK_ENABLED,
    enabled ? 'true' : 'false',
    uid
  );
}

export async function authenticateWithFingerprint(options: {
  promptMessage: string;
  promptSubtitle?: string;
  cancelLabel?: string;
}): Promise<{ success: boolean; error?: string; canceled?: boolean }> {
  if (Platform.OS === 'web') {
    return { success: false, error: 'Biometrics not available on web.' };
  }

  try {
    const capability = await getBiometricCapability();
    if (!capability.isAvailable) {
      return { success: false, error: 'Fingerprint unlock is not set up on this phone.' };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: options.promptMessage,
      promptSubtitle: options.promptSubtitle,
      cancelLabel: options.cancelLabel,
      disableDeviceFallback: true,
      requireConfirmation: false,
    });

    if (result.success) {
      return { success: true };
    }

    const canceled =
      result.error === 'user_cancel' ||
      result.error === 'app_cancel' ||
      result.error === 'system_cancel';

    return {
      success: false,
      canceled,
      error: canceled ? undefined : result.error,
    };
  } catch (err: any) {
    logger.warn('Fingerprint authentication failed:', err);
    return {
      success: false,
      error: getUserFriendlyError(err, 'Fingerprint authentication failed.'),
    };
  }
}
