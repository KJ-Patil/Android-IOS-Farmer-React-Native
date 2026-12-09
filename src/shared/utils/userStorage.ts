import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../services/firebase';
import { registerAuthCleanup } from './authCleanup';

/**
 * Base AsyncStorage keys for user-specific data (never shared across accounts).
 * App-wide preferences (language, theme, alarm setting) intentionally stay global.
 */
export const USER_STORAGE_KEYS = {
  PARTY_NAMES: '@farmer_party_names',
  CUSTOM_INCOME_CATS: '@farmer_custom_income_categories',
  CUSTOM_EXPENSE_CATS: '@farmer_custom_expense_categories',
  WEATHER_LOCATION: 'farmer_weather_location',
  SAVED_LOCATIONS: 'farmer_saved_locations',
  BACKUP_DIR_URI: 'farmer_backup_dir_uri',
  LAST_BACKUP_AT: 'farmer_last_backup_at',
  BIOMETRIC_LOCK_ENABLED: 'farmer_biometric_lock_enabled',
} as const;

/**
 * Returns an AsyncStorage key scoped to the active Firebase UID,
 * or null if no user is authenticated.
 */
export function getUserScopedKey(baseKey: string, uid?: string | null): string | null {
  const activeUid = uid || auth.currentUser?.uid;
  if (!activeUid) return null;
  return `${baseKey}_${activeUid}`;
}

/**
 * Reads a user-scoped AsyncStorage value for the active farmer.
 */
export async function getUserStorageItem(baseKey: string, uid?: string | null): Promise<string | null> {
  const scopedKey = getUserScopedKey(baseKey, uid);
  if (!scopedKey) return null;
  return AsyncStorage.getItem(scopedKey);
}

/**
 * Writes a user-scoped AsyncStorage value for the active farmer.
 */
export async function setUserStorageItem(baseKey: string, value: string, uid?: string | null): Promise<void> {
  const scopedKey = getUserScopedKey(baseKey, uid);
  if (!scopedKey) return;
  await AsyncStorage.setItem(scopedKey, value);
}

/**
 * Clears any legacy unscoped user keys left from older app versions on logout.
 */
export async function clearLegacyUserStorageKeys(): Promise<void> {
  try {
    await AsyncStorage.multiRemove(Object.values(USER_STORAGE_KEYS));
  } catch {
    // Ignore cleanup errors
  }
}

registerAuthCleanup(() => {
  void clearLegacyUserStorageKeys();
});
