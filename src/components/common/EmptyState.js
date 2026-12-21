import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Rect, Line } from 'react-native-svg';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

function Illustration({ type }) {
  if (type === 'success-complaint' || type === 'success-repair') {
    return (
      <Svg width="96" height="96" viewBox="0 0 96 96" fill="none">
        <Circle cx="48" cy="48" r="42" fill={COLORS.successBg} />
        <Circle cx="48" cy="48" r="30" fill={COLORS.electricLime} />
        <Path
          d="M35 48.5L43.5 57L61 39.5"
          stroke={COLORS.deepForest}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (type === 'no-notifications') {
    return (
      <Svg width="96" height="96" viewBox="0 0 96 96" fill="none">
        <Circle cx="48" cy="48" r="42" fill={COLORS.surfaceAlt} />
        <Path
          d="M48 25C38.6 25 31 32.6 31 42V53L26 60H70L65 53V42C65 32.6 57.4 25 48 25Z"
          stroke={COLORS.deepForest}
          strokeWidth="3"
          strokeLinejoin="round"
          fill={COLORS.surface}
        />
        <Path
          d="M42 63C42 66.3 44.7 69 48 69C51.3 69 54 66.3 54 63"
          stroke={COLORS.deepForest}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Circle cx="66" cy="31" r="7" fill={COLORS.electricLime} />
      </Svg>
    );
  }

  if (type === 'no-search') {
    return (
      <Svg width="96" height="96" viewBox="0 0 96 96" fill="none">
        <Circle cx="48" cy="48" r="42" fill={COLORS.surfaceAlt} />
        <Circle
          cx="44"
          cy="44"
          r="17"
          fill={COLORS.surface}
          stroke={COLORS.deepForest}
          strokeWidth="3"
        />
        <Line
          x1="56.5"
          y1="56.5"
          x2="69"
          y2="69"
          stroke={COLORS.deepForest}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <Circle cx="44" cy="44" r="6" fill={COLORS.electricLime} />
      </Svg>
    );
  }

  // Default: no-complaints / no-tasks
  return (
    <Svg width="96" height="96" viewBox="0 0 96 96" fill="none">
      <Circle cx="48" cy="48" r="42" fill={COLORS.surfaceAlt} />
      <Rect
        x="28"
        y="24"
        width="40"
        height="48"
        rx="8"
        fill={COLORS.surface}
        stroke={COLORS.deepForest}
        strokeWidth="2.8"
      />
      <Line
        x1="37"
        y1="38"
        x2="59"
        y2="38"
        stroke={COLORS.border}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Line
        x1="37"
        y1="48"
        x2="54"
        y2="48"
        stroke={COLORS.border}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Circle cx="64" cy="64" r="11" fill={COLORS.electricLime} />
      <Path
        d="M59.5 64L62.5 67L68.5 61"
        stroke={COLORS.deepForest}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function EmptyState({
  type = 'no-complaints',
  title,
  subtitle,
  action = null,
}) {
  return (
    <View style={styles.container}>
      <Illustration type={type} />
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {action ? <View style={styles.actionWrap}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xxl,
    alignItems: 'center',
  },
  title: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
    lineHeight: 20,
  },
  actionWrap: {
    marginTop: SPACING.lg,
    width: '100%',
  },
});
