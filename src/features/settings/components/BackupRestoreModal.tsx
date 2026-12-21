import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
  TextInput,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { useLocalizedFormat } from '../../../shared/hooks/useLocalizedFormat';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { fontSizes } from '../../../shared/utils/typography';
import { getUserFriendlyError } from '../../../shared/utils/errorMessages';
import {
  BackupDiffSummary,
  FarmerBackupPayload,
  SavedBackupFileInfo,
  computeBackupDiff,
  chooseBackupFolder,
  getLastBackupIso,
  getSavedBackupFolderUri,
  listBackupFilesInFolder,
  pickBackupFile,
  readBackupFromUri,
  restoreSelectedFromBackup,
  saveBackupToFolder,
  shareFullBackupFile,
  supportsAutomaticBackupFolder,
} from '../../../shared/services/backupService';
import {
  X,
  FolderOpen,
  Download,
  Upload,
  Share2,
  CheckSquare,
  Square,
  Search,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react-native';

interface BackupRestoreModalProps {
  visible: boolean;
  onClose: () => void;
}

type RestoreTab = 'plots' | 'transactions' | 'farms';

export function BackupRestoreModal({ visible, onClose }: BackupRestoreModalProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const { fmtCurrency, toNative } = useLocalizedFormat();

  const [busyAction, setBusyAction] = useState<'backup' | 'share' | 'pick' | 'restore' | null>(null);
  const [savedFolderUri, setSavedFolderUri] = useState<string | null>(null);
  const [lastBackupIso, setLastBackupIso] = useState<string | null>(null);
  const [availableBackups, setAvailableBackups] = useState<SavedBackupFileInfo[]>([]);
  const isAutoBackupSupported = supportsAutomaticBackupFolder();

  // Loaded backup state
  const [loadedFileName, setLoadedFileName] = useState<string>('');
  const [backupPayload, setBackupPayload] = useState<FarmerBackupPayload | null>(null);
  const [diffSummary, setDiffSummary] = useState<BackupDiffSummary | null>(null);

  // Selective restore state
  const [activeTab, setActiveTab] = useState<RestoreTab>('plots');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlotIds, setSelectedPlotIds] = useState<Set<string>>(new Set());
  const [selectedTxIds, setSelectedTxIds] = useState<Set<string>>(new Set());
  const [selectedFarmIds, setSelectedFarmIds] = useState<Set<string>>(new Set());
  const [selectedCustomLedgerIds, setSelectedCustomLedgerIds] = useState<Set<string>>(new Set());
  const [restoreLocalLists, setRestoreLocalLists] = useState(true);
  const [restoreProfileDetails, setRestoreProfileDetails] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    Promise.all([getSavedBackupFolderUri(), getLastBackupIso(), listBackupFilesInFolder()])
      .then(([uri, lastIso, files]) => {
        if (!active) return;
        setSavedFolderUri(uri);
        setLastBackupIso(lastIso);
        setAvailableBackups(files);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const handleClose = () => {
    setBackupPayload(null);
    setDiffSummary(null);
    setLoadedFileName('');
    setSearchQuery('');
    onClose();
  };

  const applyMissingDefaults = (payload: FarmerBackupPayload, diff: BackupDiffSummary) => {
    setSelectedPlotIds(new Set(diff.missingPlotIds));
    setSelectedTxIds(new Set(diff.missingTransactionIds));
    setSelectedFarmIds(new Set(diff.missingFarmIds));
    setSelectedCustomLedgerIds(new Set(diff.missingCustomLedgerIds));
    setRestoreLocalLists(true);
    setRestoreProfileDetails(false);

    if (diff.missingPlotIds.size > 0) setActiveTab('plots');
    else if (diff.missingTransactionIds.size > 0) setActiveTab('transactions');
    else if (diff.missingFarmIds.size > 0 || diff.missingCustomLedgerIds.size > 0) setActiveTab('farms');
    else if (payload.plots.length > 0) setActiveTab('plots');
    else setActiveTab('transactions');
  };

  const handleCreateBackup = async (forcePickFolder = false) => {
    if (busyAction) return;
    setBusyAction('backup');
    try {
      const res = await saveBackupToFolder({ forcePickFolder });
      setSavedFolderUri(res.folderUri);
      setLastBackupIso(res.payload.createdAtIso);
      const files = await listBackupFilesInFolder();
      setAvailableBackups(files);
      const locationLabel = res.isAutomatic
        ? `${res.folderUri} (${res.fileName})`
        : res.fileName;
      Alert.alert(
        t('backupSavedTitle') || 'Backup Saved',
        `${t('backupSavedDesc') || 'All farm, plot, crop, and transaction records were saved to BACKUP folder:'}\n\n${locationLabel}`
      );
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (!msg.toLowerCase().includes('cancel')) {
        Alert.alert(t('error') || 'Error', getUserFriendlyError(err, 'Could not save backup.'));
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleChooseFolder = async () => {
    if (busyAction) return;
    try {
      const uri = await chooseBackupFolder();
      if (uri) {
        setSavedFolderUri(uri);
        Alert.alert(
          t('success') || 'Success',
          t('backupFolderUpdated') || 'BACKUP folder selected successfully.'
        );
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (!msg.toLowerCase().includes('cancel')) {
        Alert.alert(t('error') || 'Error', getUserFriendlyError(err, 'Could not select folder.'));
      }
    }
  };

  const handleShareBackup = async () => {
    if (busyAction) return;
    setBusyAction('share');
    try {
      const res = await shareFullBackupFile();
      setLastBackupIso(res.payload.createdAtIso);
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', getUserFriendlyError(err, 'Could not share backup.'));
    } finally {
      setBusyAction(null);
    }
  };

  const handlePickRestoreFile = async () => {
    if (busyAction) return;
    setBusyAction('pick');
    try {
      const picked = await pickBackupFile();
      if (!picked) return;
      const diff = await computeBackupDiff(picked.payload);
      setLoadedFileName(picked.fileName);
      setBackupPayload(picked.payload);
      setDiffSummary(diff);
      applyMissingDefaults(picked.payload, diff);
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', getUserFriendlyError(err, 'Invalid backup file.'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadBackupItem = async (item: SavedBackupFileInfo) => {
    if (busyAction) return;
    setBusyAction('pick');
    try {
      const loaded = await readBackupFromUri(item.uri, item.fileName);
      const diff = await computeBackupDiff(loaded.payload);
      setLoadedFileName(loaded.fileName);
      setBackupPayload(loaded.payload);
      setDiffSummary(diff);
      applyMissingDefaults(loaded.payload, diff);
    } catch (err: any) {
      Alert.alert(t('error') || 'Error', getUserFriendlyError(err, 'Could not open backup file.'));
    } finally {
      setBusyAction(null);
    }
  };

  const toggleId = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const missingCount = useMemo(() => {
    if (!diffSummary) return 0;
    return (
      diffSummary.missingPlotIds.size +
      diffSummary.missingTransactionIds.size +
      diffSummary.missingFarmIds.size +
      diffSummary.missingCustomLedgerIds.size
    );
  }, [diffSummary]);

  const totalSelectedCount =
    selectedPlotIds.size +
    selectedTxIds.size +
    selectedFarmIds.size +
    selectedCustomLedgerIds.size;

  const filteredTransactions = useMemo(() => {
    if (!backupPayload) return [];
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...backupPayload.transactions].sort((a, b) =>
      (b.date || '').localeCompare(a.date || '')
    );
    if (!q) return sorted;
    return sorted.filter((tx) => {
      return (
        (tx.category || '').toLowerCase().includes(q) ||
        (tx.partyName || '').toLowerCase().includes(q) ||
        (tx.plotName || '').toLowerCase().includes(q) ||
        (tx.cropName || '').toLowerCase().includes(q) ||
        (tx.notes || '').toLowerCase().includes(q) ||
        String(tx.amount || '').includes(q) ||
        (tx.date || '').includes(q)
      );
    });
  }, [backupPayload, searchQuery]);

  const handleRestoreConfirm = () => {
    if (!backupPayload || busyAction) return;
    if (totalSelectedCount === 0 && !restoreLocalLists && !restoreProfileDetails) {
      Alert.alert(
        t('selectItemsToRestore') || 'Nothing Selected',
        t('selectAtLeastOneItem') || 'Please select at least one plot, transaction, farm, or list to restore.'
      );
      return;
    }

    Alert.alert(
      t('confirmRestoreTitle') || 'Restore Selected Data?',
      t('confirmRestoreDesc') ||
        'Selected items from the backup will be restored cleanly to your account without deleting any newer data.',
      [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('restoreNow') || 'Restore',
          onPress: async () => {
            setBusyAction('restore');
            try {
              const result = await restoreSelectedFromBackup(backupPayload, {
                plotIds: Array.from(selectedPlotIds),
                cropItems: [],
                transactionIds: Array.from(selectedTxIds),
                farmIds: Array.from(selectedFarmIds),
                customLedgerIds: Array.from(selectedCustomLedgerIds),
                restoreLocalLists,
                restoreProfileDetails,
              });
              const updatedDiff = await computeBackupDiff(backupPayload);
              setDiffSummary(updatedDiff);
              Alert.alert(
                t('restoreSuccessTitle') || 'Restore Complete',
                `${t('plots') || 'Plots'}: ${toNative(result.plotsRestored)}\n` +
                  `${t('crops') || 'Crops'}: ${toNative(result.cropsRestored)}\n` +
                  `${t('transactions') || 'Transactions'}: ${toNative(result.transactionsRestored)}\n` +
                  `${t('farms') || 'Farms / Ledgers'}: ${toNative(result.farmsRestored + result.customLedgersRestored)}`
              );
            } catch (err: any) {
              Alert.alert(t('error') || 'Error', getUserFriendlyError(err, 'Restore failed.'));
            } finally {
              setBusyAction(null);
            }
          },
        },
      ]
    );
  };

  const isForeignBackup =
    backupPayload?.uid && user?.uid && backupPayload.uid !== user.uid;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.card,
              borderBottomColor: colors.border,
              paddingTop: Math.max(insets.top, 14),
            },
          ]}
        >
          <View style={{ width: 36 }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>
              {t('backupAndRestore') || 'Backup & Restore'}
            </Text>
          </View>
          <TouchableOpacity onPress={handleClose} style={styles.closeBtn} activeOpacity={0.7}>
            <X size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: Math.max(insets.bottom + 24, 40) }}
          showsVerticalScrollIndicator={false}
        >
          {/* Section 1: Create Backup in BACKUP Folder */}
          <Card padding={16}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              {t('createBackupTitle') || 'Save Full Backup to BACKUP Folder'}
            </Text>
            <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, marginTop: 4, lineHeight: 19 }}>
              {t('createBackupDesc') ||
                'Saves all your plots, crops, transactions (income, expense, loans, credit), custom ledgers, and livestock farms into your phone File Explorer BACKUP folder.'}
            </Text>

            {isAutoBackupSupported ? (
              <View
                style={[
                  styles.autoPathPill,
                  { backgroundColor: colors.primary + '12', borderColor: colors.primary + '30' },
                ]}
              >
                <FolderOpen size={14} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: fontSizes.xs, fontWeight: '700', marginLeft: 6, flex: 1 }}>
                  {t('autoBackupLocationLabel') || 'Folder: Downloads/BACKUP (Automatic)'}
                </Text>
              </View>
            ) : __DEV__ && Platform.OS === 'android' ? (
              <View
                style={[
                  styles.autoPathPill,
                  { backgroundColor: '#F59E0B18', borderColor: '#F59E0B45' },
                ]}
              >
                <AlertTriangle size={14} color="#B45309" />
                <Text style={{ color: '#92400E', fontSize: fontSizes.xs, fontWeight: '600', marginLeft: 6, flex: 1 }}>
                  Rebuild APK (expo run:android / EAS build) to enable automatic Downloads/BACKUP without folder picker.
                </Text>
              </View>
            ) : null}

            {lastBackupIso ? (
              <Text style={{ color: colors.primary, fontSize: fontSizes.xs, fontWeight: '600', marginTop: 8 }}>
                {t('lastBackup') || 'Last Backup'}: {new Date(lastBackupIso).toLocaleString()}
              </Text>
            ) : null}

            <View style={{ gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                onPress={() => handleCreateBackup(false)}
                disabled={!!busyAction}
                activeOpacity={0.8}
                style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: busyAction ? 0.7 : 1 }]}
              >
                {busyAction === 'backup' ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Download size={18} color="#FFFFFF" />
                )}
                <Text style={styles.primaryBtnText}>
                  {busyAction === 'backup'
                    ? t('creatingBackup') || 'Saving Backup...'
                    : t('backupNow') || 'Backup Now (Save to BACKUP)'}
                </Text>
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                {Platform.OS !== 'web' && !isAutoBackupSupported && (
                  <TouchableOpacity
                    onPress={handleChooseFolder}
                    disabled={!!busyAction}
                    activeOpacity={0.7}
                    style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                  >
                    <FolderOpen size={16} color={colors.foreground} />
                    <Text style={{ color: colors.foreground, fontSize: fontSizes.xs, fontWeight: '700', marginLeft: 6 }} numberOfLines={1}>
                      {savedFolderUri
                        ? t('changeBackupFolder') || 'Change BACKUP Folder'
                        : t('chooseBackupFolder') || 'Choose BACKUP Folder'}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={handleShareBackup}
                  disabled={!!busyAction}
                  activeOpacity={0.7}
                  style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                >
                  {busyAction === 'share' ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Share2 size={16} color={colors.primary} />
                  )}
                  <Text style={{ color: colors.primary, fontSize: fontSizes.xs, fontWeight: '700', marginLeft: 6 }}>
                    {t('shareBackup') || 'Share Backup'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Card>

          {/* Section 2: Selective Restore from File */}
          <Card padding={16} style={{ marginTop: 14 }}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              {t('restoreDataTitle') || 'Restore Deleted Plot, Farm or Transaction'}
            </Text>
            <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, marginTop: 4, lineHeight: 19 }}>
              {t('restoreDataDesc') ||
                'Pick a backup file from your BACKUP folder and choose exactly which deleted plot, crop, transaction, or livestock farm to restore.'}
            </Text>

            {availableBackups.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={{ color: colors.foreground, fontSize: fontSizes.xs, fontWeight: '700', marginBottom: 6 }}>
                  {t('availableBackupsTitle') || 'Saved Backups in BACKUP Folder'}
                </Text>
                <View style={{ gap: 6 }}>
                  {availableBackups.slice(0, 6).map((item) => {
                    const isLoaded = loadedFileName === item.fileName && !!backupPayload;
                    const sizeKb = Math.max(1, Math.round((item.sizeBytes || 0) / 1024));
                    return (
                      <TouchableOpacity
                        key={item.uri}
                        onPress={() => handleLoadBackupItem(item)}
                        disabled={!!busyAction}
                        activeOpacity={0.75}
                        style={[
                          styles.itemRow,
                          {
                            borderColor: isLoaded ? colors.primary : colors.border,
                            backgroundColor: isLoaded ? colors.primary + '10' : colors.surfaceNeutral,
                          },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.foreground, fontWeight: '700', fontSize: fontSizes.xs }} numberOfLines={1}>
                            {item.fileName}
                          </Text>
                          <Text style={{ color: colors.mutedFg, fontSize: 11, marginTop: 2 }}>
                            {item.modifiedAtMs ? new Date(item.modifiedAtMs).toLocaleString() : item.displayPath} • {sizeKb} KB
                          </Text>
                        </View>
                        <Badge text={isLoaded ? '✓' : (t('openBackup') || 'Open')} variant={isLoaded ? 'success' : 'default'} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            <TouchableOpacity
              onPress={handlePickRestoreFile}
              disabled={!!busyAction}
              activeOpacity={0.8}
              style={[
                styles.outlineActionBtn,
                { borderColor: colors.primary, backgroundColor: colors.primary + '10', marginTop: 14 },
              ]}
            >
              {busyAction === 'pick' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Upload size={18} color={colors.primary} />
              )}
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: fontSizes.sm, marginLeft: 8 }}>
                {availableBackups.length > 0 || backupPayload
                  ? t('browseOtherBackupFile') || 'Browse Other File (.json)'
                  : t('pickBackupFile') || 'Open Backup File (.json)'}
              </Text>
            </TouchableOpacity>

            {backupPayload && diffSummary && (
              <View style={{ marginTop: 16 }}>
                {/* Backup Summary Banner */}
                <View style={[styles.summaryBox, { backgroundColor: colors.surfaceNeutral, borderColor: colors.border }]}>
                  <Text style={{ color: colors.foreground, fontWeight: '700', fontSize: fontSizes.sm }}>
                    {loadedFileName}
                  </Text>
                  <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, marginTop: 2 }}>
                    {backupPayload.farmerName} •{' '}
                    {backupPayload.createdAtIso ? new Date(backupPayload.createdAtIso).toLocaleString() : ''}
                  </Text>
                  <Text style={{ color: colors.primary, fontSize: fontSizes.xs, fontWeight: '700', marginTop: 4 }}>
                    {missingCount > 0
                      ? `${toNative(missingCount)} ${t('deletedItemsFound') || 'deleted/missing items found in this backup'}`
                      : t('allBackupItemsPresent') || 'All items in this backup already exist in your account'}
                  </Text>
                </View>

                {isForeignBackup ? (
                  <View style={[styles.warnBox, { backgroundColor: colors.warning + '18', borderColor: colors.warning }]}>
                    <AlertTriangle size={16} color={colors.warning} />
                    <Text style={{ color: colors.foreground, fontSize: fontSizes.xs, flex: 1, marginLeft: 8 }}>
                      {t('foreignBackupWarning') ||
                        'This backup was created from a different account ID. Restored items will be added to your currently signed-in account.'}
                    </Text>
                  </View>
                ) : null}

                {/* Quick select all missing button */}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <TouchableOpacity
                    onPress={() => applyMissingDefaults(backupPayload, diffSummary)}
                    style={[styles.chipBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '12' }]}
                  >
                    <RotateCcw size={13} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontSize: fontSizes.xs, fontWeight: '700', marginLeft: 5 }}>
                      {t('selectAllMissing') || 'Select All Missing'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedPlotIds(new Set());
                      setSelectedTxIds(new Set());
                      setSelectedFarmIds(new Set());
                      setSelectedCustomLedgerIds(new Set());
                    }}
                    style={[styles.chipBtn, { borderColor: colors.border }]}
                  >
                    <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, fontWeight: '600' }}>
                      {t('clearSelection') || 'Clear'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Category Tabs */}
                <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
                  {(
                    [
                      { key: 'plots', label: `${t('plots') || 'Plots'} (${toNative(backupPayload.plots.length)})` },
                      {
                        key: 'transactions',
                        label: `${t('transactions') || 'Transactions'} (${toNative(backupPayload.transactions.length)})`,
                      },
                      {
                        key: 'farms',
                        label: `${t('farms') || 'Farms'} (${toNative(backupPayload.farms.length + backupPayload.customLedgers.length)})`,
                      },
                    ] as { key: RestoreTab; label: string }[]
                  ).map((tab) => {
                    const active = activeTab === tab.key;
                    return (
                      <TouchableOpacity
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key)}
                        style={[
                          styles.tabItem,
                          active && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
                        ]}
                      >
                        <Text
                          style={{
                            color: active ? colors.primary : colors.mutedFg,
                            fontSize: fontSizes.xs,
                            fontWeight: active ? '800' : '600',
                          }}
                        >
                          {tab.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Plots & Crops List */}
                {activeTab === 'plots' && (
                  <View style={{ marginTop: 10, gap: 8 }}>
                    {backupPayload.plots.length === 0 ? (
                      <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, textAlign: 'center', paddingVertical: 14 }}>
                        {t('noPlotsInBackup') || 'No plots in this backup.'}
                      </Text>
                    ) : (
                      backupPayload.plots.map((plot) => {
                        const checked = selectedPlotIds.has(plot.id);
                        const isMissing = diffSummary.missingPlotIds.has(plot.id);
                        const cropsCount = (backupPayload.cropsByPlot[plot.id] || []).length;
                        return (
                          <TouchableOpacity
                            key={plot.id}
                            onPress={() => toggleId(setSelectedPlotIds, plot.id)}
                            style={[
                              styles.itemRow,
                              {
                                borderColor: checked ? colors.primary : colors.border,
                                backgroundColor: checked ? colors.primary + '0a' : colors.card,
                              },
                            ]}
                          >
                            {checked ? (
                              <CheckSquare size={18} color={colors.primary} />
                            ) : (
                              <Square size={18} color={colors.mutedFg} />
                            )}
                            <View style={{ flex: 1, marginLeft: 10 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={{ color: colors.foreground, fontWeight: '700', fontSize: fontSizes.sm }}>
                                  {plot.name}
                                </Text>
                                {isMissing && <Badge text={t('deletedLabel') || 'Deleted'} variant="warning" />}
                              </View>
                              <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, marginTop: 2 }}>
                                {t('gatNumber') || 'Gat'} #{toNative(plot.gatNumber || '')} • {toNative(plot.area)} {plot.areaUnit} • {toNative(cropsCount)} {t('crops') || 'crops'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })
                    )}
                  </View>
                )}

                {/* Transactions List */}
                {activeTab === 'transactions' && (
                  <View style={{ marginTop: 10 }}>
                    <View style={[styles.searchBox, { borderColor: colors.border, backgroundColor: colors.card }]}>
                      <Search size={15} color={colors.mutedFg} />
                      <TextInput
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder={t('searchTransactions') || 'Search party, crop, amount, date...'}
                        placeholderTextColor={colors.mutedFg}
                        style={{ flex: 1, marginLeft: 8, color: colors.foreground, fontSize: fontSizes.sm, paddingVertical: 6 }}
                      />
                    </View>

                    <View style={{ gap: 8, marginTop: 10, maxHeight: 320 }}>
                      <ScrollView nestedScrollEnabled showsVerticalScrollIndicator>
                        <View style={{ gap: 8 }}>
                          {filteredTransactions.length === 0 ? (
                            <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, textAlign: 'center', paddingVertical: 14 }}>
                              {t('noTransactionsInBackup') || 'No matching transactions.'}
                            </Text>
                          ) : (
                            filteredTransactions.map((tx) => {
                              const checked = selectedTxIds.has(tx.id);
                              const isMissing = diffSummary.missingTransactionIds.has(tx.id);
                              const isIncome = tx.type === 'income';
                              return (
                                <TouchableOpacity
                                  key={tx.id}
                                  onPress={() => toggleId(setSelectedTxIds, tx.id)}
                                  style={[
                                    styles.itemRow,
                                    {
                                      borderColor: checked ? colors.primary : colors.border,
                                      backgroundColor: checked ? colors.primary + '0a' : colors.card,
                                    },
                                  ]}
                                >
                                  {checked ? (
                                    <CheckSquare size={18} color={colors.primary} />
                                  ) : (
                                    <Square size={18} color={colors.mutedFg} />
                                  )}
                                  <View style={{ flex: 1, marginLeft: 10 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                                        <Text style={{ color: colors.foreground, fontWeight: '700', fontSize: fontSizes.sm }} numberOfLines={1}>
                                          {tx.partyName || tx.category || tx.type}
                                        </Text>
                                        {isMissing && <Badge text={t('deletedLabel') || 'Deleted'} variant="warning" />}
                                      </View>
                                      <Text
                                        style={{
                                          color: isIncome ? '#16A34A' : colors.destructive,
                                          fontWeight: '800',
                                          fontSize: fontSizes.sm,
                                        }}
                                      >
                                        {isIncome ? '+' : '-'}{fmtCurrency(tx.amount || 0)}
                                      </Text>
                                    </View>
                                    <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, marginTop: 2 }} numberOfLines={1}>
                                      {tx.date || ''} • {tx.ledgerType} {tx.plotName ? `• ${tx.plotName}` : ''}
                                    </Text>
                                  </View>
                                </TouchableOpacity>
                              );
                            })
                          )}
                        </View>
                      </ScrollView>
                    </View>
                  </View>
                )}

                {/* Farms & Custom Ledgers */}
                {activeTab === 'farms' && (
                  <View style={{ marginTop: 10, gap: 8 }}>
                    {backupPayload.farms.map((farm) => {
                      const checked = selectedFarmIds.has(farm.id);
                      const isMissing = diffSummary.missingFarmIds.has(farm.id);
                      return (
                        <TouchableOpacity
                          key={farm.id}
                          onPress={() => toggleId(setSelectedFarmIds, farm.id)}
                          style={[
                            styles.itemRow,
                            {
                              borderColor: checked ? colors.primary : colors.border,
                              backgroundColor: checked ? colors.primary + '0a' : colors.card,
                            },
                          ]}
                        >
                          {checked ? (
                            <CheckSquare size={18} color={colors.primary} />
                          ) : (
                            <Square size={18} color={colors.mutedFg} />
                          )}
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={{ color: colors.foreground, fontWeight: '700', fontSize: fontSizes.sm }}>
                                {farm.name} ({farm.type})
                              </Text>
                              {isMissing && <Badge text={t('deletedLabel') || 'Deleted'} variant="warning" />}
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })}

                    {backupPayload.customLedgers.map((cl) => {
                      const checked = selectedCustomLedgerIds.has(cl.id);
                      const isMissing = diffSummary.missingCustomLedgerIds.has(cl.id);
                      return (
                        <TouchableOpacity
                          key={cl.id}
                          onPress={() => toggleId(setSelectedCustomLedgerIds, cl.id)}
                          style={[
                            styles.itemRow,
                            {
                              borderColor: checked ? colors.primary : colors.border,
                              backgroundColor: checked ? colors.primary + '0a' : colors.card,
                            },
                          ]}
                        >
                          {checked ? (
                            <CheckSquare size={18} color={colors.primary} />
                          ) : (
                            <Square size={18} color={colors.mutedFg} />
                          )}
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={{ color: colors.foreground, fontWeight: '700', fontSize: fontSizes.sm }}>
                                {cl.name}
                              </Text>
                              {isMissing && <Badge text={t('deletedLabel') || 'Deleted'} variant="warning" />}
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })}

                    {backupPayload.farms.length === 0 && backupPayload.customLedgers.length === 0 && (
                      <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, textAlign: 'center', paddingVertical: 14 }}>
                        {t('noFarmsInBackup') || 'No farms or custom ledgers in this backup.'}
                      </Text>
                    )}
                  </View>
                )}

                {/* Extra Restore Checkboxes */}
                <View style={{ marginTop: 14, gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => setRestoreLocalLists((v) => !v)}
                    style={{ flexDirection: 'row', alignItems: 'center' }}
                  >
                    {restoreLocalLists ? (
                      <CheckSquare size={17} color={colors.primary} />
                    ) : (
                      <Square size={17} color={colors.mutedFg} />
                    )}
                    <Text style={{ color: colors.foreground, fontSize: fontSizes.xs, marginLeft: 8, flex: 1 }}>
                      {t('restoreSavedLists') || 'Also restore saved party names, custom categories & weather towns'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setRestoreProfileDetails((v) => !v)}
                    style={{ flexDirection: 'row', alignItems: 'center' }}
                  >
                    {restoreProfileDetails ? (
                      <CheckSquare size={17} color={colors.primary} />
                    ) : (
                      <Square size={17} color={colors.mutedFg} />
                    )}
                    <Text style={{ color: colors.foreground, fontSize: fontSizes.xs, marginLeft: 8, flex: 1 }}>
                      {t('restoreProfileInfo') || 'Also restore farmer profile & village address details'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Restore Submit Button */}
                <TouchableOpacity
                  onPress={handleRestoreConfirm}
                  disabled={!!busyAction}
                  activeOpacity={0.8}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: '#0F766E', marginTop: 16, opacity: busyAction ? 0.7 : 1 },
                  ]}
                >
                  {busyAction === 'restore' ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <RotateCcw size={18} color="#FFFFFF" />
                  )}
                  <Text style={styles.primaryBtnText}>
                    {busyAction === 'restore'
                      ? t('restoringData') || 'Restoring...'
                      : `${t('restoreSelected') || 'Restore Selected'} (${toNative(totalSelectedCount)})`}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </Card>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: fontSizes.lg, fontWeight: '800' },
  closeBtn: { padding: 6 },
  sectionTitle: { fontSize: fontSizes.base, fontWeight: '700' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: fontSizes.sm, fontWeight: '800' },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  outlineActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  summaryBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  autoPathPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
  },
  warnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    marginTop: 14,
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
});
