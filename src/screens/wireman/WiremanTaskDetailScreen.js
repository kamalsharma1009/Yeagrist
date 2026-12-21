import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  ArrowLeft,
  Navigation,
  Camera,
  Image as ImageIcon,
  Trash2,
  Wrench,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import {
  completeComplaintRepair,
  startComplaintRepair,
  subscribeToComplaintById,
  subscribeToComplaintHistory,
} from '../../services/complaintService';
import {
  captureImageWithCamera,
  formatBase64DataUri,
  selectImageFromGallery,
} from '../../services/imageService';
import { openCoordinatesInMaps } from '../../services/locationService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { repairCompletionSchema } from '../../utils/validationSchemas';
import { formatDateTime } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatusBadge from '../../components/common/StatusBadge';
import ComplaintTimeline from '../../components/common/ComplaintTimeline';
import ComplaintMapPreview from '../../components/common/ComplaintMapPreview';
import { StepProgressBar } from '../../components/common/ProgressIndicators';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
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

export default function WiremanTaskDetailScreen({ route, navigation }) {
  const { complaintId } = route.params || {};
  const { user, userProfile } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startingRepair, setStartingRepair] = useState(false);
  const [repairPhoto, setRepairPhoto] = useState(null);
  const [photoError, setPhotoError] = useState(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [submittingRepair, setSubmittingRepair] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(repairCompletionSchema),
    defaultValues: { repairDescription: '' },
  });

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

    return () => {
      unsubComplaint();
      unsubHistory();
    };
  }, [complaintId]);

  const isAssignedToCurrentWireman =
    complaint?.assignedWiremanId && complaint.assignedWiremanId === user?.uid;

  const repairStep = useMemo(() => {
    if (!complaint) return 0;
    if (complaint.status === COMPLAINT_STATUS.ASSIGNED) return 0;
    if (complaint.status === COMPLAINT_STATUS.IN_PROGRESS) return 1;
    return 2;
  }, [complaint]);

  const handleNavigate = async () => {
    try {
      await openCoordinatesInMaps(
        complaint?.latitude,
        complaint?.longitude,
        `Pole ${complaint?.poleId || ''}`
      );
    } catch (err) {
      Alert.alert('Navigation Error', err.message);
    }
  };

  const handleStartRepair = () => {
    Alert.alert(
      'Start Repair',
      `Confirm starting repair work on Pole ${complaint?.poleId}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Repair',
          onPress: async () => {
            setStartingRepair(true);
            try {
              await startComplaintRepair({
                complaintId,
                wiremanId: user.uid,
                wiremanName: userProfile?.name || user.displayName || 'Wireman',
              });
              Alert.alert(
                'Repair Started',
                'Status updated to In Progress and citizen notified.'
              );
            } catch (err) {
              Alert.alert('Action Failed', err.message);
            } finally {
              setStartingRepair(false);
            }
          },
        },
      ]
    );
  };

  const handlePickRepairPhoto = async (source) => {
    setProcessingPhoto(true);
    setPhotoError(null);
    try {
      const result =
        source === 'camera'
          ? await captureImageWithCamera()
          : await selectImageFromGallery();
      if (result) {
        setRepairPhoto(result);
      }
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setProcessingPhoto(false);
    }
  };

  const onSubmitRepair = async (data) => {
    if (!repairPhoto?.base64) {
      setPhotoError(
        'Completion photograph is mandatory before submitting repair.'
      );
      return;
    }

    setSubmittingRepair(true);
    try {
      await completeComplaintRepair({
        complaintId,
        wiremanId: user.uid,
        wiremanName: userProfile?.name || user.displayName || 'Wireman',
        repairDescription: data.repairDescription,
        repairPhotoBase64: repairPhoto.base64,
      });
      Alert.alert(
        'Repair Submitted',
        'Completion photograph and notes saved. Awaiting administrator verification.'
      );
    } catch (err) {
      Alert.alert('Submission Failed', err.message);
    } finally {
      setSubmittingRepair(false);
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
          subtitle={complaintId || 'Task Details'}
          dark
        />
      </View>

      {complaint ? (
        <View style={styles.progressBarWrap}>
          <StepProgressBar
            steps={['Assigned', 'In Progress', 'Completed']}
            currentStep={repairStep}
          />
        </View>
      ) : null}

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={2} />
          </View>
        ) : !complaint ? (
          <View style={styles.pad}>
            <EmptyState
              type="no-tasks"
              title="Task Not Found"
              subtitle="This task record could not be loaded."
            />
          </View>
        ) : (
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <AppCard style={styles.card}>
                <View style={styles.headerRow}>
                  <View style={styles.flex}>
                    <Text style={styles.complaintId}>
                      {complaint.complaintId}
                    </Text>
                    <Text style={styles.dateText}>
                      Assigned:{' '}
                      {formatDateTime(
                        complaint.assignedAt || complaint.createdAt
                      )}
                    </Text>
                  </View>
                  <StatusBadge status={complaint.status} />
                </View>

                <Text style={styles.issueTitle}>{complaint.issueType}</Text>
                <Text style={styles.descriptionText}>
                  {complaint.description}
                </Text>

                <View style={styles.divider} />

                <InfoRow label="Pole ID" value={complaint.poleId} />
                <InfoRow
                  label="Zone / Ward"
                  value={`${complaint.zone} • ${complaint.ward}`}
                />
                <InfoRow label="Citizen" value={complaint.citizenName} />

                {complaint.latitude != null && complaint.longitude != null ? (
                  <AppButton
                    title="Navigate to Pole Location"
                    onPress={handleNavigate}
                    variant="outline"
                    icon={Navigation}
                    style={styles.navBtn}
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
                      Citizen Submitted Photograph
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

              {isAssignedToCurrentWireman &&
              complaint.status === COMPLAINT_STATUS.ASSIGNED ? (
                <AppCard variant="dark" style={styles.card}>
                  <Text style={styles.darkSectionTitle}>Ready to Begin?</Text>
                  <Text style={styles.darkHelperText}>
                    Tap below once you arrive at Pole {complaint.poleId} to mark this repair In Progress.
                  </Text>
                  <AppButton
                    title="Start Repair"
                    onPress={handleStartRepair}
                    loading={startingRepair}
                    variant="lime"
                    size="lg"
                    icon={Wrench}
                  />
                </AppCard>
              ) : null}

              {isAssignedToCurrentWireman &&
              complaint.status === COMPLAINT_STATUS.IN_PROGRESS ? (
                <AppCard style={styles.card}>
                  <Text style={styles.sectionTitle}>Complete Repair</Text>
                  <Text style={styles.helperText}>
                    Record the work performed and attach a clear completion photograph.
                  </Text>

                  <Controller
                    control={control}
                    name="repairDescription"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <AppInput
                        label="Repair Description"
                        placeholder="e.g., Replaced faulty LED driver and tested pole supply..."
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.repairDescription?.message}
                        multiline
                        numberOfLines={3}
                        autoCapitalize="sentences"
                        required
                      />
                    )}
                  />

                  <Text style={styles.photoFieldLabel}>
                    Completion Photograph <Text style={styles.required}>*</Text>
                  </Text>
                  <View style={styles.photoActions}>
                    <AppButton
                      title="Camera"
                      onPress={() => handlePickRepairPhoto('camera')}
                      loading={processingPhoto}
                      variant="outline"
                      icon={Camera}
                      style={styles.halfBtn}
                    />
                    <AppButton
                      title="Gallery"
                      onPress={() => handlePickRepairPhoto('gallery')}
                      loading={processingPhoto}
                      variant="outline"
                      icon={ImageIcon}
                      style={styles.halfBtn}
                    />
                  </View>

                  {photoError ? (
                    <Text style={styles.errorText}>{photoError}</Text>
                  ) : null}

                  {repairPhoto ? (
                    <View style={styles.previewBox}>
                      <Image
                        source={{ uri: repairPhoto.base64 }}
                        style={styles.previewImage}
                        resizeMode="cover"
                      />
                      <View style={styles.previewFooter}>
                        <Text style={styles.sizeText}>
                          Compressed: {repairPhoto.sizeKB} KB
                        </Text>
                        <TouchableOpacity
                          onPress={() => setRepairPhoto(null)}
                          style={styles.removeBtn}
                        >
                          <Trash2 size={15} color={COLORS.error} />
                          <Text style={styles.removeText}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : null}

                  <AppButton
                    title="Submit Repair"
                    onPress={handleSubmit(onSubmitRepair)}
                    loading={submittingRepair}
                    size="lg"
                    icon={CheckCircle2}
                    style={styles.submitRepairBtn}
                  />
                </AppCard>
              ) : null}

              {complaint.status === COMPLAINT_STATUS.COMPLETED ? (
                <AppCard style={styles.noticeCard}>
                  <ShieldCheck size={22} color={COLORS.secondary} />
                  <Text style={styles.noticeText}>
                    Repair submitted. Awaiting verification and closure by the Municipal Administrator.
                  </Text>
                </AppCard>
              ) : null}

              <AppCard style={styles.card}>
                <Text style={styles.sectionTitle}>Repair Timeline</Text>
                <ComplaintTimeline
                  history={history}
                  repairPhotoBase64={complaint.repairPhotoBase64}
                />
              </AppCard>
            </ScrollView>
          </KeyboardAvoidingView>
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
  progressBarWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
  navBtn: {
    marginTop: SPACING.md,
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
    ...TYPOGRAPHY.h2,
    color: COLORS.textOnDark,
    marginBottom: 4,
  },
  darkHelperText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textOnDarkMuted,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
    marginBottom: SPACING.xs,
  },
  helperText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  photoFieldLabel: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  required: {
    color: COLORS.error,
  },
  photoActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  halfBtn: {
    flex: 1,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    marginTop: SPACING.sm,
  },
  previewBox: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewImage: {
    width: '100%',
    height: 190,
  },
  previewFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  sizeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontFamily: FONTS.bodyMedium,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  removeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontFamily: FONTS.bodySemiBold,
  },
  submitRepairBtn: {
    marginTop: SPACING.lg,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.secondary,
    marginBottom: SPACING.lg,
  },
  noticeText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.deepForest,
    flex: 1,
    lineHeight: 18,
  },
});
