import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import AppIcon from './AppIcon';
import { COLORS, TYPOGRAPHY, RADIUS, SPACING } from '../../theme';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function AppButton({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'lime' | 'secondary' | 'outline' | 'danger' | 'ghost'
  loading = false,
  disabled = false,
  icon = null,
  size = 'md', // 'sm' | 'md' | 'lg'
  style,
}) {
  const isDisabled = disabled || loading;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const variantStyles = {
    primary: {
      container: styles.primaryContainer,
      text: styles.primaryText,
      spinner: COLORS.textOnDark,
    },
    lime: {
      container: styles.limeContainer,
      text: styles.limeText,
      spinner: COLORS.deepForest,
    },
    secondary: {
      container: styles.secondaryContainer,
      text: styles.secondaryText,
      spinner: COLORS.textOnDark,
    },
    outline: {
      container: styles.outlineContainer,
      text: styles.outlineText,
      spinner: COLORS.deepForest,
    },
    danger: {
      container: styles.dangerContainer,
      text: styles.dangerText,
      spinner: COLORS.textOnDark,
    },
    ghost: {
      container: styles.ghostContainer,
      text: styles.ghostText,
      spinner: COLORS.deepForest,
    },
  };

  const sizeStyles = {
    sm: styles.sizeSm,
    md: styles.sizeMd,
    lg: styles.sizeLg,
  };

  const current = variantStyles[variant] || variantStyles.primary;

  return (
    <AnimatedTouchable
      activeOpacity={0.9}
      onPress={onPress}
      onPressIn={() => {
        if (!isDisabled) {
          scale.value = withSpring(0.97, { damping: 18, stiffness: 320 });
        }
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 18, stiffness: 320 });
      }}
      disabled={isDisabled}
      style={[
        styles.base,
        sizeStyles[size] || styles.sizeMd,
        current.container,
        isDisabled && styles.disabled,
        animatedStyle,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={current.spinner} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <AppIcon
              icon={icon}
              size={size === 'sm' ? 16 : 18}
              color={current.text.color}
              style={styles.icon}
            />
          ) : null}
          <Text
            style={[
              styles.textBase,
              size === 'sm' && styles.textSm,
              current.text,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  sizeSm: {
    height: 40,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
  },
  sizeMd: {
    height: 50,
  },
  sizeLg: {
    height: 54,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: SPACING.sm,
  },
  textBase: {
    ...TYPOGRAPHY.button,
  },
  textSm: {
    fontSize: 13,
  },
  primaryContainer: {
    backgroundColor: COLORS.deepForest,
  },
  primaryText: {
    color: COLORS.textOnDark,
  },
  limeContainer: {
    backgroundColor: COLORS.electricLime,
  },
  limeText: {
    color: COLORS.deepForest,
  },
  secondaryContainer: {
    backgroundColor: COLORS.darkSurface,
  },
  secondaryText: {
    color: COLORS.textOnDark,
  },
  outlineContainer: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.deepForest,
  },
  outlineText: {
    color: COLORS.deepForest,
  },
  dangerContainer: {
    backgroundColor: COLORS.error,
  },
  dangerText: {
    color: COLORS.textOnDark,
  },
  ghostContainer: {
    backgroundColor: COLORS.surfaceAlt,
  },
  ghostText: {
    color: COLORS.deepForest,
  },
  disabled: {
    opacity: 0.55,
  },
});
