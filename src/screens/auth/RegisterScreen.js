import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { registerSchema } from '../../utils/validationSchemas';
import { DEFAULT_ZONES } from '../../constants/zones';
import { getActiveZones } from '../../services/complaintService';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppInput from '../../components/common/AppInput';
import AppDropdown from '../../components/common/AppDropdown';
import AppButton from '../../components/common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function RegisterScreen({ navigation }) {
  const { registerCitizen, isLoading, authError, clearError } = useAuth();
  const [zones, setZones] = useState(DEFAULT_ZONES);

  useEffect(() => {
    let mounted = true;
    getActiveZones().then((list) => {
      if (mounted && list.length) setZones(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      zone: '',
      ward: '',
      password: '',
      confirmPassword: '',
    },
  });

  const selectedZone = watch('zone');

  const zoneOptions = useMemo(
    () => zones.filter((z) => z.isActive !== false).map((z) => z.zoneName),
    [zones]
  );

  const wardOptions = useMemo(() => {
    const found = zones.find((z) => z.zoneName === selectedZone);
    return found ? found.wards : [];
  }, [zones, selectedZone]);

  const onSubmit = async (data) => {
    clearError();
    await registerCitizen(data);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              accessibilityLabel="Go back to sign in"
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={22}
                color={COLORS.primary}
              />
            </TouchableOpacity>
            <MunicipalBranding variant="compact" subtitle="Citizen Registration" />
          </View>

          <AppCard style={styles.card}>
            <Text style={styles.cardTitle}>Create Citizen Account</Text>
            <Text style={styles.cardSubtitle}>
              Register to submit and track street-light complaints in Ichalkaranji
            </Text>

            {authError ? (
              <View style={styles.errorBanner}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={COLORS.error}
                  style={styles.errorIcon}
                />
                <Text style={styles.errorBannerText}>{authError}</Text>
              </View>
            ) : null}

            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Full Name"
                  placeholder="Enter your full name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.name?.message}
                  leftIcon="account-outline"
                  autoCapitalize="words"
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
                  placeholder="name@example.com"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  leftIcon="email-outline"
                  keyboardType="email-address"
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
                  leftIcon="phone-outline"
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
                  label="Zone"
                  placeholder="Select your municipal zone"
                  value={value}
                  options={zoneOptions}
                  onSelect={(zoneName) => {
                    setValue('zone', zoneName, { shouldValidate: true });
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
                  placeholder={
                    selectedZone ? 'Select your ward' : 'Select a zone first'
                  }
                  value={value}
                  options={wardOptions}
                  onSelect={(wardName) =>
                    setValue('ward', wardName, { shouldValidate: true })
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
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Password"
                  placeholder="Minimum 6 characters"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  leftIcon="lock-outline"
                  secureTextEntry
                  required
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Confirm Password"
                  placeholder="Re-enter password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.confirmPassword?.message}
                  leftIcon="lock-check-outline"
                  secureTextEntry
                  required
                />
              )}
            />

            <View style={styles.infoBox}>
              <MaterialCommunityIcons
                name="information-outline"
                size={16}
                color={COLORS.secondary}
                style={styles.infoIcon}
              />
              <Text style={styles.infoText}>
                Public registration is for Citizens only. Wireman and Admin accounts are provisioned by Ichalkaranji Municipal Corporation.
              </Text>
            </View>

            <AppButton
              title="Register Citizen Account"
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              icon="account-plus-outline"
            />
          </AppCard>

          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already registered? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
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
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  card: {
    padding: SPACING.xl,
  },
  cardTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  errorIcon: {
    marginRight: SPACING.sm,
  },
  errorBannerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    flex: 1,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.lg,
  },
  infoIcon: {
    marginRight: SPACING.sm,
    marginTop: 1,
  },
  infoText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    flex: 1,
    lineHeight: 17,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.xl,
  },
  loginPrompt: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  loginLink: {
    ...TYPOGRAPHY.label,
    color: COLORS.secondary,
    fontSize: 14,
  },
});
