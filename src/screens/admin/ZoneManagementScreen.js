import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  createZone,
  seedDefaultZones,
  setZoneActiveStatus,
  subscribeToZones,
  updateZone,
} from '../../services/zoneService';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function ZoneManagementScreen({ navigation }) {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [zoneName, setZoneName] = useState('');
  const [wardInput, setWardInput] = useState('');
  const [wards, setWards] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToZones(
      (items) => {
        setZones(items);
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, []);

  const openAddModal = () => {
    setEditingZone(null);
    setZoneName('');
    setWardInput('');
    setWards([]);
    setModalVisible(true);
  };

  const openEditModal = (zone) => {
    setEditingZone(zone);
    setZoneName(zone.zoneName || '');
    setWardInput('');
    setWards(Array.isArray(zone.wards) ? [...zone.wards] : []);
    setModalVisible(true);
  };

  const handleAddWard = () => {
    const parts = wardInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length === 0) return;

    const merged = Array.from(new Set([...wards, ...parts]));
    setWards(merged);
    setWardInput('');
  };

  const handleRemoveWard = (wardToRemove) => {
    setWards((prev) => prev.filter((w) => w !== wardToRemove));
  };

  const handleSaveZone = async () => {
    // Include any pending ward text the user typed but didn't tap "+ Add" on
    const pendingParts = wardInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const finalWards = Array.from(new Set([...wards, ...pendingParts]));

    setSaving(true);
    try {
      if (editingZone) {
        await updateZone(editingZone.zoneId || editingZone.id, {
          zoneName,
          wards: finalWards,
          isActive: editingZone.isActive !== false,
        });
        Alert.alert('Zone Updated', `"${zoneName.trim()}" has been updated.`);
      } else {
        await createZone({
          zoneName,
          wards: finalWards,
        });
        Alert.alert('Zone Created', `"${zoneName.trim()}" is now active.`);
      }
      setModalVisible(false);
    } catch (err) {
      Alert.alert('Save Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (zone, nextVal) => {
    try {
      await setZoneActiveStatus(zone.zoneId || zone.id, nextVal);
    } catch (err) {
      Alert.alert('Update Failed', err.message);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      await seedDefaultZones();
      Alert.alert(
        'Default Zones Added',
        'Zone A through Zone D have been saved to Firestore.'
      );
    } catch (err) {
      Alert.alert('Import Failed', err.message);
    } finally {
      setSeeding(false);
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
        <MunicipalBranding variant="compact" subtitle="Zones & Wards" dark />
        <TouchableOpacity onPress={openAddModal} style={styles.addBtn}>
          <MaterialCommunityIcons
            name="plus"
            size={18}
            color={COLORS.primary}
          />
          <Text style={styles.addBtnText}>Add Zone</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={zones}
          keyExtractor={(item) => item.zoneId || item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isActive = item.isActive !== false;
            return (
              <AppCard style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.flex}>
                    <Text style={styles.zoneTitle}>{item.zoneName}</Text>
                    <Text
                      style={[
                        styles.statusText,
                        { color: isActive ? COLORS.success : COLORS.error },
                      ]}
                    >
                      {isActive ? 'Active' : 'Inactive'} •{' '}
                      {(item.wards || []).length} Ward(s)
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

                <View style={styles.wardsWrap}>
                  {(item.wards || []).map((w) => (
                    <View key={w} style={styles.wardChip}>
                      <Text style={styles.wardChipText}>{w}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.cardFooter}>
                  <TouchableOpacity
                    onPress={() => openEditModal(item)}
                    style={styles.editLink}
                  >
                    <MaterialCommunityIcons
                      name="pencil-outline"
                      size={16}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.editText}>Edit Zone & Wards</Text>
                  </TouchableOpacity>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <MaterialCommunityIcons
                name="map-marker-plus-outline"
                size={38}
                color={COLORS.secondary}
              />
              <Text style={styles.emptyTitle}>No Custom Zones Configured</Text>
              <Text style={styles.emptySubtitle}>
                Add a new municipal zone and wards, or import the default Zone A–D structure into Firestore to customize it.
              </Text>
              <AppButton
                title="Import Default Zones (A–D)"
                onPress={handleSeedDefaults}
                loading={seeding}
                variant="outline"
                icon="database-import-outline"
                style={styles.seedBtn}
              />
            </AppCard>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingZone ? 'Edit Zone & Wards' : 'Create Zone & Wards'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              <AppInput
                label="Zone Name"
                placeholder="e.g., Zone E"
                value={zoneName}
                onChangeText={setZoneName}
                autoCapitalize="words"
                required
              />

              <Text style={styles.wardsLabel}>
                Wards <Text style={styles.required}>*</Text>
              </Text>
              <Text style={styles.wardsHint}>
                Add wards one by one or separated by commas (e.g., Ward 13, Ward 14).
              </Text>

              <View style={styles.wardInputRow}>
                <View style={styles.wardInputCol}>
                  <AppInput
                    placeholder="e.g., Ward 13"
                    value={wardInput}
                    onChangeText={setWardInput}
                    autoCapitalize="words"
                    style={styles.noMargin}
                  />
                </View>
                <TouchableOpacity
                  onPress={handleAddWard}
                  style={styles.addWardBtn}
                >
                  <MaterialCommunityIcons
                    name="plus"
                    size={20}
                    color={COLORS.textOnPrimary}
                  />
                  <Text style={styles.addWardBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalWardsWrap}>
                {wards.map((w) => (
                  <View key={w} style={styles.removableChip}>
                    <Text style={styles.removableChipText}>{w}</Text>
                    <TouchableOpacity
                      onPress={() => handleRemoveWard(w)}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <MaterialCommunityIcons
                        name="close-circle"
                        size={16}
                        color={COLORS.secondary}
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <AppButton
                title={editingZone ? 'Save Changes' : 'Create Zone'}
                onPress={handleSaveZone}
                loading={saving}
                icon="check-circle-outline"
                style={styles.saveBtn}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
  },
  addBtnText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 3,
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
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  zoneTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
  },
  statusText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    marginTop: 2,
  },
  wardsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs + 2,
    marginBottom: SPACING.sm,
  },
  wardChip: {
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  wardChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '500',
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: SPACING.sm,
    alignItems: 'flex-end',
  },
  editLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontWeight: '600',
    marginLeft: 4,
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
    marginBottom: SPACING.lg,
  },
  seedBtn: {
    width: '100%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  modalBody: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  wardsLabel: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  required: {
    color: COLORS.error,
  },
  wardsHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  wardInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  wardInputCol: {
    flex: 1,
  },
  noMargin: {
    marginBottom: 0,
  },
  addWardBtn: {
    height: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addWardBtnText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textOnPrimary,
    marginLeft: 4,
  },
  modalWardsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  removableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  removableChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
  saveBtn: {
    marginTop: SPACING.xs,
  },
});
