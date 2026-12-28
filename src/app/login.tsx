import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { login } from '../services/authService';

const BG_IMAGE = require('../../assets/images/box-cricket-bg.webp');

interface FormData {
  email: string;
  password: string;
}

type FieldErrors = Partial<Record<keyof FormData, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [focusedField, setFocusedField] = useState<keyof FormData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    try {
      void Haptics.impactAsync(style);
    } catch {
      // Graceful fallback
    }
  };

  const handleChange = (name: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (errorMessage) setErrorMessage(null);
  };

  const handleSignIn = async () => {
    setErrorMessage(null);
    const nextErrors: FieldErrors = {};
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password.trim()) {
      nextErrors.password = 'Please enter your password';
    } else if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (nextErrors.email || nextErrors.password) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setFieldErrors(nextErrors);
      if (nextErrors.email) {
        emailInputRef.current?.focus();
      } else {
        passwordInputRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      const result = await login({ email: trimmedEmail, password: formData.password });
      setIsLoading(false);
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      if (result) {
        router.replace('/home');
      }
    } catch (err: unknown) {
      setIsLoading(false);
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      const message =
        err instanceof Error ? err.message : 'Login failed. Please check your credentials.';
      setErrorMessage(message);
    }
  };

  const handleForgotPassword = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      'Reset Password',
      'A password reset link will be sent to your registered email address.'
    );
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <ImageBackground source={BG_IMAGE} resizeMode="cover" style={styles.root}>
        <StatusBar style="light" />
        <LinearGradient
          colors={['rgba(15, 23, 42, 0.58)', 'rgba(6, 78, 59, 0.72)', 'rgba(15, 23, 42, 0.94)']}
          locations={[0, 0.4, 1]}
          style={StyleSheet.absoluteFill}
        />

        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardContainer}
          >
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {/* Top Bar */}
              <View style={styles.topBar}>
                <View style={styles.brandLockup}>
                  <View style={styles.brandLogo}>
                    <MaterialCommunityIcons name="cricket" size={20} color="#FFFFFF" />
                  </View>
                  <View>
                    <Text style={styles.brandName}>BoxCricket</Text>
                    <Text style={styles.brandTag}>INDIA TURF ARENA</Text>
                  </View>
                </View>
              </View>

              {/* Hero Copy over Box Cricket Arena Image */}
              <View style={styles.heroCopy}>
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.livePillText}>FLOODLIT TURFS • INSTANT SLOTS</Text>
                </View>
                <Text style={styles.heroTitle}>Welcome Back</Text>
                <Text style={styles.heroSubtitle}>
                  Sign in to book verified turfs, manage match slots, and pay instantly.
                </Text>
              </View>

              {/* Elevated White Form Card */}
              <View style={styles.card}>
                {/* Segmented Switcher */}
                <View style={styles.segmentWrap}>
                  <View style={styles.segmentActive}>
                    <Text style={styles.segmentActiveText}>Sign In</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.segmentInactive}
                    onPress={() => {
                      triggerHaptic();
                      router.replace('/signup');
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.segmentInactiveText}>Create Account</Text>
                  </TouchableOpacity>
                </View>

                {/* API Error Banner */}
                {errorMessage ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color="#DC2626" />
                    <Text style={styles.errorBannerText}>{errorMessage}</Text>
                  </View>
                ) : null}

                {/* Email Field */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Email Address</Text>
                  <Pressable
                    style={[
                      styles.inputWrap,
                      focusedField === 'email' && styles.inputFocused,
                      Boolean(fieldErrors.email) && styles.inputError,
                    ]}
                    onPress={() => emailInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="mail-outline"
                      size={19}
                      color={
                        fieldErrors.email
                          ? '#EF4444'
                          : focusedField === 'email'
                          ? '#059669'
                          : '#64748B'
                      }
                    />
                    <TextInput
                      ref={emailInputRef}
                      style={styles.input}
                      placeholder="player@boxcricket.in"
                      placeholderTextColor="#94A3B8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      textContentType="emailAddress"
                      selectionColor="#059669"
                      cursorColor="#059669"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => passwordInputRef.current?.focus()}
                      value={formData.email}
                      onChangeText={(val) => handleChange('email', val)}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                    />
                    {formData.email.length > 0 && (
                      <TouchableOpacity
                        onPress={() => {
                          handleChange('email', '');
                          emailInputRef.current?.focus();
                        }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityLabel="Clear email"
                      >
                        <Ionicons name="close-circle" size={18} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </Pressable>
                  {fieldErrors.email ? (
                    <Text style={styles.fieldError}>{fieldErrors.email}</Text>
                  ) : null}
                </View>

                {/* Password Field */}
                <View style={[styles.fieldGroup, { marginTop: 16 }]}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>Password</Text>
                    <TouchableOpacity onPress={handleForgotPassword} activeOpacity={0.7}>
                      <Text style={styles.forgotLink}>Forgot password?</Text>
                    </TouchableOpacity>
                  </View>

                  <Pressable
                    style={[
                      styles.inputWrap,
                      focusedField === 'password' && styles.inputFocused,
                      Boolean(fieldErrors.password) && styles.inputError,
                    ]}
                    onPress={() => passwordInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={19}
                      color={
                        fieldErrors.password
                          ? '#EF4444'
                          : focusedField === 'password'
                          ? '#059669'
                          : '#64748B'
                      }
                    />
                    <TextInput
                      ref={passwordInputRef}
                      style={styles.input}
                      placeholder="Enter your password"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="password"
                      textContentType="password"
                      selectionColor="#059669"
                      cursorColor="#059669"
                      returnKeyType="done"
                      onSubmitEditing={handleSignIn}
                      value={formData.password}
                      onChangeText={(val) => handleChange('password', val)}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color="#64748B"
                      />
                    </TouchableOpacity>
                  </Pressable>
                  {fieldErrors.password ? (
                    <Text style={styles.fieldError}>{fieldErrors.password}</Text>
                  ) : null}
                </View>

                {/* Keep Me Signed In */}
                <TouchableOpacity
                  style={styles.rememberRow}
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerHaptic();
                    setRememberMe(!rememberMe);
                  }}
                >
                  <View style={[styles.checkbox, rememberMe && styles.checkboxActive]}>
                    {rememberMe && <Ionicons name="checkmark-sharp" size={13} color="#FFFFFF" />}
                  </View>
                  <Text style={styles.rememberText}>Keep me signed in on this device</Text>
                </TouchableOpacity>

                {/* Primary CTA */}
                <TouchableOpacity
                  style={styles.ctaWrap}
                  activeOpacity={0.88}
                  onPress={handleSignIn}
                  disabled={isLoading}
                >
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.ctaButton}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Text style={styles.ctaText}>Sign In</Text>
                        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Trust Strip */}
                <View style={styles.trustGrid}>
                  <View style={styles.trustItem}>
                    <Ionicons name="shield-checkmark-outline" size={14} color="#059669" />
                    <Text style={styles.trustText}>256-bit SSL</Text>
                  </View>
                  <View style={styles.trustDivider} />
                  <View style={styles.trustItem}>
                    <Ionicons name="flash-outline" size={14} color="#059669" />
                    <Text style={styles.trustText}>Instant Slot</Text>
                  </View>
                  <View style={styles.trustDivider} />
                  <View style={styles.trustItem}>
                    <Ionicons name="card-outline" size={14} color="#059669" />
                    <Text style={styles.trustText}>Razorpay Safe</Text>
                  </View>
                </View>
              </View>

              {/* Footer Link */}
              <View style={styles.footerRow}>
                <Text style={styles.footerPrompt}>New to BoxCricket? </Text>
                <TouchableOpacity
                  onPress={() => {
                    triggerHaptic();
                    router.replace('/signup');
                  }}
                >
                  <Text style={styles.footerAction}>Create an account</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ImageBackground>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandLogo: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 183, 0.45)',
  },
  brandName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  brandTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6EE7B7',
    letterSpacing: 0.9,
  },
  heroCopy: {
    marginBottom: 20,
    gap: 6,
  },
  livePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 183, 0.35)',
    marginBottom: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  livePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#A7F3D0',
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    fontSize: 13.5,
    color: '#E2E8F0',
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  segmentActive: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentActiveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  segmentInactive: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentInactiveText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#B91C1C',
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
  },
  forgotLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#059669',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
  },
  inputFocused: {
    backgroundColor: '#FFFFFF',
    borderColor: '#059669',
  },
  inputError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
    color: '#0F172A',
  },
  fieldError: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#DC2626',
    marginTop: 2,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  rememberText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  ctaWrap: {
    marginTop: 20,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  ctaButton: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  trustGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 18,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trustText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  trustDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#CBD5E1',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  footerPrompt: {
    fontSize: 13.5,
    color: '#CBD5E1',
  },
  footerAction: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#34D399',
  },
});
