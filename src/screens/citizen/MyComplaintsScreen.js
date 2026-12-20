import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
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
import ComplaintCard from '../../components/cards/ComplaintCard';
import AppCard from '../../components/common/AppCard';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

const FILTERS = [
  'All',
  COMPLAINT_STATUS.PENDING,
  COMPLAINT_STATUS.ASSIGNED,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.COMPLETED,
  COMPLAINT_STATUS.VERIFIED,
  COMPLAINT_STATUS.REJECTED,
];

export default function MyComplaintsScreen({ navigation }) {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('All');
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

  const filtered = useMemo(() => {
    if (selectedFilter === 'All') return complaints;
    return complaints.filter((item) => item.status === selectedFilter);
  }, [complaints, selectedFilter]);

  const openDetail = (complaint) => {
    navigation.navigate('ComplaintDetail', {
      complaintId: complaint.complaintId || complaint.id,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding variant="compact" subtitle="My Complaints" dark />
      </View>

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTERS.map((filter) => {
            const active = selectedFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                onPress={() => setSelectedFilter(filter)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading complaints...</Text>
        </View>
      ) : error ? (
        <View style={styles.pad}>
          <AppCard style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={32}
              color={COLORS.error}
            />
            <Text style={styles.emptyTitle}>Error Loading Complaints</Text>
            <Text style={styles.emptySubtitle}>{error}</Text>
          </AppCard>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id || item.complaintId}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ComplaintCard
              complaint={item}
              onPress={() => openDetail(item)}
              onViewHistory={() => openDetail(item)}
            />
          )}
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <MaterialCommunityIcons
                name="clipboard-text-off-outline"
                size={34}
                color={COLORS.textSecondary}
              />
              <Text style={styles.emptyTitle}>No Complaints Found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedFilter === 'All'
                  ? 'You have not registered any street light complaints yet.'
                  : `No complaints with status "${selectedFilter}".`}
              </Text>
            </AppCard>
          }
        />
      )}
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
  filterContainer: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterScroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.sm,
  },
  filterPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.textOnPrimary,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  pad: {
    padding: SPACING.lg,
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
