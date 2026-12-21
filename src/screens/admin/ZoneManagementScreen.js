import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Switch,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, X, Pencil, CheckCircle2, Database } from 'lucide-react-native';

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
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={COLORS.textOnDark} />
        </TouchableOpacity>
        <MunicipalBranding variant="compact" subtitle="Zones & Wards" dark />
        <TouchableOpacity onPress={openAddModal} style={styles.addBtn}>
          <Plus size={16} color={COLORS.deepForest} />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={3} />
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
                          { color: isActive ? COLORS.secondary : COLORS.error },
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
                      <Pencil size={14} color={COLORS.deepForest} />
                      <Text style={styles.editText}>Edit Zone & Wards</Text>
                    </TouchableOpacity>
                  </View>
                </AppCard>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                type="no-complaints"
                title="No Custom Zones Configured"
                subtitle="Add a new municipal zone and wards, or import the default Zone A–D structure into Firestore."
                action={
                  <AppButton
                    title="Import Default Zones (A–D)"
                    onPress={handleSeedDefaults}
                    loading={seeding}
                    variant="outline"
                    icon={Database}
                  />
                }
              />
            }
          />
        )}
      </View>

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
                <X size={22} color={COLORS.textSecondary} />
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
                  <Plus size={18} color={COLORS.deepForest} />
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
                      <X size={14} color={COLORS.deepForest} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <AppButton
                title={editingZone ? 'Save Changes' : 'Create Zone'}
                onPress={handleSaveZone}
                loading={saving}
                icon={CheckCircle2}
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.electricLime,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    gap: 4,
  },
  addBtnText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyBold,
    color: COLORS.deepForest,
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
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  zoneTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
  },
  statusText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    marginTop: 2,
  },
  wardsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs + 2,
    marginBottom: SPACING.sm,
  },
  wardChip: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  wardChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.deepForest,
    fontFamily: FONTS.bodyMedium,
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
    gap: 5,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  editText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.deepForest,
    fontFamily: FONTS.bodySemiBold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 27, 25, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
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
    color: COLORS.deepForest,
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
    height: 50,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.electricLime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addWardBtnText: {
    ...TYPOGRAPHY.label,
    color: COLORS.deepForest,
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
    backgroundColor: COLORS.accentLight,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  removableChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.deepForest,
    fontFamily: FONTS.bodySemiBold,
  },
  saveBtn: {
    marginTop: SPACING.xs,
  },
});
