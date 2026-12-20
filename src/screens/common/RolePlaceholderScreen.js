import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppButton from '../../components/common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING } from '../../theme';

export default function RolePlaceholderScreen() {
  const { userProfile, role, signOut } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <MunicipalBranding variant="compact" />
      <View style={styles.content}>
        <AppCard>
          <Text style={styles.title}>Authenticated Session</Text>
          <Text style={styles.subtitle}>
            Signed in as {userProfile?.name || 'User'} ({role || 'Unknown Role'}).
          </Text>
          <Text style={styles.body}>
            Role-specific dashboards and modules will be enabled in Phases 2–5.
          </Text>
          <AppButton
            title="Sign Out"
            onPress={signOut}
            variant="outline"
            icon="logout"
            style={styles.button}
          />
        </AppCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.secondary,
    marginBottom: SPACING.sm,
  },
  body: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  button: {
    marginTop: SPACING.sm,
  },
});
