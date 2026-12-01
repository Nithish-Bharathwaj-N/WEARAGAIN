import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Alert,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Luggage,
  Plus,
  Check,
  MapPin,
  Calendar,
  X,
  ArrowRight,
  Plane,
  Shirt,
  Droplets,
  Smartphone,
  FileText,
  Lightbulb,
} from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { useAuthStore } from '../../../src/store/authStore';
import { safeStorage } from '../../../src/lib/supabase';
import { localDate } from '../../../src/lib/local-date';
import { Input } from '../../../src/components/ui/Input';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

interface DayOutfit {
  dayNum: number;
  dayLabel: string;
  activity: string;
  outfitName: string;
  topId: string;
  bottomId: string;
  shoeId: string;
}

interface EssentialEntry {
  id: string;
  label: string;
  checked: boolean;
}

const DEFAULT_ESSENTIALS_BY_CAT: Record<string, string[]> = {
  clothes: ['Innerwear & Socks', 'Sleepwear'],
  toiletries: ['Toothbrush & Paste', 'Face Wash & Sunscreen', 'Deodorant'],
  gadgets: ['Phone + Charger', 'Power Bank', 'Earbuds'],
  docs: ['ID Card', 'Tickets / Boarding Pass'],
};

const ESSENTIALS_CATEGORIES = [
  { id: 'clothes', label: 'Clothes', icon: Shirt },
  { id: 'toiletries', label: 'Toiletries', icon: Droplets },
  { id: 'gadgets', label: 'Gadgets', icon: Smartphone },
  { id: 'docs', label: 'Docs', icon: FileText },
] as const;

export default function TravelCapsuleScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();
  const { items, trips, packingItems, planOutfit, createTrip, togglePackingItem } = useWardrobeStore();

  // Multi-trip switcher state
  const [activeTripIndex, setActiveTripIndex] = useState(0);
  const activeTrip = trips[activeTripIndex] ?? trips[0];
  const tripId = activeTrip?.id || 'trip-1';
  const tripName = activeTrip?.name || 'Bangalore Campus Fest';
  const tripDates = activeTrip
    ? activeTrip.notes || `${activeTrip.start_date} – ${activeTrip.end_date}`
    : 'Nov 28 – Nov 30, 2026 • 3 Days';

  const [activeTab, setActiveTab] = useState<'checklist' | 'day_plans'>('checklist');
  const [selectedEssential, setSelectedEssential] = useState<string>('clothes');
  const [newEssentialText, setNewEssentialText] = useState('');
  const [essentialsMap, setEssentialsMap] = useState<Record<string, EssentialEntry[]>>({});
  const [newTripModalVisible, setNewTripModalVisible] = useState(false);
  const [draftTripName, setDraftTripName] = useState('');
  const [draftTripDates, setDraftTripDates] = useState('');

  useEffect(() => {
    const storageKey = `wearagain-travel-essentials-${tripId}`;
    safeStorage.getItem(storageKey).then((raw) => {
      if (raw) {
        try {
          setEssentialsMap(JSON.parse(raw));
          return;
        } catch { /* use defaults */ }
      }
      const initial: Record<string, EssentialEntry[]> = {};
      for (const [cat, labels] of Object.entries(DEFAULT_ESSENTIALS_BY_CAT)) {
        initial[cat] = labels.map((label, idx) => ({ id: `${cat}-${idx}`, label, checked: false }));
      }
      setEssentialsMap(initial);
    });
  }, [tripId]);

  const persistEssentials = (next: Record<string, EssentialEntry[]>) => {
    setEssentialsMap(next);
    safeStorage.setItem(`wearagain-travel-essentials-${tripId}`, JSON.stringify(next));
  };

  const toggleEssentialEntry = (cat: string, entryId: string) => {
    const list = essentialsMap[cat] || [];
    const next = {
      ...essentialsMap,
      [cat]: list.map((e) => (e.id === entryId ? { ...e, checked: !e.checked } : e)),
    };
    persistEssentials(next);
  };

  const addEssentialEntry = () => {
    const label = newEssentialText.trim();
    if (!label) return;
    const list = essentialsMap[selectedEssential] || [];
    const next = {
      ...essentialsMap,
      [selectedEssential]: [...list, { id: `${selectedEssential}-${Date.now()}`, label, checked: false }],
    };
    persistEssentials(next);
    setNewEssentialText('');
  };

  const removeEssentialEntry = (cat: string, entryId: string) => {
    const list = essentialsMap[cat] || [];
    const next = {
      ...essentialsMap,
      [cat]: list.filter((e) => e.id !== entryId),
    };
    persistEssentials(next);
  };

  const packedIds = packingItems
    .filter((p) => p.trip_id === tripId && p.is_packed && p.clothing_item_id)
    .map((p) => p.clothing_item_id as string);

  const tripPieces = items.slice(0, 9);
  const packedCount = tripPieces.filter((i) => packedIds.includes(i.id)).length;
  const progressPct =
    tripPieces.length > 0 ? Math.round((packedCount / tripPieces.length) * 100) : 0;

  // Dynamic day plans from real wardrobe items
  const tops = items.filter((i) => i.category === 'tops' && !i.archived);
  const bottoms = items.filter((i) => i.category === 'bottoms' && !i.archived);
  const shoes = items.filter((i) => i.category === 'shoes' && !i.archived);

  const getItemId = (arr: typeof tops, idx: number) => arr[idx % Math.max(arr.length, 1)]?.id ?? '';
  const getItemName = (arr: typeof tops, idx: number, fallback: string) =>
    arr[idx % Math.max(arr.length, 1)]?.name ?? fallback;

  const DAY_LABELS = [
    { label: 'Day 1 • Arrival & Check-In', activity: 'Travel & Arrival' },
    { label: 'Day 2 • Main Activity', activity: 'Sightseeing & Explore' },
    { label: 'Day 3 • Return Day', activity: 'Leisure & Departure' },
  ];

  // Calculate number of trip days
  let numDays = 3;
  if (activeTrip?.start_date && activeTrip?.end_date) {
    const start = new Date(activeTrip.start_date);
    const end = new Date(activeTrip.end_date);
    const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
    numDays = Math.max(1, Math.min(diff, 7));
  }

  const dayPlans: DayOutfit[] = Array.from({ length: numDays }, (_, i) => {
    const topId = getItemId(tops, i);
    const bottomId = getItemId(bottoms, i);
    const shoeId = getItemId(shoes, i);
    const topName = getItemName(tops, i, 'Top');
    const bottomName = getItemName(bottoms, i, 'Bottom');
    const shoeName = getItemName(shoes, i, 'Shoes');
    const dayInfo = DAY_LABELS[i] ?? { label: `Day ${i + 1}`, activity: 'Activity' };
    return {
      dayNum: i + 1,
      dayLabel: dayInfo.label,
      activity: dayInfo.activity,
      outfitName: `${topName} + ${bottomName}${shoeId ? ` + ${shoeName}` : ''}`,
      topId,
      bottomId,
      shoeId,
    };
  });



  const user = useAuthStore((s) => s.user);

  const togglePacked = async (id: string) => {
    if (user && !activeTrip) {
      Alert.alert(
        'Create a Trip First',
        'Save a trip before tracking your packing checklist in the cloud.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'New Trip', onPress: () => setNewTripModalVisible(true) },
        ]
      );
      return;
    }
    try {
      await togglePackingItem(tripId, id, 'capsule');
    } catch (e: any) {
      Alert.alert('Update Failed', e?.message || 'Could not update packing checklist.');
    }
  };

  const handleScheduleAllDays = async () => {
    const validPlans = dayPlans.filter((dp) => [dp.topId, dp.bottomId, dp.shoeId].some(Boolean));
    if (validPlans.length === 0) {
      Alert.alert('Wardrobe Needed', 'Add at least one top, bottom, or shoe to schedule travel outfits.');
      return;
    }
    const today = new Date();
    for (let i = 0; i < validPlans.length; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i + 1);
      const dateStr = localDate(d);
      const dp = validPlans[i];
      const itemIds = [dp.topId, dp.bottomId, dp.shoeId].filter(Boolean);
      await planOutfit(
        dateStr,
        `${tripName.split(' ')[0]}: ${dp.activity}`,
        itemIds,
        'Travel Capsule'
      );
    }

    Alert.alert(
      'Trip Scheduled! ✈️',
      `All ${validPlans.length} outfits for "${tripName}" have been added to your Outfit Planner!`,
      [{ text: 'Open Planner', onPress: () => router.push('/(tabs)/planner') }]
    );
  };

  const handleCreateTrip = async () => {
    if (!draftTripName.trim()) {
      Alert.alert('Destination Required', 'Enter a trip name or destination.');
      return;
    }
    try {
      const start = localDate();
      const end = localDate(new Date(Date.now() + 3 * 86400000));
      await createTrip({
        name: draftTripName.trim(),
        destination: draftTripName.trim(),
        start_date: start,
        end_date: end,
        trip_type: 'Travel Capsule',
        activities: ['Capsule Packing'],
        notes: draftTripDates.trim() || `${start} – ${end} • 3 Days`,
        itemIds: tripPieces.map((p) => p.id),
      });
      setActiveTripIndex(0);
      setNewTripModalVisible(false);
      setDraftTripName('');
      setDraftTripDates('');
    } catch (e: any) {
      Alert.alert('Save Failed', e?.message || 'Could not save trip.');
    }
  };

  const activeEssentialGroup =
    ESSENTIALS_CATEGORIES.find((e) => e.id === selectedEssential) || ESSENTIALS_CATEGORIES[0];

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 8 }]}>
        <TouchableOpacity
          onPress={() => router.navigate(from === 'home' ? '/(tabs)' : '/(tabs)/profile')}
          style={styles.headerCircleBtn}
          activeOpacity={0.75}
        >
          <ArrowLeft size={20} color="#12261B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Travel Capsule Hub</Text>
        <TouchableOpacity
          onPress={() => setNewTripModalVisible(true)}
          style={styles.headerCircleBtn}
          activeOpacity={0.75}
        >
          <Plus size={20} color="#173B2A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Scenic Hero Card */}
        <View style={styles.heroBanner}>
          <View style={styles.heroOverlay}>
            <View style={styles.planeBadge}>
              <Plane size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroBannerTitle}>Travel Light,{'\n'}Pack Smart</Text>
              <Text style={styles.heroBannerSub}>
                100% mix-and-match capsule packing
              </Text>
            </View>
          </View>
        </View>

        {/* Multi-trip switcher — only shown when >1 trip */}
        {trips.length > 1 && (
          <View style={{ marginBottom: 10 }}>
            <Text style={styles.sectionTitle}>Your Trips</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
              {trips.map((trip, idx) => (
                <TouchableOpacity
                  key={trip.id}
                  onPress={() => setActiveTripIndex(idx)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 20,
                    backgroundColor: activeTripIndex === idx ? '#173B2A' : '#FFFFFF',
                    borderWidth: 1,
                    borderColor: activeTripIndex === idx ? '#173B2A' : '#D6E0D7',
                  }}
                >
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: activeTripIndex === idx ? '#FFFFFF' : '#173B2A',
                  }} numberOfLines={1}>
                    {trip.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Active Trip Card */}
        <View style={styles.tripCard}>
          <View style={styles.tripHeaderRow}>
            <View style={styles.luggageBadge}>
              <Luggage size={22} color="#173B2A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tripTitle}>{tripName}</Text>
              <Text style={styles.tripDates}>{tripDates}</Text>
            </View>
          </View>

          <View style={styles.tripMetaRow}>
            <View style={styles.metaChip}>
              <MapPin size={12} color="#173B2A" />
              <Text style={styles.metaChipText}>1 Backpack (4.2 kg)</Text>
            </View>
            <View style={styles.packingPill}>
              <Text style={styles.packingPillText}>Packing {progressPct}%</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>

          <TouchableOpacity
            style={styles.primaryCtaBtn}
            onPress={() => setActiveTab(activeTab === 'checklist' ? 'day_plans' : 'checklist')}
            activeOpacity={0.88}
          >
            <Text style={styles.primaryCtaText}>
              {activeTab === 'checklist' ? `View ${numDays}-Day Outfit Plan` : 'View Packing Checklist'}
            </Text>
            <ArrowRight size={17} color="#FFFFFF" />
          </TouchableOpacity>
        </View>


        {/* Travel Essentials 4-Icon Row */}
        <Text style={styles.sectionTitle}>Travel Essentials</Text>
        <View style={styles.essentialsRow}>
          {ESSENTIALS_CATEGORIES.map((cat) => {
            const IconComp = cat.icon;
            const active = selectedEssential === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedEssential(cat.id)}
                style={[styles.essentialBtn, active && styles.essentialBtnActive]}
                activeOpacity={0.8}
              >
                <View style={[styles.essentialIconBox, active && styles.essentialIconBoxActive]}>
                  <IconComp size={18} color={active ? '#FFFFFF' : '#173B2A'} />
                </View>
                <Text style={[styles.essentialLabel, active && styles.essentialLabelActive]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Interactive Essential Checklist (tick, add, remove) */}
        <View style={styles.essentialItemsBox}>
          {(essentialsMap[selectedEssential] || []).length === 0 ? (
            <Text style={{ fontSize: 12, color: '#64748B', fontStyle: 'italic' }}>
              No items in {activeEssentialGroup.label} yet — add one below.
            </Text>
          ) : (
            (essentialsMap[selectedEssential] || []).map((entry) => (
              <View key={entry.id} style={[styles.essentialLine, { justifyContent: 'space-between' }]}>
                <TouchableOpacity
                  onPress={() => toggleEssentialEntry(selectedEssential, entry.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}
                  activeOpacity={0.7}
                >
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      borderWidth: 1.5,
                      borderColor: entry.checked ? '#173B2A' : '#94A3B8',
                      backgroundColor: entry.checked ? '#173B2A' : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {entry.checked && <Check size={12} color="#FFFFFF" />}
                  </View>
                  <Text
                    style={[
                      styles.essentialLineText,
                      entry.checked && { textDecorationLine: 'line-through', color: '#94A3B8' },
                    ]}
                  >
                    {entry.label}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeEssentialEntry(selectedEssential, entry.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <X size={14} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Add custom item row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <TextInput
              value={newEssentialText}
              onChangeText={setNewEssentialText}
              placeholder={`Add ${activeEssentialGroup.label.toLowerCase()} item...`}
              placeholderTextColor="#94A3B8"
              onSubmitEditing={addEssentialEntry}
              returnKeyType="done"
              style={{
                flex: 1,
                backgroundColor: '#F3F5F0',
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                fontSize: 13,
                color: '#12261B',
                borderWidth: 1,
                borderColor: '#DDE5DC',
              }}
            />
            <TouchableOpacity
              onPress={addEssentialEntry}
              style={{
                backgroundColor: '#173B2A',
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 10,
              }}
              activeOpacity={0.85}
            >
              <Plus size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Tips Banner */}
        <View style={styles.tipsBanner}>
          <View style={styles.tipIconCircle}>
            <Lightbulb size={18} color="#B7791F" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>Quick Tips</Text>
            <Text style={styles.tipBody}>
              Roll shirts instead of folding, use packing cubes, and wear your heaviest shoes on travel day!
            </Text>
          </View>
        </View>

        {/* Segmented Checklist vs 3-Day Itinerary */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabPill, activeTab === 'checklist' && styles.tabPillActive]}
            onPress={() => setActiveTab('checklist')}
          >
            <Text style={[styles.tabText, activeTab === 'checklist' && styles.tabTextActive]}>
              Garment Checklist ({packedCount}/{tripPieces.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabPill, activeTab === 'day_plans' && styles.tabPillActive]}
            onPress={() => setActiveTab('day_plans')}
          >
            <Text style={[styles.tabText, activeTab === 'day_plans' && styles.tabTextActive]}>
              3-Day Outfits
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'checklist' ? (
          <View style={styles.checklistStack}>
            {tripPieces.map((piece) => {
              const packed = packedIds.includes(piece.id);
              return (
                <TouchableOpacity
                  key={piece.id}
                  style={[styles.checkCard, packed && styles.checkCardPacked]}
                  onPress={() => togglePacked(piece.id)}
                  activeOpacity={0.8}
                >
                  <Image
                    source={getClothingImageSource(piece)}
                    style={styles.checkThumb}
                    resizeMode="contain"
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.checkName}>{piece.name}</Text>
                    <Text style={styles.checkCat}>{piece.category.toUpperCase()}</Text>
                  </View>
                  <View style={[styles.checkBox, packed && styles.checkBoxActive]}>
                    {packed && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.checklistStack}>
            {dayPlans.map((dp) => {
              const dpItems = [dp.topId, dp.bottomId, dp.shoeId]
                .map((id) => items.find((i) => i.id === id))
                .filter(Boolean);
              return (
                <View key={dp.dayNum} style={styles.dayCard}>
                  <Text style={styles.dayLabel}>{dp.dayLabel}</Text>
                  <Text style={styles.dayTitle}>{dp.outfitName}</Text>
                  <View style={styles.dayThumbsRow}>
                    {dpItems.map((piece) =>
                      piece ? (
                        <View key={piece.id} style={styles.dayThumbBox}>
                          <Image
                            source={getClothingImageSource(piece)}
                            style={styles.dayThumbImg}
                            resizeMode="contain"
                          />
                        </View>
                      ) : null
                    )}
                  </View>
                </View>
              );
            })}

            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={handleScheduleAllDays}
              activeOpacity={0.88}
            >
              <Calendar size={17} color="#FFFFFF" />
              <Text style={styles.primaryCtaText}>Schedule All 3 Days in Planner</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* New Trip Modal */}
      <Modal
        visible={newTripModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setNewTripModalVisible(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: Math.max(insets.top, 20) + 12 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Plan New Trip</Text>
            <TouchableOpacity
              onPress={() => setNewTripModalVisible(false)}
              style={styles.modalCloseBtn}
            >
              <X size={20} color="#12261B" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Input
              label="Destination / Trip Title"
              placeholder="e.g. Goa Beach Weekend"
              value={draftTripName}
              onChangeText={setDraftTripName}
            />
            <Input
              label="Dates & Duration"
              placeholder="e.g. Dec 12 – Dec 15, 2026 • 4 Days"
              value={draftTripDates}
              onChangeText={setDraftTripDates}
            />
            <TouchableOpacity style={styles.primaryCtaBtn} onPress={handleCreateTrip}>
              <Text style={styles.primaryCtaText}>Create Travel Capsule</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#12261B' },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 100 },
  heroBanner: {
    backgroundColor: '#173B2A',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
  },
  heroOverlay: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  planeBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBannerTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF', lineHeight: 24 },
  heroBannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  tripCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 16,
    marginBottom: 18,
  },
  tripHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  luggageBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E3EFE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tripTitle: { fontSize: 16, fontWeight: '700', color: '#12261B' },
  tripDates: { fontSize: 12, color: '#5B6B60', marginTop: 2 },
  tripMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaChipText: { fontSize: 12, fontWeight: '600', color: '#4A5D50' },
  packingPill: {
    backgroundColor: '#E3EFE5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  packingPillText: { fontSize: 11, fontWeight: '700', color: '#173B2A' },
  progressTrack: {
    height: 7,
    backgroundColor: '#E8EDE7',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: { height: '100%', backgroundColor: '#173B2A', borderRadius: 4 },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#173B2A',
    borderRadius: 24,
    height: 48,
  },
  primaryCtaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#12261B', marginBottom: 10 },
  essentialsRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  essentialBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    paddingVertical: 10,
    alignItems: 'center',
  },
  essentialBtnActive: { borderColor: '#173B2A', backgroundColor: '#F7FBF8' },
  essentialIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E3EFE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  essentialIconBoxActive: { backgroundColor: '#173B2A' },
  essentialLabel: { fontSize: 11, fontWeight: '600', color: '#4A5D50' },
  essentialLabelActive: { color: '#173B2A', fontWeight: '700' },
  essentialItemsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 12,
    gap: 6,
    marginBottom: 14,
  },
  essentialLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  essentialLineText: { fontSize: 12, color: '#12261B', fontWeight: '500' },
  tipsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF9EE',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 14,
    gap: 12,
    marginBottom: 16,
  },
  tipIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipTitle: { fontSize: 13, fontWeight: '700', color: '#92400E' },
  tipBody: { fontSize: 11, color: '#78350F', marginTop: 2, lineHeight: 16 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#E5EAE4',
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
  },
  tabPill: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 11 },
  tabPillActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#5B6B60' },
  tabTextActive: { color: '#173B2A', fontWeight: '700' },
  checklistStack: { gap: 10 },
  checkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 10,
  },
  checkCardPacked: { borderColor: '#A7D7B8', backgroundColor: '#F4FBF6' },
  checkThumb: { width: 48, height: 48 },
  checkName: { fontSize: 13, fontWeight: '700', color: '#12261B' },
  checkCat: { fontSize: 10, color: '#64748B', marginTop: 2 },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxActive: { backgroundColor: '#173B2A', borderColor: '#173B2A' },
  dayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 14,
  },
  dayLabel: { fontSize: 11, fontWeight: '700', color: '#173B2A' },
  dayTitle: { fontSize: 14, fontWeight: '700', color: '#12261B', marginTop: 2, marginBottom: 10 },
  dayThumbsRow: { flexDirection: 'row', gap: 8 },
  dayThumbBox: {
    flex: 1,
    height: 68,
    backgroundColor: '#F5F6F2',
    borderRadius: 12,
    padding: 4,
  },
  dayThumbImg: { width: '100%', height: '100%' },
  modalContainer: { flex: 1, backgroundColor: '#F3F5F0' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E3E8E1',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#12261B' },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: { padding: 20, gap: 12 },
});
