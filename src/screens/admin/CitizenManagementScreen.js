import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  Switch,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, X, ChevronRight } from 'lucide-react-native';

import {
  setUserActiveStatus,
  subscribeToUsersByRole,
} from '../../services/userService';
import { subscribeToAllComplaints } from '../../services/complaintService';
import { ROLES } from '../../constants/roles';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import SearchBar from '../../components/common/SearchBar';
import AppCard from '../../components/common/AppCard';
import ComplaintCard from '../../components/cards/ComplaintCard';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function CitizenManagementScreen({ navigation }) {
  const [citizens, setCitizens] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCitizen, setSelectedCitizen] = useState(null);

  useEffect(() => {
    const unsubCitizens = subscribeToUsersByRole(
      ROLES.CITIZEN,
      (list) => {
        setCitizens(list);
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubComplaints = subscribeToAllComplaints(
      (list) => setComplaints(list),
      () => {}
    );

    return () => {
      unsubCitizens();
      unsubComplaints();
    };
  }, []);

  const filteredCitizens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return citizens;
    return citizens.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q)
    );
  }, [citizens, searchQuery]);

  const selectedCitizenComplaints = useMemo(() => {
    if (!selectedCitizen) return [];
    const uid = selectedCitizen.uid || selectedCitizen.id;
    return complaints.filter((c) => c.citizenId === uid);
  }, [selectedCitizen, complaints]);

  const handleToggleActive = async (citizen, nextVal) => {
    try {
      await setUserActiveStatus(citizen.uid || citizen.id, nextVal);
    } catch (err) {
      Alert.alert('Update Failed', err.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={COLORS.textOnDark} />
        </TouchableOpacity>
        <MunicipalBranding
          variant="compact"
          subtitle="Citizen Directory"
          dark
        />
      </View>

      <View style={styles.searchWrap}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search citizens by name, email, or phone..."
        />
      </View>

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={3} />
          </View>
        ) : (
          <FlatList
            data={filteredCitizens}
            keyExtractor={(item) => item.uid || item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const uid = item.uid || item.id;
              const complaintCount = complaints.filter(
                (c) => c.citizenId === uid
              ).length;
              const isActive = item.isActive !== false;

              return (
                <AppCard style={styles.card}>
                  <View style={styles.row}>
                    <View style={styles.flex}>
                      <Text style={styles.name}>{item.name}</Text>
                      <Text style={styles.meta}>
                        {item.zone} • {item.ward}
                      </Text>
                      <Text style={styles.contact}>
                        {item.phone} • {item.email}
                      </Text>
                    </View>
                    <Switch
                      value={isActive}
                      onValueChange={(val) => handleToggleActive(item, val)}
                      trackColor={{
                        false: COLORS.border,
                        true: COLORS.secondary,
                      }}
                      thumbColor={COLORS.surface}
                    />
                  </View>

                  <View style={styles.footer}>
                    <TouchableOpacity
                      onPress={() => setSelectedCitizen(item)}
                      style={styles.historyLink}
                    >
                      <Text style={styles.countText}>
                        Complaints ({complaintCount})
                      </Text>
                      <ChevronRight size={15} color={COLORS.deepForest} />
                    </TouchableOpacity>
                    <Text
                      style={[
                        styles.statusText,
                        { color: isActive ? COLORS.secondary : COLORS.error },
                      ]}
                    >
                      {isActive ? 'Active' : 'Deactivated'}
                    </Text>
                  </View>
                </AppCard>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                type="no-search"
                title="No Citizens Found"
                subtitle="Try a different name, email, or phone number."
              />
            }
          />
        )}
      </View>

      <Modal
        visible={Boolean(selectedCitizen)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedCitizen(null)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {selectedCitizen?.name || 'Citizen'}
                </Text>
                <Text style={styles.modalSub}>
                  {selectedCitizenComplaints.length} complaint(s) submitted
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedCitizen(null)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={selectedCitizenComplaints}
              keyExtractor={(item) => item.id || item.complaintId}
              contentContainerStyle={styles.modalList}
              renderItem={({ item }) => (
                <ComplaintCard
                  complaint={item}
                  onPress={() => {
                    setSelectedCitizen(null);
                    navigation.navigate('AdminComplaintDetail', {
                      complaintId: item.complaintId || item.id,
                    });
                  }}
                />
              )}
              ListEmptyComponent={
                <EmptyState
                  type="no-complaints"
                  title="No Complaints"
                  subtitle="This citizen has not submitted any complaints."
                />
              }
            />
          </SafeAreaView>
        </View>
      </Modal>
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
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.darkSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  searchWrap: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 4,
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
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  name: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
  },
  meta: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.secondary,
    marginTop: 2,
  },
  contact: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    gap: 3,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  statusText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 27, 25, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '84%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.deepForest,
  },
  modalSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalList: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
});
