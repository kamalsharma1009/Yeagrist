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
import { MaterialCommunityIcons } from '@expo/vector-icons';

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
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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

  const selectedZone = watch('zone');

  const zoneOptions = useMemo(
    () => zones.map((z) => z.zoneName),
    [zones]
  );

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
        `Your complaint ${complaintId} has been submitted successfully and is now Pending review.`,
        [
          {
            text: 'View My Complaints',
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
          <MaterialCommunityIcons
            name="arrow-left"
            size={22}
            color={COLORS.textOnPrimary}
          />
        </TouchableOpacity>
        <MunicipalBranding
          variant="compact"
          subtitle="Register Street Light Complaint"
          dark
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
          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Pole & Issue Details</Text>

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
                  placeholder="Describe the street light problem and nearby landmark..."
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

          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>GPS Location</Text>
            <Text style={styles.helperText}>
              Capture your current coordinates so the wireman can locate the pole accurately.
            </Text>

            <AppButton
              title={coords ? 'Update Current Location' : 'Get Current Location'}
              onPress={handleGetLocation}
              loading={locating}
              variant="outline"
              icon="crosshairs-gps"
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
                  <MaterialCommunityIcons
                    name="google-maps"
                    size={18}
                    color={COLORS.secondary}
                  />
                  <Text style={styles.mapLinkText}>Open Maps</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </AppCard>

          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Upload Photograph</Text>
            <Text style={styles.helperText}>
              Images are automatically compressed before saving to Firestore.
            </Text>

            <View style={styles.photoActions}>
              <AppButton
                title="Camera"
                onPress={() => handlePickImage('camera')}
                loading={processingImage}
                variant="outline"
                icon="camera-outline"
                style={styles.halfBtn}
              />
              <AppButton
                title="Gallery"
                onPress={() => handlePickImage('gallery')}
                loading={processingImage}
                variant="outline"
                icon="image-outline"
                style={styles.halfBtn}
              />
            </View>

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
                    Compressed size: {photo.sizeKB} KB
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPhoto(null)}
                    style={styles.removeBtn}
                  >
                    <MaterialCommunityIcons
                      name="delete-outline"
                      size={16}
                      color={COLORS.error}
                    />
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </AppCard>

          <AppButton
            title="Submit Complaint"
            onPress={handleSubmit(onSubmit)}
            loading={submitting}
            icon="check-circle-outline"
            style={styles.submitBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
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
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  helperText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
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
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.sm,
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
    color: COLORS.primary,
    marginTop: 2,
  },
  mapLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mapLinkText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.secondary,
    marginLeft: 4,
  },
  photoActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  halfBtn: {
    flex: 1,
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
    padding: SPACING.sm + 2,
    backgroundColor: COLORS.surface,
  },
  sizeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  removeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '600',
    marginLeft: 4,
  },
  submitBtn: {
    marginTop: SPACING.xs,
  },
});
