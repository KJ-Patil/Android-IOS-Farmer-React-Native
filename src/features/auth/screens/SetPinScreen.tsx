import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { PinCodeInput } from '../components/PinCodeInput';
import { isValidPinFormat } from '../../../shared/services/pinService';
import { fontSizes } from '../../../shared/utils/typography';
import { getUserFriendlyError } from '../../../shared/utils/errorMessages';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const WAVE_HEIGHT = 190;

export function SetPinScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, setUserPin, signOut, isLoading, error, clearError } = useAuthStore();

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [localError, setLocalError] = useState('');

  const handleSavePin = async () => {
    clearError();
    setLocalError('');

    if (!isValidPinFormat(pin)) {
      setLocalError(t('pinMustBeFourDigits') || 'Please enter a 4-digit PIN.');
      return;
    }
    if (pin !== confirmPin) {
      setLocalError(t('pinMismatchError') || 'PIN and Confirm PIN do not match.');
      return;
    }

    try {
      await setUserPin(pin);
    } catch (err: any) {
      setLocalError(getUserFriendlyError(err, t('somethingWentWrong') || 'Could not save PIN.'));
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      t('signOut') || 'Sign Out',
      t('signOutConfirm') || 'Are you sure you want to sign out?',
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
            <LinearGradient id="setPinWave" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#16A34A" />
              <Stop offset="1" stopColor="#15803D" />
            </LinearGradient>
          </Defs>
          <Path
            d={`M0,0 L${SCREEN_WIDTH},0 L${SCREEN_WIDTH},${WAVE_HEIGHT * 0.65} Q${SCREEN_WIDTH * 0.75},${WAVE_HEIGHT * 0.95} ${SCREEN_WIDTH * 0.5},${WAVE_HEIGHT * 0.78} Q${SCREEN_WIDTH * 0.25},${WAVE_HEIGHT * 0.6} 0,${WAVE_HEIGHT * 0.85} Z`}
            fill="url(#setPinWave)"
          />
        </Svg>
        <View style={styles.waveIconWrap}>
          <View style={styles.waveBadge}>
            <ShieldCheck size={34} color="#16A34A" />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: colors.foreground }]}>
          {t('setLoginPinTitle') || 'Set Your 4-Digit Login PIN'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedFg }]}>
          {user?.fullName
            ? `${user.fullName} — ${t('setLoginPinDesc') || 'Create a PIN for quick and secure login next time without OTP.'}`
            : t('setLoginPinDesc') || 'Create a PIN for quick and secure login next time without OTP.'}
        </Text>

        <Card style={styles.card}>
          <PinCodeInput
            label={t('enterFourDigitPin') || 'Enter 4-Digit PIN'}
            value={pin}
            onChangeText={(val) => {
              setPin(val);
              setLocalError('');
            }}
            autoFocus
          />

          <PinCodeInput
            label={t('confirmPinLabel') || 'Confirm 4-Digit PIN'}
            value={confirmPin}
            onChangeText={(val) => {
              setConfirmPin(val);
              setLocalError('');
            }}
          />

          {(localError || error) ? (
            <Text style={[styles.errorText, { color: colors.destructive }]}>
              {localError || error}
            </Text>
          ) : null}

          <Button
            title={t('savePinContinue') || 'Set PIN & Continue'}
            onPress={handleSavePin}
            loading={isLoading}
            disabled={pin.length !== 4 || confirmPin.length !== 4}
            fullWidth
            style={{ marginTop: 8 }}
          />
        </Card>

        <TouchableOpacity onPress={handleSignOut} style={styles.switchAccountBtn}>
          <Text style={{ color: colors.mutedFg, fontSize: fontSizes.sm, fontWeight: '600' }}>
            {t('switchAccountSignOut') || 'Switch Account (Sign Out)'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  waveContainer: { position: 'relative', width: '100%', height: WAVE_HEIGHT },
  waveIconWrap: {
    position: 'absolute',
    bottom: 8,
    width: '100%',
    alignItems: 'center',
  },
  waveBadge: {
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
  title: { fontSize: fontSizes.xl, fontWeight: '800', textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: fontSizes.sm, textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  card: { marginBottom: 18 },
  errorText: { fontSize: fontSizes.sm, textAlign: 'center', marginBottom: 10, fontWeight: '600' },
  switchAccountBtn: { alignItems: 'center', paddingVertical: 12 },
});
