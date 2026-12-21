import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bell,
  ClipboardList,
  Clock,
  UserCheck,
  Wrench,
  CheckCircle2,
  Users,
  MapPin,
} from 'lucide-react-native';

import { subscribeToAllComplaints } from '../../services/complaintService';
import { subscribeToZones } from '../../services/zoneService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { DEFAULT_ZONES } from '../../constants/zones';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatCard from '../../components/cards/StatCard';
import { AnimatedProgressBar } from '../../components/common/ProgressIndicators';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
    const assigned = complaints.filter(
      (c) => c.status === COMPLAINT_STATUS.ASSIGNED
    ).length;
    const inProgress = complaints.filter(
      (c) => c.status === COMPLAINT_STATUS.IN_PROGRESS
    ).length;
    const completed = complaints.filter(
      (c) =>
        c.status === COMPLAINT_STATUS.COMPLETED ||
        c.status === COMPLAINT_STATUS.VERIFIED
    ).length;
    const resolutionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, pending, assigned, inProgress, completed, resolutionRate };
  }, [complaints]);

  const statusDistribution = useMemo(() => {
    const total = stats.total || 1;
    return [
      {
        label: 'Pending',
        count: stats.pending,
        pct: stats.pending / total,
        color: COLORS.status.Pending.solid,
      },
      {
        label: 'Assigned',
        count: stats.assigned,
        pct: stats.assigned / total,
        color: COLORS.status.Assigned.solid,
      },
      {
        label: 'In Progress',
        count: stats.inProgress,
        pct: stats.inProgress / total,
        color: COLORS.status['In Progress'].solid,
      },
      {
        label: 'Completed',
        count: stats.completed,
        pct: stats.completed / total,
        color: COLORS.status.Completed.solid,
      },
    ];
  }, [stats]);

  const zoneBreakdown = useMemo(() => {
    const countStatuses = (list) => ({
      total: list.length,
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
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Dark Forest Control Centre Header */}
        <View style={styles.heroSection}>
          <View style={styles.topBar}>
            <MunicipalBranding
              variant="compact"
              subtitle="Control Centre"
              dark
            />
            <TouchableOpacity
              onPress={() => navigation.navigate('Notifications')}
              style={styles.iconBtn}
              accessibilityLabel="Notifications"
            >
              <Bell size={20} color={COLORS.textOnDark} />
            </TouchableOpacity>
          </View>

          <View style={styles.heroTitleRow}>
            <View style={styles.flex}>
              <Text style={styles.heroTitle}>Municipal Overview</Text>
              <Text style={styles.heroSub}>
                Live street-light operations across Ichalkaranji
              </Text>
            </View>
            <View style={styles.ratePill}>
              <Text style={styles.rateVal}>{stats.resolutionRate}%</Text>
              <Text style={styles.rateLbl}>Resolved</Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.skeletonSpacer}>
              <LoadingSkeleton count={1} />
            </View>
          ) : (
            <View style={styles.statsGrid}>
              <View style={styles.statsRow}>
                <StatCard
                  variant="dark"
                  label="Total"
                  value={stats.total}
                  icon={ClipboardList}
                  accentColor={COLORS.electricLime}
                />
                <StatCard
                  variant="dark"
                  label="Pending"
                  value={stats.pending}
                  icon={Clock}
                  accentColor={COLORS.status.Pending.solid}
                />
                <StatCard
                  variant="dark"
                  label="Assigned"
                  value={stats.assigned}
                  icon={UserCheck}
                  accentColor={COLORS.status.Assigned.solid}
                />
              </View>
              <View style={styles.statsRow}>
                <StatCard
                  variant="dark"
                  label="In Progress"
                  value={stats.inProgress}
                  icon={Wrench}
                  accentColor={COLORS.status['In Progress'].solid}
                />
                <StatCard
                  variant="dark"
                  label="Completed"
                  value={stats.completed}
                  icon={CheckCircle2}
                  accentColor={COLORS.status.Completed.solid}
                />
              </View>
            </View>
          )}
        </View>

        <View style={styles.bodySection}>
          {error ? (
            <EmptyState
              type="no-complaints"
              title="Unable to Load Dashboard"
              subtitle={error}
            />
          ) : (
            <>
              {/* Quick Control Actions */}
              <View style={styles.quickActions}>
                <TouchableOpacity
                  style={styles.quickCard}
                  onPress={() => navigation.navigate('Complaints')}
                >
                  <ClipboardList size={18} color={COLORS.deepForest} />
                  <Text style={styles.quickLabel}>Complaints</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickCard}
                  onPress={() => navigation.navigate('CitizenManagement')}
                >
                  <Users size={18} color={COLORS.deepForest} />
                  <Text style={styles.quickLabel}>Citizens</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickCard}
                  onPress={() => navigation.navigate('ZoneManagement')}
                >
                  <MapPin size={18} color={COLORS.deepForest} />
                  <Text style={styles.quickLabel}>Zones & Wards</Text>
                </TouchableOpacity>
              </View>

              {/* Status Distribution */}
              <AppCard style={styles.chartCard}>
                <Text style={styles.sectionTitle}>Status Distribution</Text>
                {statusDistribution.map((row) => (
                  <View key={row.label} style={styles.distRow}>
                    <View style={styles.distHeader}>
                      <Text style={styles.distLabel}>{row.label}</Text>
                      <Text style={styles.distCount}>
                        {row.count} ({Math.round(row.pct * 100)}%)
                      </Text>
                    </View>
                    <AnimatedProgressBar
                      progress={row.pct}
                      color={row.color}
                      height={8}
                    />
                  </View>
                ))}
              </AppCard>

              {/* Zone & Ward Breakdown */}
              <Text style={styles.sectionHeading}>Zone & Ward Breakdown</Text>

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
                      Active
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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.deepForest,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    paddingBottom: SPACING.xxxl,
  },
  heroSection: {
    backgroundColor: COLORS.deepForest,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.darkSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  heroTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textOnDark,
  },
  heroSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnDarkMuted,
    marginTop: 2,
  },
  ratePill: {
    backgroundColor: COLORS.darkSurface,
    borderWidth: 1,
    borderColor: 'rgba(200, 243, 106, 0.3)',
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    alignItems: 'center',
  },
  rateVal: {
    fontFamily: FONTS.headingExtraBold,
    fontSize: 18,
    color: COLORS.electricLime,
  },
  rateLbl: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textOnDarkMuted,
  },
  skeletonSpacer: {
    marginTop: SPACING.sm,
  },
  statsGrid: {
    gap: SPACING.sm + 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  bodySection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
  },
  quickActions: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
    marginBottom: SPACING.lg,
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
    gap: 6,
  },
  quickLabel: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  chartCard: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
    marginBottom: SPACING.md,
  },
  sectionHeading: {
    ...TYPOGRAPHY.h2,
    color: COLORS.deepForest,
    marginBottom: SPACING.md,
  },
  distRow: {
    marginBottom: SPACING.md,
  },
  distHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  distLabel: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.deepForest,
  },
  distCount: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textSecondary,
  },
  zoneCard: {
    marginBottom: SPACING.md,
    padding: SPACING.lg,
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
    color: COLORS.deepForest,
  },
  zoneTotals: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  pillCount: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
  },
  wardHeaderRow: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs,
  },
  wardHeaderLabel: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textSecondary,
  },
  wardRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  wardCol: {
    flex: 2,
    ...TYPOGRAPHY.body,
    color: COLORS.deepForest,
  },
  countCol: {
    flex: 1,
    ...TYPOGRAPHY.body,
    fontFamily: FONTS.bodySemiBold,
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
