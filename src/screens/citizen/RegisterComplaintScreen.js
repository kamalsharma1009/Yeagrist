import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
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
  Camera,
  Image as ImageIcon,
  Crosshair,
  ExternalLink,
  Trash2,
  CheckCircle2,
} from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import { complaintSchema } from '../../utils/validationSchemas';
import { ISSUE_TYPES } from '../../constants/complaintStatus';
import { DEFAULT_ZONES } from '../../constants/zones';
import {
  createComplaint,
  getActiveZones,
} from '../../services/complaintService';
import {
  getCurrentCoordinates,
  openCoordinatesInMaps,
} from '../../services/locationService';
import {
  captureImageWithCamera,
  selectImageFromGallery,
} from '../../services/imageService';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppInput from '../../components/common/AppInput';
import AppDropdown from '../../components/common/AppDropdown';
import AppButton from '../../components/common/AppButton';
import {
  StepProgressBar,
  AnimatedProgressBar,
} from '../../components/common/ProgressIndicators';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function RegisterComplaintScreen({ navigation }) {
  const { user, userProfile } = useAuth();
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [imageError, setImageError] = useState(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(complaintSchema),
    defaultValues: {
      poleId: '',
      zone: userProfile?.zone || '',
      ward: userProfile?.ward || '',
      issueType: '',
      description: '',
    },
  });

  useEffect(() => {
    let mounted = true;
    getActiveZones().then((list) => {
      if (mounted && list.length) setZones(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const poleId = watch('poleId');
  const selectedZone = watch('zone');
  const selectedWard = watch('ward');
  const issueType = watch('issueType');
  const description = watch('description');

  const currentStep = useMemo(() => {
    if (!poleId?.trim() || !selectedZone || !selectedWard) return 0;
    if (!issueType || !description?.trim()) return 1;
    if (!coords) return 2;
    if (!photo) return 3;
    return 4;
  }, [poleId, selectedZone, selectedWard, issueType, description, coords, photo]);

  const zoneOptions = useMemo(() => zones.map((z) => z.zoneName), [zones]);

  const wardOptions = useMemo(() => {
    const found = zones.find((z) => z.zoneName === selectedZone);
    return found?.wards || [];
  }, [zones, selectedZone]);

  const handleGetLocation = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const result = await getCurrentCoordinates();
      setCoords(result);
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setLocating(false);
    }
  };

  const handleOpenMaps = async () => {
    if (!coords) return;
    try {
      await openCoordinatesInMaps(
        coords.latitude,
        coords.longitude,
        'Street Light Pole Location'
      );
    } catch (err) {
      Alert.alert('Map Error', err.message);
    }
  };

  const handlePickImage = async (source) => {
    setProcessingImage(true);
    setImageError(null);
    try {
      const result =
        source === 'camera'
          ? await captureImageWithCamera()
          : await selectImageFromGallery();
      if (result) {
        setPhoto(result);
      }
    } catch (err) {
      setImageError(err.message);
    } finally {
      setProcessingImage(false);
    }
  };

  const onSubmit = async (data) => {
    if (!user?.uid) {
      Alert.alert('Session Error', 'Please sign in again to submit a complaint.');
      return;
    }

    setSubmitting(true);
    try {
      const complaintId = await createComplaint({
        citizenId: user.uid,
        citizenName: userProfile?.name || user.displayName || 'Citizen',
        poleId: data.poleId,
        zone: data.zone,
        ward: data.ward,
        issueType: data.issueType,
        description: data.description,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        complaintPhotoBase64: photo?.base64 ?? null,
      });

      Alert.alert(
        'Complaint Registered',
        `Your complaint ${complaintId} has been submitted and is now Pending review.`,
        [
          {
            text: 'View Complaint',
            onPress: () => navigation.replace('ComplaintDetail', { complaintId }),
          },
        ]
      );
    } catch (err) {
      Alert.alert(
        'Submission Failed',
        err?.message || 'Unable to register complaint. Please try again.'
      );
    } finally {
      setSubmitting(false);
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
          subtitle="Register Complaint"
          dark
        />
      </View>

      <View style={styles.progressHeader}>
        <StepProgressBar
          steps={['Pole', 'Issue', 'Location', 'Photo', 'Review']}
          currentStep={currentStep}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Section 1: Pole Information */}
          <AppCard style={styles.card}>
            <Text style={styles.stepTag}>STEP 1 OF 5</Text>
            <Text style={styles.sectionTitle}>Pole Information</Text>
            <Text style={styles.helperText}>
              Identify the street light pole number and its municipal zone/ward.
            </Text>

            <Controller
              control={control}
              name="poleId"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Pole ID"
                  placeholder="e.g., POLE-A-104"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.poleId?.message}
                  leftIcon="lightbulb-outline"
                  autoCapitalize="characters"
                  required
                />
              )}
            />

            <Controller
              control={control}
              name="zone"
              render={({ field: { value } }) => (
                <AppDropdown
                  label="Zone"
                  placeholder="Select Zone"
                  value={value}
                  options={zoneOptions}
                  onSelect={(val) => {
                    setValue('zone', val, { shouldValidate: true });
                    setValue('ward', '', { shouldValidate: false });
                  }}
                  error={errors.zone?.message}
                  leftIcon="map-marker-radius-outline"
                  required
                />
              )}
            />

            <Controller
              control={control}
              name="ward"
              render={({ field: { value } }) => (
                <AppDropdown
                  label="Ward"
                  placeholder={selectedZone ? 'Select Ward' : 'Select Zone first'}
                  value={value}
                  options={wardOptions}
                  onSelect={(val) =>
                    setValue('ward', val, { shouldValidate: true })
                  }
                  disabled={!selectedZone}
                  error={errors.ward?.message}
                  leftIcon="home-city-outline"
                  required
                />
              )}
            />
          </AppCard>

          {/* Section 2: Issue Details */}
          <AppCard style={styles.card}>
            <Text style={styles.stepTag}>STEP 2 OF 5</Text>
            <Text style={styles.sectionTitle}>Issue Details</Text>
            <Text style={styles.helperText}>
              Select the fault category and describe the issue clearly.
            </Text>

            <Controller
              control={control}
              name="issueType"
              render={({ field: { value } }) => (
                <AppDropdown
                  label="Issue Type"
                  placeholder="Select Issue Type"
                  value={value}
                  options={ISSUE_TYPES}
                  onSelect={(val) =>
                    setValue('issueType', val, { shouldValidate: true })
                  }
                  error={errors.issueType?.message}
                  leftIcon="alert-outline"
                  required
                />
              )}
            />

            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Description"
                  placeholder="Describe the street light fault and nearby landmark..."
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.description?.message}
                  multiline
                  numberOfLines={4}
                  autoCapitalize="sentences"
                  required
                />
              )}
            />
          </AppCard>

          {/* Section 3: Location */}
          <AppCard style={styles.card}>
            <Text style={styles.stepTag}>STEP 3 OF 5</Text>
            <Text style={styles.sectionTitle}>Location</Text>
            <Text style={styles.helperText}>
              Capture GPS coordinates so the assigned wireman can navigate directly to the pole.
            </Text>

            <AppButton
              title={coords ? 'Refresh GPS Location' : 'Capture Current Location'}
              onPress={handleGetLocation}
              loading={locating}
              variant="outline"
              icon={Crosshair}
            />

            {locationError ? (
              <Text style={styles.errorText}>{locationError}</Text>
            ) : null}

            {coords ? (
              <View style={styles.coordsBox}>
                <View style={styles.coordsInfo}>
                  <Text style={styles.coordsLabel}>Captured Coordinates</Text>
                  <Text style={styles.coordsValue}>
                    {coords.latitude}, {coords.longitude}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={handleOpenMaps}
                  style={styles.mapLinkBtn}
                >
                  <Text style={styles.mapLinkText}>Maps</Text>
                  <ExternalLink size={14} color={COLORS.deepForest} />
                </TouchableOpacity>
              </View>
            ) : null}
          </AppCard>

          {/* Section 4: Photograph */}
          <AppCard style={styles.card}>
            <Text style={styles.stepTag}>STEP 4 OF 5</Text>
            <Text style={styles.sectionTitle}>Photograph</Text>
            <Text style={styles.helperText}>
              Photos are automatically compressed for fast, reliable municipal upload.
            </Text>

            <View style={styles.photoActions}>
              <AppButton
                title="Camera"
                onPress={() => handlePickImage('camera')}
                loading={processingImage}
                variant="outline"
                icon={Camera}
                style={styles.halfBtn}
              />
              <AppButton
                title="Gallery"
                onPress={() => handlePickImage('gallery')}
                loading={processingImage}
                variant="outline"
                icon={ImageIcon}
                style={styles.halfBtn}
              />
            </View>

            {processingImage ? (
              <View style={styles.uploadProgressWrap}>
                <Text style={styles.uploadProgressText}>
                  Compressing photograph...
                </Text>
                <AnimatedProgressBar progress={0.75} height={6} />
              </View>
            ) : null}

            {imageError ? (
              <Text style={styles.errorText}>{imageError}</Text>
            ) : null}

            {photo ? (
              <View style={styles.previewBox}>
                <Image
                  source={{ uri: photo.base64 }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
                <View style={styles.previewFooter}>
                  <Text style={styles.sizeText}>
                    Ready • Compressed to {photo.sizeKB} KB
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPhoto(null)}
                    style={styles.removeBtn}
                  >
                    <Trash2 size={15} color={COLORS.error} />
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </AppCard>

          {/* Section 5: Review and Submit */}
          <AppCard variant="dark" style={styles.reviewCard}>
            <Text style={styles.reviewStepTag}>STEP 5 OF 5</Text>
            <Text style={styles.reviewTitle}>Review & Submit</Text>
            <View style={styles.reviewRow}>
              <Text style={styles.reviewLbl}>Pole ID</Text>
              <Text style={styles.reviewVal}>
                {poleId?.trim() ? poleId.trim().toUpperCase() : '—'}
              </Text>
            </View>
            <View style={styles.reviewRow}>
              <Text style={styles.reviewLbl}>Zone / Ward</Text>
              <Text style={styles.reviewVal}>
                {selectedZone && selectedWard
                  ? `${selectedZone} • ${selectedWard}`
                  : '—'}
              </Text>
            </View>
            <View style={styles.reviewRow}>
              <Text style={styles.reviewLbl}>Issue</Text>
              <Text style={styles.reviewVal}>{issueType || '—'}</Text>
            </View>
            <View style={styles.reviewRow}>
              <Text style={styles.reviewLbl}>GPS & Photo</Text>
              <Text style={styles.reviewVal}>
                {coords ? 'GPS Attached' : 'No GPS'} •{' '}
                {photo ? 'Photo Attached' : 'No Photo'}
              </Text>
            </View>

            <AppButton
              title="Submit Complaint"
              onPress={handleSubmit(onSubmit)}
              loading={submitting}
              variant="lime"
              size="lg"
              icon={CheckCircle2}
              style={styles.submitBtn}
            />
          </AppCard>
        </ScrollView>
      </KeyboardAvoidingView>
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
    backgroundColor: COLORS.background,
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
  progressHeader: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  stepTag: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.secondary,
    marginBottom: 4,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.deepForest,
    marginBottom: 2,
  },
  helperText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
    lineHeight: 18,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    marginTop: SPACING.sm,
  },
  coordsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: 'rgba(53, 127, 91, 0.25)',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  coordsInfo: {
    flex: 1,
  },
  coordsLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  coordsValue: {
    ...TYPOGRAPHY.label,
    color: COLORS.deepForest,
    marginTop: 2,
  },
  mapLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  mapLinkText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  photoActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  halfBtn: {
    flex: 1,
  },
  uploadProgressWrap: {
    marginTop: SPACING.md,
    gap: 6,
  },
  uploadProgressText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontFamily: FONTS.bodyMedium,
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
    height: 200,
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
    fontFamily: FONTS.bodyMedium,
    color: COLORS.secondary,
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
  reviewCard: {
    marginBottom: SPACING.md,
  },
  reviewStepTag: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.electricLime,
    marginBottom: 4,
  },
  reviewTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textOnDark,
    marginBottom: SPACING.md,
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  reviewLbl: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnDarkMuted,
  },
  reviewVal: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.textOnDark,
    textAlign: 'right',
    flex: 1,
    marginLeft: SPACING.md,
  },
  submitBtn: {
    marginTop: SPACING.lg,
  },
});
