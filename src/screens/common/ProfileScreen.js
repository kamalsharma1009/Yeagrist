import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../constants/roles';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppButton from '../../components/common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

function DetailRow({ icon, label, value }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <MaterialCommunityIcons name={icon} size={18} color={COLORS.secondary} />
      </View>
      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { userProfile, role, signOut, isLoading } = useAuth();

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your municipal account?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding variant="compact" subtitle="Account Profile" dark />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AppCard style={styles.profileHeaderCard}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons
              name="account-tie"
              size={34}
              color={COLORS.textOnPrimary}
            />
          </View>
          <Text style={styles.userName}>{userProfile?.name || 'User'}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>
              {ROLE_LABELS[role] || role || 'Unknown'}
            </Text>
          </View>
          <Text style={styles.statusText}>
            Account Status: {userProfile?.isActive !== false ? 'Active' : 'Inactive'}
          </Text>
        </AppCard>

        <AppCard style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Municipal Profile Details</Text>
          <DetailRow
            icon="email-outline"
            label="Email Address"
            value={userProfile?.email}
          />
          <DetailRow
            icon="phone-outline"
            label="Mobile Number"
            value={userProfile?.phone}
          />
          <DetailRow
            icon="badge-account-horizontal-outline"
            label="Employee ID"
            value={userProfile?.employeeId}
          />
          <DetailRow
            icon="map-marker-radius-outline"
            label="Assigned Zone"
            value={userProfile?.zone}
          />
          <DetailRow
            icon="home-city-outline"
            label="Assigned Ward"
            value={userProfile?.ward}
          />
        </AppCard>

        <AppButton
          title="Sign Out"
          onPress={handleSignOut}
          loading={isLoading}
          variant="outline"
          icon="logout"
          style={styles.signOutButton}
        />
      </ScrollView>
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
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  profileHeaderCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  userName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  roleBadge: {
    marginTop: SPACING.xs + 2,
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  roleBadgeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  statusText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.success,
    marginTop: SPACING.sm,
    fontWeight: '500',
  },
  detailsCard: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  detailIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  detailValue: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  signOutButton: {
    marginTop: SPACING.xs,
  },
});
