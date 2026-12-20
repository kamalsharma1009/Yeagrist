import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import { COLORS, TYPOGRAPHY, SPACING } from '../../theme';

export default function TabPlaceholderScreen({ route }) {
  const title = route?.params?.title || route?.name || 'Module';
  const subtitle = route?.params?.subtitle || 'Ichalkaranji Municipal Corporation';
  const phaseNote =
    route?.params?.phaseNote ||
    'This module will be implemented in the upcoming phase.';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding variant="compact" subtitle={subtitle} dark />
      </View>
      <View style={styles.content}>
        <AppCard style={styles.card}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons
              name="office-building-cog-outline"
              size={30}
              color={COLORS.secondary}
            />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.note}>{phaseNote}</Text>
        </AppCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  card: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  note: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
