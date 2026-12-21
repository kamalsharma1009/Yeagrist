import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Bell,
  User,
  Plus,
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import { subscribeToCitizenComplaints } from '../../services/complaintService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppButton from '../../components/common/AppButton';
import StatCard from '../../components/cards/StatCard';
import ComplaintCard from '../../components/cards/ComplaintCard';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Dark Forest Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.topBar}>
            <MunicipalBranding
              variant="compact"
              subtitle="Citizen Portal"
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
                accessibilityLabel="User Profile"
              >
                <User size={18} color={COLORS.deepForest} />
              </TouchableOpacity>
            </View>
          </View>

          <Animated.View entering={FadeInDown.duration(320)} style={styles.greetingBox}>
            <Text style={styles.greetingLabel}>Welcome back,</Text>
            <Text style={styles.userName}>{userProfile?.name || 'Citizen'}</Text>
            <Text style={styles.zoneMeta}>
              {userProfile?.zone && userProfile?.ward
                ? `${userProfile.zone} • ${userProfile.ward}`
                : 'Ichalkaranji Mahanagarpalika'}
            </Text>
          </Animated.View>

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

          <AppButton
            title="Register New Complaint"
            onPress={() => navigation.navigate('RegisterComplaint')}
            variant="lime"
            size="lg"
            icon={Plus}
            style={styles.ctaButton}
          />
        </View>

        {/* Warm Ivory Content Section */}
        <View style={styles.bodySection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Recent Complaints</Text>
            {complaints.length > 0 ? (
              <TouchableOpacity
                onPress={() => navigation.navigate('Complaints')}
                style={styles.viewAllBtn}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <ArrowUpRight size={15} color={COLORS.deepForest} />
              </TouchableOpacity>
            ) : null}
          </View>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : error ? (
            <EmptyState
              type="no-complaints"
              title="Unable to Load Complaints"
              subtitle={error}
            />
          ) : recentComplaints.length === 0 ? (
            <EmptyState
              type="no-complaints"
              title="No Complaints Registered"
              subtitle="Spotted a non-working or damaged street light pole? Submit a complaint in under a minute."
              action={
                <AppButton
                  title="Report Street Light Issue"
                  onPress={() => navigation.navigate('RegisterComplaint')}
                  icon={Plus}
                />
              }
            />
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
  zoneMeta: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.electricLime,
    marginTop: 4,
  },
  statsGrid: {
    gap: SPACING.sm + 2,
    marginBottom: SPACING.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
  },
  ctaButton: {
    marginTop: 2,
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
    gap: 3,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  viewAllText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
});
