import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Sparkles,
  Check,
  ChevronRight,
  Layers,
  GraduationCap,
  Briefcase,
  Flame,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Bookmark,
} from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { ClothingItem } from '../../../src/types/database';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { localDate } from '../../../src/lib/local-date';
import { generateOutfitRecommendations } from '../../../src/lib/recommendation';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';
import { HangerLogo } from '../../../src/components/ui/HangerLogo';

interface CapsuleBlueprint {
  id: string;
  title: string;
  tagline: string;
  badge?: string;
  targetCount: number;
  recommendedStyles: string[];
  daysCoverage: number;
  iconType: 'campus' | 'formal' | 'street' | 'weekend';
}

const BLUEPRINTS: CapsuleBlueprint[] = [
  {
    id: 'campus',
    title: 'Campus Essential',
    tagline: 'Daily lectures, library runs, canteen hangouts & campus fest prep',
    badge: 'Most Popular',
    targetCount: 10,
    recommendedStyles: ['casual', 'college', 'smart casual'],
    daysCoverage: 14,
    iconType: 'campus',
  },
  {
    id: 'professional',
    title: 'Placement & Internship',
    tagline: 'Interviews, company visits, seminar presentations & formal events',
    badge: 'Career Ready',
    targetCount: 8,
    recommendedStyles: ['formal', 'smart casual', 'interview'],
    daysCoverage: 8,
    iconType: 'formal',
  },
  {
    id: 'streetwear',
    title: 'Weekend Streetwear',
    tagline: 'Evening drives, cafe hangouts, concerts & relaxed outings',
    targetCount: 7,
    recommendedStyles: ['streetwear', 'casual', 'everyday'],
    daysCoverage: 10,
    iconType: 'street',
  },
  {
    id: 'minimal',
    title: 'Minimalist Capsule',
    tagline: 'Clean monochrome & neutral staples with maximum mix-and-match',
    targetCount: 6,
    recommendedStyles: ['smart casual', 'formal', 'casual'],
    daysCoverage: 7,
    iconType: 'weekend',
  },
];

export default function CapsuleBuilderScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();
  const { items, createOutfit, planOutfit } = useWardrobeStore();

  const handleBack = () => {
    if (from === 'home') {
      router.navigate('/(tabs)');
    } else {
      router.navigate('/(tabs)/profile');
    }
  };

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [selectedBlueprint, setSelectedBlueprint] = useState<CapsuleBlueprint>(BLUEPRINTS[0]);

  const activeItems = useMemo(() => items.filter((i) => !i.archived), [items]);
  const tops = useMemo(() => activeItems.filter((i) => i.category === 'tops'), [activeItems]);
  const bottoms = useMemo(() => activeItems.filter((i) => i.category === 'bottoms'), [activeItems]);
  const shoes = useMemo(() => activeItems.filter((i) => i.category === 'shoes'), [activeItems]);

  const NEUTRAL_CAPSULE_COLORS = ['white', 'black', 'navy', 'beige', 'grey', 'gray', 'charcoal', 'cream', 'off-white', 'olive', 'khaki'];

  const scoreItemForBlueprint = (item: ClothingItem, bp: CapsuleBlueprint): number => {
    const text = `${item.name} ${item.subcategory || ''} ${(item.style || []).join(' ')}`.toLowerCase();
    const color = (item.primary_color || '').toLowerCase();
    const formality = item.formality || 2;
    const itemStyles = (item.style || []).map((s) => s.toLowerCase());

    const styleMatches = itemStyles.filter((s) =>
      bp.recommendedStyles.some((rec) => s.includes(rec) || rec.includes(s))
    ).length;

    let score = styleMatches * 12;

    if (bp.id === 'professional') {
      // Placement & Internship: strongly prefer formal/smart-casual shirts, trousers, brogues/loafers
      if (formality >= 4) score += 45;
      else if (formality === 3) score += 25;
      else score -= 35;

      if (['shirt', 'oxford', 'trouser', 'chino', 'brogue', 'loafer', 'blazer', 'formal'].some((kw) => text.includes(kw))) {
        score += 30;
      }
      if (['hoodie', 'graphic', 't-shirt', 'tee', 'cargo', 'running', 'runner', 'street', 'plaid', 'overshirt'].some((kw) => text.includes(kw))) {
        score -= 45;
      }
    } else if (bp.id === 'streetwear') {
      // Weekend Streetwear: strongly prefer tees, overshirts, hoodies, jeans, cargos, sneakers/runners
      if (formality <= 2) score += 35;
      else if (formality >= 4) score -= 45;

      if (['overshirt', 'plaid', 'flannel', 'tee', 't-shirt', 'hoodie', 'cargo', 'jean', 'denim', 'sneaker', 'runner', 'street'].some((kw) => text.includes(kw))) {
        score += 35;
      }
      if (['formal', 'brogue', 'oxford shoe', 'dress shirt', 'interview'].some((kw) => text.includes(kw))) {
        score -= 50;
      }
    } else if (bp.id === 'minimal') {
      // Minimalist Capsule: prefer neutral palette and plain patterns
      if (NEUTRAL_CAPSULE_COLORS.includes(color)) score += 35;
      else score -= 20;
      if ((item.pattern || 'plain').toLowerCase() === 'plain') score += 20;
      else score -= 15;
    } else {
      // Campus Essential: balanced everyday college pieces (formality 2-3)
      if (formality === 2 || formality === 3) score += 20;
      if (['college', 'campus', 'kurti', 'oxford', 'jean', 'chino', 'sneaker'].some((kw) => text.includes(kw))) {
        score += 18;
      }
    }

    return score + Math.min(item.wear_count || 0, 10);
  };

  const selectCategoryForBlueprint = (list: ClothingItem[], count: number) => {
    const scored = list.map((item) => ({ item, score: scoreItemForBlueprint(item, selectedBlueprint) }));
    scored.sort((a, b) => b.score - a.score);
    // Prefer items with positive blueprint affinity when enough exist
    const positive = scored.filter((s) => s.score > 0);
    const chosen = positive.length >= Math.min(2, list.length) ? positive : scored;
    return chosen.slice(0, count).map((s) => s.item);
  };

  const slotsByBlueprint: Record<string, { tops: number; bottoms: number; shoes: number }> = {
    campus: { tops: 4, bottoms: 3, shoes: 3 },
    professional: { tops: 3, bottoms: 3, shoes: 2 },
    streetwear: { tops: 3, bottoms: 2, shoes: 2 },
    minimal: { tops: 2, bottoms: 2, shoes: 2 },
  };
  const slotCounts = slotsByBlueprint[selectedBlueprint.id] || { tops: 3, bottoms: 3, shoes: 2 };

  const curatedTops = useMemo(
    () => selectCategoryForBlueprint(tops, slotCounts.tops),
    [tops, selectedBlueprint]
  );
  const curatedBottoms = useMemo(
    () => selectCategoryForBlueprint(bottoms, slotCounts.bottoms),
    [bottoms, selectedBlueprint]
  );
  const curatedShoes = useMemo(
    () => selectCategoryForBlueprint(shoes, slotCounts.shoes),
    [shoes, selectedBlueprint]
  );

  const capsulePieces: ClothingItem[] = [...curatedTops, ...curatedBottoms, ...curatedShoes];
  const combinations = Math.max(curatedTops.length * curatedBottoms.length, 1);

  const renderBlueprintIcon = (type: CapsuleBlueprint['iconType']) => {
    switch (type) {
      case 'campus':
        return <GraduationCap size={20} color="#173B2A" />;
      case 'formal':
        return <Briefcase size={20} color="#173B2A" />;
      case 'street':
        return <Flame size={20} color="#173B2A" />;
      default:
        return <Layers size={20} color="#173B2A" />;
    }
  };

  const handleAutoPopulateWeek = async () => {
    if (capsulePieces.length < 3) {
      Alert.alert('Wardrobe Needed', 'Add at least 3 items to populate a week plan.');
      return;
    }

    const candidates = generateOutfitRecommendations(capsulePieces, {
      occasion: selectedBlueprint.title,
      returnAll: true,
      minMatch: 55,
    });

    // Pick 7 varied outfits, avoiding repeating the same top on consecutive days when possible
    const chosenWeek: typeof candidates = [];
    const usedComboKeys = new Set<string>();
    let lastTopId = '';

    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
      const pick =
        candidates.find((c) => {
          const key = c.items.map((i) => i.id).sort().join(':');
          const topId = c.items.find((i) => i.category === 'tops')?.id || '';
          return !usedComboKeys.has(key) && topId !== lastTopId;
        }) ||
        candidates.find((c) => {
          const key = c.items.map((i) => i.id).sort().join(':');
          return !usedComboKeys.has(key);
        }) ||
        candidates[dayIdx % Math.max(1, candidates.length)];

      if (pick) {
        usedComboKeys.add(pick.items.map((i) => i.id).sort().join(':'));
        lastTopId = pick.items.find((i) => i.category === 'tops')?.id || '';
        chosenWeek.push(pick);
      }
    }

    const today = new Date();
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (let i = 0; i < chosenWeek.length; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dateStr = localDate(d);
      const rec = chosenWeek[i];
      await planOutfit(
        dateStr,
        `${dayLabels[i]}: ${rec.name}`,
        rec.items.map((p) => p.id),
        selectedBlueprint.title
      );
    }

    Alert.alert(
      'Weekly Plan Created! 📅',
      `${chosenWeek.length} distinct outfits scheduled in your Outfit Planner using your ${selectedBlueprint.title} capsule.`,
      [{ text: 'View Planner', onPress: () => router.push('/(tabs)/planner') }]
    );
  };

  const handleSaveLookbook = async () => {
    await createOutfit(
      `Capsule: ${selectedBlueprint.title}`,
      capsulePieces.slice(0, 4).map((i) => i.id),
      selectedBlueprint.title
    );
    Alert.alert('Capsule Saved! ⭐', 'Added to your Saved Looks tab.');
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 8 }]}>
        <TouchableOpacity
          onPress={() => (currentStep > 1 ? setCurrentStep((s) => (s - 1) as 1 | 2 | 3) : handleBack())}
          style={styles.headerCircleBtn}
          activeOpacity={0.75}
        >
          <ArrowLeft size={20} color="#12261B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Capsule Builder</Text>
        <TouchableOpacity
          onPress={() => setCurrentStep((s) => (s === 3 ? 1 : ((s + 1) as 1 | 2 | 3)))}
          style={styles.headerCircleBtn}
          activeOpacity={0.75}
        >
          <Sparkles size={18} color="#173B2A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Editorial Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <HangerLogo size={28} color="#173B2A" showText={false} />
            <Text style={styles.heroTagline}>Plan • Style • Repeat</Text>
            <Text style={styles.heroSub}>Your smart capsule companion</Text>
          </View>
          <View style={styles.heroThumbs}>
            {curatedTops.slice(0, 3).map((t, idx) => (
              <Image
                key={t.id}
                source={getClothingImageSource(t)}
                style={[
                  styles.heroShirtImg,
                  idx === 1 && { transform: [{ scale: 1.08 }], zIndex: 2 },
                ]}
                resizeMode="contain"
              />
            ))}
          </View>
        </View>

        {/* 3-Step Track: [1 Blueprint] [2 Analysis] [3 Plan] */}
        <View style={styles.stepTrack}>
          {[
            { num: 1, label: 'Blueprint' },
            { num: 2, label: 'Analysis' },
            { num: 3, label: 'Plan' },
          ].map((step, idx) => {
            const isActive = currentStep === step.num;
            const isDone = currentStep > step.num;
            return (
              <React.Fragment key={step.num}>
                <TouchableOpacity
                  style={styles.stepItem}
                  onPress={() => setCurrentStep(step.num as 1 | 2 | 3)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.stepCircle,
                      (isActive || isDone) && styles.stepCircleActive,
                    ]}
                  >
                    {isDone ? (
                      <Check size={14} color="#FFFFFF" strokeWidth={3} />
                    ) : (
                      <Text
                        style={[
                          styles.stepNumText,
                          isActive && styles.stepNumTextActive,
                        ]}
                      >
                        {step.num}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      (isActive || isDone) && styles.stepLabelActive,
                    ]}
                  >
                    {step.label}
                  </Text>
                </TouchableOpacity>
                {idx < 2 && (
                  <View
                    style={[
                      styles.stepConnector,
                      currentStep > step.num && styles.stepConnectorDone,
                    ]}
                  />
                )}
              </React.Fragment>
            );
          })}
        </View>

        {/* STEP 1: CHOOSE YOUR CAPSULE BLUEPRINT */}
        {currentStep === 1 && (
          <View>
            <Text style={styles.sectionTitle}>Choose Your Capsule Blueprint</Text>
            <Text style={styles.sectionSub}>Pick a style that matches your daily goals ✨</Text>

            <View style={styles.blueprintList}>
              {BLUEPRINTS.map((bp) => {
                const isSelected = selectedBlueprint.id === bp.id;
                return (
                  <TouchableOpacity
                    key={bp.id}
                    onPress={() => {
                      setSelectedBlueprint(bp);
                      setCurrentStep(2);
                    }}
                    style={[
                      styles.blueprintCard,
                      isSelected && styles.blueprintCardActive,
                    ]}
                    activeOpacity={0.85}
                  >
                    <View style={styles.bpTopRow}>
                      <View style={styles.bpIconBox}>
                        {renderBlueprintIcon(bp.iconType)}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.bpTitleRow}>
                          <Text style={styles.bpTitle}>{bp.title}</Text>
                          {bp.badge ? (
                            <View style={styles.bpBadge}>
                              <Text style={styles.bpBadgeText}>{bp.badge}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.bpTagline}>{bp.tagline}</Text>
                      </View>
                      <View style={styles.bpArrowCircle}>
                        <ChevronRight size={16} color="#FFFFFF" />
                      </View>
                    </View>

                    <View style={styles.bpMetricsRow}>
                      <Text style={styles.bpMetricText}>🧥 {bp.targetCount} Pieces</Text>
                      <Text style={styles.bpMetricText}>✨ {combinations}+ Outfits</Text>
                      <Text style={styles.bpMetricText}>📅 {bp.daysCoverage} Days</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* STEP 2: ANALYSIS & OUTFIT MATH */}
        {currentStep === 2 && (
          <View>
            <Text style={styles.sectionTitle}>{selectedBlueprint.title} Math</Text>
            <Text style={styles.sectionSub}>
              Calculated directly from your {activeItems.length} active wardrobe pieces
            </Text>

            <View style={styles.mathCard}>
              <View style={styles.mathHighlightBox}>
                <Text style={styles.mathBigNumber}>{combinations}+</Text>
                <Text style={styles.mathBigLabel}>Unique Outfit Combinations</Text>
              </View>

              <View style={styles.mathBreakdownRow}>
                <View style={styles.mathCol}>
                  <Text style={styles.mathColVal}>{curatedTops.length}</Text>
                  <Text style={styles.mathColLbl}>Tops</Text>
                </View>
                <View style={styles.mathDivider} />
                <View style={styles.mathCol}>
                  <Text style={styles.mathColVal}>{curatedBottoms.length}</Text>
                  <Text style={styles.mathColLbl}>Bottoms</Text>
                </View>
                <View style={styles.mathDivider} />
                <View style={styles.mathCol}>
                  <Text style={styles.mathColVal}>{curatedShoes.length}</Text>
                  <Text style={styles.mathColLbl}>Shoes</Text>
                </View>
              </View>

              <View style={styles.checklistNotes}>
                <View style={styles.noteRow}>
                  <CheckCircle2 size={15} color="#173B2A" />
                  <Text style={styles.noteText}>Covers {selectedBlueprint.daysCoverage} days without repeating</Text>
                </View>
                <View style={styles.noteRow}>
                  <CheckCircle2 size={15} color="#173B2A" />
                  <Text style={styles.noteText}>Balances neutral bases with smart casual layers</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={() => setCurrentStep(3)}
              activeOpacity={0.88}
            >
              <Text style={styles.primaryCtaText}>View Curated Pieces</Text>
              <ArrowRight size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 3: CURATED DECK & WEEKLY PLAN */}
        {currentStep === 3 && (
          <View>
            <Text style={styles.sectionTitle}>Your Curated Capsule ({capsulePieces.length} Pieces)</Text>
            <Text style={styles.sectionSub}>Tap any piece to inspect or swap</Text>

            <View style={styles.deckGrid}>
              {capsulePieces.map((piece) => (
                <TouchableOpacity
                  key={piece.id}
                  style={styles.deckCard}
                  onPress={() => router.push(`/(tabs)/wardrobe/${piece.id}`)}
                  activeOpacity={0.82}
                >
                  <Image
                    source={getClothingImageSource(piece)}
                    style={styles.deckImg}
                    resizeMode="contain"
                  />
                  <Text style={styles.deckCat}>{piece.category.toUpperCase()}</Text>
                  <Text style={styles.deckName} numberOfLines={1}>
                    {piece.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={handleAutoPopulateWeek}
              activeOpacity={0.88}
            >
              <Calendar size={18} color="#FFFFFF" />
              <Text style={styles.primaryCtaText}>Schedule 7-Day Plan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryCtaBtn}
              onPress={handleSaveLookbook}
              activeOpacity={0.82}
            >
              <Bookmark size={16} color="#173B2A" />
              <Text style={styles.secondaryCtaText}>Save to Outfits Lookbook</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F5F0' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  headerCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#12261B',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 100,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 16,
    marginBottom: 18,
    gap: 10,
  },
  heroLeft: { flex: 1, alignItems: 'flex-start' },
  heroTagline: {
    fontSize: 16,
    fontWeight: '700',
    color: '#12261B',
    marginTop: 6,
  },
  heroSub: { fontSize: 11, color: '#5B6B60', marginTop: 2 },
  heroThumbs: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroShirtImg: {
    width: 44,
    height: 56,
    marginLeft: -8,
  },
  stepTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  stepItem: { alignItems: 'center' },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E3E8E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: { backgroundColor: '#173B2A' },
  stepNumText: { fontSize: 13, fontWeight: '700', color: '#5B6B60' },
  stepNumTextActive: { color: '#FFFFFF' },
  stepLabel: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  stepLabelActive: { color: '#173B2A', fontWeight: '700' },
  stepConnector: {
    flex: 1,
    height: 2,
    backgroundColor: '#DDE4DC',
    marginHorizontal: 10,
    marginBottom: 16,
  },
  stepConnectorDone: { backgroundColor: '#173B2A' },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#12261B',
  },
  sectionSub: {
    fontSize: 12,
    color: '#5B6B60',
    marginTop: 2,
    marginBottom: 14,
  },
  blueprintList: { gap: 12 },
  blueprintCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E3E8E1',
    padding: 14,
  },
  blueprintCardActive: {
    borderColor: '#173B2A',
    backgroundColor: '#F8FBF8',
  },
  bpTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  bpIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E3EFE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bpTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  bpTitle: { fontSize: 15, fontWeight: '700', color: '#12261B' },
  bpBadge: {
    backgroundColor: '#E3EFE5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  bpBadgeText: { fontSize: 10, fontWeight: '700', color: '#173B2A' },
  bpTagline: { fontSize: 12, color: '#5B6B60', marginTop: 2, lineHeight: 16 },
  bpArrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#173B2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bpMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFF2EE',
  },
  bpMetricText: { fontSize: 11, fontWeight: '600', color: '#4A5D50' },
  mathCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 18,
    marginBottom: 16,
  },
  mathHighlightBox: {
    backgroundColor: '#E3EFE5',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  mathBigNumber: { fontSize: 34, fontWeight: '800', color: '#173B2A' },
  mathBigLabel: { fontSize: 13, fontWeight: '600', color: '#12261B', marginTop: 2 },
  mathBreakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  mathCol: { flex: 1, alignItems: 'center' },
  mathColVal: { fontSize: 20, fontWeight: '700', color: '#12261B' },
  mathColLbl: { fontSize: 11, color: '#64748B', marginTop: 2 },
  mathDivider: { width: 1, height: 26, backgroundColor: '#E3E8E1' },
  checklistNotes: { gap: 8 },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  noteText: { fontSize: 12, color: '#4A5D50', flex: 1 },
  deckGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  deckCard: {
    width: '31%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 8,
    alignItems: 'center',
  },
  deckImg: { width: '100%', height: 68 },
  deckCat: { fontSize: 9, fontWeight: '700', color: '#94A3B8', marginTop: 4 },
  deckName: { fontSize: 10, fontWeight: '600', color: '#12261B', marginTop: 1 },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#173B2A',
    borderRadius: 24,
    height: 50,
    marginBottom: 10,
  },
  primaryCtaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#173B2A',
    borderRadius: 24,
    height: 46,
  },
  secondaryCtaText: { color: '#173B2A', fontSize: 14, fontWeight: '700' },
});
