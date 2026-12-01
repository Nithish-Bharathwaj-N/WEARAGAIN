import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Sparkles, Compass, Calendar, BarChart3, ShieldCheck, ArrowRight, Zap } from 'lucide-react-native';
import { colors } from '../../src/theme/colors';
import { HangerLogo } from '../../src/components/ui/HangerLogo';
import { useWardrobeStore } from '../../src/store/wardrobeStore';

const { width } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { loadWardrobe } = useWardrobeStore();

  const handleGuest = async () => {
    await loadWardrobe();
    router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(insets.bottom, 20) + 16 }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Botanical Hero */}
        <View style={[styles.heroBanner, { paddingTop: Math.max(insets.top, 24) + 22 }]}>
          <Svg
            width={width}
            height={250}
            style={StyleSheet.absoluteFill}
            viewBox={`0 0 ${width} 250`}
          >
            <Path
              d={`M -40 30 Q 100 130 15 230 L -40 250 Z`}
              fill="#1B3B2B"
              opacity={0.75}
            />
            <Path
              d={`M ${width + 30} 20 Q ${width - 100} 100 ${width + 30} 210 Z`}
              fill="#1E4230"
              opacity={0.65}
            />
            <Path
              d={`M ${width - 20} 145 C ${width - 90} 170 ${width - 60} 220 ${width + 15} 235 Z`}
              fill="#C49B66"
              opacity={0.25}
            />
          </Svg>

          <HangerLogo
            size={50}
            color="#D8BA8E"
            showText={true}
            textColor="#FBF9F5"
            tagline={true}
          />
          <Text style={styles.heroSubtext}>
            Your intelligent digital wardrobe, AI personal stylist, and conscious fashion companion.
          </Text>
        </View>

        {/* Pillars Sheet */}
        <View style={styles.sheet}>
          <View style={styles.pillarsGrid}>
            <View style={styles.pillarItem}>
              <View style={styles.pillarIcon}>
                <Compass size={19} color={colors.forestGreen} />
              </View>
              <View style={styles.pillarContent}>
                <Text style={styles.pillarTitle}>Digitize & Organize</Text>
                <Text style={styles.pillarDesc}>
                  Catalog garments effortlessly with AI background removal and tagging.
                </Text>
              </View>
            </View>

            <View style={styles.pillarItem}>
              <View style={styles.pillarIcon}>
                <Sparkles size={19} color={colors.forestGreen} />
              </View>
              <View style={styles.pillarContent}>
                <Text style={styles.pillarTitle}>AI Outfit Discovery</Text>
                <Text style={styles.pillarDesc}>
                  Daily looks grounded in your actual closet, weather, and campus occasion.
                </Text>
              </View>
            </View>

            <View style={styles.pillarItem}>
              <View style={styles.pillarIcon}>
                <Calendar size={19} color={colors.forestGreen} />
              </View>
              <View style={styles.pillarContent}>
                <Text style={styles.pillarTitle}>Plan & Rotate</Text>
                <Text style={styles.pillarDesc}>
                  Schedule weekly outfits and travel capsules to maximize every garment.
                </Text>
              </View>
            </View>

            <View style={styles.pillarItem}>
              <View style={styles.pillarIcon}>
                <BarChart3 size={19} color={colors.forestGreen} />
              </View>
              <View style={styles.pillarContent}>
                <Text style={styles.pillarTitle}>Cost-Per-Wear Insights</Text>
                <Text style={styles.pillarDesc}>
                  Track real cost-per-wear and avoid impulse buys with 30-day cool-offs.
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => router.push('/(auth)/register')}
              activeOpacity={0.88}
            >
              <Text style={styles.primaryBtnText}>Create Free Account</Text>
              <ArrowRight size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => router.push('/(auth)/login')}
              activeOpacity={0.8}
            >
              <Text style={styles.outlineBtnText}>Sign In</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.guestBtn}
              onPress={handleGuest}
              activeOpacity={0.75}
            >
              <Zap size={14} color="#1E3A2F" />
              <Text style={styles.guestBtnText}>Continue as Guest Student</Text>
            </TouchableOpacity>

            <View style={styles.privacyNote}>
              <ShieldCheck size={13} color="#64748B" />
              <Text style={styles.privacyText}>Your wardrobe photos stay 100% private.</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F4' },
  heroBanner: {
    backgroundColor: '#12261B',
    paddingHorizontal: 28,
    paddingBottom: 42,
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroSubtext: {
    fontSize: 13,
    color: 'rgba(251,249,245,0.8)',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 14,
  },
  sheet: {
    flex: 1,
    backgroundColor: '#FAF8F4',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -22,
    paddingHorizontal: 22,
    paddingTop: 24,
    justifyContent: 'space-between',
  },
  pillarsGrid: {
    gap: 12,
    marginBottom: 24,
  },
  pillarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#ECE8DF',
    gap: 12,
  },
  pillarIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EAF2EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarContent: { flex: 1 },
  pillarTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  pillarDesc: { fontSize: 12, color: '#64748B', marginTop: 2, lineHeight: 17 },
  actions: { gap: 10 },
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
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  outlineBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    height: 48,
    borderWidth: 1.5,
    borderColor: '#1E3A2F',
  },
  outlineBtnText: { color: '#1E3A2F', fontSize: 14, fontWeight: '700' },
  guestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  guestBtnText: {
    color: '#1E3A2F',
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 2,
  },
  privacyText: { fontSize: 11, color: '#64748B' },
});
