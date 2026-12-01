import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import {
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Zap,
  Sparkles,
  ShieldCheck,
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useWardrobeStore } from '../../src/store/wardrobeStore';
import { HangerLogo } from '../../src/components/ui/HangerLogo';

const { width } = Dimensions.get('window');

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signIn, isLoading } = useAuthStore();
  const { loadWardrobe } = useWardrobeStore();

  const [role, setRole] = useState<'student' | 'professional'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }
    setErrorMsg('');
    const { error } = await signIn(email.trim(), password);
    if (error) {
      setErrorMsg(error.message || 'Invalid email or password. Check credentials.');
    } else {
      await loadWardrobe();
      router.replace('/(tabs)');
    }
  };

  const handleGuestLogin = async () => {
    await loadWardrobe();
    router.replace('/(tabs)');
  };

  const handleFillDemo = () => {
    setEmail('student@wearagain.app');
    setPassword('student123');
    setErrorMsg('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(insets.bottom, 20) + 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* Luxury Botanical Top Hero Banner */}
        <View style={[styles.heroBanner, { paddingTop: Math.max(insets.top, 20) + 10 }]}>
          <Svg
            width={width}
            height={230}
            style={StyleSheet.absoluteFill}
            viewBox={`0 0 ${width} 230`}
          >
            <Path
              d={`M -30 40 Q 90 120 10 210 L -30 230 Z`}
              fill="#1B3B2B"
              opacity={0.75}
            />
            <Path
              d={`M ${width + 20} 10 Q ${width - 110} 90 ${width + 20} 190 Z`}
              fill="#1E4230"
              opacity={0.65}
            />
            <Path
              d={`M ${width - 20} 130 C ${width - 90} 150 ${width - 60} 200 ${width + 10} 215 Z`}
              fill="#C49B66"
              opacity={0.22}
            />
          </Svg>

          {/* Top Navigation Bar */}
          <View style={styles.navRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
              activeOpacity={0.75}
            >
              <ArrowLeft size={18} color="#FBF9F5" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.guestPill}
              onPress={handleGuestLogin}
              activeOpacity={0.8}
            >
              <Zap size={13} color="#D8BA8E" />
              <Text style={styles.guestPillText}>Guest Mode</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroBrand}>
            <HangerLogo size={42} color="#D8BA8E" showText={true} textColor="#FBF9F5" />
            <Text style={styles.heroSubtitle}>Sign in to your smart wardrobe</Text>
          </View>
        </View>

        {/* Main Form Sheet */}
        <View style={styles.formSheet}>
          {/* Segmented Role Pill */}
          <View style={styles.roleSwitcher}>
            <TouchableOpacity
              style={[styles.roleTab, role === 'student' && styles.roleTabActive]}
              onPress={() => setRole('student')}
              activeOpacity={0.85}
            >
              <Text style={[styles.roleTabText, role === 'student' && styles.roleTabTextActive]}>
                Student
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleTab, role === 'professional' && styles.roleTabActive]}
              onPress={() => setRole('professional')}
              activeOpacity={0.85}
            >
              <Text style={[styles.roleTabText, role === 'professional' && styles.roleTabTextActive]}>
                Professional
              </Text>
            </TouchableOpacity>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Email Field */}
          <Text style={styles.fieldLabel}>
            {role === 'student' ? 'Student Email' : 'Email Address'}
          </Text>
          <View style={styles.inputCard}>
            <Mail size={18} color="#64748B" style={styles.inputIcon} />
            <TextInput
              placeholder={role === 'student' ? 'you@campus.edu' : 'you@example.com'}
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.textInput}
            />
          </View>

          {/* Password Field */}
          <View style={styles.labelRow}>
            <Text style={styles.fieldLabel}>Password</Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.inputCard}>
            <Lock size={18} color="#64748B" style={styles.inputIcon} />
            <TextInput
              placeholder="Enter your password"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              style={styles.textInput}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              {showPassword ? (
                <EyeOff size={18} color="#64748B" />
              ) : (
                <Eye size={18} color="#64748B" />
              )}
            </TouchableOpacity>
          </View>

          {/* Quick Demo Helper */}
          <TouchableOpacity style={styles.demoBtn} onPress={handleFillDemo} activeOpacity={0.75}>
            <Sparkles size={13} color="#1E3A2F" />
            <Text style={styles.demoBtnText}>Fill Demo Credentials</Text>
          </TouchableOpacity>

          {/* Primary Sign In CTA */}
          <TouchableOpacity
            style={[styles.primaryBtn, isLoading && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={isLoading}
            activeOpacity={0.88}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.primaryBtnText}>Sign In</Text>
                <ArrowRight size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or explore instantly</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Guest Mode Card CTA */}
          <TouchableOpacity
            style={styles.guestCardBtn}
            onPress={handleGuestLogin}
            activeOpacity={0.85}
          >
            <Zap size={17} color="#1E3A2F" />
            <View style={{ flex: 1 }}>
              <Text style={styles.guestCardTitle}>Continue as Guest Student</Text>
              <Text style={styles.guestCardSub}>
                Explore the full 13-piece wardrobe, AI picks & planner
              </Text>
            </View>
            <ArrowRight size={16} color="#1E3A2F" />
          </TouchableOpacity>

          {/* Footer Link */}
          <View style={styles.footerRow}>
            <Text style={styles.footerPrompt}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.footerLink}>Create Account</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.privacyRow}>
            <ShieldCheck size={13} color="#64748B" />
            <Text style={styles.privacyText}>Your wardrobe photos stay 100% private</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F4',
  },
  heroBanner: {
    backgroundColor: '#12261B',
    paddingHorizontal: 20,
    paddingBottom: 38,
    overflow: 'hidden',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  guestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(216,186,142,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(216,186,142,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  guestPillText: {
    color: '#FBF9F5',
    fontSize: 12,
    fontWeight: '600',
  },
  heroBrand: {
    alignItems: 'center',
    marginTop: 2,
  },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(251,249,245,0.78)',
    marginTop: 6,
  },
  formSheet: {
    flex: 1,
    backgroundColor: '#FAF8F4',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -20,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  roleSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E8E4DB',
    padding: 4,
    marginBottom: 20,
  },
  roleTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 18,
  },
  roleTabActive: {
    backgroundColor: '#1E3A2F',
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  roleTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    marginLeft: 2,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E3A2F',
    marginBottom: 6,
  },
  inputCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E0D5',
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  eyeBtn: {
    padding: 4,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#EAF2EC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    marginBottom: 18,
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E3A2F',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1E3A2F',
    borderRadius: 24,
    height: 52,
    shadowColor: '#1E3A2F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E0D5',
  },
  dividerText: {
    fontSize: 11,
    color: '#94A3B8',
    paddingHorizontal: 12,
    fontWeight: '600',
  },
  guestCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#D5E2D8',
    padding: 14,
    marginBottom: 22,
  },
  guestCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A2F',
  },
  guestCardSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  footerPrompt: {
    fontSize: 13,
    color: '#64748B',
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E3A2F',
    textDecorationLine: 'underline',
  },
  privacyRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  privacyText: {
    fontSize: 11,
    color: '#64748B',
  },
});
