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
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  ArrowRight,
  Zap,
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useWardrobeStore } from '../../src/store/wardrobeStore';
import { HangerLogo } from '../../src/components/ui/HangerLogo';

const { width } = Dimensions.get('window');

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signUp, isLoading } = useAuthStore();
  const { loadWardrobe } = useWardrobeStore();

  const [role, setRole] = useState<'student' | 'professional'>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = async () => {
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!agreed) {
      setErrorMsg('Please agree to the privacy terms to continue.');
      return;
    }

    setErrorMsg('');
    const { error } = await signUp(email.trim(), password, fullName.trim());
    if (error) {
      setErrorMsg(error.message || 'Registration failed. Please try again.');
    } else {
      if (!useAuthStore.getState().session) {
        setErrorMsg('Check your email to confirm your account, then sign in.');
        return;
      }
      router.replace('/(auth)/onboarding');
    }
  };

  const handleGuest = async () => {
    await loadWardrobe();
    router.replace('/(tabs)');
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
        {/* Matching Botanical Hero Banner */}
        <View style={[styles.heroBanner, { paddingTop: Math.max(insets.top, 20) + 10 }]}>
          <Svg
            width={width}
            height={210}
            style={StyleSheet.absoluteFill}
            viewBox={`0 0 ${width} 210`}
          >
            <Path
              d={`M -30 40 Q 90 110 10 190 L -30 210 Z`}
              fill="#1B3B2B"
              opacity={0.75}
            />
            <Path
              d={`M ${width + 20} 10 Q ${width - 110} 80 ${width + 20} 180 Z`}
              fill="#C49B66"
              opacity={0.2}
            />
          </Svg>

          <View style={styles.navRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'))}
              activeOpacity={0.75}
            >
              <ArrowLeft size={18} color="#FBF9F5" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.guestPill} onPress={handleGuest} activeOpacity={0.8}>
              <Zap size={13} color="#D8BA8E" />
              <Text style={styles.guestPillText}>Skip as Guest</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroBrand}>
            <HangerLogo size={38} color="#D8BA8E" showText={true} textColor="#FBF9F5" />
            <Text style={styles.heroSubtitle}>Create your conscious wardrobe</Text>
          </View>
        </View>

        <View style={styles.formSheet}>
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

          <View style={styles.inputCard}>
            <User size={18} color="#64748B" style={styles.inputIcon} />
            <TextInput
              placeholder="Full Name"
              placeholderTextColor="#94A3B8"
              value={fullName}
              onChangeText={setFullName}
              style={styles.textInput}
            />
          </View>

          <View style={styles.inputCard}>
            <Mail size={18} color="#64748B" style={styles.inputIcon} />
            <TextInput
              placeholder={role === 'student' ? 'Student Email' : 'Work Email'}
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.textInput}
            />
          </View>

          <View style={styles.inputCard}>
            <Lock size={18} color="#64748B" style={styles.inputIcon} />
            <TextInput
              placeholder="Password (min. 6 characters)"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              style={styles.textInput}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
              {showPassword ? <EyeOff size={18} color="#64748B" /> : <Eye size={18} color="#64748B" />}
            </TouchableOpacity>
          </View>

          <View style={styles.inputCard}>
            <Lock size={18} color="#64748B" style={styles.inputIcon} />
            <TextInput
              placeholder="Confirm Password"
              placeholderTextColor="#94A3B8"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPassword}
              style={styles.textInput}
            />
          </View>

          <TouchableOpacity
            style={styles.agreeRow}
            onPress={() => setAgreed(!agreed)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, agreed && styles.checkboxActive]}>
              {agreed && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
            </View>
            <Text style={styles.agreeText}>
              My wardrobe photos remain 100% private and stored securely on my account.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryBtn, isLoading && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={isLoading}
            activeOpacity={0.88}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.primaryBtnText}>Create Account</Text>
                <ArrowRight size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={styles.footerPrompt}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F4' },
  heroBanner: {
    backgroundColor: '#12261B',
    paddingHorizontal: 20,
    paddingBottom: 34,
    overflow: 'hidden',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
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
  guestPillText: { color: '#FBF9F5', fontSize: 12, fontWeight: '600' },
  heroBrand: { alignItems: 'center' },
  heroSubtitle: { fontSize: 13, color: 'rgba(251,249,245,0.78)', marginTop: 4 },
  formSheet: {
    flex: 1,
    backgroundColor: '#FAF8F4',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -20,
    paddingHorizontal: 24,
    paddingTop: 22,
  },
  roleSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E8E4DB',
    padding: 4,
    marginBottom: 18,
  },
  roleTab: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 18 },
  roleTabActive: { backgroundColor: '#1E3A2F' },
  roleTabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  roleTabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: { color: '#B91C1C', fontSize: 12, textAlign: 'center', fontWeight: '500' },
  inputCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E0D5',
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 12,
  },
  inputIcon: { marginRight: 10 },
  textInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  eyeBtn: { padding: 4 },
  agreeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#CBD5E0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxActive: { backgroundColor: '#1E3A2F', borderColor: '#1E3A2F' },
  agreeText: { fontSize: 11, color: '#64748B', flex: 1, lineHeight: 16 },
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
    marginBottom: 18,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerPrompt: { fontSize: 13, color: '#64748B' },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E3A2F',
    textDecorationLine: 'underline',
  },
});
