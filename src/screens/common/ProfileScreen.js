import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Pencil,
  Mail,
  Phone,
  BadgeCheck,
  MapPin,
  Building2,
  X,
} from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, ROLES } from '../../constants/roles';
import { DEFAULT_ZONES } from '../../constants/zones';
import { getActiveZones } from '../../services/complaintService';
import { updateOwnProfile } from '../../services/userService';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppButton from '../../components/common/AppButton';
import AppInput from '../../components/common/AppInput';
import AppDropdown from '../../components/common/AppDropdown';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

function DetailRow({ IconComponent, label, value }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <IconComponent size={17} color={COLORS.deepForest} />
      </View>
      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, userProfile, role, signOut, isLoading } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState('');
  const [ward, setWard] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    getActiveZones().then((list) => {
      if (mounted && list.length) setZones(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const zoneOptions = useMemo(() => zones.map((z) => z.zoneName), [zones]);
  const wardOptions = useMemo(() => {
    const found = zones.find((z) => z.zoneName === zone);
    return found?.wards || [];
  }, [zones, zone]);

  const initials = (userProfile?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const openEditModal = () => {
    setName(userProfile?.name || '');
    setPhone(userProfile?.phone || '');
    setZone(userProfile?.zone || '');
    setWard(userProfile?.ward || '');
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!name.trim() || name.trim().length < 3) {
      Alert.alert('Validation Error', 'Full name must be at least 3 characters.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      Alert.alert('Validation Error', 'Enter a valid 10-digit mobile number.');
      return;
    }

    setSaving(true);
    try {
      await updateOwnProfile(user.uid, {
        name: name.trim(),
        phone: phone.trim(),
        ...(role === ROLES.CITIZEN && zone ? { zone } : {}),
        ...(role === ROLES.CITIZEN && ward ? { ward } : {}),
      });
      setEditOpen(false);
      Alert.alert('Profile Updated', 'Your municipal profile has been updated.');
    } catch (err) {
      Alert.alert('Update Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your URBANFLOW account?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding variant="compact" subtitle="Account Profile" dark />
        <TouchableOpacity onPress={openEditModal} style={styles.editTopBtn}>
          <Pencil size={15} color={COLORS.deepForest} />
          <Text style={styles.editTopText}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AppCard variant="dark" style={styles.profileHeaderCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{userProfile?.name || 'User'}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>
              {ROLE_LABELS[role] || role || 'Unknown'}
            </Text>
          </View>
          <Text style={styles.statusText}>
            Status: {userProfile?.isActive !== false ? 'Active' : 'Inactive'}
          </Text>
        </AppCard>

        <AppCard style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Municipal Profile Details</Text>
          <DetailRow
            IconComponent={Mail}
            label="Email Address"
            value={userProfile?.email}
          />
          <DetailRow
            IconComponent={Phone}
            label="Mobile Number"
            value={userProfile?.phone}
          />
          <DetailRow
            IconComponent={BadgeCheck}
            label="Employee ID"
            value={userProfile?.employeeId}
          />
          <DetailRow
            IconComponent={MapPin}
            label="Assigned Zone"
            value={userProfile?.zone}
          />
          <DetailRow
            IconComponent={Building2}
            label="Assigned Ward"
            value={userProfile?.ward}
          />
        </AppCard>

        <AppButton
          title="Sign Out"
          onPress={handleSignOut}
          loading={isLoading}
          variant="outline"
          icon="logout"
          style={styles.signOutButton}
        />
      </ScrollView>

      <Modal
        visible={editOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditOpen(false)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              <AppInput
                label="Full Name"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                required
              />
              <AppInput
                label="Mobile Number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                required
              />

              {role === ROLES.CITIZEN ? (
                <>
                  <AppDropdown
                    label="Zone"
                    value={zone}
                    options={zoneOptions}
                    onSelect={(val) => {
                      setZone(val);
                      setWard('');
                    }}
                  />
                  <AppDropdown
                    label="Ward"
                    value={ward}
                    options={wardOptions}
                    onSelect={setWard}
                    disabled={!zone}
                  />
                </>
              ) : null}

              <AppButton
                title="Save Changes"
                onPress={handleSaveProfile}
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
    backgroundColor: COLORS.deepForest,
  },
  topBar: {
    backgroundColor: COLORS.deepForest,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.electricLime,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    gap: 5,
  },
  editTopText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyBold,
    color: COLORS.deepForest,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  profileHeaderCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.electricLime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  avatarText: {
    fontFamily: FONTS.headingExtraBold,
    fontSize: 24,
    color: COLORS.deepForest,
  },
  userName: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textOnDark,
  },
  roleBadge: {
    marginTop: SPACING.xs + 2,
    backgroundColor: 'rgba(200, 243, 106, 0.14)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(200, 243, 106, 0.35)',
  },
  roleBadgeText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.electricLime,
  },
  statusText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnDarkMuted,
    marginTop: SPACING.sm,
  },
  detailsCard: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  detailValue: {
    ...TYPOGRAPHY.body,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.deepForest,
  },
  signOutButton: {
    marginTop: SPACING.xs,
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
  saveBtn: {
    marginTop: SPACING.sm,
  },
});
