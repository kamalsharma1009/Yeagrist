import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SlidersHorizontal } from 'lucide-react-native';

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
import SearchBar from '../../components/common/SearchBar';
import AppCard from '../../components/common/AppCard';
import StatusBadge from '../../components/common/StatusBadge';
import AppDropdown from '../../components/common/AppDropdown';
import AppButton from '../../components/common/AppButton';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import AssignWiremanModal from '../../components/modals/AssignWiremanModal';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
          style={[styles.filterToggleBtn, showFilters && styles.filterToggleActive]}
        >
          <SlidersHorizontal
            size={16}
            color={showFilters ? COLORS.deepForest : COLORS.textOnDark}
          />
          <Text
            style={[
              styles.filterToggleText,
              showFilters && styles.filterToggleTextActive,
            ]}
          >
            Filters
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBarWrap}>
        <View style={styles.searchPad}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by Complaint ID or Pole ID..."
            autoCapitalize="characters"
          />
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

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={3} />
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
                      {formatTimestamp(item.createdAt)} • {item.citizenName}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                <Text style={styles.issueTitle}>{item.issueType}</Text>
                <Text style={styles.metaLine}>
                  Pole {item.poleId} • {item.zone}, {item.ward}
                </Text>
                <Text style={styles.wiremanLine}>
                  {item.assignedWiremanName
                    ? `Wireman: ${item.assignedWiremanName}`
                    : 'Unassigned'}
                </Text>

                <View style={styles.actionsRow}>
                  <AppButton
                    title="Inspect"
                    onPress={() => openDetail(item)}
                    variant="outline"
                    size="sm"
                    style={styles.actionBtn}
                  />

                  {item.status === COMPLAINT_STATUS.PENDING ? (
                    <AppButton
                      title="Assign Wireman"
                      onPress={() => setAssignTarget(item)}
                      variant="lime"
                      size="sm"
                      style={styles.actionBtn}
                    />
                  ) : null}

                  {item.status === COMPLAINT_STATUS.COMPLETED ? (
                    <AppButton
                      title="Verify Repair"
                      onPress={() => openDetail(item)}
                      variant="primary"
                      size="sm"
                      style={styles.actionBtn}
                    />
                  ) : null}
                </View>
              </AppCard>
            )}
            ListEmptyComponent={
              <EmptyState
                type="no-search"
                title="No Matching Complaints"
                subtitle="Adjust your search query or filters to view complaints."
              />
            }
          />
        )}
      </View>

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
    backgroundColor: COLORS.deepForest,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    backgroundColor: COLORS.deepForest,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.darkSurface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  filterToggleActive: {
    backgroundColor: COLORS.electricLime,
    borderColor: COLORS.electricLime,
  },
  filterToggleText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textOnDark,
  },
  filterToggleTextActive: {
    color: COLORS.deepForest,
  },
  searchBarWrap: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: SPACING.sm + 2,
  },
  searchPad: {
    paddingHorizontal: SPACING.lg,
  },
  statusScroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 4,
    gap: SPACING.sm,
  },
  pill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  pillActive: {
    backgroundColor: COLORS.deepForest,
    borderColor: COLORS.deepForest,
  },
  pillText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textSecondary,
  },
  pillTextActive: {
    color: COLORS.electricLime,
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
  contentWrap: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pad: {
    padding: SPACING.lg,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.md,
    padding: SPACING.lg,
  },
  cardHeader: {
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
  issueTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
  },
  metaLine: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.textPrimary,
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
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  actionBtn: {
    flex: 1,
  },
});
