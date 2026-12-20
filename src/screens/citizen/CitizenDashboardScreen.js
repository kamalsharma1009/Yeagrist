import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { subscribeToCitizenComplaints } from '../../services/complaintService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppButton from '../../components/common/AppButton';
import AppCard from '../../components/common/AppCard';
import StatCard from '../../components/cards/StatCard';
import ComplaintCard from '../../components/cards/ComplaintCard';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function CitizenDashboardScreen({ navigation }) {
  const { user, userProfile } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = subscribeToCitizenComplaints(
      user.uid,
      (items) => {
        setComplaints(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err?.message || 'Failed to load complaints.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter(
      (c) => c.status === COMPLAINT_STATUS.PENDING
    ).length;
    const inProgress = complaints.filter(
      (c) =>
        c.status === COMPLAINT_STATUS.IN_PROGRESS ||
        c.status === COMPLAINT_STATUS.ASSIGNED
    ).length;
    const completed = complaints.filter(
      (c) =>
        c.status === COMPLAINT_STATUS.COMPLETED ||
        c.status === COMPLAINT_STATUS.VERIFIED
    ).length;

    return { total, pending, inProgress, completed };
  }, [complaints]);

  const recentComplaints = useMemo(() => complaints.slice(0, 5), [complaints]);

  const openComplaintDetail = (complaint) => {
    navigation.navigate('ComplaintDetail', {
      complaintId: complaint.complaintId || complaint.id,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding variant="compact" dark />
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.iconBtn}
            accessibilityLabel="Notifications"
          >
            <MaterialCommunityIcons
              name="bell-outline"
              size={22}
              color={COLORS.textOnPrimary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            style={styles.iconBtn}
            accessibilityLabel="User Profile"
          >
            <MaterialCommunityIcons
              name="account-circle-outline"
              size={24}
              color={COLORS.textOnPrimary}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeBox}>
          <Text style={styles.welcomeText}>
            Welcome back, {userProfile?.name || 'Citizen'}
          </Text>
          <Text style={styles.zoneSubtext}>
            {userProfile?.zone && userProfile?.ward
              ? `${userProfile.zone} • ${userProfile.ward}`
              : 'Ichalkaranji Municipal Corporation'}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Total Complaints"
            value={stats.total}
            icon="clipboard-text-outline"
            accentColor={COLORS.primary}
          />
          <StatCard
            label="Pending"
            value={stats.pending}
            icon="clock-outline"
            accentColor={COLORS.status.Pending.border}
          />
        </View>

        <View style={[styles.statsRow, styles.statsRowBottom]}>
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            icon="wrench-outline"
            accentColor={COLORS.status['In Progress'].border}
          />
          <StatCard
            label="Completed"
            value={stats.completed}
            icon="check-circle-outline"
            accentColor={COLORS.status.Completed.border}
          />
        </View>

        <AppButton
          title="+ Register New Complaint"
          onPress={() => navigation.navigate('RegisterComplaint')}
          variant="primary"
          icon="lightbulb-alert-outline"
          style={styles.registerBtn}
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Recent Complaints</Text>
          {complaints.length > 0 ? (
            <TouchableOpacity onPress={() => navigation.navigate('My Complaints')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading your complaints...</Text>
          </View>
        ) : error ? (
          <AppCard style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={32}
              color={COLORS.error}
            />
            <Text style={styles.emptyTitle}>Unable to load complaints</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
          </AppCard>
        ) : recentComplaints.length === 0 ? (
          <AppCard style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="lightbulb-on-outline"
              size={36}
              color={COLORS.secondary}
            />
            <Text style={styles.emptyTitle}>No Complaints Registered</Text>
            <Text style={styles.emptySubtitle}>
              Report a non-working or damaged street light pole to get started.
            </Text>
          </AppCard>
        ) : (
          recentComplaints.map((item) => (
            <ComplaintCard
              key={item.id}
              complaint={item}
              onPress={() => openComplaintDetail(item)}
              onViewHistory={() => openComplaintDetail(item)}
            />
          ))
        )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  welcomeBox: {
    marginBottom: SPACING.lg,
  },
  welcomeText: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
  },
  zoneSubtext: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  statsRowBottom: {
    marginBottom: SPACING.lg,
  },
  registerBtn: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
  },
  viewAllText: {
    ...TYPOGRAPHY.label,
    color: COLORS.secondary,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  loadingText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
});
