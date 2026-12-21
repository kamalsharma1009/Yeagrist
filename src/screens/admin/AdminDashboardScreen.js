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

import { subscribeToAllComplaints } from '../../services/complaintService';
import { subscribeToZones } from '../../services/zoneService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { DEFAULT_ZONES } from '../../constants/zones';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatCard from '../../components/cards/StatCard';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function AdminDashboardScreen({ navigation }) {
  const [complaints, setComplaints] = useState([]);
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubZones = subscribeToZones(
      (list) => {
        const active = list.filter((z) => z.isActive !== false);
        setZones(active.length ? active : DEFAULT_ZONES);
      },
      () => {}
    );

    const unsubscribe = subscribeToAllComplaints(
      (items) => {
        setComplaints(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err?.message || 'Failed to load municipal complaints.');
        setLoading(false);
      }
    );

    return () => {
      unsubZones();
      unsubscribe();
    };
  }, []);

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

  const zoneBreakdown = useMemo(() => {
    const countStatuses = (list) => ({
      pending: list.filter((c) => c.status === COMPLAINT_STATUS.PENDING).length,
      inProgress: list.filter(
        (c) =>
          c.status === COMPLAINT_STATUS.IN_PROGRESS ||
          c.status === COMPLAINT_STATUS.ASSIGNED
      ).length,
      completed: list.filter(
        (c) =>
          c.status === COMPLAINT_STATUS.COMPLETED ||
          c.status === COMPLAINT_STATUS.VERIFIED
      ).length,
    });

    return zones.map((zone) => {
      const zoneComplaints = complaints.filter(
        (c) => c.zone === zone.zoneName
      );
      const wardRows = (zone.wards || []).map((wardName) => ({
        wardName,
        ...countStatuses(zoneComplaints.filter((c) => c.ward === wardName)),
      }));

      return {
        zoneId: zone.zoneId || zone.id || zone.zoneName,
        zoneName: zone.zoneName,
        ...countStatuses(zoneComplaints),
        wards: wardRows,
      };
    });
  }, [complaints, zones]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding
          variant="compact"
          subtitle="Administration Dashboard"
          dark
        />
        <TouchableOpacity
          onPress={() => navigation.navigate('CitizenManagement')}
          style={styles.citizenBtn}
          accessibilityLabel="Citizen Management"
        >
          <MaterialCommunityIcons
            name="account-group-outline"
            size={20}
            color={COLORS.textOnPrimary}
          />
          <Text style={styles.citizenBtnText}>Citizens</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>Municipal Operations Overview</Text>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading live statistics...</Text>
          </View>
        ) : error ? (
          <AppCard style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to Load Dashboard</Text>
            <Text style={styles.errorText}>{error}</Text>
          </AppCard>
        ) : (
          <>
            <View style={styles.statsRow}>
              <StatCard
                label="Total Complaints"
                value={stats.total}
                icon="clipboard-list-outline"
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

            <View style={styles.quickActions}>
              <TouchableOpacity
                style={styles.quickCard}
                onPress={() => navigation.navigate('Complaints')}
              >
                <MaterialCommunityIcons
                  name="clipboard-alert-outline"
                  size={20}
                  color={COLORS.secondary}
                />
                <Text style={styles.quickLabel}>Manage Complaints</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickCard}
                onPress={() => navigation.navigate('CitizenManagement')}
              >
                <MaterialCommunityIcons
                  name="account-group-outline"
                  size={20}
                  color={COLORS.secondary}
                />
                <Text style={styles.quickLabel}>Citizens</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickCard}
                onPress={() => navigation.navigate('ZoneManagement')}
              >
                <MaterialCommunityIcons
                  name="map-marker-plus-outline"
                  size={20}
                  color={COLORS.secondary}
                />
                <Text style={styles.quickLabel}>Zones & Wards</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Zone & Ward Breakdown</Text>

            {zoneBreakdown.map((zone) => (
              <AppCard key={zone.zoneId} style={styles.zoneCard}>
                <View style={styles.zoneHeader}>
                  <Text style={styles.zoneName}>{zone.zoneName}</Text>
                  <View style={styles.zoneTotals}>
                    <Text style={[styles.pillCount, styles.pendingText]}>
                      P: {zone.pending}
                    </Text>
                    <Text style={[styles.pillCount, styles.progressText]}>
                      IP: {zone.inProgress}
                    </Text>
                    <Text style={[styles.pillCount, styles.doneText]}>
                      C: {zone.completed}
                    </Text>
                  </View>
                </View>

                <View style={styles.wardHeaderRow}>
                  <Text style={[styles.wardCol, styles.wardHeaderLabel]}>
                    Ward
                  </Text>
                  <Text style={[styles.countCol, styles.wardHeaderLabel]}>
                    Pending
                  </Text>
                  <Text style={[styles.countCol, styles.wardHeaderLabel]}>
                    In Prog.
                  </Text>
                  <Text style={[styles.countCol, styles.wardHeaderLabel]}>
                    Done
                  </Text>
                </View>

                {zone.wards.map((w) => (
                  <View key={w.wardName} style={styles.wardRow}>
                    <Text style={styles.wardCol}>{w.wardName}</Text>
                    <Text style={[styles.countCol, styles.pendingText]}>
                      {w.pending}
                    </Text>
                    <Text style={[styles.countCol, styles.progressText]}>
                      {w.inProgress}
                    </Text>
                    <Text style={[styles.countCol, styles.doneText]}>
                      {w.completed}
                    </Text>
                  </View>
                ))}
              </AppCard>
            ))}
          </>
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
  citizenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'rgba(197, 161, 91, 0.5)',
  },
  citizenBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '600',
    marginLeft: 5,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  pageTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: SPACING.xxxl,
  },
  loadingText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  errorCard: {
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.error,
  },
  errorText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  statsRowBottom: {
    marginBottom: SPACING.lg,
  },
  quickActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    gap: SPACING.xs + 2,
  },
  quickLabel: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  zoneCard: {
    marginBottom: SPACING.md,
    padding: SPACING.md + 2,
  },
  zoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
    marginBottom: SPACING.sm,
  },
  zoneName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
  },
  zoneTotals: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  pillCount: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  wardHeaderRow: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs,
  },
  wardHeaderLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  wardRow: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  wardCol: {
    flex: 2,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  countCol: {
    flex: 1,
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  pendingText: {
    color: COLORS.status.Pending.text,
  },
  progressText: {
    color: COLORS.status['In Progress'].text,
  },
  doneText: {
    color: COLORS.status.Completed.text,
  },
});
