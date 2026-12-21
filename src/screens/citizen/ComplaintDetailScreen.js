import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { ArrowLeft, Star, Send } from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import {
  getComplaintFeedback,
  submitComplaintFeedback,
  subscribeToComplaintById,
  subscribeToComplaintHistory,
} from '../../services/complaintService';
import { formatBase64DataUri } from '../../services/imageService';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { feedbackSchema } from '../../utils/validationSchemas';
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

function AnimatedStar({ filled, onPress }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <TouchableOpacity
      onPress={() => {
        scale.value = withSpring(1.25, { damping: 10 }, () => {
          scale.value = withSpring(1);
        });
        onPress();
      }}
      style={styles.starBtn}
      accessibilityRole="button"
    >
      <Animated.View style={animStyle}>
        <Star
          size={30}
          color={filled ? COLORS.warning : COLORS.border}
          fill={filled ? COLORS.warning : 'transparent'}
        />
      </Animated.View>
    </TouchableOpacity>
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
          <ArrowLeft size={20} color={COLORS.textOnDark} />
        </TouchableOpacity>
        <MunicipalBranding
          variant="compact"
          subtitle={complaintId || 'Complaint Details'}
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
              subtitle="This complaint record could not be located."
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
              <InfoRow
                label="Zone / Ward"
                value={`${complaint.zone} • ${complaint.ward}`}
              />
              <InfoRow
                label="Assigned Wireman"
                value={complaint.assignedWiremanName || 'Awaiting assignment'}
              />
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
              <Text style={styles.sectionTitle}>Complaint Timeline</Text>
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
                        <Star
                          key={star}
                          size={22}
                          color={
                            star <= existingFeedback.rating
                              ? COLORS.warning
                              : COLORS.border
                          }
                          fill={
                            star <= existingFeedback.rating
                              ? COLORS.warning
                              : 'transparent'
                          }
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
                        <AnimatedStar
                          key={star}
                          filled={star <= rating}
                          onPress={() => setRating(star)}
                        />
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
                      icon={Send}
                    />
                  </View>
                )}
              </AppCard>
            ) : null}
          </ScrollView>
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
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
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
    gap: SPACING.sm,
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
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.secondary,
  },
});
