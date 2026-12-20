import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, RADIUS, SPACING } from '../../theme';

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon = null,
  style,
}) {
  const isDisabled = disabled || loading;

  const variantStyles = {
    primary: {
      container: styles.primaryContainer,
      text: styles.primaryText,
      spinner: COLORS.textOnPrimary,
    },
    secondary: {
      container: styles.secondaryContainer,
      text: styles.secondaryText,
      spinner: COLORS.textOnPrimary,
    },
    outline: {
      container: styles.outlineContainer,
      text: styles.outlineText,
      spinner: COLORS.primary,
    },
    danger: {
      container: styles.dangerContainer,
      text: styles.dangerText,
      spinner: COLORS.textOnPrimary,
    },
  };

  const current = variantStyles[variant] || variantStyles.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.base,
        current.container,
        isDisabled && styles.disabled,
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={current.spinner} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <MaterialCommunityIcons
              name={icon}
              size={18}
              color={current.text.color}
              style={styles.icon}
            />
          ) : null}
          <Text style={[styles.textBase, current.text]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: SPACING.sm,
  },
  textBase: {
    ...TYPOGRAPHY.button,
  },
  primaryContainer: {
    backgroundColor: COLORS.primary,
  },
  primaryText: {
    color: COLORS.textOnPrimary,
  },
  secondaryContainer: {
    backgroundColor: COLORS.secondary,
  },
  secondaryText: {
    color: COLORS.textOnPrimary,
  },
  outlineContainer: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  outlineText: {
    color: COLORS.primary,
  },
  dangerContainer: {
    backgroundColor: COLORS.error,
  },
  dangerText: {
    color: COLORS.textOnPrimary,
  },
  disabled: {
    opacity: 0.6,
  },
});
