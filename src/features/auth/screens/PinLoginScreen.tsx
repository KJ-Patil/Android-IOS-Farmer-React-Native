import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Lock, FingerprintPattern } from 'lucide-react-native';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { PinCodeInput } from '../components/PinCodeInput';
import { maskMobileNumber } from '../../../shared/services/whatsappOtpService';
import {
  authenticateWithFingerprint,
  getBiometricCapability,
  isBiometricEnabledForUser,
} from '../../../shared/services/biometricService';
import { SUPPORTED_LANGUAGES } from '../../../shared/locales/i18n';
import { fontSizes } from '../../../shared/utils/typography';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const WAVE_HEIGHT = 200;

export function PinLoginScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { user, verifyPinAndUnlock, unlockWithBiometrics, signOut, clearError } = useAuthStore();

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [biometricReady, setBiometricReady] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [langPickerOpen, setLangPickerOpen] = useState(false);
  const autoPromptedRef = useRef(false);

  const currentLangLabel =
    SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language)?.nativeLabel || 'English';

  const triggerFingerprintPrompt = async () => {
    if (submitting || biometricBusy) return;
    setBiometricBusy(true);
    setPinError('');
    try {
      const res = await authenticateWithFingerprint({
        promptMessage: t('biometricPromptTitle') || 'Unlock FarmerLedger',
        promptSubtitle: t('biometricPromptSubtitle') || 'Place your finger on the sensor',
        cancelLabel: t('useAppPinFallback') || 'Use 4-Digit PIN',
      });
      if (res.success) {
        unlockWithBiometrics();
      }
    } finally {
      setBiometricBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    const userId = user?.uid;

    Promise.all([getBiometricCapability(), isBiometricEnabledForUser(userId)])
      .then(async ([capability, enabled]) => {
        if (!active) return;
        const canUse = capability.isAvailable && enabled;
        setBiometricReady(canUse);

        if (canUse && !autoPromptedRef.current) {
          autoPromptedRef.current = true;
          setBiometricBusy(true);
          try {
            const res = await authenticateWithFingerprint({
              promptMessage: t('biometricPromptTitle') || 'Unlock FarmerLedger',
              promptSubtitle: t('biometricPromptSubtitle') || 'Place your finger on the sensor',
              cancelLabel: t('useAppPinFallback') || 'Use 4-Digit PIN',
            });
            if (active && res.success) {
              unlockWithBiometrics();
            }
          } finally {
            if (active) setBiometricBusy(false);
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
    // Intentionally run once per mounted PinLogin session / user switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const handleUnlock = async (candidatePin?: string) => {
    const pinToCheck = candidatePin ?? pin;
    if (pinToCheck.length !== 4 || submitting) return;
    setSubmitting(true);
    clearError();
    setPinError('');

    try {
      const res = await verifyPinAndUnlock(pinToCheck);
      if (!res.ok) {
        setPinError(res.error || t('incorrectPin') || 'Incorrect PIN.');
        setPin('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchAccount = () => {
    Alert.alert(
      t('switchAccountSignOut') || 'Switch Account',
      t('switchAccountConfirm') || 'Sign out and login with another mobile number via OTP?',
      [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        { text: t('signOut') || 'Sign Out', style: 'destructive', onPress: () => signOut() },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.waveContainer}>
        <Svg width={SCREEN_WIDTH} height={WAVE_HEIGHT} viewBox={`0 0 ${SCREEN_WIDTH} ${WAVE_HEIGHT}`}>
          <Defs>
            <LinearGradient id="pinLoginWave" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#16A34A" />
              <Stop offset="1" stopColor="#15803D" />
            </LinearGradient>
          </Defs>
          <Path
            d={`M0,0 L${SCREEN_WIDTH},0 L${SCREEN_WIDTH},${WAVE_HEIGHT * 0.65} Q${SCREEN_WIDTH * 0.75},${WAVE_HEIGHT * 0.95} ${SCREEN_WIDTH * 0.5},${WAVE_HEIGHT * 0.78} Q${SCREEN_WIDTH * 0.25},${WAVE_HEIGHT * 0.6} 0,${WAVE_HEIGHT * 0.85} Z`}
            fill="url(#pinLoginWave)"
          />
        </Svg>
        <TouchableOpacity onPress={() => setLangPickerOpen(true)} style={styles.langBtn}>
          <Text style={[styles.langText, { color: '#FFFFFF' }]}>{currentLangLabel}</Text>
        </TouchableOpacity>
        <View style={styles.waveLogoWrap}>
          <View style={styles.waveLogo}>
            <Lock size={30} color="#16A34A" />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: colors.foreground }]}>
          {t('welcomeBack') || 'Welcome Back'}{user?.fullName ? `, ${user.fullName}` : ''}
        </Text>
        {user?.mobileNumber ? (
          <Text style={[styles.mobileSubtitle, { color: colors.mutedFg }]}>
            {maskMobileNumber(user.mobileNumber)}
          </Text>
        ) : null}

        <Card style={styles.card}>
          <PinCodeInput
            label={t('enterPinToLogin') || 'Enter Your 4-Digit PIN'}
            value={pin}
            onChangeText={(val) => {
              setPin(val);
              setPinError('');
              if (val.length === 4) {
                handleUnlock(val);
              }
            }}
            error={pinError}
            autoFocus={false}
            disabled={submitting || biometricBusy}
          />

          <Button
            title={t('unlockWithPin') || 'Login with PIN'}
            onPress={() => handleUnlock()}
            loading={submitting}
            disabled={pin.length !== 4 || biometricBusy}
            fullWidth
            style={{ marginTop: 4 }}
          />

          {biometricReady ? (
            <TouchableOpacity
              onPress={triggerFingerprintPrompt}
              disabled={submitting || biometricBusy}
              activeOpacity={0.75}
              style={[
                styles.fingerprintBtn,
                { borderColor: colors.primary + '50', backgroundColor: colors.primary + '10' },
              ]}
            >
              <FingerprintPattern size={20} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: fontSizes.sm, marginLeft: 8 }}>
                {t('unlockWithFingerprint') || 'Unlock with Fingerprint'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotPin')}
            style={styles.forgotBtn}
            activeOpacity={0.7}
          >
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: fontSizes.sm }}>
              {t('forgotPinWhatsapp') || 'Forgot PIN? Get OTP on WhatsApp'}
            </Text>
          </TouchableOpacity>
        </Card>

        <TouchableOpacity onPress={handleSwitchAccount} style={styles.switchAccountBtn}>
          <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, fontWeight: '600' }}>
            {t('switchAccountOtpLogin') || 'Use Different Number (OTP Login)'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={langPickerOpen} animationType="slide">
        <TouchableOpacity
          style={styles.langModalOverlay}
          activeOpacity={1}
          onPress={() => setLangPickerOpen(false)}
        >
          <View style={[styles.langModalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.langModalTitle, { color: colors.foreground }]}>{t('language')}</Text>
            <View style={styles.langModalGrid}>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  onPress={() => {
                    i18n.changeLanguage(lang.code);
                    setLangPickerOpen(false);
                  }}
                  style={[
                    styles.langModalBtn,
                    {
                      borderColor: i18n.language === lang.code ? colors.primary : colors.border,
                      backgroundColor: i18n.language === lang.code ? colors.primary + '15' : colors.card,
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
          </View>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  waveContainer: { position: 'relative', width: '100%', height: WAVE_HEIGHT },
  langBtn: { position: 'absolute', top: 48, right: 16, padding: 8, zIndex: 10 },
  langText: { fontSize: fontSizes.md, fontWeight: '700' },
  waveLogoWrap: { position: 'absolute', bottom: 8, width: '100%', alignItems: 'center' },
  waveLogo: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  scroll: { flexGrow: 1, padding: 24, paddingTop: 10 },
  title: { fontSize: fontSizes.xl, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  mobileSubtitle: { fontSize: fontSizes.sm, textAlign: 'center', marginBottom: 20, fontWeight: '600' },
  card: { marginBottom: 18 },
  fingerprintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  forgotBtn: { marginTop: 16, alignItems: 'center', paddingVertical: 6 },
  switchAccountBtn: { alignItems: 'center', paddingVertical: 12 },
  langModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  langModalCard: { width: '100%', maxWidth: 380, borderRadius: 16, padding: 20 },
  langModalTitle: { fontSize: fontSizes.md, fontWeight: '700', marginBottom: 14, textAlign: 'center' },
  langModalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  langModalBtn: { width: '30%', flexGrow: 1, paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderRadius: 10 },
});
