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
import { login, signup } from '../services/authService';

const BG_IMAGE = require('../../assets/images/box-cricket-bg.webp');

interface SignupForm {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

type FieldErrors = Partial<Record<keyof SignupForm | 'terms', string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

function getPasswordStrength(password: string): { label: string; color: string; bars: number } {
  if (!password) return { label: '', color: '#E2E8F0', bars: 0 };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 8 && /[A-Z]/.test(password) && /\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) && password.length >= 8) score++;
  if (score <= 1) return { label: 'Weak', color: '#EF4444', bars: 1 };
  if (score === 2) return { label: 'Fair', color: '#F59E0B', bars: 2 };
  return { label: 'Strong', color: '#10B981', bars: 3 };
}

export default function SignupScreen() {
  const [formData, setFormData] = useState<SignupForm>({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<keyof SignupForm | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const nameInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmPasswordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    try {
      void Haptics.impactAsync(style);
    } catch {
      // Graceful fallback
    }
  };

  const handleChange = (name: keyof SignupForm, value: string) => {
    const nextValue = name === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setFormData((prev) => ({ ...prev, [name]: nextValue }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (errorMessage) setErrorMessage(null);
  };

  const handleSignUp = async () => {
    setErrorMessage(null);
    const nextErrors: FieldErrors = {};

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const normalizedPhone = formData.phone.replace(/\D/g, '');

    if (!trimmedName) {
      nextErrors.name = 'Please enter your full name';
    } else if (trimmedName.length < 3) {
      nextErrors.name = 'Full name must be at least 3 characters';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!normalizedPhone) {
      nextErrors.phone = 'Please enter your 10-digit mobile number';
    } else if (!INDIAN_PHONE_REGEX.test(normalizedPhone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number';
    }

    if (!formData.password.trim()) {
      nextErrors.password = 'Please choose a password';
    } else if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    if (!agreeTerms) {
      nextErrors.terms = 'Please accept the Terms of Service to continue';
    }

    if (Object.keys(nextErrors).length > 0) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setFieldErrors(nextErrors);
      if (nextErrors.name) nameInputRef.current?.focus();
      else if (nextErrors.email) emailInputRef.current?.focus();
      else if (nextErrors.phone) phoneInputRef.current?.focus();
      else if (nextErrors.password) passwordInputRef.current?.focus();
      else if (nextErrors.confirmPassword) confirmPasswordInputRef.current?.focus();
      return;
    }

    setFieldErrors({});
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      await signup({
        name: trimmedName,
        email: trimmedEmail,
        phone: normalizedPhone,
        password: formData.password,
        roles: ['PLAYER'],
      });

      try {
        await login({
          email: trimmedEmail,
          password: formData.password,
        });
        setIsLoading(false);
        triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
        Alert.alert(
          'Account Created! 🏏',
          'Welcome to BoxCricket! Your player account is ready.',
          [{ text: "Let's Play", onPress: () => router.replace('/home') }]
        );
      } catch {
        setIsLoading(false);
        Alert.alert(
          'Account Created! 🏏',
          'Your account has been created. Please sign in with your credentials.',
          [{ text: 'Sign In', onPress: () => router.replace('/login') }]
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      const message = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setErrorMessage(message);
    }
  };

  const strength = getPasswordStrength(formData.password);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <ImageBackground source={BG_IMAGE} resizeMode="cover" style={styles.root}>
        <StatusBar style="light" />
        <LinearGradient
          colors={['rgba(15, 23, 42, 0.58)', 'rgba(6, 78, 59, 0.72)', 'rgba(15, 23, 42, 0.94)']}
          locations={[0, 0.38, 1]}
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
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => {
                    triggerHaptic();
                    router.back();
                  }}
                  activeOpacity={0.8}
                  accessibilityLabel="Go back"
                >
                  <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={styles.brandLockup}>
                  <View style={styles.brandLogo}>
                    <MaterialCommunityIcons name="cricket" size={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.brandName}>BoxCricket</Text>
                </View>

                <View style={styles.topBarSpacer} />
              </View>

              {/* Hero Copy */}
              <View style={styles.heroCopy}>
                <Text style={styles.heroTitle}>Create Account</Text>
                <Text style={styles.heroSubtitle}>
                  Join players across India to book floodlit turfs and split match slots.
                </Text>
              </View>

              {/* Elevated White Form Card */}
              <View style={styles.card}>
                {/* Segmented Switcher */}
                <View style={styles.segmentWrap}>
                  <TouchableOpacity
                    style={styles.segmentInactive}
                    onPress={() => {
                      triggerHaptic();
                      router.replace('/login');
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.segmentInactiveText}>Sign In</Text>
                  </TouchableOpacity>
                  <View style={styles.segmentActive}>
                    <Text style={styles.segmentActiveText}>Create Account</Text>
                  </View>
                </View>

                {/* API Error Banner */}
                {errorMessage ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color="#DC2626" />
                    <Text style={styles.errorBannerText}>{errorMessage}</Text>
                  </View>
                ) : null}

                {/* Full Name */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Full Name</Text>
                  <Pressable
                    style={[
                      styles.inputWrap,
                      focusedField === 'name' && styles.inputFocused,
                      Boolean(fieldErrors.name) && styles.inputError,
                    ]}
                    onPress={() => nameInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="person-outline"
                      size={19}
                      color={
                        fieldErrors.name
                          ? '#EF4444'
                          : focusedField === 'name'
                          ? '#059669'
                          : '#64748B'
                      }
                    />
                    <TextInput
                      ref={nameInputRef}
                      style={styles.input}
                      placeholder="e.g. Rohit Sharma"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="words"
                      autoCorrect={false}
                      textContentType="name"
                      selectionColor="#059669"
                      cursorColor="#059669"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => emailInputRef.current?.focus()}
                      value={formData.name}
                      onChangeText={(val) => handleChange('name', val)}
                      onFocus={() => setFocusedField('name')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </Pressable>
                  {fieldErrors.name ? (
                    <Text style={styles.fieldError}>{fieldErrors.name}</Text>
                  ) : null}
                </View>

                {/* Email */}
                <View style={[styles.fieldGroup, { marginTop: 14 }]}>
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
                      onSubmitEditing={() => phoneInputRef.current?.focus()}
                      value={formData.email}
                      onChangeText={(val) => handleChange('email', val)}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </Pressable>
                  {fieldErrors.email ? (
                    <Text style={styles.fieldError}>{fieldErrors.email}</Text>
                  ) : null}
                </View>

                {/* Phone */}
                <View style={[styles.fieldGroup, { marginTop: 14 }]}>
                  <Text style={styles.label}>Mobile Number</Text>
                  <Pressable
                    style={[
                      styles.inputWrap,
                      focusedField === 'phone' && styles.inputFocused,
                      Boolean(fieldErrors.phone) && styles.inputError,
                    ]}
                    onPress={() => phoneInputRef.current?.focus()}
                  >
                    <Text style={styles.countryPrefix}>+91</Text>
                    <View style={styles.prefixDivider} />
                    <TextInput
                      ref={phoneInputRef}
                      style={styles.input}
                      placeholder="9876543210"
                      placeholderTextColor="#94A3B8"
                      keyboardType="phone-pad"
                      maxLength={10}
                      textContentType="telephoneNumber"
                      selectionColor="#059669"
                      cursorColor="#059669"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => passwordInputRef.current?.focus()}
                      value={formData.phone}
                      onChangeText={(val) => handleChange('phone', val)}
                      onFocus={() => setFocusedField('phone')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </Pressable>
                  {fieldErrors.phone ? (
                    <Text style={styles.fieldError}>{fieldErrors.phone}</Text>
                  ) : null}
                </View>

                {/* Password */}
                <View style={[styles.fieldGroup, { marginTop: 14 }]}>
                  <Text style={styles.label}>Password</Text>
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
                      placeholder="Minimum 6 characters"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      textContentType="newPassword"
                      selectionColor="#059669"
                      cursorColor="#059669"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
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

                  {formData.password.length > 0 && (
                    <View style={styles.strengthRow}>
                      <View style={styles.strengthBars}>
                        {[1, 2, 3].map((bar) => (
                          <View
                            key={bar}
                            style={[
                              styles.strengthBar,
                              {
                                backgroundColor:
                                  strength.bars >= bar ? strength.color : '#E2E8F0',
                              },
                            ]}
                          />
                        ))}
                      </View>
                      <Text style={[styles.strengthLabel, { color: strength.color }]}>
                        {strength.label}
                      </Text>
                    </View>
                  )}
                  {fieldErrors.password ? (
                    <Text style={styles.fieldError}>{fieldErrors.password}</Text>
                  ) : null}
                </View>

                {/* Confirm Password */}
                <View style={[styles.fieldGroup, { marginTop: 14 }]}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <Pressable
                    style={[
                      styles.inputWrap,
                      focusedField === 'confirmPassword' && styles.inputFocused,
                      Boolean(fieldErrors.confirmPassword) && styles.inputError,
                    ]}
                    onPress={() => confirmPasswordInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={19}
                      color={
                        fieldErrors.confirmPassword
                          ? '#EF4444'
                          : focusedField === 'confirmPassword'
                          ? '#059669'
                          : '#64748B'
                      }
                    />
                    <TextInput
                      ref={confirmPasswordInputRef}
                      style={styles.input}
                      placeholder="Re-enter your password"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      textContentType="newPassword"
                      selectionColor="#059669"
                      cursorColor="#059669"
                      returnKeyType="done"
                      onSubmitEditing={handleSignUp}
                      value={formData.confirmPassword}
                      onChangeText={(val) => handleChange('confirmPassword', val)}
                      onFocus={() => setFocusedField('confirmPassword')}
                      onBlur={() => setFocusedField(null)}
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityLabel={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                    >
                      <Ionicons
                        name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color="#64748B"
                      />
                    </TouchableOpacity>
                  </Pressable>
                  {fieldErrors.confirmPassword ? (
                    <Text style={styles.fieldError}>{fieldErrors.confirmPassword}</Text>
                  ) : null}
                </View>

                {/* Terms Checkbox */}
                <View style={{ marginTop: 16 }}>
                  <TouchableOpacity
                    style={styles.termsRow}
                    activeOpacity={0.8}
                    onPress={() => {
                      triggerHaptic();
                      const next = !agreeTerms;
                      setAgreeTerms(next);
                      if (next && fieldErrors.terms) {
                        setFieldErrors((prev) => ({ ...prev, terms: undefined }));
                      }
                    }}
                  >
                    <View style={[styles.checkbox, agreeTerms && styles.checkboxActive]}>
                      {agreeTerms && <Ionicons name="checkmark-sharp" size={13} color="#FFFFFF" />}
                    </View>
                    <Text style={styles.termsText}>
                      I agree to the{' '}
                      <Text
                        style={styles.termsLink}
                        onPress={() => router.push('/terms-service')}
                      >
                        Terms of Service
                      </Text>{' '}
                      and Privacy Policy.
                    </Text>
                  </TouchableOpacity>
                  {fieldErrors.terms ? (
                    <Text style={styles.fieldError}>{fieldErrors.terms}</Text>
                  ) : null}
                </View>

                {/* Primary CTA */}
                <TouchableOpacity
                  style={styles.ctaWrap}
                  activeOpacity={0.88}
                  onPress={handleSignUp}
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
                        <Text style={styles.ctaText}>Create Player Account</Text>
                        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Footer Link */}
              <View style={styles.footerRow}>
                <Text style={styles.footerPrompt}>Already have an account? </Text>
                <TouchableOpacity
                  onPress={() => {
                    triggerHaptic();
                    router.replace('/login');
                  }}
                >
                  <Text style={styles.footerAction}>Sign In</Text>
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
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandLogo: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  topBarSpacer: {
    width: 36,
  },
  heroCopy: {
    marginBottom: 16,
    gap: 4,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#E2E8F0',
    lineHeight: 19,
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
    marginBottom: 18,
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
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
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
  countryPrefix: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  prefixDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#CBD5E1',
  },
  fieldError: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#DC2626',
    marginTop: 2,
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  strengthBars: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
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
    marginTop: 1,
  },
  checkboxActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  termsText: {
    flex: 1,
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
  },
  termsLink: {
    color: '#059669',
    fontWeight: '700',
  },
  ctaWrap: {
    marginTop: 18,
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
