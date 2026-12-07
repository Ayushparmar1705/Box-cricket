import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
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
import { router } from 'expo-router';
import { login, signup } from '../services/authService';

const { width } = Dimensions.get('window');

interface SignupForm {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export default function SignupScreen() {
  const [formData, setFormData] = useState<SignupForm>({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [selectedRole, setSelectedRole] = useState<'PLAYER' | 'OWNER'>('PLAYER');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<keyof SignupForm | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const nameInputRef = useRef<any>(null);
  const emailInputRef = useRef<any>(null);
  const phoneInputRef = useRef<any>(null);
  const passwordInputRef = useRef<any>(null);
  const confirmPasswordInputRef = useRef<any>(null);

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    try {
      Haptics.impactAsync(style);
    } catch {
      // Graceful fallback
    }
  };

  const handleChange = (name: keyof SignupForm, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSignUp = async () => {
    setErrorMessage(null);

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Please enter your full name');
      nameInputRef.current?.focus();
      return;
    }

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Please enter your email address');
      emailInputRef.current?.focus();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Please enter a valid email address');
      emailInputRef.current?.focus();
      return;
    }

    const trimmedPhone = formData.phone.trim().replace(/\D/g, '');
    if (!trimmedPhone || trimmedPhone.length < 10) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Please enter a valid 10-digit mobile number');
      phoneInputRef.current?.focus();
      return;
    }

    if (!formData.password) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Please choose a password');
      passwordInputRef.current?.focus();
      return;
    }

    if (formData.password.length < 6) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Password must be at least 6 characters');
      passwordInputRef.current?.focus();
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Passwords do not match');
      confirmPasswordInputRef.current?.focus();
      return;
    }

    if (!agreeTerms) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      setErrorMessage('Please agree to the Terms of Service & Privacy Policy');
      return;
    }

    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      await signup({
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        password: formData.password,
        roles: [selectedRole],
      });

      // After successful registration, automatically log in
      try {
        await login({
          email: trimmedEmail,
          password: formData.password,
        });
        setIsLoading(false);
        triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
        Alert.alert(
          'Account Created! 🏏',
          'Welcome to Box Cricket! Your account has been registered successfully.',
          [
            {
              text: "Let's Play",
              onPress: () => router.replace('/home'),
            },
          ]
        );
      } catch {
        setIsLoading(false);
        Alert.alert(
          'Account Created! 🏏',
          'Your account has been created. Please sign in with your credentials.',
          [
            {
              text: 'Sign In',
              onPress: () => router.replace('/login'),
            },
          ]
        );
      }
    } catch (err: any) {
      setIsLoading(false);
      triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
      setErrorMessage(err.message || 'Registration failed. Please try again.');
    }
  };

  const handleGuestExplore = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    router.push('/home');
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.container}>
        <StatusBar style="dark" />

        {/* Decorative soft ambient glows */}
        <View style={styles.ambientTopGlow} pointerEvents="none" />
        <View style={styles.ambientBottomGlow} pointerEvents="none" />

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
              {/* Top Navigation Bar with Back & Guest Action */}
              <View style={styles.topBar}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => router.back()}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-back" size={20} color="#0F172A" />
                </TouchableOpacity>

                <View style={styles.venueBadge}>
                  <View style={styles.venueIndicatorDot} />
                  <Text style={styles.venueBadgeText}>NEW PLAYER REGISTRATION</Text>
                </View>

                <TouchableOpacity
                  style={styles.guestLink}
                  onPress={handleGuestExplore}
                  activeOpacity={0.7}
                >
                  <Text style={styles.guestLinkText}>Browse</Text>
                </TouchableOpacity>
              </View>

              {/* Header / Brand Identity */}
              <View style={styles.headerSection}>
                <View style={styles.brandIconWrapper}>
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.brandIconGradient}
                  >
                    <MaterialCommunityIcons name="cricket" size={28} color="#FFFFFF" />
                  </LinearGradient>
                </View>

                <Text style={styles.mainTitle}>Create Account</Text>
                <Text style={styles.subtitle}>
                  Join our box cricket community to book turfs, challenge teams & schedule matches.
                </Text>
              </View>

              {/* Role Selection Chips */}
              <View style={styles.roleSelectionContainer}>
                <Text style={styles.roleLabel}>I WANT TO JOIN AS:</Text>
                <View style={styles.roleTabs}>
                  <TouchableOpacity
                    style={[styles.roleTab, selectedRole === 'PLAYER' && styles.roleTabActive]}
                    activeOpacity={0.8}
                    onPress={() => {
                      triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedRole('PLAYER');
                    }}
                  >
                    <MaterialCommunityIcons
                      name="account-cowboy-hat"
                      size={18}
                      color={selectedRole === 'PLAYER' ? '#FFFFFF' : '#475569'}
                    />
                    <Text
                      style={[
                        styles.roleTabText,
                        selectedRole === 'PLAYER' && styles.roleTabTextActive,
                      ]}
                    >
                      Player / Team
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.roleTab, selectedRole === 'OWNER' && styles.roleTabActive]}
                    activeOpacity={0.8}
                    onPress={() => {
                      triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedRole('OWNER');
                    }}
                  >
                    <Ionicons
                      name="business-outline"
                      size={18}
                      color={selectedRole === 'OWNER' ? '#FFFFFF' : '#475569'}
                    />
                    <Text
                      style={[
                        styles.roleTabText,
                        selectedRole === 'OWNER' && styles.roleTabTextActive,
                      ]}
                    >
                      Turf Owner
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Main Signup Card - Pure White with Clean Border */}
              <View style={styles.signupCard}>
                {/* Error Banner */}
                {errorMessage ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color="#DC2626" />
                    <Text style={styles.errorBannerText}>{errorMessage}</Text>
                  </View>
                ) : null}

                {/* Full Name Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>FULL NAME</Text>
                  <Pressable
                    style={[
                      styles.inputFieldContainer,
                      focusedField === 'name' && styles.inputFieldFocused,
                    ]}
                    onPress={() => nameInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="person-outline"
                      size={19}
                      color={focusedField === 'name' ? '#059669' : '#64748B'}
                      style={styles.fieldIcon}
                    />
                    <TextInput
                      ref={nameInputRef}
                      style={styles.inputControl}
                      placeholder="Virat Kohli"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="words"
                      autoCorrect={false}
                      textContentType="name"
                      selectionColor="#10B981"
                      cursorColor="#10B981"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => emailInputRef.current?.focus()}
                      value={formData.name}
                      onChangeText={(val) => handleChange('name', val)}
                      onFocus={() => setFocusedField('name')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </Pressable>
                </View>

                {/* Email Address Input */}
                <View style={[styles.inputGroup, { marginTop: 16 }]}>
                  <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
                  <Pressable
                    style={[
                      styles.inputFieldContainer,
                      focusedField === 'email' && styles.inputFieldFocused,
                    ]}
                    onPress={() => emailInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="mail-outline"
                      size={19}
                      color={focusedField === 'email' ? '#059669' : '#64748B'}
                      style={styles.fieldIcon}
                    />
                    <TextInput
                      ref={emailInputRef}
                      style={styles.inputControl}
                      placeholder="virat@cricket.com"
                      placeholderTextColor="#94A3B8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      textContentType="emailAddress"
                      selectionColor="#10B981"
                      cursorColor="#10B981"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => phoneInputRef.current?.focus()}
                      value={formData.email}
                      onChangeText={(val) => handleChange('email', val)}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </Pressable>
                </View>

                {/* Mobile Phone Number */}
                <View style={[styles.inputGroup, { marginTop: 16 }]}>
                  <Text style={styles.fieldLabel}>PHONE NUMBER</Text>
                  <Pressable
                    style={[
                      styles.inputFieldContainer,
                      focusedField === 'phone' && styles.inputFieldFocused,
                    ]}
                    onPress={() => phoneInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="call-outline"
                      size={19}
                      color={focusedField === 'phone' ? '#059669' : '#64748B'}
                      style={styles.fieldIcon}
                    />
                    <Text style={styles.countryCodeText}>+91</Text>
                    <View style={styles.phoneDivider} />
                    <TextInput
                      ref={phoneInputRef}
                      style={styles.inputControl}
                      placeholder="98765 43210"
                      placeholderTextColor="#94A3B8"
                      keyboardType="phone-pad"
                      maxLength={10}
                      selectionColor="#10B981"
                      cursorColor="#10B981"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => passwordInputRef.current?.focus()}
                      value={formData.phone}
                      onChangeText={(val) => handleChange('phone', val)}
                      onFocus={() => setFocusedField('phone')}
                      onBlur={() => setFocusedField(null)}
                    />
                  </Pressable>
                </View>

                {/* Password Input */}
                <View style={[styles.inputGroup, { marginTop: 16 }]}>
                  <Text style={styles.fieldLabel}>CREATE PASSWORD</Text>
                  <Pressable
                    style={[
                      styles.inputFieldContainer,
                      focusedField === 'password' && styles.inputFieldFocused,
                    ]}
                    onPress={() => passwordInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={19}
                      color={focusedField === 'password' ? '#059669' : '#64748B'}
                      style={styles.fieldIcon}
                    />
                    <TextInput
                      ref={passwordInputRef}
                      style={styles.inputControl}
                      placeholder="At least 6 characters"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      selectionColor="#10B981"
                      cursorColor="#10B981"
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
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={19}
                        color="#64748B"
                      />
                    </TouchableOpacity>
                  </Pressable>
                </View>

                {/* Confirm Password Input */}
                <View style={[styles.inputGroup, { marginTop: 16 }]}>
                  <Text style={styles.fieldLabel}>CONFIRM PASSWORD</Text>
                  <Pressable
                    style={[
                      styles.inputFieldContainer,
                      focusedField === 'confirmPassword' && styles.inputFieldFocused,
                    ]}
                    onPress={() => confirmPasswordInputRef.current?.focus()}
                  >
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={19}
                      color={focusedField === 'confirmPassword' ? '#059669' : '#64748B'}
                      style={styles.fieldIcon}
                    />
                    <TextInput
                      ref={confirmPasswordInputRef}
                      style={styles.inputControl}
                      placeholder="Repeat your password"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      selectionColor="#10B981"
                      cursorColor="#10B981"
                      returnKeyType="done"
                      onSubmitEditing={handleSignUp}
                      value={formData.confirmPassword}
                      onChangeText={(val) => handleChange('confirmPassword', val)}
                      onFocus={() => setFocusedField('confirmPassword')}
                      onBlur={() => setFocusedField(null)}
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    >
                      <Ionicons
                        name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={19}
                        color="#64748B"
                      />
                    </TouchableOpacity>
                  </Pressable>
                </View>

                {/* Terms and Conditions Checkbox */}
                <TouchableOpacity
                  style={styles.termsRow}
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
                    setAgreeTerms(!agreeTerms);
                  }}
                >
                  <View style={[styles.customCheckbox, agreeTerms && styles.customCheckboxActive]}>
                    {agreeTerms && <Ionicons name="checkmark-sharp" size={13} color="#FFFFFF" />}
                  </View>
                  <Text style={styles.termsText}>
                    I agree to the{' '}
                    <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
                    <Text style={styles.termsLink}>Privacy Policy</Text>
                  </Text>
                </TouchableOpacity>

                {/* Primary Sign Up Button */}
                <TouchableOpacity
                  style={styles.signUpButtonContainer}
                  activeOpacity={0.88}
                  onPress={handleSignUp}
                  disabled={isLoading}
                >
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.signUpButton}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Text style={styles.signUpButtonText}>Create Account</Text>
                        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Back to Login Footer */}
              <View style={styles.footerSection}>
                <Text style={styles.footerPrompt}>
                  Already have an account?{' '}
                  <Text style={styles.signInLink} onPress={() => router.replace('/login')}>
                    Sign In
                  </Text>
                </Text>

                {/* Security Note */}
                <View style={styles.securityIndicator}>
                  <Ionicons name="shield-checkmark-outline" size={15} color="#059669" />
                  <Text style={styles.securityText}>
                    Secure 256-bit encrypted account registration
                  </Text>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },

  /* Decorative soft ambient glows */
  ambientTopGlow: {
    position: 'absolute',
    top: -80,
    left: width * 0.1,
    width: width * 0.8,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#ECFDF5',
    opacity: 0.8,
    transform: [{ scaleX: 1.4 }],
    zIndex: -1,
  },
  ambientBottomGlow: {
    position: 'absolute',
    bottom: -60,
    right: -40,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#F0FDF4',
    opacity: 0.6,
    zIndex: -1,
  },

  /* Top Navigation Bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  venueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFCE7',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
    gap: 6,
  },
  venueIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  venueBadgeText: {
    color: '#065F46',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  guestLink: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  guestLinkText: {
    color: '#059669',
    fontSize: 12,
    fontWeight: '600',
  },

  /* Brand / Header */
  headerSection: {
    marginBottom: 20,
  },
  brandIconWrapper: {
    marginBottom: 14,
  },
  brandIconGradient: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  mainTitle: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 6,
  },

  /* Role Selection Chips */
  roleSelectionContainer: {
    marginBottom: 16,
  },
  roleLabel: {
    color: '#475569',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  roleTabs: {
    flexDirection: 'row',
    gap: 10,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 10,
  },
  roleTabActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  roleTabText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  roleTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Signup Card - Clean White */
  signupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },

  /* Error Banner */
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
    gap: 8,
  },
  errorBannerText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },

  /* Form Inputs */
  inputGroup: {
    width: '100%',
  },
  fieldLabel: {
    color: '#334155',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  inputFieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
  },
  inputFieldFocused: {
    borderColor: '#10B981',
    backgroundColor: '#FFFFFF',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  fieldIcon: {
    marginRight: 10,
  },
  countryCodeText: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
    marginRight: 6,
  },
  phoneDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#CBD5E1',
    marginRight: 10,
  },
  inputControl: {
    flex: 1,
    height: '100%',
    color: '#0F172A',
    fontSize: 15,
    paddingVertical: 0,
    fontWeight: '500',
  },

  /* Terms */
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 18,
    gap: 10,
  },
  customCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.8,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginTop: 2,
  },
  customCheckboxActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  termsText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
  termsLink: {
    color: '#059669',
    fontWeight: '700',
  },

  /* Primary Button */
  signUpButtonContainer: {
    marginTop: 24,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  },
  signUpButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signUpButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  /* Footer */
  footerSection: {
    marginTop: 24,
    alignItems: 'center',
    gap: 14,
  },
  footerPrompt: {
    color: '#64748B',
    fontSize: 14,
  },
  signInLink: {
    color: '#059669',
    fontWeight: '700',
  },
  securityIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
});
