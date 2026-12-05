import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from './logger';

export const PIN_LENGTH = 4;
const PIN_STORAGE_PREFIX = 'farmer_pin_record_';
const PIN_ATTEMPT_PREFIX = 'farmer_pin_attempts_';
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;
const HASH_ROUNDS = 2048;

export interface StoredPinRecord {
  uid: string;
  pinHash: string;
  pinSalt: string;
  pinSetAt: string;
}

interface PinAttemptState {
  failedCount: number;
  lockedUntilMs: number;
}

// Compact FIPS 180-4 SHA-256 implementation so PIN hashing has zero native/polyfill dependencies
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8ToBytes(str: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i += 1) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
      i += 1;
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Hex(input: string): string {
  const msg = utf8ToBytes(input);
  const bitLen = msg.length * 8;
  const paddedLen = Math.ceil((msg.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(msg);
  padded[msg.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

function generateSaltHex(byteLen = 16): string {
  const bytes = new Uint8Array(byteLen);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLen; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export function derivePinHash(pin: string, salt: string, uid: string): string {
  let digest = sha256Hex(`FarmerLedgerPIN:v1:${uid}:${salt}:${pin}`);
  for (let i = 0; i < HASH_ROUNDS; i += 1) {
    digest = sha256Hex(`${digest}:${salt}:${i}`);
  }
  return digest;
}

export function createHashedPinRecord(pin: string, uid: string): StoredPinRecord {
  if (!isValidPinFormat(pin)) {
    throw new Error('PIN must be exactly 4 digits.');
  }
  const pinSalt = generateSaltHex(16);
  const pinHash = derivePinHash(pin, pinSalt, uid);
  return {
    uid,
    pinHash,
    pinSalt,
    pinSetAt: new Date().toISOString(),
  };
}

function sanitizeKeySuffix(uid: string): string {
  return uid.replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function writeSecureJson(key: string, value: unknown): Promise<void> {
  const json = JSON.stringify(value);
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, json);
    return;
  }
  await SecureStore.setItemAsync(key, json, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
}

async function readSecureJson<T>(key: string): Promise<T | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? await AsyncStorage.getItem(key)
        : await SecureStore.getItemAsync(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    logger.warn('readSecureJson failed:', err);
    return null;
  }
}

export async function saveLocalPinRecord(record: StoredPinRecord): Promise<void> {
  const key = `${PIN_STORAGE_PREFIX}${sanitizeKeySuffix(record.uid)}`;
  await writeSecureJson(key, record);
}

export async function getLocalPinRecord(uid: string): Promise<StoredPinRecord | null> {
  const key = `${PIN_STORAGE_PREFIX}${sanitizeKeySuffix(uid)}`;
  return readSecureJson<StoredPinRecord>(key);
}

export async function getRemainingPinLockoutSeconds(uid: string): Promise<number> {
  const attemptKey = `${PIN_ATTEMPT_PREFIX}${sanitizeKeySuffix(uid)}`;
  const state = await readSecureJson<PinAttemptState>(attemptKey);
  if (!state || !state.lockedUntilMs) return 0;
  const remainingMs = state.lockedUntilMs - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export async function resetPinAttemptCounter(uid: string): Promise<void> {
  const attemptKey = `${PIN_ATTEMPT_PREFIX}${sanitizeKeySuffix(uid)}`;
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(attemptKey);
    } else {
      await SecureStore.deleteItemAsync(attemptKey);
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function verifyUserPin(
  uid: string,
  enteredPin: string,
  remoteHash?: string,
  remoteSalt?: string
): Promise<{ ok: boolean; lockoutSeconds?: number; attemptsLeft?: number; error?: string }> {
  if (!isValidPinFormat(enteredPin)) {
    return { ok: false, error: 'Enter a valid 4-digit PIN.' };
  }

  const lockoutSeconds = await getRemainingPinLockoutSeconds(uid);
  if (lockoutSeconds > 0) {
    return {
      ok: false,
      lockoutSeconds,
      error: `Too many wrong attempts. Try again in ${lockoutSeconds}s or use Forgot PIN.`,
    };
  }

  let hash = remoteHash;
  let salt = remoteSalt;
  if (!hash || !salt) {
    const local = await getLocalPinRecord(uid);
    hash = local?.pinHash;
    salt = local?.pinSalt;
  }

  if (!hash || !salt) {
    return { ok: false, error: 'PIN is not configured for this account.' };
  }

  const candidateHash = derivePinHash(enteredPin, salt, uid);
  if (constantTimeEqual(candidateHash, hash)) {
    await resetPinAttemptCounter(uid);
    return { ok: true };
  }

  const attemptKey = `${PIN_ATTEMPT_PREFIX}${sanitizeKeySuffix(uid)}`;
  const prev = (await readSecureJson<PinAttemptState>(attemptKey)) || {
    failedCount: 0,
    lockedUntilMs: 0,
  };
  const nextCount = prev.failedCount + 1;
  if (nextCount >= MAX_PIN_ATTEMPTS) {
    const lockedUntilMs = Date.now() + LOCKOUT_MS;
    await writeSecureJson(attemptKey, { failedCount: 0, lockedUntilMs });
    return {
      ok: false,
      lockoutSeconds: Math.ceil(LOCKOUT_MS / 1000),
      attemptsLeft: 0,
      error: 'Too many wrong attempts. Locked for 30s — or reset via WhatsApp OTP.',
    };
  }

  await writeSecureJson(attemptKey, { failedCount: nextCount, lockedUntilMs: 0 });
  const attemptsLeft = MAX_PIN_ATTEMPTS - nextCount;
  return {
    ok: false,
    attemptsLeft,
    error: `Incorrect PIN (${attemptsLeft} attempts left).`,
  };
}
