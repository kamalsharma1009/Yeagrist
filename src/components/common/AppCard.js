import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../../theme';

export default function AppCard({
  children,
  variant = 'light', // 'light' | 'dark' | 'ivory'
  style,
}) {
  const variantStyle =
    variant === 'dark'
      ? styles.darkCard
      : variant === 'ivory'
      ? styles.ivoryCard
      : styles.lightCard;

  return <View style={[styles.base, variantStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  lightCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  ivoryCard: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  darkCard: {
    backgroundColor: COLORS.darkSurface,
    borderWidth: 1,
    borderColor: 'rgba(200, 243, 106, 0.16)',
    ...SHADOWS.elevated,
  },
});
