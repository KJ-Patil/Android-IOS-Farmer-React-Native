import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { fontSizes } from '../../../shared/utils/typography';
import { PIN_LENGTH } from '../../../shared/services/pinService';

interface PinCodeInputProps {
  label: string;
  value: string;
  onChangeText: (pin: string) => void;
  error?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

export function PinCodeInput({
  label,
  value,
  onChangeText,
  error,
  autoFocus = false,
  disabled = false,
}: PinCodeInputProps) {
  const { colors } = useTheme();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const [showDigits, setShowDigits] = useState(false);

  const digits = value.replace(/[^0-9]/g, '').slice(0, PIN_LENGTH);

  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
        <TouchableOpacity
          onPress={() => setShowDigits((prev) => !prev)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.eyeBtn}
          accessibilityLabel={showDigits ? 'Hide PIN' : 'Show PIN'}
        >
          {showDigits ? (
            <EyeOff size={16} color={colors.mutedFg} />
          ) : (
            <Eye size={16} color={colors.mutedFg} />
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        activeOpacity={1}
        disabled={disabled}
        onPress={() => inputRef.current?.focus()}
        style={styles.boxRow}
      >
        {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
          const char = digits[idx] || '';
          const isActiveBox = focused && idx === Math.min(digits.length, PIN_LENGTH - 1);
          const borderColor = error
            ? colors.destructive
            : isActiveBox || char
            ? colors.primary
            : colors.border;

          return (
            <View
              key={idx}
              style={[
                styles.digitBox,
                {
                  borderColor,
                  backgroundColor: char ? colors.primary + '10' : colors.surfaceNeutral,
                },
              ]}
            >
              {char ? (
                showDigits ? (
                  <Text style={[styles.digitText, { color: colors.foreground }]}>{char}</Text>
                ) : (
                  <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                )
              ) : (
                <Text style={[styles.placeholderDash, { color: colors.mutedFg }]}>—</Text>
              )}
            </View>
          );
        })}

        <TextInput
          ref={inputRef}
          value={digits}
          onChangeText={(txt) => onChangeText(txt.replace(/[^0-9]/g, '').slice(0, PIN_LENGTH))}
          keyboardType="number-pad"
          maxLength={PIN_LENGTH}
          secureTextEntry={!showDigits}
          autoFocus={autoFocus}
          editable={!disabled}
          caretHidden
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.hiddenInput}
        />
      </TouchableOpacity>

      {error ? (
        <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  eyeBtn: {
    padding: 4,
  },
  boxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    position: 'relative',
  },
  digitBox: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontSize: fontSizes.xl,
    fontWeight: '800',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  placeholderDash: {
    fontSize: fontSizes.base,
    opacity: 0.4,
  },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.01,
  },
  errorText: {
    fontSize: fontSizes.xs,
    marginTop: 6,
    fontWeight: '600',
  },
});
