import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { COLORS, RADIUS, SPACING } from '../../theme';

function SkeletonBox({ height = 16, width = '100%', radius = RADIUS.sm, style }) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 650 }),
        withTiming(0.45, { duration: 650 })
      ),
      -1,
      false
    );
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: COLORS.surfaceAlt,
        },
        animStyle,
        style,
      ]}
    />
  );
}

export default function LoadingSkeleton({ count = 3 }) {
  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.card}>
          <View style={styles.row}>
            <SkeletonBox width="42%" height={14} />
            <SkeletonBox width={76} height={22} radius={RADIUS.pill} />
          </View>
          <SkeletonBox width="70%" height={18} style={styles.mtSm} />
          <View style={[styles.row, styles.mtMd]}>
            <SkeletonBox width="35%" height={12} />
            <SkeletonBox width="40%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mtSm: {
    marginTop: SPACING.sm,
  },
  mtMd: {
    marginTop: SPACING.md,
  },
});
