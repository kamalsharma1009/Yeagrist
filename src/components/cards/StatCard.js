import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import AppIcon from '../common/AppIcon';
import { COLORS, FONTS, TYPOGRAPHY, RADIUS, SHADOWS, SPACING } from '../../theme';

export default function StatCard({
  label,
  value,
  icon,
  accentColor = COLORS.electricLime,
  variant = 'light', // 'light' | 'dark'
  style,
}) {
  const isDark = variant === 'dark';

  return (
    <View
      style={[
        styles.card,
        isDark ? styles.cardDark : styles.cardLight,
        style,
      ]}
    >
      <View style={styles.headerRow}>
        {icon ? (
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: isDark
                  ? 'rgba(200, 243, 106, 0.14)'
                  : `${accentColor}1E`,
              },
            ]}
          >
            <AppIcon
              icon={icon}
              size={17}
              color={isDark ? COLORS.electricLime : accentColor}
            />
          </View>
        ) : (
          <View />
        )}
        <View style={[styles.dot, { backgroundColor: accentColor }]} />
      </View>

      <Text style={[styles.value, isDark && styles.valueDark]}>{value}</Text>
      <Text
        style={[styles.label, isDark && styles.labelDark]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md + 2,
    borderWidth: 1,
  },
  cardLight: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  cardDark: {
    backgroundColor: COLORS.darkSurface,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  value: {
    ...TYPOGRAPHY.h1,
    fontFamily: FONTS.headingExtraBold,
    color: COLORS.deepForest,
  },
  valueDark: {
    color: COLORS.textOnDark,
  },
  label: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  labelDark: {
    color: COLORS.textOnDarkMuted,
  },
});
