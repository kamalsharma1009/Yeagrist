import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Check } from 'lucide-react-native';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

/**
 * Step-based horizontal progress indicator for multi-stage workflows
 * (e.g. Complaint Registration sections & Wireman Repair steps).
 */
export function StepProgressBar({ steps = [], currentStep = 0 }) {
  return (
    <View style={styles.stepWrapper}>
      {steps.map((label, index) => {
        const isDone = index < currentStep;
        const isCurrent = index === currentStep;
        const isLast = index === steps.length - 1;

        return (
          <React.Fragment key={label}>
            <View style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  isDone && styles.stepCircleDone,
                  isCurrent && styles.stepCircleCurrent,
                ]}
              >
                {isDone ? (
                  <Check size={12} color={COLORS.deepForest} strokeWidth={3} />
                ) : (
                  <Text
                    style={[
                      styles.stepNum,
                      (isDone || isCurrent) && styles.stepNumActive,
                    ]}
                  >
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  isCurrent && styles.stepLabelActive,
                  isDone && styles.stepLabelDone,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>
            {!isLast ? (
              <View
                style={[
                  styles.connector,
                  isDone && styles.connectorDone,
                ]}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

/**
 * Smooth animated horizontal bar for analytics, workload, and upload progress.
 */
export function AnimatedProgressBar({
  progress = 0, // 0 to 1
  color = COLORS.electricLime,
  trackColor = COLORS.surfaceAlt,
  height = 8,
  style,
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const widthPct = useSharedValue(0);

  useEffect(() => {
    widthPct.value = withTiming(clamped * 100, { duration: 450 });
  }, [clamped, widthPct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  return (
    <View
      style={[
        styles.barTrack,
        { height, backgroundColor: trackColor, borderRadius: height / 2 },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.barFill,
          { backgroundColor: color, borderRadius: height / 2 },
          fillStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stepWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  stepItem: {
    alignItems: 'center',
    width: 60,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleCurrent: {
    borderColor: COLORS.deepForest,
    backgroundColor: COLORS.deepForest,
  },
  stepCircleDone: {
    borderColor: COLORS.electricLime,
    backgroundColor: COLORS.electricLime,
  },
  stepNum: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  stepNumActive: {
    color: COLORS.textOnDark,
  },
  stepLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  stepLabelActive: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  stepLabelDone: {
    color: COLORS.secondary,
  },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.border,
    marginTop: 11,
    marginHorizontal: -4,
  },
  connectorDone: {
    backgroundColor: COLORS.secondary,
  },
  barTrack: {
    width: '100%',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
  },
});
