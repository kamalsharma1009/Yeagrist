import { MD3LightTheme } from 'react-native-paper';
import { COLORS } from './colors';
import { RADIUS } from './spacing';

export const paperTheme = {
  ...MD3LightTheme,
  roundness: RADIUS.md,
  colors: {
    ...MD3LightTheme.colors,
    primary: COLORS.primary,
    onPrimary: COLORS.textOnPrimary,
    primaryContainer: COLORS.secondaryLight,
    onPrimaryContainer: COLORS.primary,
    secondary: COLORS.secondary,
    onSecondary: COLORS.textOnPrimary,
    tertiary: COLORS.accent,
    background: COLORS.background,
    surface: COLORS.surface,
    surfaceVariant: COLORS.surfaceAlt,
    onSurface: COLORS.textPrimary,
    onSurfaceVariant: COLORS.textSecondary,
    outline: COLORS.border,
    error: COLORS.error,
    onError: COLORS.textOnPrimary,
  },
};
