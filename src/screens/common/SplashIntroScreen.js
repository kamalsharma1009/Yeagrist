import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import UrbanFlowLogo from '../../components/common/UrbanFlowLogo';
import { COLORS, FONTS, TYPOGRAPHY, SPACING } from '../../theme';

export default function SplashIntroScreen() {
  const logoScale = useSharedValue(0.84);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 450 });
    logoScale.value = withDelay(
      60,
      withSpring(1, { damping: 14, stiffness: 140 })
    );
  }, [logoOpacity, logoScale]);

  const logoAnimStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.centerBlock, logoAnimStyle]}>
        <UrbanFlowLogo size={88} variant="dark" />
        <View style={styles.wordmarkRow}>
          <Text style={styles.wordmark}>URBAN</Text>
          <Text style={styles.wordmarkAccent}>FLOW</Text>
        </View>
        <Animated.Text
          entering={FadeIn.delay(250).duration(400)}
          style={styles.subtitle}
        >
          Smart Street Light Management System
        </Animated.Text>
      </Animated.View>

      <Animated.View
        entering={FadeIn.delay(350).duration(400)}
        style={styles.footer}
      >
        <View style={styles.pill}>
          <Text style={styles.orgText}>Ichalkaranji Mahanagarpalika</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.deepForest,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  centerBlock: {
    alignItems: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  wordmark: {
    fontFamily: FONTS.headingExtraBold,
    fontSize: 30,
    letterSpacing: 2.2,
    color: COLORS.textOnDark,
  },
  wordmarkAccent: {
    fontFamily: FONTS.headingExtraBold,
    fontSize: 30,
    letterSpacing: 2.2,
    color: COLORS.electricLime,
  },
  subtitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnDarkMuted,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    alignItems: 'center',
  },
  pill: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xs + 3,
    borderRadius: 999,
    backgroundColor: COLORS.darkSurface,
    borderWidth: 1,
    borderColor: 'rgba(200, 243, 106, 0.28)',
  },
  orgText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.electricLime,
  },
});
