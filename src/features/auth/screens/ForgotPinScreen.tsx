import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ArrowLeft, MessageCircle } from 'lucide-react-native';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { PinCodeInput } from '../components/PinCodeInput';
import { isValidPinFormat } from '../../../shared/services/pinService';
import { maskMobileNumber, whatsappOtpService } from '../../../shared/services/whatsappOtpService';
import { fontSizes } from '../../../shared/utils/typography';
import { getUserFriendlyError } from '../../../shared/utils/errorMessages';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const WAVE_HEIGHT = 180;

type ForgotPinStep = 'request' | 'verify' | 'reset';

export function ForgotPinScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, resetPinAfterOtp } = useAuthStore();

  const initialMobile = (user?.mobileNumber || '').replace(/\D/g, '').slice(-10);
  const [mobile, setMobile] = useState(initialMobile);
  const [step, setStep] = useState<ForgotPinStep>('request');
  const [verificationId, setVerificationId] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [otp, setOtp] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleSendWhatsAppOtp = async () => {
    if (resendCooldown > 0) return;
    setErrorMsg('');
    if (!/^\d{10}$/.test(mobile)) {
      setErrorMsg(t('enterValidMobile') || 'Enter a valid 10-digit mobile number.');
      return;
    }

    setBusy(true);
    try {
      const res = await whatsappOtpService.sendForgotPinOtp(mobile);
      setVerificationId(res.verificationId);
      setPreviewOtp(res.previewOtp || null);
      setOtp('');
      setResendCooldown(30);
      setStep('verify');
    } catch (err: any) {
      setErrorMsg(getUserFriendlyError(err, 'Could not send WhatsApp OTP.'));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await whatsappOtpService.verifyForgotPinOtp(verificationId, otp, mobile);
      if (!res.verified) {
        setErrorMsg(res.error || 'Incorrect WhatsApp OTP.');
        return;
      }
      setStep('reset');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPin = async () => {
    setErrorMsg('');
    if (!isValidPinFormat(newPin)) {
      setErrorMsg(t('pinMustBeFourDigits') || 'Please enter a 4-digit PIN.');
      return;
    }
    if (newPin !== confirmPin) {
      setErrorMsg(t('pinMismatchError') || 'PIN and Confirm PIN do not match.');
      return;
    }

    setBusy(true);
    try {
      await resetPinAfterOtp(newPin);
    } catch (err: any) {
      setErrorMsg(getUserFriendlyError(err, 'Could not update PIN.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.waveContainer}>
        <Svg width={SCREEN_WIDTH} height={WAVE_HEIGHT} viewBox={`0 0 ${SCREEN_WIDTH} ${WAVE_HEIGHT}`}>
          <Defs>
            <LinearGradient id="forgotPinWave" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#16A34A" />
              <Stop offset="1" stopColor="#15803D" />
            </LinearGradient>
          </Defs>
          <Path
            d={`M0,0 L${SCREEN_WIDTH},0 L${SCREEN_WIDTH},${WAVE_HEIGHT * 0.65} Q${SCREEN_WIDTH * 0.75},${WAVE_HEIGHT * 0.95} ${SCREEN_WIDTH * 0.5},${WAVE_HEIGHT * 0.78} Q${SCREEN_WIDTH * 0.25},${WAVE_HEIGHT * 0.6} 0,${WAVE_HEIGHT * 0.85} Z`}
            fill="url(#forgotPinWave)"
          />
        </Svg>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backIconBtn}>
          <ArrowLeft size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.waveIconWrap}>
          <View style={styles.waveBadge}>
            <MessageCircle size={30} color="#16A34A" />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: colors.foreground }]}>
          {step === 'reset'
            ? t('resetPinTitle') || 'Set New Login PIN'
            : t('forgotPinTitle') || 'Reset PIN via WhatsApp OTP'}
        </Text>

        <Card style={styles.card}>
          {step === 'request' && (
            <>
              <View style={[styles.whatsappBanner, { backgroundColor: '#16A34A12', borderColor: '#16A34A30' }]}>
                <MessageCircle size={18} color="#16A34A" />
                <Text style={{ color: colors.foreground, fontSize: fontSizes.xs, marginLeft: 8, flex: 1, lineHeight: 18 }}>
                  {t('whatsappOtpDesc') ||
                    'We will send a 6-digit verification OTP to your registered WhatsApp number to reset your PIN.'}
                </Text>
              </View>

              {initialMobile ? (
                <View style={[styles.mobileBox, { backgroundColor: colors.surfaceNeutral, borderColor: colors.border }]}>
                  <Text style={{ color: colors.mutedFg, fontSize: fontSizes.xs }}>
                    {t('registeredMobile') || 'Registered WhatsApp Mobile'}
                  </Text>
                  <Text style={{ color: colors.foreground, fontSize: fontSizes.base, fontWeight: '700', marginTop: 2 }}>
                    {maskMobileNumber(initialMobile)}
                  </Text>
                </View>
              ) : (
                <Input
                  label={t('mobileNumber')}
                  placeholder={t('enterMobile')}
                  value={mobile}
                  onChangeText={(txt) => setMobile(txt.replace(/[^0-9]/g, '').slice(0, 10))}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              )}

              <Button
                title={t('getOtpOnWhatsapp') || 'Get OTP on WhatsApp'}
                onPress={handleSendWhatsAppOtp}
                loading={busy}
                disabled={mobile.length !== 10}
                fullWidth
              />
            </>
          )}

          {step === 'verify' && (
            <>
              <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, marginBottom: 12 }}>
                {t('whatsappOtpSentTo') || 'WhatsApp OTP sent to'} {maskMobileNumber(mobile)}
              </Text>

              {previewOtp ? (
                <View style={[styles.previewBanner, { backgroundColor: '#F59E0B18', borderColor: '#F59E0B45' }]}>
                  <Text style={{ color: '#92400E', fontSize: fontSizes.xs, fontWeight: '700' }}>
                    {t('whatsappPreviewOtpTitle') || 'Test Mode OTP (Connect WhatsApp API for live SMS/WA)'}: {previewOtp}
                  </Text>
                </View>
              ) : null}

              <Input
                label={t('enterOtp')}
                placeholder="000000"
                value={otp}
                onChangeText={(txt) => {
                  setOtp(txt.replace(/[^0-9]/g, '').slice(0, 6));
                  setErrorMsg('');
                }}
                keyboardType="number-pad"
                maxLength={6}
              />

              <Button
                title={t('verifyWhatsappOtp') || 'Verify WhatsApp OTP'}
                onPress={handleVerifyOtp}
                loading={busy}
                disabled={otp.length !== 6}
                fullWidth
              />

              <TouchableOpacity onPress={handleSendWhatsAppOtp} disabled={busy || resendCooldown > 0} style={styles.resendBtn}>
                <Text style={{ color: resendCooldown > 0 ? colors.mutedFg : colors.primary, fontWeight: '700', fontSize: fontSizes.xs }}>
                  {resendCooldown > 0
                    ? `Resend OTP in ${resendCooldown}s`
                    : (t('resendWhatsappOtp') || 'Resend OTP on WhatsApp')}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {step === 'reset' && (
            <>
              <PinCodeInput
                label={t('newPinLabel') || 'New 4-Digit PIN'}
                value={newPin}
                onChangeText={(val) => {
                  setNewPin(val);
                  setErrorMsg('');
                }}
                autoFocus
              />

              <PinCodeInput
                label={t('confirmNewPinLabel') || 'Confirm New PIN'}
                value={confirmPin}
                onChangeText={(val) => {
                  setConfirmPin(val);
                  setErrorMsg('');
                }}
              />

              <Button
                title={t('saveNewPin') || 'Save New PIN'}
                onPress={handleResetPin}
                loading={busy}
                disabled={newPin.length !== 4 || confirmPin.length !== 4}
                fullWidth
              />
            </>
          )}

          {errorMsg ? (
            <Text style={[styles.errorText, { color: colors.destructive }]}>{errorMsg}</Text>
          ) : null}
        </Card>

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backToPinBtn}>
          <Text style={{ color: colors.primary, fontWeight: '600', fontSize: fontSizes.sm }}>
            {t('backToPinLogin') || 'Back to PIN Login'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  waveContainer: { position: 'relative', width: '100%', height: WAVE_HEIGHT },
  backIconBtn: { position: 'absolute', top: 46, left: 16, padding: 8, zIndex: 10 },
  waveIconWrap: { position: 'absolute', bottom: 8, width: '100%', alignItems: 'center' },
  waveBadge: {
    width: 66,
    height: 66,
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
  title: { fontSize: fontSizes.xl, fontWeight: '800', textAlign: 'center', marginBottom: 18 },
  card: { marginBottom: 18 },
  whatsappBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  mobileBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
  },
  previewBanner: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  resendBtn: { alignItems: 'center', marginTop: 14, paddingVertical: 4 },
  errorText: { fontSize: fontSizes.sm, textAlign: 'center', marginTop: 12, fontWeight: '600' },
  backToPinBtn: { alignItems: 'center', paddingVertical: 10 },
});
