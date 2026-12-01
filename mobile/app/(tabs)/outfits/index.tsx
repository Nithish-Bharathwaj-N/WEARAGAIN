import {wearReceipt} from '../../../src/lib/wear-receipt';
import { useOccasion, occasions } from '../../../src/store/occasionStore';
import { missingLook } from '../../../src/lib/look-empty';
import { showActionError } from '../../../src/lib/action-error';
import { localDate } from '../../../src/lib/local-date';
import {
  generateOutfitRecommendations,
  calculateColorScore,
  isFashionCompatible,
  generateEditorialOutfitTitle,
} from '../../../src/lib/recommendation';
import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Sparkles,
  Heart,
  Calendar,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Shuffle,
  SlidersHorizontal,
  Bookmark,
  AlertCircle,
  ArrowRight,
} from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { useAuthStore } from '../../../src/store/authStore';
import { ClothingItem, WeatherData } from '../../../src/types/database';
import { fetchWeatherData } from '../../../src/lib/weather';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { StarRating } from '../../../src/components/ui/StarRating';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

const { width } = Dimensions.get('window');
const PIECE_CARD_WIDTH = (width - 40 - 24 - 20) / 3;


interface SuggestedOutfit {
  id: string;
  name: string;
  matchScore: number;
  occasion: string;
  paletteTag: string;
  rotationTag: string;
  rationale: string;
  pieces: ClothingItem[];
  scoreBreakdown: {
    color: number;
    occasion: number;
    style: number;
    weather: number;
    rotation: number;
  };
}

export default function OutfitsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { preferences, user } = useAuthStore();
  const {
    items,
    outfits,
    outfitRatings,
    logWear,
    createOutfit,
    rateOutfit,
    planOutfit,
  } = useWardrobeStore();

  const [activeTab, setActiveTab] = useState<'ai_picks' | 'mix_match' | 'saved'>('ai_picks');
  const [selectedOccasion, setSelectedOccasion] = useOccasion();
  const empty = missingLook(items, selectedOccasion);
  const handleEmpty = () => empty.category ? router.push({pathname: '/(tabs)/wardrobe/add', params: {category: empty.category}}) : router.push('/(tabs)/wardrobe');
  const [sortBy, setSortBy] = useState<'best' | 'color' | 'rotation'>('best');
  const [highMatchOnly, setHighMatchOnly] = useState(false);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [expandedRationale, setExpandedRationale] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    setWeather(null);
    fetchWeatherData(
      preferences?.latitude ?? undefined,
      preferences?.longitude ?? undefined,
      preferences?.location_name || 'Salem, Tamil Nadu',
      preferences?.temperature_unit
    ).then(w => { if (active && w.weather_description !== 'Forecast unavailable') setWeather(w); });
    return () => { active = false; };
  }, [preferences?.latitude, preferences?.longitude, preferences?.location_name, preferences?.temperature_unit]);

  // Separate items by category for Mix & Match
  const tops = useMemo(() => items.filter((i) => !i.archived && !i.in_laundry && i.category === 'tops'), [items]);
  const bottoms = useMemo(() => items.filter((i) => !i.archived && !i.in_laundry && i.category === 'bottoms'), [items]);
  const shoes = useMemo(() => items.filter((i) => !i.archived && !i.in_laundry && i.category === 'shoes'), [items]);

  const [selectedTopIdx, setSelectedTopIdx] = useState(0);
  const [selectedBottomIdx, setSelectedBottomIdx] = useState(0);
  const [selectedShoeIdx, setSelectedShoeIdx] = useState(0);

  const deterministicOutfits = useMemo<SuggestedOutfit[]>(
    () =>
      generateOutfitRecommendations(items, {
        preferences,
        weather: weather || undefined,
        ratings: outfitRatings,
        occasion: selectedOccasion,
        returnAll: true,
        minMatch: 65,
      }).map((rec) => ({
        id: rec.items.map((piece) => piece.id).join(':'),
        name: rec.name,
        pieces: rec.items,
        matchScore: rec.matchPercentage,
        occasion: selectedOccasion,
        paletteTag: rec.colorHarmony,
        rotationTag: `${rec.items.length} pieces`,
        rationale: rec.rationale,
        scoreBreakdown: rec.scoreBreakdown,
      })),
    [items, preferences, weather, outfitRatings, selectedOccasion]
  );

  const allMatchingOutfits = deterministicOutfits;
  const [pinned, setPinned] = useState('');
  const swapPiece = (look: SuggestedOutfit, pieceId: string) => {
    const target = look.pieces.find(i => i.id === pieceId);
    const keep = look.pieces.filter(i => i.id !== pieceId);
    const next = allMatchingOutfits.find(other => other.id !== look.id &&
      other.pieces.length === look.pieces.length && keep.every(k => other.pieces.some(i => i.id === k.id)) &&
      other.pieces.some(i => i.category === target?.category && i.id !== pieceId));
    if (!next) return Alert.alert('No compatible swap', 'The other pieces in this outfit are staying in place.');
    setPinned(next.id);
    setHighMatchOnly(false);
    setExpandedRationale({[next.id]: true});
  };
  const suggestedOutfits = useMemo(() => {
    const filtered = highMatchOnly
      ? allMatchingOutfits.filter((o) => o.matchScore >= 80)
      : [...allMatchingOutfits];

    if (sortBy === 'color') {
      filtered.sort((a, b) => b.scoreBreakdown.color - a.scoreBreakdown.color || b.matchScore - a.matchScore);
    } else if (sortBy === 'rotation') {
      filtered.sort((a, b) => b.scoreBreakdown.rotation - a.scoreBreakdown.rotation || b.matchScore - a.matchScore);
    }
    const index = filtered.findIndex(o => o.id === pinned);
    if (index > 0) filtered.unshift(...filtered.splice(index, 1));
    return filtered;
  }, [allMatchingOutfits, sortBy, highMatchOnly, pinned]);

  // Live Mix & Match analysis
  const mixTop = tops[selectedTopIdx % Math.max(1, tops.length)];
  const mixBottom = bottoms[selectedBottomIdx % Math.max(1, bottoms.length)];
  const mixShoe = shoes[selectedShoeIdx % Math.max(1, shoes.length)];
  const mixPieces = [mixTop, mixBottom, mixShoe].filter(Boolean) as ClothingItem[];

  const mixHarmony = useMemo(() => {
    if (mixPieces.length < 2) {
      return { score: 0, compatible: false, title: 'Select Pieces' };
    }
    const colorPct = Math.round(calculateColorScore(mixPieces) * 100);
    const compatible = isFashionCompatible(mixPieces) && colorPct >= 65;
    const title = generateEditorialOutfitTitle(mixPieces, 'Casual');
    return { score: colorPct, compatible, title };
  }, [mixPieces]);

  const toggleRationale = (id: string) => {
    setExpandedRationale((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleWear = async (rec: SuggestedOutfit) => {
    try {
      const receipt = await logWear(
        rec.pieces.map((p) => p.id),
        rec.name,
        rec.occasion
      );
      wearReceipt(receipt,rec.name);
    } catch (error) {
      showActionError(error);
    }
  };

  const handleSave = async (rec: SuggestedOutfit) => {
    try {
      await createOutfit(
        rec.name,
        rec.pieces.map((p) => p.id),
        rec.occasion
      );
      Alert.alert('Saved Look! ⭐', `"${rec.name}" added to your Saved Looks tab.`);
    } catch (error) {
      showActionError(error);
    }
  };

  const handlePlanTomorrow = async (rec: SuggestedOutfit) => {
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = localDate(tomorrow);
      await planOutfit(
        dateStr,
        rec.name,
        rec.pieces.map((p) => p.id),
        rec.occasion
      );
      Alert.alert('Scheduled! 📅', `Planned "${rec.name}" for tomorrow (${dateStr}).`);
    } catch (error) {
      showActionError(error);
    }
  };

  const handleShuffleMixMatch = () => {
    if (tops.length > 0) setSelectedTopIdx(Math.floor(Math.random() * tops.length));
    if (bottoms.length > 0) setSelectedBottomIdx(Math.floor(Math.random() * bottoms.length));
    if (shoes.length > 0) setSelectedShoeIdx(Math.floor(Math.random() * shoes.length));
  };

  const handleSaveMixMatch = async () => {
    try {
      if (mixPieces.length < 3) return;
      await createOutfit(
        mixHarmony.title,
        mixPieces.map((p) => p.id),
        'Custom'
      );
      Alert.alert('Created! ✨', `"${mixHarmony.title}" saved to your Saved Looks.`);
    } catch (error) {
      showActionError(error);
    }
  };

  const handleWearMixMatch = async () => {
    try {
      if (mixPieces.length < 3) return;
      const receipt = await logWear(
        mixPieces.map((p) => p.id),
        mixHarmony.title,
        'Custom'
      );
      wearReceipt(receipt,mixHarmony.title);
    } catch (error) {
      showActionError(error);
    }
  };

  const handlePlanMixMatch = async () => {
    try {
      if (mixPieces.length < 3) return;
      const tomorrow = localDate(new Date(Date.now() + 86400000));
      await planOutfit(
        tomorrow,
        mixHarmony.title,
        mixPieces.map((p) => p.id),
        'Custom'
      );
      Alert.alert('Scheduled! 📅', `"${mixHarmony.title}" planned for tomorrow.`);
    } catch (error) {
      showActionError(error);
    }
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 10 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Outfits & Studio</Text>
          <Text style={styles.headerSubtitle}>
            {!user && items.some(i => /^(sample|item)-(?:[1-9]|1[0-3])$/.test(i.id)) ? 'Includes sample garments · Guest wardrobe' : 'Wardrobe suggestions, outfit studio and saved looks'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.studioIconBtn}
          onPress={() => router.push('/(tabs)/outfits/studio')}
          activeOpacity={0.8}
        >
          <SlidersHorizontal size={18} color="#173B2A" />
        </TouchableOpacity>
      </View>

      {/* 3-Tab Segmented Track */}
      <View style={styles.tabContainer}>
        <View style={styles.tabTrack}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'ai_picks' && styles.activeTabButton]}
            onPress={() => setActiveTab('ai_picks')}
            activeOpacity={0.8}
          >
            <Sparkles size={13} color={activeTab === 'ai_picks' ? '#173B2A' : '#64748B'} />
            <Text style={[styles.tabButtonText, activeTab === 'ai_picks' && styles.activeTabButtonText]}>
              Wardrobe Picks
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'mix_match' && styles.activeTabButton]}
            onPress={() => setActiveTab('mix_match')}
            activeOpacity={0.8}
          >
            <Shuffle size={13} color={activeTab === 'mix_match' ? '#173B2A' : '#64748B'} />
            <Text style={[styles.tabButtonText, activeTab === 'mix_match' && styles.activeTabButtonText]}>
              Mix & Match
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'saved' && styles.activeTabButton]}
            onPress={() => setActiveTab('saved')}
            activeOpacity={0.8}
          >
            <Bookmark size={13} color={activeTab === 'saved' ? '#173B2A' : '#64748B'} />
            <Text style={[styles.tabButtonText, activeTab === 'saved' && styles.activeTabButtonText]}>
              Saved ({outfits.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── TAB 1: AI PICKS ──────────────────────────────────────────────── */}
        {activeTab === 'ai_picks' && (
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.occasionPillsRow}
            >
              {occasions.map((occ) => {
                const active = selectedOccasion === occ;
                return (
                  <TouchableOpacity
                    key={occ}
                    onPress={() => setSelectedOccasion(occ)}
                    style={[styles.occasionPill, active && styles.occasionPillActive]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.occasionPillText,
                        active && styles.occasionPillTextActive,
                      ]}
                    >
                      {occ}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Matching Outfits Summary + Sort & Filter Bar */}
            <View style={styles.resultsBar}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={styles.resultsCountText}>
                  {suggestedOutfits.length} Matching Look{suggestedOutfits.length === 1 ? '' : 's'}
                  {weather && weather.weather_description !== 'Forecast unavailable'
                    ? ` • ${weather.current_temperature}°${weather.temperature_unit === 'fahrenheit' ? 'F' : 'C'} ${weather.weather_description.split(' ')[0]}`
                    : ''}
                </Text>

              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortPillsRow}>
                {([
                  { key: 'best', label: 'Best Match' },
                  { key: 'color', label: 'Color Harmony' },
                  { key: 'rotation', label: 'Least Worn' },
                ] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setSortBy(opt.key)}
                    style={[styles.sortPill, sortBy === opt.key && styles.sortPillActive]}
                  >
                    <Text style={[styles.sortPillText, sortBy === opt.key && styles.sortPillTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  onPress={() => setHighMatchOnly((v) => !v)}
                  style={[styles.sortPill, highMatchOnly && styles.sortPillActive]}
                >
                  <Text style={[styles.sortPillText, highMatchOnly && styles.sortPillTextActive]}>
                    Top picks
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>

            {suggestedOutfits.length === 0 ? (
              <EmptyState
                title={highMatchOnly ? 'No top picks for this occasion' : 'No compatible look for this occasion'}
                description={
                  highMatchOnly
                    ? 'Tap "Top picks" again to view all compatible outfits for this occasion.'
                    : empty.message
                }
                actionTitle={highMatchOnly ? 'Show All Matches' : empty.action}
                onAction={() => (highMatchOnly ? setHighMatchOnly(false) : handleEmpty())}
              />
            ) : (
              <View style={styles.cardsStack}>
                {suggestedOutfits.map((rec) => {
                  const isExpanded = expandedRationale[rec.id] ?? false;
                  const savedRating = outfitRatings?.find((r) => r.outfit_id === rec.id)?.rating || 0;

                  return (
                    <View key={rec.id} style={styles.suggestionCard}>
                      <View style={styles.cardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardTitle}>{rec.name}</Text>

                        </View>
                      </View>

                      {/* Piece Visual Strip (supports 2, 3, or 4 pieces with horizontal scroll if >3) */}
                      <ScrollView
                        horizontal={rec.pieces.length > 3}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.piecesGrid}
                      >
                        {rec.pieces.map((piece, pIdx) => (
                          <TouchableOpacity
                            key={piece.id || pIdx}
                            style={styles.pieceCard}
                            onPress={() => isExpanded ? Alert.alert(piece.name, undefined, [
                              {text: 'Swap this piece', onPress: () => swapPiece(rec, piece.id)},
                              {text: 'View details', onPress: () => router.push(`/(tabs)/wardrobe/${piece.id}`)},
                              {text: 'Close', style: 'cancel'},
                            ]) : toggleRationale(rec.id)}
                            activeOpacity={0.8}
                          >
                            <View style={styles.pieceImgBox}>
                              <Image
                                source={getClothingImageSource(piece)}
                                style={styles.pieceImg}
                                resizeMode="contain"
                              />
                            </View>
                            <Text style={styles.pieceCategory}>
                              {piece.category.toUpperCase()}
                            </Text>
                            <Text style={styles.pieceName} numberOfLines={1}>
                              {piece.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>

                      <Text style={styles.rationaleBody}>{rec.rationale.split('. ')[0].replace(/\.?$/, '.')}</Text>
                      <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => handleSave(rec)}>
                        <Heart size={14} color="#173B2A" /><Text style={styles.secondaryActionText}>Save look</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.rationaleHeader}
                        onPress={() => toggleRationale(rec.id)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.rationaleTitle}>{isExpanded ? 'Close look' : 'Open look'}</Text>
                        {isExpanded ? (
                          <ChevronUp size={16} color="#4A5568" />
                        ) : (
                          <ChevronDown size={16} color="#4A5568" />
                        )}
                      </TouchableOpacity>
                      {isExpanded && (
                        <View>
                          <Text style={styles.rationaleBody}>{rec.rationale}</Text>
                        </View>
                      )}

                      {isExpanded && <>
                      {/* Feedback Loop Rating */}
                      <View style={styles.ratingRow}>
                        <Text style={styles.ratingLabel}>Rate pairing:</Text>
                        <StarRating
                          value={savedRating}
                          size={18}
                          onChange={(val: number) =>
                            rateOutfit(
                              rec.id,
                              val,
                              rec.occasion,
                              [],
                              rec.pieces.map((p) => p.id)
                            )
                          }
                        />
                      </View>

                      <TouchableOpacity style={styles.secondaryActionBtn} onPress={() => setAdjusting(adjusting === rec.id ? null : rec.id)}>
                        <Text style={styles.secondaryActionText}>Adjust this look</Text>
                      </TouchableOpacity>
                      {adjusting === rec.id && <View style={styles.actionRow}>
                        {['Too Formal', 'Too warm', 'Avoid this combination'].map(reason => (
                          <TouchableOpacity key={reason} style={styles.secondaryActionBtn} onPress={() =>
                            rateOutfit(rec.id, 2, rec.occasion, [reason], rec.pieces.map(piece => piece.id))
                              .then(() => {
                                const warm = (look: SuggestedOutfit) => look.pieces.filter(i=>i.category==='outerwear' || /wool|fleece/i.test(i.material??'')).length;
                                const formal = (look: SuggestedOutfit) => look.pieces.reduce((sum,i)=>sum+i.formality,0)/look.pieces.length;
                                const kept = (look: SuggestedOutfit) => look.pieces.filter(i=>rec.pieces.some(p=>p.id===i.id)).length;
                                const alternative = allMatchingOutfits.filter(o=>o.id!==rec.id && (reason==='Too warm'? warm(o)<warm(rec):
                                  reason==='Too Formal'?formal(o)<formal(rec):true)).sort((a,b)=>kept(b)-kept(a))[0];
                                if(alternative){setPinned(alternative.id);setExpandedRationale({[alternative.id]:true});setHighMatchOnly(false);}
                                Alert.alert('Preference saved',alternative ? 'Try '+alternative.pieces.map(i=>i.name).join(' + '):'No suitable alternative is available for this occasion.',[
                                  {text:'Done'}, {text:'Undo',onPress:()=>rateOutfit(rec.id,3,rec.occasion,[],rec.pieces.map(i=>i.id)).catch(showActionError)}]);
                              }).catch(showActionError)}>
                            <Text style={styles.metaPillText}>{reason}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>}
                      {/* Actions */}
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.wearBtn}
                          onPress={() => handleWear(rec)}
                          activeOpacity={0.85}
                        >
                          <Check size={14} color="#FFFFFF" />
                          <Text style={styles.wearBtnText}>Wear</Text>
                        </TouchableOpacity>



                        <TouchableOpacity
                          style={styles.secondaryActionBtn}
                          onPress={() => handlePlanTomorrow(rec)}
                          activeOpacity={0.8}
                        >
                          <Calendar size={14} color="#173B2A" />
                          <Text style={styles.secondaryActionText}>Plan</Text>
                        </TouchableOpacity>
                      </View></>}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ── TAB 2: INTERACTIVE MIX & MATCH STUDIO ────────────────────────── */}
        {activeTab === 'mix_match' && (
          <View style={styles.mixContainer}>
            {/* Live Flat-Lay Preview Card */}
            <View style={styles.mixPreviewCard}>
              <View style={styles.mixPreviewHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mixPreviewEyebrow}>LIVE COMBINATION</Text>
                  <Text style={styles.mixPreviewTitle} numberOfLines={1}>
                    {mixHarmony.title}
                  </Text>
                </View>

                <View
                  style={[
                    styles.harmonyBadge,
                    !mixHarmony.compatible && styles.harmonyBadgeWarn,
                  ]}
                >
                  {!mixHarmony.compatible ? (
                    <AlertCircle size={12} color="#B45309" />
                  ) : (
                    <Sparkles size={12} color="#173B2A" />
                  )}
                  <Text
                    style={[
                      styles.harmonyBadgeText,
                      !mixHarmony.compatible && { color: '#B45309' },
                    ]}
                  >
                    {mixHarmony.compatible
                      ? 'Coordinated palette'
                      : 'Style Clash'}
                  </Text>
                </View>
              </View>

              {/* 3-Slot Visual Preview */}
              <View style={styles.mixCanvasRow}>
                {[
                  { label: 'TOP', item: mixTop },
                  { label: 'BOTTOM', item: mixBottom },
                  { label: 'SHOES', item: mixShoe },
                ].map((slot) => (
                  <TouchableOpacity
                    key={slot.label}
                    style={styles.mixCanvasSlot}
                    onPress={() =>
                      slot.item && router.push(`/(tabs)/wardrobe/${slot.item.id}`)
                    }
                    activeOpacity={0.85}
                  >
                    {slot.item ? (
                      <Image
                        source={getClothingImageSource(slot.item)}
                        style={styles.mixCanvasImg}
                        resizeMode="contain"
                      />
                    ) : null}
                    <Text style={styles.mixCanvasLabel}>{slot.label}</Text>
                    <Text style={styles.mixCanvasName} numberOfLines={1}>
                      {slot.item?.name || 'Empty'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Quick Actions on Mix */}
              <View style={styles.mixActionsBar}>
                <TouchableOpacity
                  style={styles.shufflePillBtn}
                  onPress={handleShuffleMixMatch}
                  activeOpacity={0.8}
                >
                  <Shuffle size={15} color="#173B2A" />
                  <Text style={styles.shufflePillText}>Shuffle</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveMixBtn}
                  onPress={handleSaveMixMatch}
                  activeOpacity={0.85}
                >
                  <Heart size={15} color="#FFFFFF" />
                  <Text style={styles.saveMixBtnText}>Save Look</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.wearMixIconBtn}
                  onPress={handleWearMixMatch}
                  activeOpacity={0.8}
                >
                  <Check size={16} color="#173B2A" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.wearMixIconBtn}
                  onPress={handlePlanMixMatch}
                  activeOpacity={0.8}
                >
                  <Calendar size={16} color="#173B2A" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Interactive Category Sliders */}
            {[
              {
                label: 'Select Top',
                list: tops,
                idx: selectedTopIdx,
                setIdx: setSelectedTopIdx,
              },
              {
                label: 'Select Bottom',
                list: bottoms,
                idx: selectedBottomIdx,
                setIdx: setSelectedBottomIdx,
              },
              {
                label: 'Select Footwear',
                list: shoes,
                idx: selectedShoeIdx,
                setIdx: setSelectedShoeIdx,
              },
            ].map((group) => {
              const current = group.list[group.idx % Math.max(1, group.list.length)];
              return (
                <View key={group.label} style={styles.selectorSection}>
                  <View style={styles.selectorTopRow}>
                    <Text style={styles.selectorHeading}>{group.label}</Text>
                    <View style={styles.arrowStepper}>
                      <TouchableOpacity
                        style={styles.stepArrowBtn}
                        onPress={() =>
                          group.setIdx(
                            (group.idx - 1 + group.list.length) %
                              Math.max(1, group.list.length)
                          )
                        }
                      >
                        <ChevronLeft size={16} color="#173B2A" />
                      </TouchableOpacity>
                      <Text style={styles.stepCounterText}>
                        {group.list.length > 0 ? `${(group.idx % group.list.length) + 1}/${group.list.length}` : '0/0'}
                      </Text>
                      <TouchableOpacity
                        style={styles.stepArrowBtn}
                        onPress={() =>
                          group.setIdx(
                            (group.idx + 1) % Math.max(1, group.list.length)
                          )
                        }
                      >
                        <ChevronRight size={16} color="#173B2A" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.thumbStrip}
                  >
                    {group.list.map((piece, pIdx) => {
                      const isPicked = current?.id === piece.id;
                      return (
                        <TouchableOpacity
                          key={piece.id}
                          onPress={() => group.setIdx(pIdx)}
                          style={[
                            styles.thumbOption,
                            isPicked && styles.thumbOptionActive,
                          ]}
                          activeOpacity={0.8}
                        >
                          <Image
                            source={getClothingImageSource(piece)}
                            style={styles.thumbOptionImg}
                            resizeMode="contain"
                          />
                          <Text
                            style={[
                              styles.thumbOptionName,
                              isPicked && styles.thumbOptionNameActive,
                            ]}
                            numberOfLines={1}
                          >
                            {piece.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              );
            })}
          </View>
        )}

        {/* ── TAB 3: SAVED LOOKBOOK ────────────────────────────────────────── */}
        {activeTab === 'saved' && (
          <View>
            <TouchableOpacity
              style={styles.openStudioBanner}
              onPress={() => router.push('/(tabs)/outfits/studio')}
              activeOpacity={0.85}
            >
              <View style={styles.openStudioIcon}>
                <Plus size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.openStudioTitle}>Create in Flat-Lay Studio</Text>
                <Text style={styles.openStudioSub}>
                  Lock staples, layer outerwear, and share outfits
                </Text>
              </View>
              <ChevronRight size={18} color="#173B2A" />
            </TouchableOpacity>

            {outfits.length === 0 ? (
              <EmptyState
                title="No saved looks yet"
                description="Tap Save on any wardrobe suggestion or Mix & Match look to build your personal lookbook."
                actionTitle="Browse Wardrobe Picks"
                onAction={() => setActiveTab('ai_picks')}
              />
            ) : (
              <View style={styles.cardsStack}>
                {outfits.map((outfit) => {
                  const outfitPieces = items.filter((i) =>
                    outfit.item_ids.includes(i.id)
                  );
                  return (
                    <View key={outfit.id} style={styles.savedOutfitCard}>
                      <View style={styles.savedHeaderRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.savedTitle}>{outfit.name}</Text>
                          <Text style={styles.savedMeta}>
                            {outfit.occasion || 'Everyday'} • {outfitPieces.length} pieces
                          </Text>
                        </View>
                        <View style={styles.matchBadge}>
                          <Text style={styles.matchText}>Saved</Text>
                        </View>
                      </View>

                      {/* Symmetrical 3-piece showcase */}
                      <View style={styles.savedShowcaseRow}>
                        {outfitPieces.slice(0, 3).map((p) => (
                          <TouchableOpacity
                            key={p.id}
                            style={styles.savedThumbBox}
                            onPress={() => router.push(`/(tabs)/wardrobe/${p.id}`)}
                            activeOpacity={0.8}
                          >
                            <Image
                              source={getClothingImageSource(p)}
                              style={styles.savedThumbImg}
                              resizeMode="contain"
                            />
                            <Text style={styles.savedPieceName} numberOfLines={1}>
                              {p.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      {/* Card Footer Actions */}
                      <View style={styles.savedActionsRow}>
                        <TouchableOpacity
                          style={styles.savedDetailsBtn}
                          onPress={() => router.push(`/(tabs)/outfits/${outfit.id}`)}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.savedDetailsBtnText}>View Details</Text>
                          <ArrowRight size={14} color="#FFFFFF" />
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.savedMiniBtn}
                          onPress={async () => {
                            try {
                              const receipt = await logWear(outfit.item_ids, outfit.name, outfit.occasion || 'Everyday');
                              wearReceipt(receipt,outfit.name);
                            } catch (e) {
                              showActionError(e);
                            }
                          }}
                          activeOpacity={0.8}
                        >
                          <Check size={14} color="#173B2A" />
                          <Text style={styles.savedMiniBtnText}>Wear</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.savedMiniBtn}
                          onPress={async () => {
                            try {
                              const tomorrow = localDate(new Date(Date.now() + 86400000));
                              await planOutfit(tomorrow, outfit.name, outfit.item_ids, outfit.occasion || 'Everyday');
                              Alert.alert('Planned! 📅', `"${outfit.name}" scheduled for tomorrow.`);
                            } catch (e) {
                              showActionError(e);
                            }
                          }}
                          activeOpacity={0.8}
                        >
                          <Calendar size={14} color="#173B2A" />
                          <Text style={styles.savedMiniBtnText}>Plan</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A202C',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#718096',
    marginTop: 2,
  },
  studioIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E4DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: '#EFECE6',
    borderRadius: 14,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 11,
    gap: 5,
  },
  activeTabButton: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#718096',
  },
  activeTabButtonText: {
    color: '#1E3A2F',
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  occasionPillsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  occasionPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E4DB',
  },
  occasionPillActive: {
    backgroundColor: '#1E3A2F',
    borderColor: '#1E3A2F',
  },
  occasionPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A5568',
  },
  occasionPillTextActive: {
    color: '#FFFFFF',
  },
  cardsStack: {
    gap: 14,
  },
  suggestionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  matchBadge: {
    backgroundColor: '#E6F4EA',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  matchText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E3A2F',
  },
  metaPill: {
    backgroundColor: '#F3F1EC',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4A5568',
  },
  piecesGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  pieceCard: {
    flex: 1,
    backgroundColor: '#F5F6F2',
    borderRadius: 12,
    padding: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E3E8E1',
  },
  pieceImgBox: {
    width: '100%',
    height: 92,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pieceImg: {
    width: '100%',
    height: '100%',
  },
  pieceCategory: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    marginTop: 4,
  },
  pieceName: {
    fontSize: 10,
    fontWeight: '600',
    color: '#2D3748',
    marginTop: 1,
    textAlign: 'center',
  },
  rationaleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F3F1EC',
  },
  rationaleTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A5568',
  },
  rationaleBody: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    paddingBottom: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    marginBottom: 8,
  },
  ratingLabel: {
    fontSize: 12,
    color: '#718096',
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  wearBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E3A2F',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  wearBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7F5F0',
    borderWidth: 1,
    borderColor: '#E2DFD7',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 5,
  },
  secondaryActionText: {
    color: '#1E3A2F',
    fontSize: 12,
    fontWeight: '700',
  },
  // Mix & Match Studio
  mixContainer: {
    gap: 14,
  },
  mixPreviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8E4DB',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  mixPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  mixPreviewEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.7,
  },
  mixPreviewTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
    marginTop: 2,
  },
  harmonyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E6F4EA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  harmonyBadgeWarn: {
    backgroundColor: '#FEF3C7',
  },
  harmonyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E3A2F',
  },
  mixCanvasRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  mixCanvasSlot: {
    flex: 1,
    backgroundColor: '#FAF9F6',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EDEBE6',
    padding: 8,
    alignItems: 'center',
  },
  mixCanvasImg: {
    width: '100%',
    height: 88,
  },
  mixCanvasLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    marginTop: 6,
  },
  mixCanvasName: {
    fontSize: 10,
    fontWeight: '600',
    color: '#1A202C',
    marginTop: 1,
    textAlign: 'center',
  },
  mixActionsBar: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  shufflePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3F1EC',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  shufflePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E3A2F',
  },
  saveMixBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1E3A2F',
    paddingVertical: 10,
    borderRadius: 12,
  },
  saveMixBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  wearMixIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EAF3ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8E4DB',
    padding: 12,
  },
  selectorTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  selectorHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A202C',
  },
  arrowStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F7F5F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCounterText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  thumbStrip: {
    gap: 8,
  },
  thumbOption: {
    width: 84,
    backgroundColor: '#FAF9F6',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#EDEBE6',
    padding: 6,
    alignItems: 'center',
  },
  thumbOptionActive: {
    borderColor: '#1E3A2F',
    backgroundColor: '#F0F7F2',
  },
  thumbOptionImg: {
    width: '100%',
    height: 54,
  },
  thumbOptionName: {
    fontSize: 10,
    color: '#4A5568',
    fontWeight: '500',
    marginTop: 4,
  },
  thumbOptionNameActive: {
    color: '#1E3A2F',
    fontWeight: '700',
  },
  // Saved Looks
  openStudioBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF3ED',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D2E5D8',
    padding: 14,
    marginBottom: 14,
    gap: 12,
  },
  openStudioIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E3A2F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openStudioTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A2F',
  },
  openStudioSub: {
    fontSize: 11,
    color: '#4A5568',
    marginTop: 1,
  },
  savedOutfitCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8E4DB',
    padding: 14,
  },
  savedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  savedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
  },
  savedMeta: {
    fontSize: 11,
    color: '#718096',
    marginTop: 2,
  },
  savedShowcaseRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  savedThumbBox: {
    flex: 1,
    backgroundColor: '#F5F6F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 6,
    alignItems: 'center',
  },
  savedThumbImg: {
    width: '100%',
    height: 78,
  },
  savedPieceName: {
    fontSize: 10,
    fontWeight: '600',
    color: '#12261B',
    marginTop: 4,
    textAlign: 'center',
  },
  savedActionsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  savedDetailsBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#173B2A',
    paddingVertical: 10,
    borderRadius: 20,
  },
  savedDetailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  savedMiniBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#F3F5F0',
    borderWidth: 1,
    borderColor: '#E3E8E1',
    paddingVertical: 10,
    borderRadius: 20,
  },
  savedMiniBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#173B2A',
  },
  resultsBar: {
    marginBottom: 12,
    gap: 8,
  },
  resultsCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#173B2A',
  },
  sortPillsRow: {
    gap: 6,
  },
  sortPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE5DC',
  },
  sortPillActive: {
    backgroundColor: '#E3EFE5',
    borderColor: '#173B2A',
  },
  sortPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#5B6B60',
  },
  sortPillTextActive: {
    color: '#173B2A',
    fontWeight: '700',
  },
  breakdownRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  breakdownPill: {
    backgroundColor: '#F3F5F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3E8E1',
  },
  breakdownText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#173B2A',
  },
});
