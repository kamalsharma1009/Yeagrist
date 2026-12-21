import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import {
  assignWiremanToComplaint,
  getActiveZones,
  subscribeToAllComplaints,
} from '../../services/complaintService';
import { subscribeToUsersByRole } from '../../services/userService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { ROLES } from '../../constants/roles';
import { DEFAULT_ZONES } from '../../constants/zones';
import { formatTimestamp } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatusBadge from '../../components/common/StatusBadge';
import AppDropdown from '../../components/common/AppDropdown';
import AssignWiremanModal from '../../components/modals/AssignWiremanModal';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

const STATUS_OPTIONS = [
  'All',
  COMPLAINT_STATUS.PENDING,
  COMPLAINT_STATUS.ASSIGNED,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.COMPLETED,
  COMPLAINT_STATUS.VERIFIED,
  COMPLAINT_STATUS.REJECTED,
];

const DATE_OPTIONS = ['All Time', 'Today', 'Last 7 Days', 'Last 30 Days'];

export default function AdminComplaintsScreen({ navigation }) {
  const { user, userProfile } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [wiremen, setWiremen] = useState([]);
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [zoneFilter, setZoneFilter] = useState('All Zones');
  const [wardFilter, setWardFilter] = useState('All Wards');
  const [dateFilter, setDateFilter] = useState('All Time');
  const [showFilters, setShowFilters] = useState(false);

  const [assignTarget, setAssignTarget] = useState(null);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    let mounted = true;
    getActiveZones().then((list) => {
      if (mounted && list.length) setZones(list);
    });

    const unsubComplaints = subscribeToAllComplaints(
      (items) => {
        setComplaints(items);
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubWiremen = subscribeToUsersByRole(
      ROLES.WIREMAN,
      (list) => setWiremen(list),
      () => {}
    );

    return () => {
      mounted = false;
      unsubComplaints();
      unsubWiremen();
    };
  }, []);

  const zoneOptions = useMemo(
    () => ['All Zones', ...zones.map((z) => z.zoneName)],
    [zones]
  );

  const wardOptions = useMemo(() => {
    if (zoneFilter === 'All Zones') return ['All Wards'];
    const found = zones.find((z) => z.zoneName === zoneFilter);
    return ['All Wards', ...(found?.wards || [])];
  }, [zones, zoneFilter]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();

    return complaints.filter((c) => {
      if (q) {
        const matchId = c.complaintId?.toLowerCase().includes(q);
        const matchPole = c.poleId?.toLowerCase().includes(q);
        if (!matchId && !matchPole) return false;
      }

      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (zoneFilter !== 'All Zones' && c.zone !== zoneFilter) return false;
      if (wardFilter !== 'All Wards' && c.ward !== wardFilter) return false;

      if (dateFilter !== 'All Time' && c.createdAt) {
        const createdMs =
          typeof c.createdAt?.toDate === 'function'
            ? c.createdAt.toDate().getTime()
            : new Date(c.createdAt).getTime();
        if (!Number.isNaN(createdMs)) {
          const diffDays = (now - createdMs) / (1000 * 60 * 60 * 24);
          if (dateFilter === 'Today' && diffDays > 1) return false;
          if (dateFilter === 'Last 7 Days' && diffDays > 7) return false;
          if (dateFilter === 'Last 30 Days' && diffDays > 30) return false;
        }
      }

      return true;
    });
  }, [
    complaints,
    searchQuery,
    statusFilter,
    zoneFilter,
    wardFilter,
    dateFilter,
  ]);

  const handleAssignConfirm = async (wireman) => {
    if (!assignTarget) return;
    setAssigning(true);
    try {
      await assignWiremanToComplaint({
        complaintId: assignTarget.complaintId || assignTarget.id,
        wiremanId: wireman.uid,
        wiremanName: wireman.name,
        adminId: user.uid,
        adminName: userProfile?.name || 'Administrator',
      });
      setAssignTarget(null);
      Alert.alert(
        'Wireman Assigned',
        `Assigned ${wireman.name} to ${assignTarget.complaintId}.`
      );
    } catch (err) {
      Alert.alert('Assignment Failed', err.message);
    } finally {
      setAssigning(false);
    }
  };

  const openDetail = (complaint) => {
    navigation.navigate('AdminComplaintDetail', {
      complaintId: complaint.complaintId || complaint.id,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding variant="compact" subtitle="All Complaints" dark />
        <TouchableOpacity
          onPress={() => setShowFilters((prev) => !prev)}
          style={styles.filterToggleBtn}
        >
          <MaterialCommunityIcons
            name={showFilters ? 'filter-off-outline' : 'filter-outline'}
            size={20}
            color={COLORS.textOnPrimary}
          />
          <Text style={styles.filterToggleText}>Filters</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBarWrap}>
        <View style={styles.searchBox}>
          <MaterialCommunityIcons
            name="magnify"
            size={20}
            color={COLORS.textSecondary}
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by Complaint ID or Pole ID..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
            autoCapitalize="characters"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialCommunityIcons
                name="close-circle"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusScroll}
        >
          {STATUS_OPTIONS.map((st) => {
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                onPress={() => setStatusFilter(st)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text
                  style={[styles.pillText, active && styles.pillTextActive]}
                >
                  {st}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {showFilters ? (
          <View style={styles.expandedFilters}>
            <View style={styles.filterRow}>
              <View style={styles.filterCol}>
                <AppDropdown
                  label="Zone"
                  value={zoneFilter}
                  options={zoneOptions}
                  onSelect={(val) => {
                    setZoneFilter(val);
                    setWardFilter('All Wards');
                  }}
                />
              </View>
              <View style={styles.filterCol}>
                <AppDropdown
                  label="Ward"
                  value={wardFilter}
                  options={wardOptions}
                  onSelect={setWardFilter}
                  disabled={zoneFilter === 'All Zones'}
                />
              </View>
            </View>
            <AppDropdown
              label="Date Range"
              value={dateFilter}
              options={DATE_OPTIONS}
              onSelect={setDateFilter}
            />
          </View>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredComplaints}
          keyExtractor={(item) => item.id || item.complaintId}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <AppCard style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.flex}>
                  <Text style={styles.complaintId}>{item.complaintId}</Text>
                  <Text style={styles.dateText}>
                    {formatTimestamp(item.createdAt)} • Citizen: {item.citizenName}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>

              <Text style={styles.issueTitle}>{item.issueType}</Text>
              <Text style={styles.metaLine}>
                Pole: {item.poleId} • {item.zone}, {item.ward}
              </Text>
              <Text style={styles.wiremanLine}>
                {item.assignedWiremanName
                  ? `Assigned: ${item.assignedWiremanName}`
                  : 'Unassigned'}
              </Text>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={() => openDetail(item)}
                  style={styles.actionBtnOutline}
                >
                  <Text style={styles.actionOutlineText}>View Details</Text>
                </TouchableOpacity>

                {item.status === COMPLAINT_STATUS.PENDING ? (
                  <TouchableOpacity
                    onPress={() => setAssignTarget(item)}
                    style={styles.actionBtnPrimary}
                  >
                    <Text style={styles.actionPrimaryText}>Assign Wireman</Text>
                  </TouchableOpacity>
                ) : null}

                {item.status === COMPLAINT_STATUS.COMPLETED ? (
                  <TouchableOpacity
                    onPress={() => openDetail(item)}
                    style={styles.actionBtnVerify}
                  >
                    <Text style={styles.actionPrimaryText}>Verify Repair</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </AppCard>
          )}
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <MaterialCommunityIcons
                name="clipboard-search-outline"
                size={34}
                color={COLORS.textSecondary}
              />
              <Text style={styles.emptyTitle}>No Matching Complaints</Text>
              <Text style={styles.emptySubtitle}>
                Adjust your search query or filters to view complaints.
              </Text>
            </AppCard>
          }
        />
      )}

      <AssignWiremanModal
        visible={Boolean(assignTarget)}
        complaint={assignTarget}
        wiremen={wiremen}
        complaints={complaints}
        loading={assigning}
        onClose={() => setAssignTarget(null)}
        onConfirm={handleAssignConfirm}
      />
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
  filterToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
  },
  filterToggleText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '600',
    marginLeft: 4,
  },
  searchBarWrap: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: SPACING.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    marginHorizontal: SPACING.lg,
    paddingHorizontal: SPACING.md,
    height: 42,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    marginLeft: SPACING.sm,
  },
  statusScroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.sm,
  },
  pill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pillTextActive: {
    color: COLORS.textOnPrimary,
  },
  expandedFilters: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
  },
  filterRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  filterCol: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.md,
    padding: SPACING.md + 2,
  },
  cardHeader: {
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
  issueTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
  },
  metaLine: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '500',
    marginTop: 4,
  },
  wiremanLine: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  actionBtnOutline: {
    flex: 1,
    height: 36,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionOutlineText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.primary,
  },
  actionBtnPrimary: {
    flex: 1,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnVerify: {
    flex: 1,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPrimaryText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textOnPrimary,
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
