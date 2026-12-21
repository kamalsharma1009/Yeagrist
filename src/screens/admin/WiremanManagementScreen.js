import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  Switch,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

import {
  createWiremanAccount,
  setUserActiveStatus,
  subscribeToUsersByRole,
  updateWiremanDetails,
} from '../../services/userService';
import {
  getActiveZones,
  subscribeToAllComplaints,
} from '../../services/complaintService';
import { ROLES } from '../../constants/roles';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { DEFAULT_ZONES } from '../../constants/zones';
import { wiremanFormSchema } from '../../utils/validationSchemas';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppInput from '../../components/common/AppInput';
import AppDropdown from '../../components/common/AppDropdown';
import AppButton from '../../components/common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function WiremanManagementScreen() {
  const [wiremen, setWiremen] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [loading, setLoading] = useState(true);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingWireman, setEditingWireman] = useState(null);
  const [initialPassword, setInitialPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(wiremanFormSchema),
    defaultValues: {
      name: '',
      employeeId: '',
      email: '',
      phone: '',
      zone: '',
      ward: '',
    },
  });

  useEffect(() => {
    let mounted = true;
    getActiveZones().then((list) => {
      if (mounted && list.length) setZones(list);
    });

    const unsubWiremen = subscribeToUsersByRole(
      ROLES.WIREMAN,
      (list) => {
        setWiremen(list);
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubComplaints = subscribeToAllComplaints(
      (list) => setComplaints(list),
      () => {}
    );

    return () => {
      mounted = false;
      unsubWiremen();
      unsubComplaints();
    };
  }, []);

  const selectedZone = watch('zone');
  const zoneOptions = useMemo(() => zones.map((z) => z.zoneName), [zones]);
  const wardOptions = useMemo(() => {
    const found = zones.find((z) => z.zoneName === selectedZone);
    return found?.wards || [];
  }, [zones, selectedZone]);

  const openAddModal = () => {
    setEditingWireman(null);
    setInitialPassword('');
    reset({
      name: '',
      employeeId: '',
      email: '',
      phone: '',
      zone: '',
      ward: '',
    });
    setModalVisible(true);
  };

  const openEditModal = (wireman) => {
    setEditingWireman(wireman);
    setInitialPassword('');
    reset({
      name: wireman.name || '',
      employeeId: wireman.employeeId || '',
      email: wireman.email || '',
      phone: wireman.phone || '',
      zone: wireman.zone || '',
      ward: wireman.ward || '',
    });
    setModalVisible(true);
  };

  const onSaveWireman = async (data) => {
    if (!editingWireman && initialPassword.trim().length < 6) {
      Alert.alert(
        'Password Required',
        'Please set an initial password of at least 6 characters.'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingWireman) {
        await updateWiremanDetails(editingWireman.uid || editingWireman.id, {
          ...data,
          isActive: editingWireman.isActive !== false,
        });
        Alert.alert('Updated', 'Wireman details updated successfully.');
      } else {
        await createWiremanAccount({
          ...data,
          password: initialPassword.trim(),
        });
        Alert.alert('Wireman Added', `${data.name} has been provisioned.`);
      }
      setModalVisible(false);
    } catch (err) {
      Alert.alert('Save Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (wireman, nextVal) => {
    try {
      await setUserActiveStatus(wireman.uid || wireman.id, nextVal);
    } catch (err) {
      Alert.alert('Update Failed', err.message);
    }
  };

  const getWiremanStats = (uid) => {
    const mine = complaints.filter((c) => c.assignedWiremanId === uid);
    const activeWorkload = mine.filter(
      (c) =>
        c.status === COMPLAINT_STATUS.ASSIGNED ||
        c.status === COMPLAINT_STATUS.IN_PROGRESS
    ).length;
    const completed = mine.filter(
      (c) =>
        c.status === COMPLAINT_STATUS.COMPLETED ||
        c.status === COMPLAINT_STATUS.VERIFIED
    ).length;
    const rate =
      mine.length > 0 ? Math.round((completed / mine.length) * 100) : 0;

    return { total: mine.length, activeWorkload, completed, rate };
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding
          variant="compact"
          subtitle="Wireman Management"
          dark
        />
        <TouchableOpacity onPress={openAddModal} style={styles.addBtn}>
          <MaterialCommunityIcons
            name="account-plus-outline"
            size={18}
            color={COLORS.primary}
          />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={wiremen}
          keyExtractor={(item) => item.uid || item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const uid = item.uid || item.id;
            const stats = getWiremanStats(uid);
            const isActive = item.isActive !== false;

            return (
              <AppCard style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.flex}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.meta}>
                      {item.employeeId || 'No ID'} • {item.zone} • {item.ward}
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

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statVal}>{stats.activeWorkload}</Text>
                    <Text style={styles.statLbl}>Workload</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statVal}>{stats.completed}</Text>
                    <Text style={styles.statLbl}>Completed</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statVal}>{stats.rate}%</Text>
                    <Text style={styles.statLbl}>Completion</Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <Text
                    style={[
                      styles.statusLabel,
                      { color: isActive ? COLORS.success : COLORS.error },
                    ]}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => openEditModal(item)}
                    style={styles.editLink}
                  >
                    <MaterialCommunityIcons
                      name="pencil-outline"
                      size={16}
                      color={COLORS.secondary}
                    />
                    <Text style={styles.editText}>Edit Details</Text>
                  </TouchableOpacity>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <MaterialCommunityIcons
                name="account-hard-hat-outline"
                size={36}
                color={COLORS.textSecondary}
              />
              <Text style={styles.emptyTitle}>No Wiremen Registered</Text>
              <Text style={styles.emptySubtitle}>
                Tap "Add" to provision a municipal wireman account.
              </Text>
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
                {editingWireman ? 'Edit Wireman' : 'Add New Wireman'}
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
              <Controller
                control={control}
                name="name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Full Name"
                    placeholder="Enter wireman name"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.name?.message}
                    autoCapitalize="words"
                    required
                  />
                )}
              />

              <Controller
                control={control}
                name="employeeId"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Employee ID"
                    placeholder="e.g., IMC-WM-101"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.employeeId?.message}
                    autoCapitalize="characters"
                    required
                  />
                )}
              />

              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Email Address"
                    placeholder="wireman@ichalkaranji.gov.in"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.email?.message}
                    keyboardType="email-address"
                    editable={!editingWireman}
                    required
                  />
                )}
              />

              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Mobile Number"
                    placeholder="10-digit mobile number"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.phone?.message}
                    keyboardType="phone-pad"
                    required
                  />
                )}
              />

              <Controller
                control={control}
                name="zone"
                render={({ field: { value } }) => (
                  <AppDropdown
                    label="Assigned Zone"
                    value={value}
                    options={zoneOptions}
                    onSelect={(val) => {
                      setValue('zone', val, { shouldValidate: true });
                      setValue('ward', '', { shouldValidate: false });
                    }}
                    error={errors.zone?.message}
                    required
                  />
                )}
              />

              <Controller
                control={control}
                name="ward"
                render={({ field: { value } }) => (
                  <AppDropdown
                    label="Assigned Ward"
                    value={value}
                    options={wardOptions}
                    onSelect={(val) =>
                      setValue('ward', val, { shouldValidate: true })
                    }
                    disabled={!selectedZone}
                    error={errors.ward?.message}
                    required
                  />
                )}
              />

              {!editingWireman ? (
                <AppInput
                  label="Initial Password"
                  placeholder="Minimum 6 characters"
                  value={initialPassword}
                  onChangeText={setInitialPassword}
                  secureTextEntry
                  required
                />
              ) : null}

              <AppButton
                title={editingWireman ? 'Update Wireman' : 'Create Wireman'}
                onPress={handleSubmit(onSaveWireman)}
                loading={saving}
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
    justifyContent: 'space-between',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
  },
  addBtnText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 4,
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
  statsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm + 2,
    marginTop: SPACING.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
  },
  statLbl: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm + 2,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  statusLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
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
    marginTop: SPACING.xs,
    textAlign: 'center',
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
    maxHeight: '90%',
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
  saveBtn: {
    marginTop: SPACING.sm,
  },
});
