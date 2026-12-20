import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, RADIUS, SHADOWS, SPACING } from '../../theme';

export default function StatCard({
  label,
  value,
  icon,
  accentColor = COLORS.primary,
  style,
}) {
  return (
    <View style={[styles.card, { borderLeftColor: accentColor }, style]}>
      <View style={styles.headerRow}>
        <Text style={styles.value}>{value}</Text>
        {icon ? (
          <View style={[styles.iconWrap, { backgroundColor: `${accentColor}15` }]}>
            <MaterialCommunityIcons name={icon} size={18} color={accentColor} />
          </View>
        ) : null}
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3.5,
    padding: SPACING.md,
    ...SHADOWS.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  value: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});
