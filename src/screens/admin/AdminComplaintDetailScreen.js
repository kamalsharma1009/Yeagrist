import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  HardHat,
  XCircle,
  UserX,
  CheckCircle2,
  RefreshCw,
  Star,
} from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import {
  assignWiremanToComplaint,
  cancelComplaintAssignment,
  getFeedbackByComplaintId,
  rejectComplaint,
  reopenComplaint,
  subscribeToAllComplaints,
  subscribeToComplaintById,
  subscribeToComplaintHistory,
  verifyAndCloseComplaint,
} from '../../services/complaintService';
import { subscribeToUsersByRole } from '../../services/userService';
import { formatBase64DataUri } from '../../services/imageService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { ROLES } from '../../constants/roles';
import { formatDateTime } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatusBadge from '../../components/common/StatusBadge';
import ComplaintTimeline from '../../components/common/ComplaintTimeline';
import ComplaintMapPreview from '../../components/common/ComplaintMapPreview';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
import AssignWiremanModal from '../../components/modals/AssignWiremanModal';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
  const [reasonModalMode, setReasonModalMode] = useState(null); // 'reject' | 'reopen' | 'cancel' | null
  const [reasonText, setReasonText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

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

  useEffect(() => {
    if (complaint?.status === COMPLAINT_STATUS.VERIFIED && complaintId) {
      getFeedbackByComplaintId(complaintId)
        .then((fb) => setFeedback(fb))
        .catch(() => {});
    }
  }, [complaint?.status, complaintId]);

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
      } else if (reasonModalMode === 'cancel') {
        await cancelComplaintAssignment({
          complaintId,
          reason: reasonText,
          adminId: user.uid,
          adminName: userProfile?.name || 'Administrator',
        });
        Alert.alert('Assignment Cancelled', 'Complaint returned to Pending.');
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
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={COLORS.textOnDark} />
        </TouchableOpacity>
        <MunicipalBranding
          variant="compact"
          subtitle={complaintId || 'Complaint Inspection'}
          dark
        />
      </View>

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={2} />
          </View>
        ) : !complaint ? (
          <View style={styles.pad}>
            <EmptyState
              type="no-complaints"
              title="Complaint Not Found"
              subtitle="This complaint record could not be loaded."
            />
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
                  <Text style={styles.photoLabel}>
                    Original Citizen Photograph
                  </Text>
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
              <AppCard variant="dark" style={styles.card}>
                <Text style={styles.darkSectionTitle}>Administrative Actions</Text>
                <AppButton
                  title="Assign Wireman"
                  onPress={() => setAssignModalOpen(true)}
                  variant="lime"
                  icon={HardHat}
                  style={styles.actionBtn}
                />
                <AppButton
                  title="Reject Complaint"
                  onPress={() => {
                    setReasonText('');
                    setReasonModalMode('reject');
                  }}
                  variant="danger"
                  icon={XCircle}
                />
              </AppCard>
            ) : null}

            {complaint.status === COMPLAINT_STATUS.ASSIGNED ? (
              <AppCard style={styles.card}>
                <Text style={styles.sectionTitle}>Assignment Controls</Text>
                <AppButton
                  title="Cancel Assignment"
                  onPress={() => {
                    setReasonText('');
                    setReasonModalMode('cancel');
                  }}
                  variant="outline"
                  icon={UserX}
                />
              </AppCard>
            ) : null}

            {complaint.status === COMPLAINT_STATUS.COMPLETED ? (
              <AppCard variant="dark" style={styles.card}>
                <Text style={styles.darkSectionTitle}>
                  Completion Verification
                </Text>
                <AppButton
                  title="Verify and Close"
                  onPress={handleVerify}
                  loading={actionLoading}
                  variant="lime"
                  icon={CheckCircle2}
                  style={styles.actionBtn}
                />
                <AppButton
                  title="Reopen Complaint"
                  onPress={() => {
                    setReasonText('');
                    setReasonModalMode('reopen');
                  }}
                  variant="secondary"
                  icon={RefreshCw}
                />
              </AppCard>
            ) : null}

            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>Complaint Timeline</Text>
              <ComplaintTimeline
                history={history}
                repairPhotoBase64={complaint.repairPhotoBase64}
              />
            </AppCard>

            {feedback ? (
              <AppCard style={styles.card}>
                <Text style={styles.sectionTitle}>Citizen Feedback</Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={20}
                      color={
                        star <= feedback.rating ? COLORS.warning : COLORS.border
                      }
                      fill={
                        star <= feedback.rating ? COLORS.warning : 'transparent'
                      }
                    />
                  ))}
                </View>
                <Text style={styles.descriptionText}>
                  {feedback.description}
                </Text>
              </AppCard>
            ) : null}
          </ScrollView>
        )}
      </View>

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
                : reasonModalMode === 'cancel'
                ? 'Cancel Assignment'
                : 'Reopen Complaint'}
            </Text>
            <AppInput
              label={
                reasonModalMode === 'reject'
                  ? 'Rejection Reason'
                  : reasonModalMode === 'cancel'
                  ? 'Cancellation Reason'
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
  contentWrap: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pad: {
    padding: SPACING.lg,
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
    fontFamily: FONTS.headingBold,
    color: COLORS.deepForest,
    fontSize: 15,
  },
  dateText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  issueTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.deepForest,
    marginBottom: SPACING.xs,
  },
  descriptionText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.surfaceAlt,
    marginVertical: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  infoLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  infoValue: {
    ...TYPOGRAPHY.body,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
    textAlign: 'right',
    flex: 1,
    marginLeft: SPACING.md,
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
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
  },
  photo: {
    width: '100%',
    height: 210,
  },
  darkSectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnDark,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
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
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 27, 25, 0.55)',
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
    color: COLORS.deepForest,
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
