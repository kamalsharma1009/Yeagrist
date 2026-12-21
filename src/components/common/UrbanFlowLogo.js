import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Path,
  Circle,
  Line,
  Defs,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { COLORS } from '../../theme';

/**
 * Custom geometric SVG logo for URBANFLOW (Smart Street Light Management System).
 * Combines a sleek curved street-light pole with an illumination arc.
 */
export default function UrbanFlowLogo({
  size = 48,
  variant = 'dark', // 'dark' (on dark bg) | 'light' (on light bg)
  showBadge = true,
}) {
  const isDark = variant === 'dark';
  const badgeBg = isDark ? COLORS.darkSurface : COLORS.deepForest;
  const poleStroke = isDark ? COLORS.textOnDark : COLORS.electricLime;
  const glowColor = COLORS.electricLime;

  const svgElement = (
    <Svg width={size * 0.68} height={size * 0.68} viewBox="0 0 48 48" fill="none">
      <Defs>
        <RadialGradient id="lampGlow" cx="50%" cy="32%" r="50%">
          <Stop offset="0%" stopColor={glowColor} stopOpacity="0.6" />
          <Stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Subtle illumination halo */}
      <Circle cx="30" cy="18" r="14" fill="url(#lampGlow)" />

      {/* Minimalist curved street-light pole */}
      <Path
        d="M15 41V16C15 11.5817 18.5817 8 23 8H31"
        stroke={poleStroke}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Base plinth */}
      <Line
        x1="10"
        y1="41"
        x2="21"
        y2="41"
        stroke={poleStroke}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Luminaire head */}
      <Path
        d="M27 8H35C36.1046 8 37 8.89543 37 10V11.5C37 12.6046 36.1046 13.5 35 13.5H27V8Z"
        fill={glowColor}
      />

      {/* Crisp geometric light rays */}
      <Line
        x1="28.5"
        y1="17"
        x2="26.5"
        y2="21.5"
        stroke={glowColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <Line
        x1="32"
        y1="17.5"
        x2="32"
        y2="23"
        stroke={glowColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <Line
        x1="35.5"
        y1="17"
        x2="37.5"
        y2="21.5"
        stroke={glowColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </Svg>
  );

  if (!showBadge) {
    return svgElement;
  }

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: badgeBg,
          borderColor: isDark
            ? 'rgba(200, 243, 106, 0.28)'
            : 'rgba(17, 27, 25, 0.12)',
        },
      ]}
      accessibilityLabel="URBANFLOW Smart Street Light Logo"
    >
      {svgElement}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
