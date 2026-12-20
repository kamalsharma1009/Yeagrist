import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING } from '../../theme';

/**
 * Reusable municipal branding header component for Ichalkaranji Municipal Corporation.
 * Supports "full" (auth screens) and "compact" (dashboard app bar) variants.
 */
export default function MunicipalBranding({
  variant = 'full',
  subtitle = 'Smart Street Light Management System',
  dark = false,
}) {
  if (variant === 'compact') {
    return (
      <View style={styles.compactContainer}>
        <View style={[styles.compactCrest, dark && styles.crestOnDark]}>
          <MaterialCommunityIcons
            name="lightbulb-on-outline"
            size={20}
            color={COLORS.accent}
          />
        </View>
        <View style={styles.compactTextGroup}>
          <Text
            style={[styles.compactTitle, dark && styles.textOnDark]}
            numberOfLines={1}
          >
            Ichalkaranji Municipal Corp.
          </Text>
          <Text
            style={[styles.compactSubtitle, dark && styles.subtextOnDark]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.fullContainer}>
      <View style={styles.crestOuter}>
        <View style={styles.crestInner}>
          <MaterialCommunityIcons
            name="city-variant-outline"
            size={26}
            color={COLORS.accent}
          />
          <View style={styles.lampBadge}>
            <MaterialCommunityIcons
              name="lightbulb-on"
              size={14}
              color={COLORS.primary}
            />
          </View>
        </View>
      </View>
      <Text style={styles.authorityName}>Ichalkaranji Municipal Corporation</Text>
      <Text style={styles.marathiSubtitle}>इचलकरंजी महानगरपालिका</Text>
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <View style={styles.dividerDot} />
        <View style={styles.dividerLine} />
      </View>
      <Text style={styles.appName}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fullContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  crestOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  crestInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    borderColor: 'rgba(197, 161, 91, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lampBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
  authorityName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    textAlign: 'center',
  },
  marathiSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    letterSpacing: 0.4,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 140,
    marginVertical: SPACING.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.accent,
    opacity: 0.6,
  },
  dividerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
    marginHorizontal: SPACING.sm,
  },
  appName: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.secondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  compactCrest: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  crestOnDark: {
    backgroundColor: COLORS.primaryLight,
  },
  compactTextGroup: {
    flex: 1,
  },
  compactTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
  },
  compactSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  textOnDark: {
    color: COLORS.textOnPrimary,
  },
  subtextOnDark: {
    color: 'rgba(255, 255, 255, 0.78)',
  },
});
