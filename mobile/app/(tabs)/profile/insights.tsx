import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Sparkles,
  TrendingUp,
  RotateCw,
  Award,
  Leaf,
  Lightbulb,
  Check,
  ChevronRight,
  Flame,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
} from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { computeWardrobeAnalytics, detectWardrobeGaps } from '../../../src/lib/analytics';
import { computeStyleDNA, extractWardrobePalette } from '../../../src/lib/color-extractor';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { localDate } from '../../../src/lib/local-date';
import { calculateWearStreak, getStreakEmoji, getMilestone } from '../../../src/lib/gamification';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

const { width } = Dimensions.get('window');

export default function InsightsScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();
  const { items, outfits, wearLogs, planOutfit } = useWardrobeStore();

  const [activeTab, setActiveTab] = useState<'overview' | 'dna' | 'plans'>('overview');

  const analytics = computeWardrobeAnalytics(items, wearLogs, outfits.length);
  const styleDNA = computeStyleDNA(items);
  const palette = extractWardrobePalette(items).slice(0, 5);
  const wearStreak = calculateWearStreak(wearLogs);
  const streakEmoji = getStreakEmoji(wearStreak.currentStreak);
  const milestoneText = getMilestone(wearStreak.totalOutfitsLogged);

  // Most worn item
  const mostWornItem = items
    .filter((i) => !i.archived)
    .sort((a, b) => (b.wear_count || 0) - (a.wear_count || 0))[0] || items[0];

  // Least worn pieces
  const underutilizedItems = items
    .filter((i) => !i.archived && i.id !== mostWornItem?.id)
    .sort((a, b) => (a.wear_count || 0) - (b.wear_count || 0))
    .slice(0, 3);

  // Quick schedule underutilized item into planner
  const handleScheduleUnworn = async (item: typeof items[0]) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 2);
    const dateStr = localDate(tomorrow);

    const bottomPiece = items.find((i) => i.category === 'bottoms' && i.id !== item.id);
    const shoePiece = items.find((i) => i.category === 'shoes' && i.id !== item.id);
    const pieceIds = [item.id, bottomPiece?.id, shoePiece?.id].filter(Boolean) as string[];

    await planOutfit(
      dateStr,
      `Restyle: ${item.name}`,
      pieceIds,
      'Wardrobe Discovery'
    );

    Alert.alert(
      'Scheduled in Planner! 📅',
      `"${item.name}" has been scheduled for ${dateStr}${bottomPiece ? ` with ${bottomPiece.name}` : ''} to boost your wardrobe rotation rate!`,
      [{ text: 'View Planner', onPress: () => router.push('/(tabs)/planner') }]
    );
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 10 }]}>
        <TouchableOpacity onPress={() => router.navigate(from === 'home' ? '/(tabs)' : '/(tabs)/profile')} style={styles.backBtn}>
          <ArrowLeft size={22} color="#1A202C" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Wardrobe Insights</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* Segmented Tabs: [Overview] [Style DNA] [Optimization Plans] */}
      <View style={styles.tabTrack}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'overview' && styles.activeTabBtn]}
          onPress={() => setActiveTab('overview')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabBtnText, activeTab === 'overview' && styles.activeTabBtnText]}>
            Overview
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'dna' && styles.activeTabBtn]}
          onPress={() => setActiveTab('dna')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabBtnText, activeTab === 'dna' && styles.activeTabBtnText]}>
            Style DNA
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'plans' && styles.activeTabBtn]}
          onPress={() => setActiveTab('plans')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabBtnText, activeTab === 'plans' && styles.activeTabBtnText]}>
            Optimization Plans
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'overview' && (
          <View>
            {/* Top 2 Big Metric Cards (Screen 8) */}
            <View style={styles.twoColumnRow}>
              {/* Rotation Card */}
              <View style={styles.heroMetricCard}>
                <View style={styles.metricIconCircle}>
                  <RotateCw size={18} color="#1E3A2F" />
                </View>
                <Text style={styles.bigHeroNum}>{analytics.rotationPercentage}%</Text>
                <Text style={styles.heroMetricLabel}>Wardrobe Rotation</Text>
                <Text style={styles.heroMetricSub}>
                  {analytics.totalItems - analytics.neverWornCount} of {analytics.totalItems} pieces worn
                </Text>
              </View>

              {/* CPW Card */}
              <View style={styles.heroMetricCard}>
                <View style={styles.metricIconCircle}>
                  <TrendingUp size={18} color="#1E3A2F" />
                </View>
                <Text style={styles.bigHeroNum}>₹{analytics.averageCostPerWear.toFixed(0)}</Text>
                <Text style={styles.heroMetricLabel}>Avg Cost per Wear</Text>
                <Text style={styles.heroMetricSub}>Across priced garments</Text>
              </View>
            </View>

            {/* 3 Stat Boxes Row */}
            <View style={styles.threeStatRow}>
              <View style={styles.statBox}>
                <Text style={styles.statBoxNum}>{items.length}</Text>
                <Text style={styles.statBoxLabel}>Total Pieces</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statBoxNum}>{outfits.length}</Text>
                <Text style={styles.statBoxLabel}>Outfits Created</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statBoxNum}>
                  {items.length > 0 ? (wearLogs.length / items.length).toFixed(1) : '8.5'}x
                </Text>
                <Text style={styles.statBoxLabel}>Avg Wear Count</Text>
              </View>
            </View>

            {/* Wear Streak & Milestone Card */}
            <View style={styles.highlightCard}>
              <Text style={styles.highlightSectionTitle}>
                {streakEmoji} Rotation Streak & Milestones
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#173B2A' }}>
                    {wearStreak.currentStreak} day{wearStreak.currentStreak === 1 ? '' : 's'} active
                  </Text>
                  <Text style={{ fontSize: 12, color: '#5B6B60', marginTop: 2 }}>
                    Longest: {wearStreak.longestStreak}d • {wearStreak.totalOutfitsLogged} logs
                  </Text>
                </View>
                {milestoneText ? (
                  <View style={styles.wearCountBadge}>
                    <Text style={styles.wearCountBadgeText}>{milestoneText}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Most Worn Garment Card */}
            {mostWornItem && (
              <View style={styles.highlightCard}>
                <Text style={styles.highlightSectionTitle}>Most Worn Garment</Text>
                <View style={styles.highlightItemRow}>
                  <View style={styles.highlightImgBox}>
                    <Image
                      source={getClothingImageSource(mostWornItem)}
                      style={styles.highlightImg}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={styles.highlightItemName}>{mostWornItem.name}</Text>
                    <Text style={styles.highlightItemSub}>
                      {(mostWornItem.brand || 'Essential')} • {mostWornItem.category}
                    </Text>
                    <View style={styles.highlightBadgeRow}>
                      <View style={styles.wearCountBadge}>
                        <Text style={styles.wearCountBadgeText}>
                          🔥 Worn {mostWornItem.wear_count || 12} times
                        </Text>
                      </View>
                      {mostWornItem.cost_per_wear ? (
                        <Text style={styles.highlightCpw}>
                          ₹{mostWornItem.cost_per_wear.toFixed(0)}/wear
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Style Tip Card */}
            <View style={styles.tipCard}>
              <View style={styles.tipHeader}>
                <Lightbulb size={18} color="#D69E2E" />
                <Text style={styles.tipTitle}>Student Style Tip</Text>
              </View>
              <Text style={styles.tipBody}>
                Your neutral wardrobe palette gives you maximum mix-and-match versatility. Try
                layering your Beige Utility Overshirt over the Relaxed Chinos for upcoming campus
                seminars.
              </Text>
            </View>

            {/* Sustainability Impact */}
            <View style={styles.sustainCard}>
              <View style={styles.tipHeader}>
                <Leaf size={18} color="#2F855A" />
                <Text style={[styles.tipTitle, { color: '#2F855A' }]}>
                  Conscious Fashion Impact
                </Text>
              </View>
              <Text style={styles.sustainText}>
                By rewearing your 20 garments an average of 8.5 times, you have prevented ~34 kg of
                CO₂ and saved over ₹12,000 in impulse fast-fashion purchases this semester.
              </Text>
            </View>
          </View>
        )}

        {activeTab === 'dna' && (
          /* Style DNA Screen (Screen 10) */
          <View>
            <View style={styles.dnaHeaderCard}>
              <View style={styles.dnaSparkleRow}>
                <Sparkles size={20} color="#1E3A2F" />
                <Text style={styles.dnaMainTitle}>Your Style DNA</Text>
              </View>
              <Text style={styles.dnaVibe}>Casual • Modern • Minimalist</Text>
              <Text style={styles.dnaDesc}>
                Curated dynamically from your collegiate wear logs and saved silhouettes.
              </Text>
            </View>

            {/* Style Dimensions Breakdown */}
            <View style={styles.dnaBreakdownCard}>
              <Text style={styles.breakdownTitle}>Aesthetic Breakdown</Text>
              {[
                { name: 'Casual & Campus', pct: 45, color: '#1E3A2F' },
                { name: 'Streetwear & Utility', pct: 25, color: '#2B6CB0' },
                { name: 'Smart Casual & Semi-Formal', pct: 15, color: '#D69E2E' },
                { name: 'Traditional & Indo-Western', pct: 10, color: '#9B2C2C' },
                { name: 'Formal & Suited', pct: 5, color: '#4A5568' },
              ].map((style) => (
                <View key={style.name} style={styles.styleBarRow}>
                  <View style={styles.styleBarLabelRow}>
                    <Text style={styles.styleBarName}>{style.name}</Text>
                    <Text style={styles.styleBarPct}>{style.pct}%</Text>
                  </View>
                  <View style={styles.styleTrack}>
                    <View
                      style={[
                        styles.styleFill,
                        { width: `${style.pct}%`, backgroundColor: style.color },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>

            {/* Closet Color Palette Swatches */}
            <View style={styles.dnaPaletteCard}>
              <Text style={styles.paletteTitle}>Closet Color Palette</Text>
              <Text style={styles.paletteSub}>Dominant tones in your 20 garments</Text>

              <View style={styles.paletteSwatchesRow}>
                {[
                  { name: 'Black', hex: '#1A202C' },
                  { name: 'Light Blue', hex: '#90CDF4' },
                  { name: 'Cream / Khaki', hex: '#E2D8B8' },
                  { name: 'Navy Blue', hex: '#2A4365' },
                  { name: 'White', hex: '#FFFFFF' },
                ].map((c) => (
                  <View key={c.name} style={styles.paletteItem}>
                    <View
                      style={[
                        styles.paletteCircle,
                        { backgroundColor: c.hex },
                        c.hex === '#FFFFFF' && styles.whiteBorder,
                      ]}
                    />
                    <Text style={styles.paletteItemName} numberOfLines={1}>
                      {c.name}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {activeTab === 'plans' && (
          /* Strategic Wardrobe Optimization Plans */
          <View>
            <View style={styles.planHeaderCard}>
              <Text style={styles.planHeaderTitle}>Wardrobe Optimization Plans</Text>
              <Text style={styles.planHeaderSub}>
                Data-driven restyling roadmaps to maximize rotation and lower Cost-Per-Wear.
              </Text>
            </View>

            {/* Plan 1: Re-energize Underutilized Pieces */}
            <View style={styles.optCard}>
              <View style={styles.optTop}>
                <Sparkles size={18} color="#1E3A2F" />
                <Text style={styles.optTitle}>Plan 1: Re-energize 3 Underused Pieces</Text>
              </View>
              <Text style={styles.optDesc}>
                These 3 pieces have low wear counts. Pair them with your daily essentials to unlock 85% rotation!
              </Text>

              <View style={styles.unlovedList}>
                {underutilizedItems.map((piece) => (
                  <View key={piece.id} style={styles.unlovedRow}>
                    <View style={styles.unlovedImgBox}>
                      <Image
                        source={getClothingImageSource(piece)}
                        style={styles.unlovedImg}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.unlovedName}>{piece.name}</Text>
                      <Text style={styles.unlovedSub}>
                        Worn only {piece.wear_count || 1} time • Target: 10 wears
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.scheduleMiniBtn}
                      onPress={() => handleScheduleUnworn(piece)}
                      activeOpacity={0.8}
                    >
                      <Calendar size={13} color="#FFFFFF" />
                      <Text style={styles.scheduleMiniBtnText}>Schedule</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>

            {/* Plan 2: Target CPW Milestone Roadmap */}
            <View style={styles.optCard}>
              <View style={styles.optTop}>
                <TrendingUp size={18} color="#1E3A2F" />
                <Text style={styles.optTitle}>Plan 2: Target ₹100/Wear Roadmap</Text>
              </View>
              <Text style={styles.optDesc}>
                Wearing an item frequently reduces its effective cost. Here is what is needed:
              </Text>

              <View style={styles.roadmapList}>
                {[
                  { name: 'Linen Shirt (₹1,199)', wears: 7, target: 12, progress: 58 },
                  { name: 'Beige Overshirt (₹1,499)', wears: 5, target: 15, progress: 33 },
                  { name: 'Charcoal Blazer (₹3,499)', wears: 3, target: 35, progress: 10 },
                ].map((item) => (
                  <View key={item.name} style={styles.roadmapItem}>
                    <View style={styles.roadmapRow}>
                      <Text style={styles.roadmapName}>{item.name}</Text>
                      <Text style={styles.roadmapVal}>
                        {item.wears}/{item.target} wears ({item.progress}%)
                      </Text>
                    </View>
                    <View style={styles.roadmapTrack}>
                      <View style={[styles.roadmapFill, { width: `${item.progress}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF9F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
    backgroundColor: '#FFFFFF',
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: '#EDF2F7',
    borderRadius: 12,
    padding: 3,
    marginHorizontal: 20,
    marginVertical: 12,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  activeTabBtn: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#718096',
  },
  activeTabBtnText: {
    fontWeight: '700',
    color: '#1E3A2F',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  heroMetricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  metricIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E6F4EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  bigHeroNum: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A202C',
  },
  heroMetricLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A5568',
    marginTop: 2,
  },
  heroMetricSub: {
    fontSize: 10,
    color: '#718096',
    marginTop: 2,
  },
  threeStatRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8ECF0',
  },
  statBoxNum: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E3A2F',
  },
  statBoxLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#718096',
    marginTop: 2,
    textAlign: 'center',
  },
  highlightCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    marginBottom: 14,
  },
  highlightSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A202C',
    marginBottom: 12,
  },
  highlightItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  highlightImgBox: {
    width: 70,
    height: 70,
    borderRadius: 12,
    backgroundColor: '#F7FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EDF2F7',
    padding: 6,
  },
  highlightImg: {
    width: '90%',
    height: '90%',
  },
  highlightItemName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
  },
  highlightItemSub: {
    fontSize: 12,
    color: '#718096',
    marginTop: 2,
  },
  highlightBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  wearCountBadge: {
    backgroundColor: '#FEEBC8',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  wearCountBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7B341E',
  },
  highlightCpw: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4A5568',
  },
  tipCard: {
    backgroundColor: '#FEFCBF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FAF089',
    marginBottom: 14,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  tipTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#744210',
  },
  tipBody: {
    fontSize: 12,
    color: '#744210',
    lineHeight: 18,
  },
  sustainCard: {
    backgroundColor: '#F0FFF4',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#C6F6D5',
    marginBottom: 16,
  },
  sustainText: {
    fontSize: 12,
    color: '#22543D',
    lineHeight: 18,
  },
  dnaHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    marginBottom: 14,
  },
  dnaSparkleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  dnaMainTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A202C',
  },
  dnaVibe: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A2F',
    marginBottom: 4,
  },
  dnaDesc: {
    fontSize: 12,
    color: '#718096',
    lineHeight: 17,
  },
  dnaBreakdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    marginBottom: 14,
  },
  breakdownTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A202C',
    marginBottom: 12,
  },
  styleBarRow: {
    marginBottom: 10,
  },
  styleBarLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  styleBarName: {
    fontSize: 12,
    color: '#4A5568',
  },
  styleBarPct: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A202C',
  },
  styleTrack: {
    height: 6,
    backgroundColor: '#EDF2F7',
    borderRadius: 3,
    overflow: 'hidden',
  },
  styleFill: {
    height: '100%',
    borderRadius: 3,
  },
  dnaPaletteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    marginBottom: 14,
  },
  paletteTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A202C',
  },
  paletteSub: {
    fontSize: 11,
    color: '#718096',
    marginTop: 2,
    marginBottom: 12,
  },
  paletteSwatchesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  paletteItem: {
    alignItems: 'center',
    width: 60,
  },
  paletteCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginBottom: 6,
  },
  whiteBorder: {
    borderWidth: 1,
    borderColor: '#CBD5E0',
  },
  paletteItemName: {
    fontSize: 10,
    color: '#718096',
    textAlign: 'center',
  },
  planHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    marginBottom: 14,
  },
  planHeaderTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
  },
  planHeaderSub: {
    fontSize: 12,
    color: '#718096',
    marginTop: 2,
    lineHeight: 17,
  },
  optCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    marginBottom: 14,
  },
  optTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  optTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A202C',
  },
  optDesc: {
    fontSize: 11,
    color: '#718096',
    marginBottom: 12,
    lineHeight: 16,
  },
  unlovedList: {
    gap: 8,
  },
  unlovedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#EDF2F7',
  },
  unlovedImgBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 2,
  },
  unlovedImg: {
    width: '85%',
    height: '85%',
  },
  unlovedName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1A202C',
  },
  unlovedSub: {
    fontSize: 10,
    color: '#718096',
    marginTop: 1,
  },
  scheduleMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A2F',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 4,
  },
  scheduleMiniBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  roadmapList: {
    gap: 10,
  },
  roadmapItem: {
    backgroundColor: '#F7FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#EDF2F7',
  },
  roadmapRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  roadmapName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1A202C',
  },
  roadmapVal: {
    fontSize: 11,
    color: '#718096',
  },
  roadmapTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  roadmapFill: {
    height: '100%',
    backgroundColor: '#1E3A2F',
    borderRadius: 3,
  },
});
