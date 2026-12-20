import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

import { useAuth } from '../../context/AuthContext';
import {
  getComplaintFeedback,
  submitComplaintFeedback,
  subscribeToComplaintById,
  subscribeToComplaintHistory,
} from '../../services/complaintService';
import { formatBase64DataUri } from '../../services/imageService';
import { openCoordinatesInMaps } from '../../services/locationService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { feedbackSchema } from '../../utils/validationSchemas';
import { formatDateTime } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatusBadge from '../../components/common/StatusBadge';
import ComplaintTimeline from '../../components/common/ComplaintTimeline';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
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

export default function ComplaintDetailScreen({ route, navigation }) {
  const { complaintId } = route.params || {};
  const { user } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [existingFeedback, setExistingFeedback] = useState(null);
  const [rating, setRating] = useState(5);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(feedbackSchema),
    defaultValues: { description: '' },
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

  useEffect(() => {
    if (
      complaint?.status === COMPLAINT_STATUS.VERIFIED &&
      user?.uid &&
      complaintId
    ) {
      getComplaintFeedback(complaintId, user.uid)
        .then((fb) => setExistingFeedback(fb))
        .catch(() => {});
    }
  }, [complaint?.status, complaintId, user?.uid]);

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

  const onSubmitFeedback = async (data) => {
    if (!user?.uid || !complaintId) return;
    setSubmittingFeedback(true);
    try {
      await submitComplaintFeedback({
        complaintId,
        citizenId: user.uid,
        rating,
        description: data.description,
      });
      const saved = await getComplaintFeedback(complaintId, user.uid);
      setExistingFeedback(saved || { rating, description: data.description });
      Alert.alert('Thank You', 'Your feedback has been submitted.');
    } catch (err) {
      Alert.alert('Feedback Error', err.message);
    } finally {
      setSubmittingFeedback(false);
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
          <MaterialCommunityIcons
            name="arrow-left"
            size={22}
            color={COLORS.textOnPrimary}
          />
        </TouchableOpacity>
        <MunicipalBranding
          variant="compact"
          subtitle={complaintId || 'Complaint Details'}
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
            <InfoRow
              label="Zone / Ward"
              value={`${complaint.zone} • ${complaint.ward}`}
            />
            <InfoRow
              label="Assigned Wireman"
              value={complaint.assignedWiremanName || 'Not assigned yet'}
            />
            {complaint.rejectionReason ? (
              <InfoRow
                label="Rejection Reason"
                value={complaint.rejectionReason}
              />
            ) : null}

            {complaint.latitude != null && complaint.longitude != null ? (
              <TouchableOpacity
                onPress={handleOpenMaps}
                style={styles.mapsRow}
              >
                <MaterialCommunityIcons
                  name="google-maps"
                  size={20}
                  color={COLORS.secondary}
                />
                <View style={styles.mapsTextCol}>
                  <Text style={styles.mapsLabel}>
                    GPS: {complaint.latitude}, {complaint.longitude}
                  </Text>
                  <Text style={styles.mapsLink}>Open in Google Maps</Text>
                </View>
                <MaterialCommunityIcons
                  name="open-in-new"
                  size={18}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            ) : null}

            {complaint.complaintPhotoBase64 ? (
              <View style={styles.photoBox}>
                <Text style={styles.photoLabel}>Citizen Submitted Photograph</Text>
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

          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Complaint History</Text>
            <ComplaintTimeline
              history={history}
              repairPhotoBase64={complaint.repairPhotoBase64}
            />
          </AppCard>

          {complaint.status === COMPLAINT_STATUS.VERIFIED ? (
            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>Citizen Feedback</Text>
              {existingFeedback ? (
                <View>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <MaterialCommunityIcons
                        key={star}
                        name={star <= existingFeedback.rating ? 'star' : 'star-outline'}
                        size={24}
                        color={COLORS.accent}
                      />
                    ))}
                  </View>
                  <Text style={styles.feedbackText}>
                    {existingFeedback.description}
                  </Text>
                  <Text style={styles.feedbackSubmittedNote}>
                    Feedback submitted. Thank you!
                  </Text>
                </View>
              ) : (
                <View>
                  <Text style={styles.ratingPrompt}>
                    Rate the street light repair service:
                  </Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <TouchableOpacity
                        key={star}
                        onPress={() => setRating(star)}
                        style={styles.starBtn}
                      >
                        <MaterialCommunityIcons
                          name={star <= rating ? 'star' : 'star-outline'}
                          size={30}
                          color={COLORS.accent}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Controller
                    control={control}
                    name="description"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <AppInput
                        label="Feedback Description"
                        placeholder="Share your feedback on the repair..."
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.description?.message}
                        multiline
                        numberOfLines={3}
                        autoCapitalize="sentences"
                        required
                      />
                    )}
                  />

                  <AppButton
                    title="Submit Feedback"
                    onPress={handleSubmit(onSubmitFeedback)}
                    loading={submittingFeedback}
                    icon="send-outline"
                  />
                </View>
              )}
            </AppCard>
          ) : null}
        </ScrollView>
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
  ratingPrompt: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.xs,
  },
  starBtn: {
    padding: 2,
  },
  feedbackText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  feedbackSubmittedNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.success,
    fontWeight: '600',
  },
});
