import React, { useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react-native';
import { COLORS, FONTS, TYPOGRAPHY, RADIUS, SPACING, SHADOWS } from '../../theme';

export default function ToastBanner({
  visible,
  message,
  type = 'success', // 'success' | 'error' | 'info'
  onHide,
  duration = 3000,
}) {
  useEffect(() => {
    if (!visible || !onHide) return undefined;
    const timer = setTimeout(onHide, duration);
    return () => clearTimeout(timer);
  }, [visible, duration, onHide]);

  if (!visible || !message) return null;

  const palette = {
    success: {
      bg: COLORS.deepForest,
      border: COLORS.electricLime,
      text: COLORS.textOnDark,
      Icon: CheckCircle2,
      iconColor: COLORS.electricLime,
    },
    error: {
      bg: COLORS.errorBg,
      border: COLORS.error,
      text: COLORS.error,
      Icon: AlertCircle,
      iconColor: COLORS.error,
    },
    info: {
      bg: COLORS.surface,
      border: COLORS.border,
      text: COLORS.deepForest,
      Icon: Info,
      iconColor: COLORS.secondary,
    },
  }[type] || {};

  const { Icon } = palette;

  return (
    <Animated.View
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(180)}
      style={[
        styles.toast,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Icon size={18} color={palette.iconColor} />
      <Text style={[styles.text, { color: palette.text }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  text: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    flex: 1,
  },
});
