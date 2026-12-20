import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { loginSchema } from '../../utils/validationSchemas';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function LoginScreen({ navigation }) {
  const { signIn, isLoading, authError, clearError } = useAuth();
  const [otpNoticeVisible, setOtpNoticeVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    clearError();
    await signIn(data.identifier, data.password);
  };

  const handleOtpPress = () => {
    setOtpNoticeVisible(true);
    Alert.alert(
      'OTP Login Configuration',
      'Phone OTP authentication requires Firebase Phone Auth configuration in Phase 2. Please sign in with your registered email and password.',
      [{ text: 'OK' }]
    );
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
          <View style={styles.brandingSection}>
            <MunicipalBranding variant="full" />
          </View>

          <AppCard style={styles.card}>
            <Text style={styles.cardTitle}>Sign In</Text>
            <Text style={styles.cardSubtitle}>
              Access your Citizen, Wireman, or Municipal Admin portal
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
              name="identifier"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Email or Mobile Number"
                  placeholder="Enter email or 10-digit mobile number"
                  value={value}
                  onChangeText={(text) => {
                    if (authError) clearError();
                    onChange(text);
                  }}
                  onBlur={onBlur}
                  error={errors.identifier?.message}
                  leftIcon="account-outline"
                  keyboardType="email-address"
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
                  placeholder="Enter your password"
                  value={value}
                  onChangeText={(text) => {
                    if (authError) clearError();
                    onChange(text);
                  }}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  leftIcon="lock-outline"
                  secureTextEntry
                  required
                />
              )}
            />

            <TouchableOpacity
              onPress={() => {
                clearError();
                navigation.navigate('ForgotPassword');
              }}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotLinkText}>Forgot Password?</Text>
            </TouchableOpacity>

            <AppButton
              title="Sign In"
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              icon="login"
              style={styles.signInButton}
            />

            <AppButton
              title="Login with OTP"
              onPress={handleOtpPress}
              variant="outline"
              icon="cellphone-key"
              disabled={isLoading}
              style={styles.otpButton}
            />

            {otpNoticeVisible ? (
              <Text style={styles.otpHint}>
                OTP login will be enabled once Firebase Phone Auth is configured.
              </Text>
            ) : null}

            <View style={styles.roleNoteBox}>
              <MaterialCommunityIcons
                name="shield-check-outline"
                size={16}
                color={COLORS.secondary}
                style={styles.roleNoteIcon}
              />
              <Text style={styles.roleNoteText}>
                Your account role (Citizen, Wireman, or Admin) is verified automatically from your municipal profile.
              </Text>
            </View>
          </AppCard>

          <View style={styles.registerRow}>
            <Text style={styles.registerPrompt}>New citizen? </Text>
            <TouchableOpacity
              onPress={() => {
                clearError();
                navigation.navigate('Register');
              }}
            >
              <Text style={styles.registerLink}>Register Citizen Account</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerText}>
            Ichalkaranji Municipal Corporation • Street Light Department
          </Text>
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
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
    justifyContent: 'center',
  },
  brandingSection: {
    marginBottom: SPACING.md,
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: SPACING.lg,
    marginTop: -SPACING.xs,
  },
  forgotLinkText: {
    ...TYPOGRAPHY.label,
    color: COLORS.secondary,
  },
  signInButton: {
    marginBottom: SPACING.sm + 2,
  },
  otpButton: {
    marginBottom: SPACING.sm,
  },
  otpHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  roleNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.secondaryLight,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm + 2,
    marginTop: SPACING.sm,
  },
  roleNoteIcon: {
    marginRight: SPACING.sm,
    marginTop: 1,
  },
  roleNoteText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    flex: 1,
    lineHeight: 17,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.xl,
  },
  registerPrompt: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  registerLink: {
    ...TYPOGRAPHY.label,
    color: COLORS.secondary,
    fontSize: 14,
  },
  footerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.lg,
  },
});
