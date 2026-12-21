import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bell,
  User,
  ClipboardCheck,
  Wrench,
  CheckCircle2,
  Zap,
  Lightbulb,
  MapPin,
  Crosshair,
  ChevronRight,
} from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import {
  startComplaintRepair,
  subscribeToWiremanTasks,
} from '../../services/complaintService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { formatTimestamp } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatCard from '../../components/cards/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import AppButton from '../../components/common/AppButton';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function WiremanDashboardScreen({ navigation }) {
  const { user, userProfile } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [startingId, setStartingId] = useState(null);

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
    const todaysWorkload = assigned + inProgress;

    return { assigned, inProgress, completed, todaysWorkload };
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

  const handleQuickStart = (task) => {
    const cid = task.complaintId || task.id;
    Alert.alert(
      'Start Repair',
      `Begin repair work on Pole ${task.poleId}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Repair',
          onPress: async () => {
            setStartingId(cid);
            try {
              await startComplaintRepair({
                complaintId: cid,
                wiremanId: user.uid,
                wiremanName: userProfile?.name || user.displayName || 'Wireman',
              });
            } catch (err) {
              Alert.alert('Action Failed', err.message);
            } finally {
              setStartingId(null);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Dark Forest Field Header */}
        <View style={styles.heroSection}>
          <View style={styles.topBar}>
            <MunicipalBranding
              variant="compact"
              subtitle="Field Operations"
              dark
            />
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={styles.iconBtn}
                accessibilityLabel="Notifications"
              >
                <Bell size={20} color={COLORS.textOnDark} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('Profile')}
                style={styles.avatarBtn}
                accessibilityLabel="Profile"
              >
                <User size={18} color={COLORS.deepForest} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.greetingBox}>
            <Text style={styles.greetingLabel}>Field Technician</Text>
            <Text style={styles.userName}>{userProfile?.name || 'Wireman'}</Text>
            <Text style={styles.metaSubtext}>
              {userProfile?.employeeId ? `${userProfile.employeeId} • ` : ''}
              {userProfile?.zone && userProfile?.ward
                ? `${userProfile.zone} • ${userProfile.ward}`
                : 'Ichalkaranji Mahanagarpalika'}
            </Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statsRow}>
              <StatCard
                variant="dark"
                label="Today's Workload"
                value={stats.todaysWorkload}
                icon={Zap}
                accentColor={COLORS.electricLime}
              />
              <StatCard
                variant="dark"
                label="Assigned Tasks"
                value={stats.assigned}
                icon={ClipboardCheck}
                accentColor={COLORS.status.Assigned.solid}
              />
            </View>
            <View style={styles.statsRow}>
              <StatCard
                variant="dark"
                label="Active Repairs"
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
        </View>

        {/* Active Field Queue */}
        <View style={styles.bodySection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Field Queue</Text>
            {tasks.length > 0 ? (
              <TouchableOpacity
                onPress={() => navigation.navigate('Tasks')}
                style={styles.viewAllBtn}
              >
                <Text style={styles.viewAllText}>All ({tasks.length})</Text>
                <ChevronRight size={15} color={COLORS.deepForest} />
              </TouchableOpacity>
            ) : null}
          </View>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : error ? (
            <EmptyState
              type="no-tasks"
              title="Unable to Load Tasks"
              subtitle={error}
            />
          ) : activeTasks.length === 0 ? (
            <EmptyState
              type="no-tasks"
              title="No Active Field Tasks"
              subtitle="All assigned street light repairs are currently completed."
            />
          ) : (
            activeTasks.map((task) => {
              const cid = task.complaintId || task.id;
              const isAssigned = task.status === COMPLAINT_STATUS.ASSIGNED;

              return (
                <AppCard key={task.id} style={styles.taskCard}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => openTaskDetail(task)}
                  >
                    <View style={styles.taskHeader}>
                      <View style={styles.flex}>
                        <Text style={styles.complaintId}>{cid}</Text>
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
                      <View style={styles.metaPill}>
                        <Lightbulb size={13} color={COLORS.secondary} />
                        <Text style={styles.metaText}>{task.poleId}</Text>
                      </View>
                      <View style={styles.metaPill}>
                        <MapPin size={13} color={COLORS.secondary} />
                        <Text style={styles.metaText}>
                          {task.zone} • {task.ward}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.gpsRow}>
                      <Crosshair size={13} color={COLORS.textSecondary} />
                      <Text style={styles.gpsText}>
                        {task.latitude != null && task.longitude != null
                          ? `GPS: ${task.latitude}, ${task.longitude}`
                          : 'GPS coordinates not attached'}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.actionBar}>
                    {isAssigned ? (
                      <AppButton
                        title="Start Repair"
                        onPress={() => handleQuickStart(task)}
                        loading={startingId === cid}
                        variant="lime"
                        icon={Wrench}
                        style={styles.primaryActionBtn}
                      />
                    ) : (
                      <AppButton
                        title="Upload Photo & Complete"
                        onPress={() => openTaskDetail(task)}
                        variant="primary"
                        icon={CheckCircle2}
                        style={styles.primaryActionBtn}
                      />
                    )}
                  </View>
                </AppCard>
              );
            })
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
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
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.electricLime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingBox: {
    marginBottom: SPACING.lg,
  },
  greetingLabel: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnDarkMuted,
  },
  userName: {
    ...TYPOGRAPHY.display,
    color: COLORS.textOnDark,
    marginTop: 2,
  },
  metaSubtext: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.electricLime,
    marginTop: 4,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.deepForest,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    gap: 2,
  },
  viewAllText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  taskCard: {
    marginBottom: SPACING.md,
    padding: SPACING.lg,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  complaintId: {
    ...TYPOGRAPHY.label,
    fontFamily: FONTS.headingBold,
    color: COLORS.deepForest,
  },
  dateText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  issueType: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
    marginBottom: 4,
  },
  descText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm + 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    gap: 5,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.deepForest,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  gpsText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  actionBar: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  primaryActionBtn: {
    width: '100%',
  },
});
