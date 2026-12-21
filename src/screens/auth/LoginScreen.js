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
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { AlertCircle, ShieldCheck } from 'lucide-react-native';

import { useAuth } from '../../context/AuthContext';
import { loginSchema } from '../../utils/validationSchemas';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import AppInput from '../../components/common/AppInput';
import AppButton from '../../components/common/AppButton';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
      'Phone OTP authentication requires Firebase Phone Auth configuration. Please sign in with your registered email and password.',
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
          <Animated.View
            entering={FadeInDown.duration(350)}
            style={styles.brandingSection}
          >
            <MunicipalBranding variant="full" dark />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(90).duration(380)}>
            <AppCard variant="dark" style={styles.card}>
              <Text style={styles.cardTitle}>Welcome Back</Text>
              <Text style={styles.cardSubtitle}>
                Sign in to access your Citizen, Wireman, or Admin portal
              </Text>

              {authError ? (
                <View style={styles.errorBanner}>
                  <AlertCircle size={17} color={COLORS.error} />
                  <Text style={styles.errorBannerText}>{authError}</Text>
                </View>
              ) : null}

              <Controller
                control={control}
                name="identifier"
                render={({ field: { onChange, onBlur, value } }) => (
                  <AppInput
                    label="Email or Mobile Number"
                    placeholder="Enter email or 10-digit mobile"
                    value={value}
                    onChangeText={(text) => {
                      if (authError) clearError();
                      onChange(text);
                    }}
                    onBlur={onBlur}
                    error={errors.identifier?.message}
                    leftIcon="account-outline"
                    keyboardType="email-address"
                    dark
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
                    dark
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
                variant="lime"
                icon="login"
                style={styles.signInButton}
              />

              <AppButton
                title="Login with OTP"
                onPress={handleOtpPress}
                variant="secondary"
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
                <ShieldCheck size={16} color={COLORS.electricLime} />
                <Text style={styles.roleNoteText}>
                  Role access is verified automatically from your Ichalkaranji Mahanagarpalika profile.
                </Text>
              </View>
            </AppCard>
          </Animated.View>

          <View style={styles.registerRow}>
            <Text style={styles.registerPrompt}>New citizen? </Text>
            <TouchableOpacity
              onPress={() => {
                clearError();
                navigation.navigate('Register');
              }}
            >
              <Text style={styles.registerLink}>Create Citizen Account</Text>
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
    justifyContent: 'center',
  },
  brandingSection: {
    marginBottom: SPACING.lg,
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: SPACING.lg,
    marginTop: -SPACING.xs,
  },
  forgotLinkText: {
    ...TYPOGRAPHY.label,
    color: COLORS.electricLime,
  },
  signInButton: {
    marginBottom: SPACING.sm + 2,
  },
  otpButton: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    marginBottom: SPACING.sm,
  },
  otpHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnDarkMuted,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  roleNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(200, 243, 106, 0.08)',
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 4,
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  roleNoteText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnDarkMuted,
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
    color: COLORS.textOnDarkMuted,
  },
  registerLink: {
    ...TYPOGRAPHY.label,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.electricLime,
    fontSize: 14,
  },
});
