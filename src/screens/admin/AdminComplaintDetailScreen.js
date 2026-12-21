import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import {
  assignWiremanToComplaint,
  rejectComplaint,
  reopenComplaint,
  subscribeToAllComplaints,
  subscribeToComplaintById,
  subscribeToComplaintHistory,
  verifyAndCloseComplaint,
} from '../../services/complaintService';
import { subscribeToUsersByRole } from '../../services/userService';
import { formatBase64DataUri } from '../../services/imageService';
import { openCoordinatesInMaps } from '../../services/locationService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { ROLES } from '../../constants/roles';
import { formatDateTime } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatusBadge from '../../components/common/StatusBadge';
import ComplaintTimeline from '../../components/common/ComplaintTimeline';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
import AssignWiremanModal from '../../components/modals/AssignWiremanModal';
import ComplaintMapPreview from '../../components/common/ComplaintMapPreview';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function AdminComplaintDetailScreen({ route, navigation }) {
  const { complaintId } = route.params || {};
  const { user, userProfile } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [wiremen, setWiremen] = useState([]);
  const [allComplaints, setAllComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [reasonModalMode, setReasonModalMode] = useState(null); // 'reject' | 'reopen' | null
  const [reasonText, setReasonText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!complaintId) {
      setLoading(false);
      return undefined;
    }

    const unsubComplaint = subscribeToComplaintById(
      complaintId,
      (item) => {
        setComplaint(item);
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubHistory = subscribeToComplaintHistory(
      complaintId,
      (entries) => setHistory(entries),
      () => {}
    );

    const unsubWiremen = subscribeToUsersByRole(
      ROLES.WIREMAN,
      (list) => setWiremen(list),
      () => {}
    );

    const unsubAll = subscribeToAllComplaints(
      (list) => setAllComplaints(list),
      () => {}
    );

    return () => {
      unsubComplaint();
      unsubHistory();
      unsubWiremen();
      unsubAll();
    };
  }, [complaintId]);

  const handleOpenMaps = async () => {
    try {
      await openCoordinatesInMaps(
        complaint?.latitude,
        complaint?.longitude,
        `Pole ${complaint?.poleId || ''}`
      );
    } catch (err) {
      Alert.alert('Map Error', err.message);
    }
  };

  const handleAssignConfirm = async (wireman) => {
    setActionLoading(true);
    try {
      await assignWiremanToComplaint({
        complaintId,
        wiremanId: wireman.uid,
        wiremanName: wireman.name,
        adminId: user.uid,
        adminName: userProfile?.name || 'Administrator',
      });
      setAssignModalOpen(false);
      Alert.alert('Assigned', `Complaint assigned to ${wireman.name}.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerify = () => {
    Alert.alert(
      'Verify & Close Complaint',
      'Confirm that the repair photograph and work meet municipal standards?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify & Close',
          onPress: async () => {
            setActionLoading(true);
            try {
              await verifyAndCloseComplaint({
                complaintId,
                adminId: user.uid,
                adminName: userProfile?.name || 'Administrator',
              });
              Alert.alert('Verified', 'Complaint has been verified and closed.');
            } catch (err) {
              Alert.alert('Verification Failed', err.message);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleReasonSubmit = async () => {
    if (!reasonText.trim()) {
      Alert.alert('Reason Required', 'Please enter a reason before confirming.');
      return;
    }

    setActionLoading(true);
    try {
      if (reasonModalMode === 'reject') {
        await rejectComplaint({
          complaintId,
          reason: reasonText,
          adminId: user.uid,
          adminName: userProfile?.name || 'Administrator',
        });
        Alert.alert('Rejected', 'Complaint has been rejected and citizen notified.');
      } else if (reasonModalMode === 'reopen') {
        await reopenComplaint({
          complaintId,
          reason: reasonText,
          adminId: user.uid,
          adminName: userProfile?.name || 'Administrator',
        });
        Alert.alert('Reopened', 'Complaint has been reopened for further repair.');
      }
      setReasonModalMode(null);
      setReasonText('');
    } catch (err) {
      Alert.alert('Action Failed', err.message);
    } finally {
      setActionLoading(false);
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
          subtitle={complaintId || 'Complaint Inspection'}
          dark
        />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : !complaint ? (
        <View style={styles.pad}>
          <AppCard style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Complaint Not Found</Text>
          </AppCard>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <AppCard style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.flex}>
                <Text style={styles.complaintId}>{complaint.complaintId}</Text>
                <Text style={styles.dateText}>
                  Registered: {formatDateTime(complaint.createdAt)}
                </Text>
              </View>
              <StatusBadge status={complaint.status} />
            </View>

            <Text style={styles.issueTitle}>{complaint.issueType}</Text>
            <Text style={styles.descriptionText}>{complaint.description}</Text>

            <View style={styles.divider} />

            <InfoRow label="Pole ID" value={complaint.poleId} />
            <InfoRow label="Citizen" value={complaint.citizenName} />
            <InfoRow
              label="Zone / Ward"
              value={`${complaint.zone} • ${complaint.ward}`}
            />
            <InfoRow
              label="Assigned Wireman"
              value={complaint.assignedWiremanName || 'Unassigned'}
            />
            {complaint.startedAt ? (
              <InfoRow
                label="Repair Started"
                value={formatDateTime(complaint.startedAt)}
              />
            ) : null}
            {complaint.completedAt ? (
              <InfoRow
                label="Repair Completed"
                value={formatDateTime(complaint.completedAt)}
              />
            ) : null}
            {complaint.rejectionReason ? (
              <InfoRow
                label="Rejection Reason"
                value={complaint.rejectionReason}
              />
            ) : null}

            <ComplaintMapPreview
              latitude={complaint.latitude}
              longitude={complaint.longitude}
              poleId={complaint.poleId}
              title={complaint.issueType}
            />

            {complaint.complaintPhotoBase64 ? (
              <View style={styles.photoBox}>
                <Text style={styles.photoLabel}>Original Citizen Photograph</Text>
                <Image
                  source={{
                    uri: formatBase64DataUri(complaint.complaintPhotoBase64),
                  }}
                  style={styles.photo}
                  resizeMode="cover"
                />
              </View>
            ) : null}
          </AppCard>

          {complaint.repairDescription || complaint.repairPhotoBase64 ? (
            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>Repair Inspection</Text>
              {complaint.repairDescription ? (
                <Text style={styles.repairDesc}>
                  {complaint.repairDescription}
                </Text>
              ) : null}
              {complaint.repairPhotoBase64 ? (
                <View style={styles.photoBox}>
                  <Text style={styles.photoLabel}>
                    Wireman Completion Photograph
                  </Text>
                  <Image
                    source={{
                      uri: formatBase64DataUri(complaint.repairPhotoBase64),
                    }}
                    style={styles.photo}
                    resizeMode="cover"
                  />
                </View>
              ) : null}
            </AppCard>
          ) : null}

          {complaint.status === COMPLAINT_STATUS.PENDING ? (
            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>Administrative Actions</Text>
              <AppButton
                title="Assign Wireman"
                onPress={() => setAssignModalOpen(true)}
                icon="account-hard-hat-outline"
                style={styles.actionBtn}
              />
              <AppButton
                title="Reject Complaint"
                onPress={() => {
                  setReasonText('');
                  setReasonModalMode('reject');
                }}
                variant="danger"
                icon="close-circle-outline"
              />
            </AppCard>
          ) : null}

          {complaint.status === COMPLAINT_STATUS.COMPLETED ? (
            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>Completion Verification</Text>
              <AppButton
                title="Verify and Close"
                onPress={handleVerify}
                loading={actionLoading}
                icon="check-decagram-outline"
                style={styles.actionBtn}
              />
              <AppButton
                title="Reopen Complaint"
                onPress={() => {
                  setReasonText('');
                  setReasonModalMode('reopen');
                }}
                variant="outline"
                icon="refresh"
              />
            </AppCard>
          ) : null}

          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Complaint History</Text>
            <ComplaintTimeline
              history={history}
              repairPhotoBase64={complaint.repairPhotoBase64}
            />
          </AppCard>
        </ScrollView>
      )}

      <AssignWiremanModal
        visible={assignModalOpen}
        complaint={complaint}
        wiremen={wiremen}
        complaints={allComplaints}
        loading={actionLoading}
        onClose={() => setAssignModalOpen(false)}
        onConfirm={handleAssignConfirm}
      />

      <Modal
        visible={Boolean(reasonModalMode)}
        transparent
        animationType="fade"
        onRequestClose={() => setReasonModalMode(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.reasonModal}>
            <Text style={styles.modalTitle}>
              {reasonModalMode === 'reject'
                ? 'Reject Complaint'
                : 'Reopen Complaint'}
            </Text>
            <AppInput
              label={
                reasonModalMode === 'reject'
                  ? 'Rejection Reason'
                  : 'Reopen Reason'
              }
              placeholder="Enter clear administrative reason..."
              value={reasonText}
              onChangeText={setReasonText}
              multiline
              numberOfLines={3}
              autoCapitalize="sentences"
              required
            />
            <View style={styles.modalActions}>
              <AppButton
                title="Cancel"
                onPress={() => setReasonModalMode(null)}
                variant="outline"
                style={styles.modalBtn}
              />
              <AppButton
                title="Confirm"
                onPress={handleReasonSubmit}
                variant={reasonModalMode === 'reject' ? 'danger' : 'primary'}
                loading={actionLoading}
                style={styles.modalBtn}
              />
            </View>
          </View>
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
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  complaintId: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    fontSize: 15,
  },
  dateText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  issueTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  descriptionText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.surfaceAlt,
    marginVertical: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs + 2,
  },
  infoLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  infoValue: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: SPACING.md,
  },
  mapsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  mapsTextCol: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  mapsLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
  },
  mapsLink: {
    ...TYPOGRAPHY.label,
    color: COLORS.secondary,
  },
  photoBox: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  photoLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.primary,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
  },
  photo: {
    width: '100%',
    height: 210,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  repairDesc: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  actionBtn: {
    marginBottom: SPACING.sm + 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  reasonModal: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  modalBtn: {
    flex: 1,
  },
});
