import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
  Image,
  Modal,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { logger } from '../../../shared/services/logger';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { useThemeStore } from '../../../shared/hooks/useThemeStore';
import { ScreenLayout } from '../../../components/layout/ScreenLayout';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Sparkles, Edit3, ShieldCheck, CheckCircle2, Clock, FolderSync, Lock, FingerprintPattern } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SUPPORTED_LANGUAGES } from '../../../shared/locales/i18n';
import { useLocalizedFormat } from '../../../shared/hooks/useLocalizedFormat';
import { fontSizes } from '../../../shared/utils/typography';
import { MEMBERSHIP_CONFIG } from '../../../shared/config/membershipConfig';
import { BackupRestoreModal } from '../components/BackupRestoreModal';
import { ChangePinModal } from '../components/ChangePinModal';
import {
  authenticateWithFingerprint,
  getBiometricCapability,
  isBiometricEnabledForUser,
  setBiometricEnabledForUser,
} from '../../../shared/services/biometricService';

export function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { user, signOut, updateProfile, lockPinSession, isLoading, getRemainingTrialDays } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const { fmtCurrency, toNative } = useLocalizedFormat();
  const insets = useSafeAreaInsets();
  const remainingTrialDays = getRemainingTrialDays();
  // Profile Edit, Backup & PIN modal state
  const [editOpen, setEditOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([getBiometricCapability(), isBiometricEnabledForUser(user?.uid)])
      .then(([cap, enabled]) => {
        if (!active) return;
        setBiometricSupported(cap.isAvailable);
        setBiometricEnabled(enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.uid]);

  const handleToggleBiometric = async (nextValue: boolean) => {
    if (nextValue) {
      const authRes = await authenticateWithFingerprint({
        promptMessage: t('confirmFingerprintEnable') || 'Verify fingerprint to turn on',
        promptSubtitle: t('biometricPromptSubtitle') || 'Place your finger on the sensor',
        cancelLabel: t('cancel') || 'Cancel',
      });
      if (!authRes.success) return;
    }
    await setBiometricEnabledForUser(nextValue, user?.uid);
    setBiometricEnabled(nextValue);
  };
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [country, setCountry] = useState(user?.country || 'India');
  const [village, setVillage] = useState(user?.village || '');
  const [taluka, setTaluka] = useState(user?.taluka || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [state, setState] = useState(user?.state || '');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [alternateMobile, setAlternateMobile] = useState(user?.alternateMobile || '');
  const [saving, setSaving] = useState(false);

  const handleSignOut = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(t('confirmSignOut'))) signOut();
    } else {
      Alert.alert(t('signOut'), t('confirmSignOut'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('signOut'), style: 'destructive', onPress: signOut },
      ]);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        country: country.trim() || 'India',
        village: village.trim(),
        taluka: taluka.trim(),
        district: district.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        alternateMobile: alternateMobile.trim(),
      });
      setEditOpen(false);
      Alert.alert(t('success'), t('profileUpdatedSuccessfully'));
    } catch (err: any) {
      logger.error('Settings profile update error:', err);
      Alert.alert(t('error'), t('somethingWentWrong'));
    } finally {
      setSaving(false);
    }
  };

  const userInitial = user?.fullName?.charAt(0)?.toUpperCase() || 'F';
  const rawDob = user?.dateOfBirth || (user as any)?.dob || '';
  const dobValue = rawDob ? toNative(rawDob) : '—';

  return (
    <ScreenLayout noPadding noTopInset>
      {/* Profile Gradient Header */}
      <LinearGradient
        colors={['#64748B', '#334155']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.profileHeader}
      >
        <View style={[styles.profileHeaderContent, { paddingTop: insets.top + 16 }]}>
          <View style={styles.profileTopRow}>
            <Text style={styles.headerTitle}>{t('settings')}</Text>
            <TouchableOpacity
              onPress={() => {
                setFullName(user?.fullName || '');
                setCountry(user?.country || 'India');
                setVillage(user?.village || '');
                setTaluka(user?.taluka || '');
                setDistrict(user?.district || '');
                setState(user?.state || '');
                setPincode(user?.pincode || '');
                setAlternateMobile(user?.alternateMobile || '');
                setEditOpen(true);
              }}
              activeOpacity={0.7}
              style={styles.editBtn}
            >
              <Edit3 color="#FFFFFF" size={14} />
              <Text style={styles.editBtnText}>{t('edit')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.profileRow}>
            {user?.profilePhoto ? (
              <Image source={{ uri: user.profilePhoto }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{userInitial}</Text>
              </View>
            )}
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.profileName}>
                {user?.fullName || t('farmer')}
              </Text>
              <Text style={styles.profileInfo}>
                +{toNative('91')} {toNative(user?.mobileNumber || '')}
              </Text>
              {user?.emailId ? (
                <Text style={styles.profileInfo}>
                  {user.emailId}
                </Text>
              ) : null}
              <View style={styles.membershipBadge}>
                <Sparkles color="#FDE047" size={12} />
                <Text style={styles.membershipText}>
                  {user?.membershipType === 'gold' ? t('gold') : user?.membershipType === 'premium' ? t('premium') : t('free')}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60, paddingHorizontal: 16 }}>

        {/* Personal Details Card */}
        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            {t('personalDetails')}
          </Text>
          {[
            { label: t('fullName'), value: user?.fullName },
            { label: t('alternateMobile'), value: user?.alternateMobile ? toNative(user.alternateMobile) : '—' },
            { label: t('dateOfBirth'), value: dobValue },
            { label: t('aadhaarNumber'), value: user?.aadhaarNumber ? toNative(`XXXX XXXX ${user.aadhaarNumber.slice(-4)}`) : '—' },
            { label: t('farmerId'), value: user?.farmerId ? toNative(user.farmerId) : '—' },
          ].map((item, i) => (
            <View key={i} style={[styles.detailRow, { borderBottomColor: colors.divider }]}>
              <Text style={{ color: colors.mutedFg, flex: 1 }}>{item.label}</Text>
              <Text style={{ color: colors.foreground, fontWeight: '600', flex: 1, textAlign: 'right' }}>
                {item.value}
              </Text>
            </View>
          ))}
        </Card>

        {/* Address Card */}
        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('address')}</Text>
          {[
            { label: t('country') || 'Country', value: user?.country || 'India' },
            { label: t('village'), value: user?.village },
            { label: t('taluka'), value: user?.taluka },
            { label: t('district'), value: user?.district },
            { label: t('state'), value: user?.state },
            { label: t('pincode'), value: user?.pincode ? toNative(user.pincode) : undefined },
          ].map((item, i) => (
            <View key={i} style={[styles.detailRow, { borderBottomColor: colors.divider }]}>
              <Text style={{ color: colors.mutedFg, flex: 1 }}>{item.label}</Text>
              <Text style={{ color: colors.foreground, fontWeight: '600', flex: 1, textAlign: 'right' }}>
                {item.value || '—'}
              </Text>
            </View>
          ))}
          {user?.geoLocation && (
            <Text style={{ color: colors.primary, fontSize: fontSizes.sm, marginTop: 6 }}>
              📍 GPS: {toNative((user.geoLocation as any).latitude || user.geoLocation.lat)},{' '}
              {toNative((user.geoLocation as any).longitude || user.geoLocation.lng)}
            </Text>
          )}
        </Card>

        {/* Language Selection */}
        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('language')}</Text>
          <View style={styles.languageGrid}>
            {SUPPORTED_LANGUAGES.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                onPress={() => i18n.changeLanguage(lang.code)}
                style={[
                  styles.langBtn,
                  {
                    borderColor: i18n.language === lang.code ? colors.primary : colors.border,
                    backgroundColor: i18n.language === lang.code ? colors.primary + '15' : colors.card,
                    borderRadius: colors.radius,
                  },
                ]}
              >
                <Text
                  style={{
                    color: i18n.language === lang.code ? colors.primary : colors.foreground,
                    fontWeight: '700',
                    fontSize: fontSizes.base,
                  }}
                >
                  {lang.nativeLabel}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Theme Selection */}
        <Card style={{ marginTop: 12 }}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t('theme')}</Text>
          <View style={styles.optionRow}>
            {(['light', 'dark', 'system'] as const).map((mode) => (
              <TouchableOpacity
                key={mode}
                onPress={() => setTheme(mode)}
                style={[
                  styles.optionBtn,
                  {
                    borderColor: theme === mode ? colors.primary : colors.border,
                    backgroundColor: theme === mode ? colors.primary + '15' : colors.card,
                    borderRadius: colors.radius,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme === mode ? colors.primary : colors.foreground,
                    fontWeight: '600',
                    fontSize: fontSizes.sm,
                    textTransform: 'capitalize',
                  }}
                >
                  {t(`${mode}Mode`) || mode}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Membership & Subscription */}
        <Card style={{ marginTop: 12 }} padding={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>
              {t('farmerLedgerMembership') || 'FarmerLedger Membership'}
            </Text>
            {user?.subscriptionStatus === 'active' ? (
              <View style={[styles.activeBadge, { backgroundColor: '#16A34A' }]}>
                <CheckCircle2 color="#FFF" size={12} />
                <Text style={{ color: '#FFF', fontSize: fontSizes.xs, fontWeight: '700', marginLeft: 4 }}>
                  {t('paidActive') || 'Paid Active'}
                </Text>
              </View>
            ) : user?.subscriptionStatus === 'trial' ? (
              <View style={[styles.activeBadge, { backgroundColor: colors.primary }]}>
                <Sparkles color="#FFF" size={12} />
                <Text style={{ color: '#FFF', fontSize: fontSizes.xs, fontWeight: '700', marginLeft: 4 }}>
                  {t('freeTrialActive') || '21-Day Free Trial'}
                </Text>
              </View>
            ) : (
              <View style={[styles.activeBadge, { backgroundColor: colors.destructive }]}>
                <Text style={{ color: '#FFF', fontSize: fontSizes.xs, fontWeight: '700' }}>
                  {t('expired') || 'Expired'}
                </Text>
              </View>
            )}
          </View>

          <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, marginBottom: 14 }}>
            {user?.subscriptionStatus === 'active'
              ? (t('membershipActiveDesc') || 'Your ₹49 membership is active. All farm and financial data is securely preserved.')
              : (t('trialStatusDesc') || 'Enjoy full access during your 21-day free trial. All records will be preserved.')}
          </Text>

          {/* Current Status Box */}
          <View
            style={[
              styles.planCard,
              {
                borderColor: user?.subscriptionStatus === 'active' ? '#16A34A' : colors.primary,
                backgroundColor: user?.subscriptionStatus === 'active' ? '#16A34A10' : colors.primary + '0a',
              },
            ]}
          >
            <View
              style={[
                styles.planIcon,
                { backgroundColor: user?.subscriptionStatus === 'active' ? '#16A34A20' : colors.primary + '20' },
              ]}
            >
              {user?.subscriptionStatus === 'active' ? (
                <ShieldCheck color="#16A34A" size={20} />
              ) : (
                <Clock color={colors.primary} size={20} />
              )}
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.foreground, fontSize: fontSizes.base, fontWeight: '700' }}>
                {user?.subscriptionStatus === 'active'
                  ? (t('completeFarmerPlan') || 'FarmerLedger Full Access')
                  : `${t('freeTrialActive') || '21-Day Free Trial'} (${toNative(remainingTrialDays)} ${t('daysRemaining') || 'days left'})`}
              </Text>
              <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, marginTop: 2 }}>
                {user?.subscriptionStatus === 'active'
                  ? `${t('membershipFee') || 'Membership Fee'}: ${fmtCurrency(MEMBERSHIP_CONFIG.amountInINR)}`
                  : `${t('membershipFee') || 'Membership Fee'}: ${fmtCurrency(MEMBERSHIP_CONFIG.amountInINR)} ${t('afterTrial') || 'after trial ends'}`}
              </Text>
            </View>
          </View>

          {/* Reassurance Banner */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surfaceNeutral || '#F3F4F6',
              padding: 10,
              borderRadius: 10,
              marginTop: 10,
            }}
          >
            <ShieldCheck size={16} color={colors.primary} />
            <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs, marginLeft: 8, flex: 1 }}>
              {t('dataSafeDesc') || 'All your plots, crops, ledger entries, and documents remain 100% safe and preserved.'}
            </Text>
          </View>
        </Card>

        {/* Backup & Restore Card */}
        <Card style={{ marginTop: 12 }} padding={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <View style={[styles.planIcon, { backgroundColor: colors.primary + '15', marginRight: 12 }]}>
              <FolderSync color={colors.primary} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 2 }]}>
                {t('backupAndRestore') || 'Backup & Restore'}
              </Text>
              <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs }}>
                {t('backupCardSubtitle') || 'Save all farm data in BACKUP folder & restore any deleted plot or transaction'}
              </Text>
            </View>
          </View>
          <Button
            title={t('openBackupRestore') || 'Backup / Restore Data'}
            onPress={() => setBackupOpen(true)}
            variant="outline"
            fullWidth
            style={{ marginTop: 6 }}
          />
        </Card>

        {/* Login PIN & Security Card */}
        <Card style={{ marginTop: 12 }} padding={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <View style={[styles.planIcon, { backgroundColor: colors.primary + '15', marginRight: 12 }]}>
              <Lock color={colors.primary} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 2 }]}>
                {t('loginPinSecurity') || 'Login PIN & App Lock'}
              </Text>
              <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs }}>
                {t('loginPinSecurityDesc') || 'Quick 4-digit PIN login & WhatsApp OTP recovery'}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            <Button
              title={t('changeLoginPin') || 'Change PIN'}
              onPress={() => setChangePinOpen(true)}
              variant="outline"
              style={{ flex: 1 }}
            />
            <Button
              title={t('lockAppNow') || 'Lock App'}
              onPress={lockPinSession}
              variant="outline"
              style={{ flex: 1 }}
            />
          </View>

          {biometricSupported ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 14,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }}>
                <FingerprintPattern size={18} color={colors.primary} />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={{ color: colors.foreground, fontSize: fontSizes.sm, fontWeight: '700' }}>
                    {t('fingerprintUnlockLabel') || 'Fingerprint Unlock'}
                  </Text>
                  <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs }}>
                    {t('fingerprintUnlockDesc') || 'Open app quickly with phone fingerprint sensor'}
                  </Text>
                </View>
              </View>
              <Switch
                value={biometricEnabled}
                onValueChange={handleToggleBiometric}
                trackColor={{ false: colors.border, true: colors.primary + '70' }}
                thumbColor={biometricEnabled ? colors.primary : '#F4F4F5'}
              />
            </View>
          ) : null}
        </Card>

        {/* Sign Out Button */}
        <Button
          title={t('signOut')}
          onPress={handleSignOut}
          variant="destructive"
          loading={isLoading}
          fullWidth
          style={{ marginTop: 20 }}
        />
      </ScrollView>

      {/* Backup & Restore Modal */}
      <BackupRestoreModal visible={backupOpen} onClose={() => setBackupOpen(false)} />

      {/* Change Login PIN Modal */}
      <ChangePinModal visible={changePinOpen} onClose={() => setChangePinOpen(false)} />

      {/* Edit Profile Modal */}
      <Modal visible={editOpen} animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={[styles.unifiedHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            <View style={{ width: 40 }} />
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={[styles.unifiedTitle, { color: colors.foreground }]}>👤 {t('editProfile')}</Text>
            </View>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <Input label={t('fullName')} value={fullName} onChangeText={setFullName} />
            <Input label={t('country') || 'Country'} value={country} onChangeText={setCountry} />
            <Input label={t('village')} value={village} onChangeText={setVillage} />
            <Input label={t('taluka')} value={taluka} onChangeText={setTaluka} />
            <Input label={t('district')} value={district} onChangeText={setDistrict} />
            <Input label={t('state')} value={state} onChangeText={setState} />
            <Input label={t('pincode')} value={pincode} onChangeText={setPincode} keyboardType="number-pad" />
            <Input label={t('alternateMobile')} value={alternateMobile} onChangeText={setAlternateMobile} keyboardType="phone-pad" />
          </ScrollView>

          <View style={[styles.unifiedFooter, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
            <TouchableOpacity onPress={() => setEditOpen(false)} activeOpacity={0.7} style={[styles.unifiedCancelBtn, { borderColor: colors.destructive }]}>
              <Text style={{ color: colors.destructive, fontWeight: '700', fontSize: fontSizes.base }}>✕ {t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSaveProfile} activeOpacity={0.7} disabled={saving} style={[styles.unifiedSaveBtn, { backgroundColor: colors.primary, shadowColor: colors.primary, opacity: saving ? 0.6 : 1 }]}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: fontSizes.md }}>{saving ? '...' : `✓ ${t('save')}`}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  profileHeader: { width: '100%', borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  profileHeaderContent: { paddingHorizontal: 20, paddingBottom: 20 },
  profileTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  headerTitle: { fontSize: fontSizes.lg, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.3 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  editBtnText: { color: '#FFFFFF', fontSize: fontSizes.sm, fontWeight: '600' },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatarImg: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  avatarText: { color: '#FFF', fontSize: fontSizes.xl, fontWeight: '700' },
  profileName: { fontSize: fontSizes.md, fontWeight: '700', color: '#FFFFFF' },
  profileInfo: { fontSize: fontSizes.sm, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  membershipBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 6 },
  membershipText: { fontSize: fontSizes.sm, fontWeight: '700', textTransform: 'uppercase', color: '#FDE047' },
  sectionTitle: { fontSize: fontSizes.base, fontWeight: '700', marginBottom: 10 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  optionRow: { flexDirection: 'row', gap: 10 },
  optionBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderWidth: 1 },
  languageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  langBtn: { width: '30%', flexGrow: 1, paddingVertical: 12, alignItems: 'center', borderWidth: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: fontSizes.md, fontWeight: '700' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  planCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1.5, marginBottom: 10, gap: 12 },
  planIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  activeBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, marginTop: 4 },
  unifiedHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 14, paddingBottom: 10, borderBottomWidth: 1 },
  unifiedTitle: { fontSize: fontSizes.lg, fontWeight: '800' },
  unifiedFooter: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1 },
  unifiedCancelBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14, borderWidth: 1.5 },
  unifiedSaveBtn: { flex: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
});
