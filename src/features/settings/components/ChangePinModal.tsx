import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { X, KeyRound } from 'lucide-react-native';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuthStore } from '../../../shared/hooks/useAuthStore';
import { Button } from '../../../components/ui/Button';
import { PinCodeInput } from '../../auth/components/PinCodeInput';
import { isValidPinFormat } from '../../../shared/services/pinService';
import { fontSizes } from '../../../shared/utils/typography';

interface ChangePinModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ChangePinModal({ visible, onClose }: ChangePinModalProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { changeUserPin, lockPinSession } = useAuthStore();

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const resetAndClose = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = async () => {
    setErrorMsg('');
    if (!isValidPinFormat(currentPin) || !isValidPinFormat(newPin)) {
      setErrorMsg(t('pinMustBeFourDigits') || 'Please enter valid 4-digit PINs.');
      return;
    }
    if (newPin !== confirmPin) {
      setErrorMsg(t('pinMismatchError') || 'New PIN and Confirm PIN do not match.');
      return;
    }

    setBusy(true);
    try {
      const res = await changeUserPin(currentPin, newPin);
      if (!res.ok) {
        setErrorMsg(res.error || t('incorrectPin') || 'Current PIN is incorrect.');
        return;
      }
      resetAndClose();
      Alert.alert(
        t('success') || 'Success',
        t('pinChangedSuccess') || 'Your login PIN has been updated.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleForgotFromSettings = () => {
    resetAndClose();
    lockPinSession();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={resetAndClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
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
          <View style={{ width: 32 }} />
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            {t('changeLoginPin') || 'Change Login PIN'}
          </Text>
          <TouchableOpacity onPress={resetAndClose} style={{ padding: 6 }}>
            <X size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom + 24, 36) }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.infoRow, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '25' }]}>
            <KeyRound size={18} color={colors.primary} />
            <Text style={{ color: colors.foreground, fontSize: fontSizes.xs, marginLeft: 8, flex: 1 }}>
              {t('changePinDesc') || 'Enter your current 4-digit PIN, then choose and confirm a new PIN.'}
            </Text>
          </View>

          <PinCodeInput
            label={t('currentPinLabel') || 'Current 4-Digit PIN'}
            value={currentPin}
            onChangeText={(v) => {
              setCurrentPin(v);
              setErrorMsg('');
            }}
            autoFocus
          />

          <PinCodeInput
            label={t('newPinLabel') || 'New 4-Digit PIN'}
            value={newPin}
            onChangeText={(v) => {
              setNewPin(v);
              setErrorMsg('');
            }}
          />

          <PinCodeInput
            label={t('confirmNewPinLabel') || 'Confirm New PIN'}
            value={confirmPin}
            onChangeText={(v) => {
              setConfirmPin(v);
              setErrorMsg('');
            }}
          />

          {errorMsg ? (
            <Text style={[styles.errorText, { color: colors.destructive }]}>{errorMsg}</Text>
          ) : null}

          <Button
            title={t('saveNewPin') || 'Save New PIN'}
            onPress={handleSubmit}
            loading={busy}
            disabled={currentPin.length !== 4 || newPin.length !== 4 || confirmPin.length !== 4}
            fullWidth
            style={{ marginTop: 8 }}
          />

          <TouchableOpacity onPress={handleForgotFromSettings} style={styles.forgotLink}>
            <Text style={{ color: colors.primary, fontSize: fontSizes.xs, fontWeight: '700' }}>
              {t('forgotPinResetLock') || 'Forgot Current PIN? Lock app & reset via WhatsApp OTP'}
            </Text>
          </TouchableOpacity>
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
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: fontSizes.lg, fontWeight: '800' },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 18,
  },
  errorText: { fontSize: fontSizes.sm, textAlign: 'center', marginBottom: 10, fontWeight: '600' },
  forgotLink: { alignItems: 'center', marginTop: 18, paddingVertical: 6 },
});
