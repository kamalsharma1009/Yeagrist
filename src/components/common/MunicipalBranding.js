import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import UrbanFlowLogo from './UrbanFlowLogo';
import { COLORS, FONTS, TYPOGRAPHY, SPACING } from '../../theme';

/**
 * Reusable URBANFLOW + Ichalkaranji Mahanagarpalika branding component.
 * Supports "full" (auth/hero) and "compact" (header bar) variants.
 */
export default function MunicipalBranding({
  variant = 'full',
  subtitle = 'Smart Street Light Management System',
  dark = false,
}) {
  if (variant === 'compact') {
    return (
      <View style={styles.compactContainer}>
        <UrbanFlowLogo size={38} variant={dark ? 'dark' : 'light'} />
        <View style={styles.compactTextGroup}>
          <View style={styles.brandRow}>
            <Text
              style={[styles.brandMark, dark && styles.brandMarkOnDark]}
              numberOfLines={1}
            >
              URBANFLOW
            </Text>
            <View style={styles.dotSeparator} />
            <Text
              style={[styles.compactOrg, dark && styles.subtextOnDark]}
              numberOfLines={1}
            >
              Ichalkaranji
            </Text>
          </View>
          <Text
            style={[styles.compactSubtitle, dark && styles.titleOnDark]}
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
      <UrbanFlowLogo size={74} variant={dark ? 'dark' : 'light'} />
      <View style={styles.wordmarkRow}>
        <Text style={[styles.wordmark, dark && styles.textOnDark]}>
          URBAN
        </Text>
        <Text style={styles.wordmarkAccent}>FLOW</Text>
      </View>
      <Text style={[styles.appName, dark && styles.textOnDark]}>
        {subtitle}
      </Text>
      <View style={styles.orgPill}>
        <Text style={[styles.orgText, dark && styles.orgTextOnDark]}>
          Ichalkaranji Mahanagarpalika
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fullContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  wordmark: {
    fontFamily: FONTS.headingExtraBold,
    fontSize: 26,
    letterSpacing: 1.8,
    color: COLORS.deepForest,
  },
  wordmarkAccent: {
    fontFamily: FONTS.headingExtraBold,
    fontSize: 26,
    letterSpacing: 1.8,
    color: COLORS.electricLime,
  },
  appName: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginTop: 4,
    textAlign: 'center',
  },
  orgPill: {
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(200, 243, 106, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(200, 243, 106, 0.35)',
  },
  orgText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  orgTextOnDark: {
    color: COLORS.electricLime,
  },
  textOnDark: {
    color: COLORS.textOnDark,
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  compactTextGroup: {
    flex: 1,
    marginLeft: SPACING.sm + 2,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandMark: {
    fontFamily: FONTS.headingExtraBold,
    fontSize: 11,
    letterSpacing: 1.1,
    color: COLORS.deepForest,
  },
  brandMarkOnDark: {
    color: COLORS.electricLime,
  },
  dotSeparator: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.textSecondary,
    marginHorizontal: 6,
  },
  compactOrg: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  compactSubtitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 15,
    color: COLORS.deepForest,
  },
  titleOnDark: {
    color: COLORS.textOnDark,
  },
  subtextOnDark: {
    color: COLORS.textOnDarkMuted,
  },
});
