import React, { useState } from 'react';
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
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import { forgotPasswordSchema } from '../../utils/validationSchemas';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function ForgotPasswordScreen({ navigation }) {
  const { sendPasswordReset, isLoading, authError, clearError } = useAuth();
  const [resetSent, setResetSent] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data) => {
    clearError();
    setResetSent(false);
    const result = await sendPasswordReset(data.email);
    if (result?.success) {
      setResetSent(true);
    }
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
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              accessibilityLabel="Back to Sign In"
            >
              <ArrowLeft size={20} color={COLORS.textOnDark} />
            </TouchableOpacity>
            <MunicipalBranding
              variant="compact"
              subtitle="Account Recovery"
              dark
            />
          </View>

          <AppCard variant="dark" style={styles.card}>
            <Text style={styles.cardTitle}>Reset Password</Text>
            <Text style={styles.cardSubtitle}>
              Enter your registered email address to receive password reset instructions.
            </Text>

            {resetSent ? (
              <View style={styles.successBanner}>
                <CheckCircle2 size={17} color={COLORS.electricLime} />
                <Text style={styles.successBannerText}>
                  Password reset instructions have been sent to your registered email address.
                </Text>
              </View>
            ) : null}

            {authError ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={17} color={COLORS.error} />
                <Text style={styles.errorBannerText}>{authError}</Text>
              </View>
            ) : null}

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Registered Email"
                  placeholder="name@example.com"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  leftIcon="email-outline"
                  keyboardType="email-address"
                  dark
                  required
                />
              )}
            />

            <AppButton
              title="Send Reset Link"
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              variant="lime"
              icon="email-send-outline"
              style={styles.submitButton}
            />

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backToLogin}
            >
              <Text style={styles.backToLoginText}>Return to Sign In</Text>
            </TouchableOpacity>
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
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.darkSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  card: {
    padding: SPACING.xl,
  },
  cardTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textOnDark,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnDarkMuted,
    marginTop: 4,
    marginBottom: SPACING.lg,
    lineHeight: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217, 107, 101, 0.14)',
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 4,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  errorBannerText: {
    ...TYPOGRAPHY.caption,
    color: '#F6ABA7',
    flex: 1,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(200, 243, 106, 0.12)',
    borderWidth: 1,
    borderColor: COLORS.electricLime,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 4,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  successBannerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.electricLime,
    flex: 1,
  },
  submitButton: {
    marginTop: SPACING.sm,
  },
  backToLogin: {
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  backToLoginText: {
    ...TYPOGRAPHY.label,
    color: COLORS.electricLime,
  },
});
