import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import AppIcon from './AppIcon';
import { COLORS, TYPOGRAPHY, RADIUS, SPACING } from '../../theme';

export default function AppInput({
  label,
  value,
  onChangeText,
  onBlur,
  placeholder,
  error,
  secureTextEntry = false,
  leftIcon,
  keyboardType = 'default',
  autoCapitalize = 'none',
  multiline = false,
  numberOfLines = 1,
  editable = true,
  required = false,
  dark = false,
  style,
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secureTextEntry);

  const iconColor = focused
    ? dark
      ? COLORS.electricLime
      : COLORS.deepForest
    : dark
    ? COLORS.textOnDarkMuted
    : COLORS.textSecondary;

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <Text style={[styles.label, dark && styles.labelDark]}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputContainer,
          dark && styles.inputContainerDark,
          focused && (dark ? styles.inputFocusedDark : styles.inputFocused),
          error && styles.inputError,
          !editable && styles.inputDisabled,
          multiline && styles.multilineContainer,
        ]}
      >
        {leftIcon ? (
          <AppIcon
            icon={leftIcon}
            size={19}
            color={iconColor}
            style={[styles.leftIcon, multiline && styles.multilineIcon]}
          />
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          onBlur={(e) => {
            setFocused(false);
            if (onBlur) onBlur(e);
          }}
          onFocus={() => setFocused(true)}
          placeholder={placeholder}
          placeholderTextColor={
            dark ? COLORS.textOnDarkMuted : COLORS.textMuted
          }
          secureTextEntry={secureTextEntry ? hidden : false}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          style={[
            styles.input,
            dark && styles.inputDark,
            multiline && styles.multilineInput,
          ]}
        />

        {secureTextEntry ? (
          <TouchableOpacity
            onPress={() => setHidden((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            {hidden ? (
              <Eye
                size={19}
                color={dark ? COLORS.textOnDarkMuted : COLORS.textSecondary}
              />
            ) : (
              <EyeOff
                size={19}
                color={dark ? COLORS.textOnDarkMuted : COLORS.textSecondary}
              />
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  labelDark: {
    color: COLORS.textOnDark,
  },
  required: {
    color: COLORS.error,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 50,
  },
  inputContainerDark: {
    backgroundColor: COLORS.darkSurface,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm,
  },
  inputFocused: {
    borderColor: COLORS.deepForest,
    borderWidth: 1.5,
  },
  inputFocusedDark: {
    borderColor: COLORS.electricLime,
    borderWidth: 1.5,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  inputDisabled: {
    backgroundColor: COLORS.surfaceAlt,
    opacity: 0.75,
  },
  leftIcon: {
    marginRight: SPACING.sm + 2,
  },
  multilineIcon: {
    marginTop: 5,
  },
  input: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    paddingVertical: SPACING.sm,
  },
  inputDark: {
    color: COLORS.textOnDark,
  },
  multilineInput: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  eyeButton: {
    paddingLeft: SPACING.sm,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    marginTop: SPACING.xs,
  },
});
