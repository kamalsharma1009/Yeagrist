import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  setUserActiveStatus,
  subscribeToUsersByRole,
} from '../../services/userService';
import { subscribeToAllComplaints } from '../../services/complaintService';
import { ROLES } from '../../constants/roles';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function CitizenManagementScreen({ navigation }) {
  const [citizens, setCitizens] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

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
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={22}
            color={COLORS.textOnPrimary}
          />
        </TouchableOpacity>
        <MunicipalBranding
          variant="compact"
          subtitle="Citizen Directory"
          dark
        />
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <MaterialCommunityIcons
            name="magnify"
            size={20}
            color={COLORS.textSecondary}
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search citizens by name, email, or phone..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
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
                  <Text style={styles.countText}>
                    Total Complaints: {complaintCount}
                  </Text>
                  <Text
                    style={[
                      styles.statusText,
                      { color: isActive ? COLORS.success : COLORS.error },
                    ]}
                  >
                    {isActive ? 'Active' : 'Deactivated'}
                  </Text>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No Citizens Found</Text>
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
  flex: {
    flex: 1,
  },
  topBar: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    marginRight: SPACING.md,
    padding: 4,
  },
  searchWrap: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    padding: SPACING.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 42,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    marginLeft: SPACING.sm,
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
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  name: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
  },
  meta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontWeight: '600',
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
    marginTop: SPACING.sm + 2,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  statusText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
  },
});
