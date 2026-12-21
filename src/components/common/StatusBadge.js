import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, TYPOGRAPHY, RADIUS, SPACING } from '../../theme';

export default function StatusBadge({ status }) {
  const palette = COLORS.status[status] || {
    text: COLORS.textSecondary,
    bg: COLORS.surfaceAlt,
    border: COLORS.border,
    solid: COLORS.textSecondary,
  };

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
      accessibilityLabel={`Status: ${status}`}
    >
      <View style={[styles.dot, { backgroundColor: palette.solid }]} />
      <Text style={[styles.text, { color: palette.text }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  text: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
  },
});
