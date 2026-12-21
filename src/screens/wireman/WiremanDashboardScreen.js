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
import { subscribeToWiremanTasks } from '../../services/complaintService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { formatTimestamp } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatCard from '../../components/cards/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function WiremanDashboardScreen({ navigation }) {
  const { user, userProfile } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = subscribeToWiremanTasks(
      user.uid,
      (items) => {
        setTasks(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err?.message || 'Failed to load assigned tasks.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const stats = useMemo(() => {
    const assigned = tasks.filter(
      (t) => t.status === COMPLAINT_STATUS.ASSIGNED
    ).length;
    const inProgress = tasks.filter(
      (t) => t.status === COMPLAINT_STATUS.IN_PROGRESS
    ).length;
    const completed = tasks.filter(
      (t) =>
        t.status === COMPLAINT_STATUS.COMPLETED ||
        t.status === COMPLAINT_STATUS.VERIFIED
    ).length;

    return { assigned, inProgress, completed };
  }, [tasks]);

  const activeTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === COMPLAINT_STATUS.ASSIGNED ||
          t.status === COMPLAINT_STATUS.IN_PROGRESS
      ),
    [tasks]
  );

  const openTaskDetail = (task) => {
    navigation.navigate('WiremanTaskDetail', {
      complaintId: task.complaintId || task.id,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding variant="compact" subtitle="Field Operations" dark />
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
            accessibilityLabel="Profile"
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
            Welcome, {userProfile?.name || 'Wireman'}
          </Text>
          <Text style={styles.metaSubtext}>
            {userProfile?.employeeId ? `ID: ${userProfile.employeeId} • ` : ''}
            {userProfile?.zone && userProfile?.ward
              ? `${userProfile.zone} • ${userProfile.ward}`
              : 'Ichalkaranji Municipal Corporation'}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Assigned Tasks"
            value={stats.assigned}
            icon="clipboard-check-outline"
            accentColor={COLORS.status.Assigned.border}
          />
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

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Assigned Tasks</Text>
          {tasks.length > 0 ? (
            <TouchableOpacity onPress={() => navigation.navigate('My Tasks')}>
              <Text style={styles.viewAllText}>View All ({tasks.length})</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading assigned tasks...</Text>
          </View>
        ) : error ? (
          <AppCard style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={32}
              color={COLORS.error}
            />
            <Text style={styles.emptyTitle}>Unable to Load Tasks</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
          </AppCard>
        ) : activeTasks.length === 0 ? (
          <AppCard style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="check-decagram-outline"
              size={36}
              color={COLORS.success}
            />
            <Text style={styles.emptyTitle}>No Active Tasks</Text>
            <Text style={styles.emptySubtitle}>
              You have no pending or in-progress street light repairs right now.
            </Text>
          </AppCard>
        ) : (
          activeTasks.map((task) => (
            <TouchableOpacity
              key={task.id}
              activeOpacity={0.85}
              onPress={() => openTaskDetail(task)}
            >
              <AppCard style={styles.taskCard}>
                <View style={styles.taskHeader}>
                  <View style={styles.flex}>
                    <Text style={styles.complaintId}>{task.complaintId}</Text>
                    <Text style={styles.dateText}>
                      {formatTimestamp(task.createdAt)}
                    </Text>
                  </View>
                  <StatusBadge status={task.status} />
                </View>

                <Text style={styles.issueType}>{task.issueType}</Text>
                <Text style={styles.descText} numberOfLines={2}>
                  {task.description}
                </Text>

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <MaterialCommunityIcons
                      name="lightbulb-outline"
                      size={15}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.metaText}>Pole: {task.poleId}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <MaterialCommunityIcons
                      name="map-marker-outline"
                      size={15}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.metaText}>
                      {task.zone} • {task.ward}
                    </Text>
                  </View>
                </View>

                <View style={styles.locationFooter}>
                  <MaterialCommunityIcons
                    name="crosshairs-gps"
                    size={14}
                    color={COLORS.textSecondary}
                  />
                  <Text style={styles.locationText}>
                    {task.latitude != null && task.longitude != null
                      ? `${task.latitude}, ${task.longitude}`
                      : 'GPS coordinates not attached'}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={18}
                    color={COLORS.secondary}
                  />
                </View>
              </AppCard>
            </TouchableOpacity>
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
  flex: {
    flex: 1,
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
  metaSubtext: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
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
  taskCard: {
    marginBottom: SPACING.md,
    padding: SPACING.md + 2,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs + 2,
  },
  complaintId: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    fontSize: 14,
  },
  dateText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  issueType: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  descText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginBottom: SPACING.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '500',
    marginLeft: 4,
  },
  locationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: SPACING.sm,
  },
  locationText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginLeft: 5,
    flex: 1,
  },
});
