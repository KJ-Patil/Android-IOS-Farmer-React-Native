import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  Timestamp,
  writeBatch,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { getActiveUserId, useAuthStore } from '../hooks/useAuthStore';
import { usePlotStore } from '../hooks/usePlotStore';
import { useLedgerStore } from '../hooks/useLedgerStore';
import { useNotebookFarmStore, NotebookFarm } from '../hooks/useNotebookFarmStore';
import {
  USER_STORAGE_KEYS,
  getUserStorageItem,
  setUserStorageItem,
} from '../utils/userStorage';
import { Plot, Crop } from '../types/plot';
import { Transaction, CustomLedger } from '../types/ledger';
import { logger } from './logger';

const BACKUP_FOLDER_NAME = 'BACKUP';
const AUTO_BACKUP_DISPLAY_FOLDER = 'Downloads/BACKUP';
const FIRESTORE_BATCH_LIMIT = 400;

export interface SavedBackupFileInfo {
  uri: string;
  fileName: string;
  sizeBytes: number;
  modifiedAtMs: number;
  displayPath: string;
}

interface PublicBackupNativeModule {
  saveToBackupFolder(
    fileName: string,
    content: string
  ): Promise<{ uri: string; fileName: string; displayPath: string }>;
  listBackupFiles(): Promise<SavedBackupFileInfo[]>;
  readBackupFile(uriOrPath: string): Promise<string>;
}

function getAndroidPublicBackupModule(): PublicBackupNativeModule | null {
  if (Platform.OS !== 'android') return null;
  const mod = NativeModules?.PublicBackupModule as PublicBackupNativeModule | undefined;
  if (
    !mod ||
    typeof mod.saveToBackupFolder !== 'function' ||
    typeof mod.listBackupFiles !== 'function' ||
    typeof mod.readBackupFile !== 'function'
  ) {
    return null;
  }
  return mod;
}

export function supportsAutomaticBackupFolder(): boolean {
  return getAndroidPublicBackupModule() !== null;
}

async function ensureLegacyAndroidStoragePermission(
  mode: 'read' | 'write',
  promptIfNeeded: boolean
): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : Number(Platform.Version);
  // Android 10 (API 29)+ writes/lists app-owned MediaStore.Downloads/BACKUP without storage permission
  if (!Number.isFinite(apiLevel) || apiLevel >= 29) return true;

  const perm =
    mode === 'write'
      ? PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
      : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

  const granted = await PermissionsAndroid.check(perm);
  if (granted || !promptIfNeeded) return granted;

  const res = await PermissionsAndroid.request(perm);
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

export interface LocalUserListsBackup {
  partyNames: string[];
  customIncomeCategories: string[];
  customExpenseCategories: string[];
  weatherLocation: { name: string; lat: number; lon: number } | null;
  savedLocations: { name: string; lat: number; lon: number }[];
}

export interface SafeProfileBackup {
  fullName?: string;
  emailId?: string;
  country?: string;
  village?: string;
  taluka?: string;
  district?: string;
  state?: string;
  pincode?: string;
  alternateMobile?: string;
  dateOfBirth?: string;
  geoLocation?: { lat: number; lng: number };
  language?: string;
}

export interface FarmerBackupPayload {
  backupVersion: 1;
  app: 'FarmerLedger';
  uid: string;
  farmerName: string;
  mobileNumber: string;
  createdAtIso: string;
  profile: SafeProfileBackup;
  plots: Plot[];
  cropsByPlot: Record<string, Crop[]>;
  transactions: Transaction[];
  customLedgers: CustomLedger[];
  farms: NotebookFarm[];
  localLists: LocalUserListsBackup;
}

export interface BackupDiffSummary {
  missingPlotIds: Set<string>;
  missingCropIdsByPlot: Record<string, Set<string>>;
  missingTransactionIds: Set<string>;
  missingFarmIds: Set<string>;
  missingCustomLedgerIds: Set<string>;
}

export interface RestoreSelection {
  plotIds: string[];
  cropItems: { plotId: string; cropId: string }[];
  transactionIds: string[];
  farmIds: string[];
  customLedgerIds: string[];
  restoreLocalLists: boolean;
  restoreProfileDetails: boolean;
}

export interface RestoreResult {
  plotsRestored: number;
  cropsRestored: number;
  transactionsRestored: number;
  farmsRestored: number;
  customLedgersRestored: number;
  profileRestored: boolean;
  localListsRestored: boolean;
}

function serializeValue(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (val instanceof Timestamp) {
    return {
      __firestoreTimestamp: {
        seconds: val.seconds,
        nanoseconds: val.nanoseconds,
      },
    };
  }
  if (typeof (val as any)?.toMillis === 'function' && typeof (val as any)?.seconds === 'number') {
    return {
      __firestoreTimestamp: {
        seconds: (val as any).seconds,
        nanoseconds: (val as any).nanoseconds || 0,
      },
    };
  }
  if (Array.isArray(val)) {
    return val.map(serializeValue);
  }
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = serializeValue(v);
      }
    }
    return out;
  }
  return val;
}

function deserializeValue(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (Array.isArray(val)) {
    return val.map(deserializeValue);
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, any>;
    if (
      obj.__firestoreTimestamp &&
      typeof obj.__firestoreTimestamp.seconds === 'number'
    ) {
      return new Timestamp(
        obj.__firestoreTimestamp.seconds,
        obj.__firestoreTimestamp.nanoseconds || 0
      );
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        out[k] = deserializeValue(v);
      }
    }
    return out;
  }
  return val;
}

function formatTimestampForFilename(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

async function parseJsonArrayStorage<T>(baseKey: string, uid: string): Promise<T[]> {
  try {
    const raw = await getUserStorageItem(baseKey, uid);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function parseJsonObjectStorage<T>(baseKey: string, uid: string): Promise<T | null> {
  try {
    const raw = await getUserStorageItem(baseKey, uid);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Collects a complete live backup payload of all Firestore and user-scoped local data.
 */
export async function createFullBackupPayload(): Promise<FarmerBackupPayload> {
  const uid = getActiveUserId();
  const userState = useAuthStore.getState().user;

  const userSnap = await getDoc(doc(db, 'users', uid));
  const userData = (userSnap.exists() ? userSnap.data() : userState || {}) as Record<string, any>;

  const safeProfile: SafeProfileBackup = {
    fullName: userData.fullName || '',
    emailId: userData.emailId || '',
    country: userData.country || 'India',
    village: userData.village || '',
    taluka: userData.taluka || '',
    district: userData.district || '',
    state: userData.state || '',
    pincode: userData.pincode || '',
    alternateMobile: userData.alternateMobile || '',
    dateOfBirth: userData.dateOfBirth || '',
    ...(userData.geoLocation ? { geoLocation: userData.geoLocation } : {}),
    language: userData.language || 'en',
  };

  const [plotsSnap, ledgerSnap, customLedgersSnap, farmsSnap] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'plots')),
    getDocs(collection(db, 'users', uid, 'ledger')),
    getDocs(collection(db, 'users', uid, 'custom_ledgers')),
    getDocs(collection(db, 'users', uid, 'notebook_farms')),
  ]);

  const plots: Plot[] = plotsSnap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  })) as Plot[];

  const cropsByPlot: Record<string, Crop[]> = {};
  await Promise.all(
    plots.map(async (plot) => {
      const cropsSnap = await getDocs(
        collection(db, 'users', uid, 'plots', plot.id, 'crops')
      );
      cropsByPlot[plot.id] = cropsSnap.docs.map((c) => ({
        id: c.id,
        plotId: plot.id,
        ...c.data(),
      })) as Crop[];
    })
  );

  const transactions: Transaction[] = ledgerSnap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  })) as Transaction[];

  const customLedgers: CustomLedger[] = customLedgersSnap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  })) as CustomLedger[];

  const farms: NotebookFarm[] = farmsSnap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  })) as NotebookFarm[];

  const [partyNames, customIncomeCategories, customExpenseCategories, weatherLocation, savedLocations] =
    await Promise.all([
      parseJsonArrayStorage<string>(USER_STORAGE_KEYS.PARTY_NAMES, uid),
      parseJsonArrayStorage<string>(USER_STORAGE_KEYS.CUSTOM_INCOME_CATS, uid),
      parseJsonArrayStorage<string>(USER_STORAGE_KEYS.CUSTOM_EXPENSE_CATS, uid),
      parseJsonObjectStorage<{ name: string; lat: number; lon: number }>(
        USER_STORAGE_KEYS.WEATHER_LOCATION,
        uid
      ),
      parseJsonArrayStorage<{ name: string; lat: number; lon: number }>(
        USER_STORAGE_KEYS.SAVED_LOCATIONS,
        uid
      ),
    ]);

  return {
    backupVersion: 1,
    app: 'FarmerLedger',
    uid,
    farmerName: userData.fullName || userState?.fullName || 'Farmer',
    mobileNumber: userData.mobileNumber || userState?.mobileNumber || '',
    createdAtIso: new Date().toISOString(),
    profile: safeProfile,
    plots,
    cropsByPlot,
    transactions,
    customLedgers,
    farms,
    localLists: {
      partyNames,
      customIncomeCategories,
      customExpenseCategories,
      weatherLocation,
      savedLocations,
    },
  };
}

/**
 * Ensures the target directory resolves to a folder named BACKUP.
 * If the user picked a parent folder (e.g., Documents/Downloads), creates/reuses a BACKUP subfolder inside it.
 */
function resolveBackupDirectory(pickedDir: Directory): Directory {
  const decodedName = decodeURIComponent(pickedDir.name || '').trim();
  const decodedUri = decodeURIComponent(pickedDir.uri || '').toUpperCase();
  if (decodedName.toUpperCase() === BACKUP_FOLDER_NAME || decodedUri.endsWith('/BACKUP') || decodedUri.endsWith(':BACKUP')) {
    return pickedDir;
  }

  try {
    const entries = pickedDir.list();
    const existingBackupDir = entries.find(
      (entry): entry is Directory =>
        entry instanceof Directory &&
        decodeURIComponent(entry.name || '').trim().toUpperCase() === BACKUP_FOLDER_NAME
    );
    if (existingBackupDir) {
      return existingBackupDir;
    }
  } catch {
    // Fall through to creating BACKUP subfolder
  }

  return pickedDir.createDirectory(BACKUP_FOLDER_NAME);
}

export async function getSavedBackupFolderUri(): Promise<string | null> {
  const uid = getActiveUserId();
  return getUserStorageItem(USER_STORAGE_KEYS.BACKUP_DIR_URI, uid);
}

export async function getLastBackupIso(): Promise<string | null> {
  const uid = getActiveUserId();
  return getUserStorageItem(USER_STORAGE_KEYS.LAST_BACKUP_AT, uid);
}

/**
 * Prompts the user to pick/create their BACKUP folder in the file explorer and saves its URI for the current farmer.
 */
export async function chooseBackupFolder(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const uid = getActiveUserId();
  const initialUri = (await getSavedBackupFolderUri()) || undefined;
  const picked = await Directory.pickDirectoryAsync(initialUri);
  const backupDir = resolveBackupDirectory(picked);
  await setUserStorageItem(USER_STORAGE_KEYS.BACKUP_DIR_URI, backupDir.uri, uid);
  return backupDir.uri;
}

/**
 * Creates a full backup and automatically writes it into the BACKUP folder
 * (Downloads/BACKUP on Android builds, with SAF fallback on Expo Go and download on Web).
 */
export async function saveBackupToFolder(options?: {
  forcePickFolder?: boolean;
}): Promise<{ fileName: string; folderUri: string; payload: FarmerBackupPayload; isAutomatic?: boolean }> {
  const uid = getActiveUserId();
  const payload = await createFullBackupPayload();
  const serialized = JSON.stringify(serializeValue(payload), null, 2);
  const fileName = `FarmerLedger_Backup_${formatTimestampForFilename(new Date())}.json`;

  if (Platform.OS === 'web') {
    const blob = new Blob([serialized], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    await setUserStorageItem(USER_STORAGE_KEYS.LAST_BACKUP_AT, payload.createdAtIso, uid);
    return { fileName, folderUri: AUTO_BACKUP_DISPLAY_FOLDER, payload, isAutomatic: true };
  }

  // Primary Android APK / EAS build flow: save straight into Downloads/BACKUP with zero manual picker
  const nativeBackup = !options?.forcePickFolder ? getAndroidPublicBackupModule() : null;
  if (nativeBackup) {
    const hasPerm = await ensureLegacyAndroidStoragePermission('write', true);
    if (!hasPerm) {
      throw new Error('Storage permission is required to save backups into Downloads/BACKUP.');
    }
    const saved = await nativeBackup.saveToBackupFolder(fileName, serialized);
    await setUserStorageItem(USER_STORAGE_KEYS.LAST_BACKUP_AT, payload.createdAtIso, uid);
    return {
      fileName: saved.fileName || fileName,
      folderUri: saved.displayPath || AUTO_BACKUP_DISPLAY_FOLDER,
      payload,
      isAutomatic: true,
    };
  }

  let folderUri = options?.forcePickFolder ? null : await getSavedBackupFolderUri();
  let targetDir: Directory | null = null;

  if (folderUri) {
    try {
      const candidate = new Directory(folderUri);
      if (candidate.exists) {
        targetDir = candidate;
      }
    } catch {
      targetDir = null;
    }
  }

  if (!targetDir) {
    const picked = await Directory.pickDirectoryAsync();
    targetDir = resolveBackupDirectory(picked);
    folderUri = targetDir.uri;
    await setUserStorageItem(USER_STORAGE_KEYS.BACKUP_DIR_URI, folderUri, uid);
  }

  try {
    const outFile = targetDir.createFile(fileName, 'application/json');
    await outFile.write(serialized);
  } catch (writeErr) {
    // Saved folder permission may have expired after app reinstall; re-prompt once cleanly
    logger.warn('Saved BACKUP folder write failed, re-prompting folder:', writeErr);
    const picked = await Directory.pickDirectoryAsync();
    targetDir = resolveBackupDirectory(picked);
    folderUri = targetDir.uri;
    await setUserStorageItem(USER_STORAGE_KEYS.BACKUP_DIR_URI, folderUri, uid);
    const outFile = targetDir.createFile(fileName, 'application/json');
    await outFile.write(serialized);
  }

  await setUserStorageItem(USER_STORAGE_KEYS.LAST_BACKUP_AT, payload.createdAtIso, uid);
  return { fileName, folderUri: folderUri || targetDir.uri, payload };
}

/**
 * Creates a backup JSON and opens the OS share sheet (useful for Google Drive / WhatsApp transfer).
 */
export async function shareFullBackupFile(): Promise<{ fileName: string; payload: FarmerBackupPayload }> {
  const uid = getActiveUserId();
  const payload = await createFullBackupPayload();
  const serialized = JSON.stringify(serializeValue(payload), null, 2);
  const fileName = `FarmerLedger_Backup_${formatTimestampForFilename(new Date())}.json`;

  if (Platform.OS === 'web') {
    await saveBackupToFolder();
    return { fileName, payload };
  }

  const tempFile = new File(Paths.cache, fileName);
  try {
    await tempFile.write(serialized);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(tempFile.uri, {
        mimeType: 'application/json',
        dialogTitle: fileName,
      });
    }
    await setUserStorageItem(USER_STORAGE_KEYS.LAST_BACKUP_AT, payload.createdAtIso, uid);
    return { fileName, payload };
  } finally {
    try {
      tempFile.delete();
    } catch {}
  }
}

function parseWebFileText(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const text = await file.text();
        resolve(text);
      } catch (err) {
        reject(err);
      }
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export function validateAndNormalizeBackup(rawJson: string): FarmerBackupPayload {
  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object' || parsed.app !== 'FarmerLedger') {
    throw new Error('Invalid FarmerLedger backup file.');
  }

  const restored = deserializeValue(parsed) as FarmerBackupPayload;
  return {
    backupVersion: 1,
    app: 'FarmerLedger',
    uid: String(restored.uid || ''),
    farmerName: String(restored.farmerName || 'Farmer'),
    mobileNumber: String(restored.mobileNumber || ''),
    createdAtIso: String(restored.createdAtIso || ''),
    profile: restored.profile || {},
    plots: Array.isArray(restored.plots) ? restored.plots : [],
    cropsByPlot: restored.cropsByPlot && typeof restored.cropsByPlot === 'object' ? restored.cropsByPlot : {},
    transactions: Array.isArray(restored.transactions) ? restored.transactions : [],
    customLedgers: Array.isArray(restored.customLedgers) ? restored.customLedgers : [],
    farms: Array.isArray(restored.farms) ? restored.farms : [],
    localLists: restored.localLists || {
      partyNames: [],
      customIncomeCategories: [],
      customExpenseCategories: [],
      weatherLocation: null,
      savedLocations: [],
    },
  };
}

/**
 * Lists backup JSON files automatically from Downloads/BACKUP (native Android) or saved SAF BACKUP folder.
 */
export async function listBackupFilesInFolder(): Promise<SavedBackupFileInfo[]> {
  if (Platform.OS === 'web') return [];

  const nativeBackup = getAndroidPublicBackupModule();
  if (nativeBackup) {
    try {
      const hasPerm = await ensureLegacyAndroidStoragePermission('read', false);
      if (!hasPerm) return [];
      const rows = await nativeBackup.listBackupFiles();
      return Array.isArray(rows) ? rows : [];
    } catch (err) {
      logger.warn('Could not list automatic Downloads/BACKUP files:', err);
      return [];
    }
  }

  const savedUri = await getSavedBackupFolderUri();
  if (!savedUri) return [];

  try {
    const dir = new Directory(savedUri);
    if (!dir.exists) return [];
    const entries = dir.list();
    const files: SavedBackupFileInfo[] = [];
    for (const entry of entries) {
      if (entry instanceof File && entry.name.toLowerCase().endsWith('.json')) {
        const modTime = (entry as unknown as { modificationTime?: number | null }).modificationTime;
        files.push({
          uri: entry.uri,
          fileName: entry.name,
          sizeBytes: Number(entry.size || 0),
          modifiedAtMs: modTime ? Number(modTime) : 0,
          displayPath: `${BACKUP_FOLDER_NAME}/${entry.name}`,
        });
      }
    }
    return files.sort((a, b) => b.modifiedAtMs - a.modifiedAtMs);
  } catch (err) {
    logger.warn('Could not list SAF BACKUP folder:', err);
    return [];
  }
}

/**
 * Reads and parses a backup file directly from a listed Downloads/BACKUP URI.
 */
export async function readBackupFromUri(
  uriOrPath: string,
  fileName: string
): Promise<{ fileName: string; payload: FarmerBackupPayload }> {
  const nativeBackup = getAndroidPublicBackupModule();
  let rawText: string;

  if (nativeBackup && (uriOrPath.startsWith('content://') || uriOrPath.startsWith('file://') || !uriOrPath.includes('://'))) {
    rawText = await nativeBackup.readBackupFile(uriOrPath);
  } else {
    const file = new File(uriOrPath);
    rawText = await file.text();
  }

  return {
    fileName: fileName || 'backup.json',
    payload: validateAndNormalizeBackup(rawText),
  };
}

/**
 * Lets the farmer pick a backup .json file from the BACKUP folder (or device explorer) and parses it.
 */
export async function pickBackupFile(): Promise<{ fileName: string; payload: FarmerBackupPayload } | null> {
  if (Platform.OS === 'web') {
    const raw = await parseWebFileText();
    if (!raw) return null;
    return {
      fileName: 'backup.json',
      payload: validateAndNormalizeBackup(raw),
    };
  }

  const initialUri = (await getSavedBackupFolderUri()) || undefined;
  const picked = await File.pickFileAsync({
    initialUri,
    mimeTypes: ['application/json', '*/*'],
    multipleFiles: false,
  });

  if (picked.canceled || !picked.result) {
    return null;
  }

  const rawText = await picked.result.text();
  return {
    fileName: picked.result.name || 'backup.json',
    payload: validateAndNormalizeBackup(rawText),
  };
}

/**
 * Compares backup contents against live Firestore collections so the UI can highlight deleted/missing items.
 */
export async function computeBackupDiff(payload: FarmerBackupPayload): Promise<BackupDiffSummary> {
  const uid = getActiveUserId();

  const [plotsSnap, ledgerSnap, customLedgersSnap, farmsSnap] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'plots')),
    getDocs(collection(db, 'users', uid, 'ledger')),
    getDocs(collection(db, 'users', uid, 'custom_ledgers')),
    getDocs(collection(db, 'users', uid, 'notebook_farms')),
  ]);

  const livePlotIds = new Set(plotsSnap.docs.map((d) => d.id));
  const liveLedgerIds = new Set(ledgerSnap.docs.map((d) => d.id));
  const liveCustomLedgerIds = new Set(customLedgersSnap.docs.map((d) => d.id));
  const liveFarmIds = new Set(farmsSnap.docs.map((d) => d.id));

  const missingPlotIds = new Set<string>();
  for (const p of payload.plots) {
    if (p.id && !livePlotIds.has(p.id)) {
      missingPlotIds.add(p.id);
    }
  }

  const missingCropIdsByPlot: Record<string, Set<string>> = {};
  await Promise.all(
    Object.entries(payload.cropsByPlot).map(async ([plotId, cropsList]) => {
      if (!livePlotIds.has(plotId)) {
        missingCropIdsByPlot[plotId] = new Set(cropsList.map((c) => c.id).filter(Boolean));
        return;
      }
      const liveCropsSnap = await getDocs(
        collection(db, 'users', uid, 'plots', plotId, 'crops')
      );
      const liveCropIds = new Set(liveCropsSnap.docs.map((d) => d.id));
      const missingSet = new Set<string>();
      for (const c of cropsList) {
        if (c.id && !liveCropIds.has(c.id)) {
          missingSet.add(c.id);
        }
      }
      if (missingSet.size > 0) {
        missingCropIdsByPlot[plotId] = missingSet;
      }
    })
  );

  const missingTransactionIds = new Set<string>();
  for (const tx of payload.transactions) {
    if (tx.id && !liveLedgerIds.has(tx.id)) {
      missingTransactionIds.add(tx.id);
    }
  }

  const missingFarmIds = new Set<string>();
  for (const f of payload.farms) {
    if (f.id && !liveFarmIds.has(f.id)) {
      missingFarmIds.add(f.id);
    }
  }

  const missingCustomLedgerIds = new Set<string>();
  for (const cl of payload.customLedgers) {
    if (cl.id && !liveCustomLedgerIds.has(cl.id)) {
      missingCustomLedgerIds.add(cl.id);
    }
  }

  return {
    missingPlotIds,
    missingCropIdsByPlot,
    missingTransactionIds,
    missingFarmIds,
    missingCustomLedgerIds,
  };
}

function stripIdAndUndefined(docObj: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(docObj)) {
    if (k !== 'id' && v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Restores selected plots, crops, any type of transactions, farms, custom ledgers,
 * local lists, and safe profile fields into Firestore using their original document IDs.
 */
export async function restoreSelectedFromBackup(
  payload: FarmerBackupPayload,
  selection: RestoreSelection
): Promise<RestoreResult> {
  const uid = getActiveUserId();

  type BatchOp = { ref: ReturnType<typeof doc>; data: Record<string, any> };
  const ops: BatchOp[] = [];

  const selectedPlotSet = new Set(selection.plotIds);
  const selectedCropKeySet = new Set(
    selection.cropItems.map((item) => `${item.plotId}::${item.cropId}`)
  );

  let plotsRestored = 0;
  let cropsRestored = 0;
  let transactionsRestored = 0;
  let farmsRestored = 0;
  let customLedgersRestored = 0;

  // 1. Plots (+ all crops belonging to a restored plot)
  for (const plot of payload.plots) {
    if (!plot.id) continue;
    const isPlotSelected = selectedPlotSet.has(plot.id);
    const cropsForPlot = payload.cropsByPlot[plot.id] || [];
    const hasSelectedChildCrop = cropsForPlot.some((c) =>
      selectedCropKeySet.has(`${plot.id}::${c.id}`)
    );

    if (isPlotSelected || hasSelectedChildCrop) {
      const plotData = stripIdAndUndefined(plot as any);
      if (typeof plotData.area !== 'number' || plotData.area <= 0) {
        plotData.area = 1;
      }
      if (isPlotSelected) {
        ops.push({
          ref: doc(db, 'users', uid, 'plots', plot.id),
          data: plotData,
        });
        plotsRestored += 1;
      }

      for (const crop of cropsForPlot) {
        if (!crop.id) continue;
        if (isPlotSelected || selectedCropKeySet.has(`${plot.id}::${crop.id}`)) {
          const cropData = stripIdAndUndefined(crop as any);
          cropData.plotId = plot.id;
          if (typeof cropData.area !== 'number' || cropData.area <= 0) {
            cropData.area = 1;
          }
          ops.push({
            ref: doc(db, 'users', uid, 'plots', plot.id, 'crops', crop.id),
            data: cropData,
          });
          cropsRestored += 1;
        }
      }
    }
  }

  // 2. Transactions (automatically includes child auto-generated entries linked to selected parents)
  const selectedTxIds = new Set(selection.transactionIds);
  for (const tx of payload.transactions) {
    if (tx.parentTransactionId && selectedTxIds.has(tx.parentTransactionId) && tx.id) {
      selectedTxIds.add(tx.id);
    }
  }

  for (const tx of payload.transactions) {
    if (!tx.id || !selectedTxIds.has(tx.id)) continue;
    const txData = stripIdAndUndefined(tx as any);
    if (typeof txData.amount !== 'number' || txData.amount <= 0) continue;
    if (txData.type !== 'income' && txData.type !== 'expense') continue;
    ops.push({
      ref: doc(db, 'users', uid, 'ledger', tx.id),
      data: txData,
    });
    transactionsRestored += 1;
  }

  // 3. Livestock / Notebook Farms
  const selectedFarmIds = new Set(selection.farmIds);
  for (const farm of payload.farms) {
    if (!farm.id || !selectedFarmIds.has(farm.id)) continue;
    ops.push({
      ref: doc(db, 'users', uid, 'notebook_farms', farm.id),
      data: stripIdAndUndefined(farm as any),
    });
    farmsRestored += 1;
  }

  // 4. Custom Ledgers
  const selectedCustomLedgerIds = new Set(selection.customLedgerIds);
  for (const cl of payload.customLedgers) {
    if (!cl.id || !selectedCustomLedgerIds.has(cl.id)) continue;
    ops.push({
      ref: doc(db, 'users', uid, 'custom_ledgers', cl.id),
      data: stripIdAndUndefined(cl as any),
    });
    customLedgersRestored += 1;
  }

  // Execute in chunks of <= 400 Firestore writes
  for (let i = 0; i < ops.length; i += FIRESTORE_BATCH_LIMIT) {
    const batch = writeBatch(db);
    const chunk = ops.slice(i, i + FIRESTORE_BATCH_LIMIT);
    chunk.forEach(({ ref, data }) => {
      batch.set(ref, data);
    });
    await batch.commit();
  }

  // 5. Optional Safe Profile Restore (never touches locked trial/payment/uid fields)
  let profileRestored = false;
  if (selection.restoreProfileDetails && payload.profile) {
    const safeUpdates: Record<string, any> = {
      updatedAt: Timestamp.now(),
    };
    const allowedKeys: (keyof SafeProfileBackup)[] = [
      'fullName',
      'emailId',
      'country',
      'village',
      'taluka',
      'district',
      'state',
      'pincode',
      'alternateMobile',
      'dateOfBirth',
      'geoLocation',
      'language',
    ];
    for (const key of allowedKeys) {
      if (payload.profile[key] !== undefined && payload.profile[key] !== '') {
        safeUpdates[key] = payload.profile[key];
      }
    }
    await updateDoc(doc(db, 'users', uid), safeUpdates);
    profileRestored = true;
  }

  // 6. Optional Local Lists Merge Restore (party names, custom categories, saved weather towns)
  let localListsRestored = false;
  if (selection.restoreLocalLists && payload.localLists) {
    const mergeUniqueStrings = async (key: string, incoming: string[]) => {
      if (!incoming?.length) return;
      const existing = await parseJsonArrayStorage<string>(key, uid);
      const merged = [...new Set([...existing, ...incoming])];
      await setUserStorageItem(key, JSON.stringify(merged), uid);
    };

    await mergeUniqueStrings(USER_STORAGE_KEYS.PARTY_NAMES, payload.localLists.partyNames);
    await mergeUniqueStrings(USER_STORAGE_KEYS.CUSTOM_INCOME_CATS, payload.localLists.customIncomeCategories);
    await mergeUniqueStrings(USER_STORAGE_KEYS.CUSTOM_EXPENSE_CATS, payload.localLists.customExpenseCategories);

    if (payload.localLists.savedLocations?.length) {
      const existingLocs = await parseJsonArrayStorage<{ name: string; lat: number; lon: number }>(
        USER_STORAGE_KEYS.SAVED_LOCATIONS,
        uid
      );
      const seen = new Set(existingLocs.map((l) => l.name));
      const mergedLocs = [...existingLocs];
      for (const loc of payload.localLists.savedLocations) {
        if (loc?.name && !seen.has(loc.name)) {
          seen.add(loc.name);
          mergedLocs.push(loc);
        }
      }
      await setUserStorageItem(USER_STORAGE_KEYS.SAVED_LOCATIONS, JSON.stringify(mergedLocs), uid);
    }
    localListsRestored = true;
  }

  // 7. Refresh live Zustand stores so UI reflects restored records immediately
  const plotStore = usePlotStore.getState();
  const ledgerStore = useLedgerStore.getState();
  const farmStore = useNotebookFarmStore.getState();

  await Promise.all([
    plotStore.fetchPlots(),
    ledgerStore.fetchTransactions(),
    ledgerStore.fetchCustomLedgers(),
    farmStore.fetchFarms(),
  ]);

  const refreshedPlots = usePlotStore.getState().plots;
  await Promise.all(refreshedPlots.map((p) => usePlotStore.getState().fetchCrops(p.id)));

  if (profileRestored) {
    const freshProfile = await useAuthStore.getState().fetchUserProfile(uid);
    if (freshProfile) {
      useAuthStore.setState({ user: freshProfile });
    }
  }

  return {
    plotsRestored,
    cropsRestored,
    transactionsRestored,
    farmsRestored,
    customLedgersRestored,
    profileRestored,
    localListsRestored,
  };
}
