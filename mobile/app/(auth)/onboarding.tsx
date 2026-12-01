import { showActionError } from '../../src/lib/action-error';
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ArrowRight } from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { colors, typography } from '../../src/theme/colors';
import { Button } from '../../src/components/ui/Button';
import { Input } from '../../src/components/ui/Input';
import { BotanicalBackdrop } from '../../src/components/ui/BotanicalBackdrop';

const STYLE_OPTIONS = [
  'Minimalist',
  'Casual',
  'Smart Casual',
  'Tailored',
  'Streetwear',
  'Vintage',
  'Athleisure',
  'Classic',
];

const COLOR_OPTIONS = [
  'Black',
  'White',
  'Blue',
  'Beige',
  'Navy',
  'Forest Green',
  'Taupe',
  'Burgundy',
  'Grey',
  'Sand',
];

const OCCASIONS = [
  'Everyday / Casual',
  'Work / Office',
  'College / University',
  'Dinner & Evenings',
  'Active & Outdoors',
  'Formal Events',
];

const STYLE_GOALS = [
  'Wear more of what I own',
  'Discover new combinations',
  'Stop impulse buying',
  'Better cost-per-wear',
  'Effortless morning dressing',
];

const ONBOARDING_CITIES = [
  { name: 'Salem, Tamil Nadu', latitude: 11.6643, longitude: 78.146 },
  { name: 'Chennai, Tamil Nadu', latitude: 13.0827, longitude: 80.2707 },
  { name: 'Bengaluru, Karnataka', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Coimbatore, Tamil Nadu', latitude: 11.0102, longitude: 76.9701 },
  { name: 'Mumbai, Maharashtra', latitude: 19.076, longitude: 72.8777 },
  { name: 'New Delhi, Delhi', latitude: 28.6139, longitude: 77.209 },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { preferences, updatePreferences } = useAuthStore();
  const [step, setStep] = useState(1);

  const [selectedStyles, setSelectedStyles] = useState<string[]>(['Minimalist', 'Casual']);
  const [selectedColors, setSelectedColors] = useState<string[]>(['Black', 'White', 'Beige']);
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>(['Everyday / Casual']);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(['Wear more of what I own']);
  const [locationName, setLocationName] = useState('Salem, Tamil Nadu');
  const [coords, setCoords] = useState({ latitude: 11.6643, longitude: 78.146 });

  const toggleItem = (list: string[], item: string, setter: (val: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleFinish = async () => {
    try {
      await updatePreferences({
        preferred_styles: selectedStyles,
        favorite_colors: selectedColors,
        preferred_occasions: selectedOccasions,
        style_goals: selectedGoals,
        location_name: locationName,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      router.replace('/(tabs)');
    } catch (error) {
      showActionError(error);
    }
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { width: `${(step / 4) * 100}%` }]} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {step === 1 && (
          <View>
            <Text style={styles.stepIndicator}>Step 1 of 4</Text>
            <Text style={styles.title}>What aesthetic defines you?</Text>
            <Text style={styles.subtitle}>Select the styles that best match your personal taste.</Text>

            <View style={styles.pillGrid}>
              {STYLE_OPTIONS.map((style) => {
                const isSelected = selectedStyles.includes(style);
                return (
                  <TouchableOpacity
                    key={style}
                    onPress={() => toggleItem(selectedStyles, style, setSelectedStyles)}
                    style={[styles.pill, isSelected && styles.selectedPill]}
                  >
                    {isSelected ? <Check size={14} color={colors.white} /> : null}
                    <Text style={[styles.pillText, isSelected && styles.selectedPillText]}>
                      {style}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {step === 2 && (
          <View>
            <Text style={styles.stepIndicator}>Step 2 of 4</Text>
            <Text style={styles.title}>Your signature palette</Text>
            <Text style={styles.subtitle}>Which colors do you gravitate towards most often?</Text>

            <View style={styles.pillGrid}>
              {COLOR_OPTIONS.map((color) => {
                const isSelected = selectedColors.includes(color);
                return (
                  <TouchableOpacity
                    key={color}
                    onPress={() => toggleItem(selectedColors, color, setSelectedColors)}
                    style={[styles.pill, isSelected && styles.selectedPill]}
                  >
                    {isSelected ? <Check size={14} color={colors.white} /> : null}
                    <Text style={[styles.pillText, isSelected && styles.selectedPillText]}>
                      {color}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {step === 3 && (
          <View>
            <Text style={styles.stepIndicator}>Step 3 of 4</Text>
            <Text style={styles.title}>Frequent Occasions</Text>
            <Text style={styles.subtitle}>Where do you spend most of your waking hours?</Text>

            <View style={styles.pillGrid}>
              {OCCASIONS.map((occ) => {
                const isSelected = selectedOccasions.includes(occ);
                return (
                  <TouchableOpacity
                    key={occ}
                    onPress={() => toggleItem(selectedOccasions, occ, setSelectedOccasions)}
                    style={[styles.pill, isSelected && styles.selectedPill]}
                  >
                    {isSelected ? <Check size={14} color={colors.white} /> : null}
                    <Text style={[styles.pillText, isSelected && styles.selectedPillText]}>
                      {occ}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {step === 4 && (
          <View>
            <Text style={styles.stepIndicator}>Step 4 of 4</Text>
            <Text style={styles.title}>Your Wardrobe Goals</Text>
            <Text style={styles.subtitle}>What would make WearAgain a success for you?</Text>

            <View style={styles.pillGrid}>
              {STYLE_GOALS.map((goal) => {
                const isSelected = selectedGoals.includes(goal);
                return (
                  <TouchableOpacity
                    key={goal}
                    onPress={() => toggleItem(selectedGoals, goal, setSelectedGoals)}
                    style={[styles.pill, isSelected && styles.selectedPill]}
                  >
                    {isSelected ? <Check size={14} color={colors.white} /> : null}
                    <Text style={[styles.pillText, isSelected && styles.selectedPillText]}>
                      {goal}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ marginTop: 20 }}>
              <Input
                label="City / Location for Weather"
                placeholder="e.g. Salem, Chennai, Bengaluru"
                value={locationName}
                onChangeText={setLocationName}
              />
              <View style={[styles.pillGrid, { marginTop: 8 }]}>
                {ONBOARDING_CITIES.map((city) => {
                  const active = locationName === city.name;
                  return (
                    <TouchableOpacity
                      key={city.name}
                      onPress={() => {
                        setLocationName(city.name);
                        setCoords({ latitude: city.latitude, longitude: city.longitude });
                      }}
                      style={[styles.pill, active && styles.selectedPill]}
                    >
                      <Text style={[styles.pillText, active && styles.selectedPillText]}>
                        {city.name.split(',')[0]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer Navigation */}
      <View style={styles.footer}>
        <TouchableOpacity
          onPress={() => router.replace('/(tabs)')}
          style={styles.skipBtn}
        >
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>

        <Button
          title={step < 4 ? 'Continue' : 'Enter Wardrobe'}
          onPress={() => {
            if (step < 4) setStep(step + 1);
            else handleFinish();
          }}
          size="md"
          style={styles.nextBtn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.warmIvory,
  },
  progressContainer: {
    height: 4,
    backgroundColor: colors.border,
    marginTop: 50,
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.forestGreen,
  },
  content: {
    padding: 24,
    flexGrow: 1,
  },
  stepIndicator: {
    fontSize: typography.sizes.xs,
    color: colors.forestGreen,
    fontWeight: typography.weights.bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: typography.sizes.base,
    color: colors.textSecondary,
    marginBottom: 24,
    lineHeight: 22,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  selectedPill: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  pillText: {
    fontSize: typography.sizes.sm,
    color: colors.charcoal,
    fontWeight: typography.weights.medium,
  },
  selectedPillText: {
    color: colors.white,
    fontWeight: typography.weights.semibold,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.warmIvory,
  },
  skipBtn: {
    padding: 8,
  },
  skipText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  nextBtn: {
    minWidth: 150,
  },
});
