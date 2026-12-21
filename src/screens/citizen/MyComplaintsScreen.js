import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import { subscribeToCitizenComplaints } from '../../services/complaintService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import SearchBar from '../../components/common/SearchBar';
import ComplaintCard from '../../components/cards/ComplaintCard';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import AppButton from '../../components/common/AppButton';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
  const [searchQuery, setSearchQuery] = useState('');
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
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((item) => {
      if (selectedFilter !== 'All' && item.status !== selectedFilter) {
        return false;
      }
      if (q) {
        const matchId = item.complaintId?.toLowerCase().includes(q);
        const matchPole = item.poleId?.toLowerCase().includes(q);
        const matchIssue = item.issueType?.toLowerCase().includes(q);
        return matchId || matchPole || matchIssue;
      }
      return true;
    });
  }, [complaints, selectedFilter, searchQuery]);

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
        <View style={styles.searchWrap}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by Complaint ID, Pole ID, or issue..."
          />
        </View>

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

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={3} />
          </View>
        ) : error ? (
          <View style={styles.pad}>
            <EmptyState
              type="no-complaints"
              title="Error Loading Complaints"
              subtitle={error}
            />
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
              <EmptyState
                type={searchQuery ? 'no-search' : 'no-complaints'}
                title={
                  searchQuery
                    ? 'No Matching Complaints'
                    : 'No Complaints Found'
                }
                subtitle={
                  searchQuery
                    ? `No complaints matched "${searchQuery}". Try a different ID or Pole number.`
                    : selectedFilter === 'All'
                    ? 'You have not registered any street light complaints yet.'
                    : `No complaints currently have status "${selectedFilter}".`
                }
                action={
                  selectedFilter === 'All' && !searchQuery ? (
                    <AppButton
                      title="Register New Complaint"
                      onPress={() => navigation.navigate('RegisterComplaint')}
                      icon={Plus}
                    />
                  ) : null
                }
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.deepForest,
  },
  topBar: {
    backgroundColor: COLORS.deepForest,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  filterContainer: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: SPACING.sm + 2,
  },
  searchWrap: {
    paddingHorizontal: SPACING.lg,
  },
  filterScroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 4,
    gap: SPACING.sm,
  },
  filterPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  filterPillActive: {
    backgroundColor: COLORS.deepForest,
    borderColor: COLORS.deepForest,
  },
  filterText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.electricLime,
  },
  contentWrap: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  pad: {
    padding: SPACING.lg,
  },
});
