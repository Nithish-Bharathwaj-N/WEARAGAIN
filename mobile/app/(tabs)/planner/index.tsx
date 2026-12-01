import {WeekDraft} from '../../../src/components/outfits/WeekDraft';
import {looksFor} from '../../../src/lib/planning';
import {Button} from '../../../src/components/ui/Button';
import { showActionError } from '../../../src/lib/action-error';
import { localDate } from '../../../src/lib/local-date';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  ArrowRight,
  Edit3,
  RefreshCw,
  Trash2,
  X,
  Check,
  Sparkles,
} from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { useAuthStore } from '../../../src/store/authStore';
import { ClothingItem, OutfitPlan } from '../../../src/types/database';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

const { width } = Dimensions.get('window');
const PIECE_CARD_WIDTH = (width - 40 - 24 - 24) / 3;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function PlannerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { preferences } = useAuthStore();
  const { plans, items, outfits, planOutfit, removePlan, logWear } = useWardrobeStore();

  const [activeTab, setActiveTab] = useState<'calendar' | 'scheduled'>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [pickerModalVisible, setPickerModalVisible] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Selected date ISO string 'YYYY-MM-DD'
  const selectedDateStr = `${selectedDate.getFullYear()}-${String(
    selectedDate.getMonth() + 1
  ).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;

  // Find plan for selected date
  const [focusedPlanId, setFocusedPlanId] = useState('');
  const selectedPlan = plans.find(p => p.id === focusedPlanId && p.planned_date === selectedDateStr)
    ?? plans.find(p => p.planned_date === selectedDateStr);
  const selectedPlanItems = selectedPlan
    ? items.filter((i) => selectedPlan.item_ids.includes(i.id))
    : [];

  // Generate 7-day horizontal strip centered on selected date
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(selectedDate);
      d.setDate(selectedDate.getDate() - 3 + i);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const hasPlan = plans.some((p) => p.planned_date === dStr);
      return {
        date: d,
        dayNum: d.getDate(),
        dayName: WEEKDAYS[d.getDay()],
        dateStr: dStr,
        hasPlan,
      };
    });
  }, [selectedDate, plans]);

  // Upcoming plans sorted
  const upcomingPlans = useMemo(() => {
    return plans.filter(p => p.planned_date >= localDate()).sort((a, b) => a.planned_date.localeCompare(b.planned_date));
  }, [plans]);

  const handlePrevMonth = () => {
    const prev = new Date(year, month - 1, 1);
    setCurrentDate(prev);
    setSelectedDate(prev);
  };

  const handleNextMonth = () => {
    const next = new Date(year, month + 1, 1);
    setCurrentDate(next);
    setSelectedDate(next);
  };

  const handleWearToday = async () => {
    if (!selectedPlan) return;
    try {
      await useWardrobeStore.getState().wearPlan(selectedPlan.id);
    } catch {
      Alert.alert('Could not record wear', 'Check your connection and try again.');
      return;
    }
    Alert.alert('Ensemble Logged! 🎉', `"${selectedPlan.outfit_name}" marked as worn!`);
  };

  const handleQuickAssign = async (outfitName: string, itemIds: string[], occ: string) => {
    try {
      await planOutfit(selectedDateStr, outfitName, itemIds, occ);
      setPickerModalVisible(false);
      Alert.alert('Scheduled! 📅', `Assigned "${outfitName}" to ${selectedDateStr}`);
    } catch (error) {
      showActionError(error);
    }
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={styles.headerTitle}>Outfit Planner</Text>
          <Text style={styles.headerSubtitle}>Schedule your weekly campus outfits</Text>
        </View>
        <TouchableOpacity
          style={styles.addPlanBtn}
          onPress={() => setPickerModalVisible(true)}
          activeOpacity={0.85}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addPlanBtnText}>Plan</Text>
        </TouchableOpacity>
      </View>

      {/* Segmented Tabs: [Calendar] [All Scheduled (plans.length)] */}
      <View style={styles.tabContainer}>
        <View style={styles.tabTrack}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'calendar' && styles.activeTabButton]}
            onPress={() => setActiveTab('calendar')}
            activeOpacity={0.8}
          >
            <CalendarIcon size={14} color={activeTab === 'calendar' ? '#173B2A' : '#64748B'} />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'calendar' && styles.activeTabButtonText,
              ]}
            >
              Calendar
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'scheduled' && styles.activeTabButton]}
            onPress={() => setActiveTab('scheduled')}
            activeOpacity={0.8}
          >
            <Clock size={14} color={activeTab === 'scheduled' ? '#173B2A' : '#64748B'} />
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'scheduled' && styles.activeTabButtonText,
              ]}
            >
              All Scheduled ({plans.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'calendar' ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <WeekDraft key={selectedDateStr} start={selectedDateStr}/>
          {/* Month Switcher Bar */}
          <View style={styles.monthBar}>
            <TouchableOpacity onPress={handlePrevMonth} style={styles.monthNavBtn}>
              <ChevronLeft size={20} color="#12261B" />
            </TouchableOpacity>
            <Text style={styles.monthTitle}>
              {MONTH_NAMES[month]} {year}
            </Text>
            <TouchableOpacity onPress={handleNextMonth} style={styles.monthNavBtn}>
              <ChevronRight size={20} color="#12261B" />
            </TouchableOpacity>
          </View>

          {/* Horizontal Week Strip */}
          <View style={styles.weekStripWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.weekStripContent}
            >
              {weekDays.map((wd) => {
                const isSelected = wd.dateStr === selectedDateStr;
                return (
                  <TouchableOpacity
                    key={wd.dateStr}
                    style={[styles.weekDayPill, isSelected && styles.activeWeekDayPill]}
                    onPress={() => setSelectedDate(wd.date)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.weekDayName,
                        isSelected && styles.activeWeekDayName,
                      ]}
                    >
                      {wd.dayName}
                    </Text>
                    <Text
                      style={[
                        styles.weekDayNum,
                        isSelected && styles.activeWeekDayNum,
                      ]}
                    >
                      {wd.dayNum}
                    </Text>
                    {wd.hasPlan && (
                      <View
                        style={[
                          styles.planDot,
                          isSelected && styles.activePlanDot,
                        ]}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Today's / Selected Day's Outfit Card */}
          <View style={styles.todayCard}>
            <View style={styles.cardHeaderRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.cardSectionLabel}>
                  {selectedDateStr === localDate() ? "Today's Outfit" : 'Scheduled Outfit'}
                </Text>
                <Text style={styles.cardOutfitName} numberOfLines={1}>
                  {selectedPlan ? selectedPlan.outfit_name : 'No outfit planned yet'}
                </Text>
              </View>

            </View>

            {selectedPlan && selectedPlanItems.length > 0 ? (
              <>
                {/* 3 Symmetrical Piece Cards */}
                <View style={styles.piecesRow}>
                  {selectedPlanItems.map((piece, idx) => (
                    <TouchableOpacity
                      key={piece.id || idx}
                      style={styles.pieceCard}
                      onPress={() => piece.id && router.push(`/(tabs)/wardrobe/${piece.id}`)}
                      activeOpacity={0.75}
                    >
                      <View style={styles.pieceImageBox}>
                        <Image
                          source={getClothingImageSource(piece)}
                          style={styles.pieceImage}
                          resizeMode="contain"
                        />
                      </View>
                      <Text style={styles.pieceName} numberOfLines={1}>
                        {piece.name}
                      </Text>
                      <Text style={styles.pieceCategory} numberOfLines={1}>
                        {piece.category}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {!selectedPlan.is_worn && selectedPlanItems.some(i=>i.in_laundry || i.archived) && <Button title="Replace unavailable pieces" onPress={()=>{
                  const kept=selectedPlanItems.filter(i=>!i.in_laundry && !i.archived).map(i=>i.id);
                  const missing=selectedPlanItems.filter(i=>i.in_laundry || i.archived);
                  const candidate=looksFor(items, selectedPlan.occasion??'College',kept,useWardrobeStore.getState().outfitRatings)
                    .find(o=>missing.every(m=>o.items.some(i=>i.category===m.category)));
                  if(!candidate)return Alert.alert('No compatible replacement','Try another planned outfit or return a piece from laundry.');
                  Alert.alert('Update this plan?',candidate.items.map(i=>i.name).join(' + '),[{text:'Cancel'},{text:'Use replacement',onPress:()=>useWardrobeStore.getState().replacePlanItems(selectedPlan.id,candidate.items.map(i=>i.id)).catch(showActionError)}]);
                }}/>}
                {/* Primary CTA: Wear This Look */}
                <TouchableOpacity
                  style={styles.wearLookBtn}
                  disabled={selectedPlan.is_worn} onPress={handleWearToday}
                  activeOpacity={0.88}
                >
                  <Text style={styles.wearLookBtnText}>{selectedPlan.is_worn ? 'Wear recorded' : 'Wear this look'}</Text>
                  <ArrowRight size={18} color="#FFFFFF" />
                </TouchableOpacity>

                {/* Secondary Actions */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => setPickerModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <RefreshCw size={14} color="#4A5568" />
                    <Text style={styles.actionBtnText}>Add another plan</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={async () => {
                      try {
                        await removePlan(selectedPlan.id);
                        Alert.alert('Removed', 'Plan cancelled for this day.');
                      } catch (error) {
                        showActionError(error);
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Trash2 size={14} color="#E53E3E" />
                    <Text style={[styles.actionBtnText, { color: '#E53E3E' }]}>Clear</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.emptyPlanBox}>
                <Sparkles size={28} color="#1E3A2F" style={{ marginBottom: 8 }} />
                <Text style={styles.emptyPlanTitle}>Plan an Outfit for this Day</Text>
                <Text style={styles.emptyPlanSub}>
                  Select from AI recommendations or your saved lookbook.
                </Text>
                <TouchableOpacity
                  style={styles.chooseOutfitBtn}
                  onPress={() => setPickerModalVisible(true)}
                  activeOpacity={0.85}
                >
                  <Plus size={16} color="#FFFFFF" />
                  <Text style={styles.chooseOutfitBtnText}>Select Outfit</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Upcoming Plans Card (Screen 4 reference: Formal Event Nov 28) */}
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingTitle}>Upcoming Plans</Text>

            {upcomingPlans.map((plan) => {
              const pItems = items.filter((i) => plan.item_ids.includes(i.id));
              return (
                <TouchableOpacity
                  key={plan.id}
                  style={styles.upcomingCard}
                  onPress={() => {
                    const [y, m, d] = plan.planned_date.split('-').map(Number);
                    setFocusedPlanId(plan.id);
                    setCurrentDate(new Date(y, m - 1, d));
                    setSelectedDate(new Date(y, m - 1, d));
                  }}
                  activeOpacity={0.88}
                >
                  <View style={styles.upcomingLeft}>
                    <View style={styles.upcomingDateBadge}>
                      <Text style={styles.upcomingMonthText}>
                        {MONTH_NAMES[parseInt(plan.planned_date.split('-')[1], 10) - 1].slice(0, 3)}
                      </Text>
                      <Text style={styles.upcomingDayNum}>
                        {plan.planned_date.split('-')[2]}
                      </Text>
                    </View>

                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.upcomingEventName}>{plan.outfit_name}</Text>
                      <Text style={styles.upcomingEventSub}>
                        {plan.notes || plan.occasion || 'College Event'}
                      </Text>
                    </View>
                  </View>

                  {/* Thumbnail Row */}
                  <View style={styles.miniThumbnailRow}>
                    {pItems.slice(0, 3).map((item) => (
                      <View key={item.id} style={styles.miniThumb}>
                        <Image
                          source={getClothingImageSource(item)}
                          style={styles.miniThumbImg}
                          resizeMode="contain"
                        />
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      ) : (
        /* All Scheduled Plans Tab */
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {upcomingPlans.map((plan) => {
            const pItems = items.filter((i) => plan.item_ids.includes(i.id));
            return (
              <View key={plan.id} style={styles.allScheduledCard}>
                <View style={styles.allSchedHeader}>
                  <View>
                    <Text style={styles.allSchedDate}>{plan.planned_date}</Text>
                    <Text style={styles.allSchedName}>{plan.outfit_name}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={async () => {
                      try {
                        await removePlan(plan.id);
                        Alert.alert('Removed', 'Plan removed.');
                      } catch (error) {
                        showActionError(error);
                      }
                    }}
                  >
                    <Trash2 size={16} color="#E53E3E" />
                  </TouchableOpacity>
                </View>

                <View style={styles.piecesRow}>
                  {pItems.map((piece) => (
                    <View key={piece.id} style={styles.pieceCard}>
                      <View style={styles.pieceImageBox}>
                        <Image
                          source={getClothingImageSource(piece)}
                          style={styles.pieceImage}
                          resizeMode="contain"
                        />
                      </View>
                      <Text style={styles.pieceName} numberOfLines={1}>
                        {piece.name}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Outfit Selection Modal */}
      <Modal visible={pickerModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign to {selectedDateStr}</Text>
              <TouchableOpacity onPress={() => setPickerModalVisible(false)}>
                <X size={20} color="#718096" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <Text style={styles.modalSectionLabel}>From Saved Outfits</Text>
              {outfits.map((outfit) => {
                const oItems = items.filter((i) => outfit.item_ids.includes(i.id));
                return (
                  <TouchableOpacity
                    key={outfit.id}
                    style={styles.modalOutfitOption}
                    onPress={() =>
                      handleQuickAssign(outfit.name, outfit.item_ids, outfit.occasion || 'College')
                    }
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalOutfitName}>{outfit.name}</Text>
                      <Text style={styles.modalOutfitSub}>
                        {oItems.map((i) => i.name).join(' • ')}
                      </Text>
                    </View>
                    <ArrowRight size={16} color="#1E3A2F" />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A202C',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#718096',
    marginTop: 2,
  },
  addPlanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A2F',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 18,
    gap: 4,
  },
  addPlanBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  tabContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: '#EDF2F7',
    borderRadius: 12,
    padding: 3,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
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
    fontSize: 13,
    fontWeight: '500',
    color: '#718096',
  },
  activeTabButtonText: {
    fontWeight: '700',
    color: '#1E3A2F',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  monthBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 8,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A202C',
  },
  monthNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  weekStripWrapper: {
    marginBottom: 16,
  },
  weekStripContent: {
    gap: 8,
    paddingVertical: 2,
  },
  weekDayPill: {
    width: 48,
    height: 68,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  activeWeekDayPill: {
    backgroundColor: '#1E3A2F',
    borderColor: '#1E3A2F',
  },
  weekDayName: {
    fontSize: 11,
    fontWeight: '500',
    color: '#718096',
    marginBottom: 4,
  },
  activeWeekDayName: {
    color: '#E2E8F0',
  },
  weekDayNum: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A202C',
  },
  activeWeekDayNum: {
    color: '#FFFFFF',
  },
  planDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#1E3A2F',
    marginTop: 4,
  },
  activePlanDot: {
    backgroundColor: '#FFFFFF',
  },
  todayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  cardSectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#718096',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardOutfitName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
    marginTop: 2,
  },
  weatherTag: {
    backgroundColor: '#FFF8E1',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  weatherTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B7791F',
  },
  piecesRow: {
    flexWrap:'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  pieceCard: {
    flex: 1,
    alignItems: 'center',
  },
  pieceImageBox: {
    width: '100%',
    height: 92,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 2,
    overflow: 'hidden',
  },
  pieceImage: {
    width: '100%',
    height: '100%',
  },
  pieceName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2D3748',
    textAlign: 'center',
  },
  pieceCategory: {
    fontSize: 10,
    color: '#A0AEC0',
    textTransform: 'capitalize',
  },
  plusSeparator: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    marginTop: -16,
  },
  wearLookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E3A2F',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 6,
    marginBottom: 10,
  },
  wearLookBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F7FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A5568',
  },
  emptyPlanBox: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyPlanTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
  },
  emptyPlanSub: {
    fontSize: 12,
    color: '#718096',
    marginTop: 4,
    marginBottom: 14,
    textAlign: 'center',
  },
  chooseOutfitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A2F',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 6,
  },
  chooseOutfitBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  upcomingSection: {
    marginTop: 4,
  },
  upcomingTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
    marginBottom: 12,
  },
  upcomingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  upcomingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  upcomingDateBadge: {
    width: 44,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#F0FFF4',
    borderWidth: 1,
    borderColor: '#C6F6D5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upcomingMonthText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#22543D',
    textTransform: 'uppercase',
  },
  upcomingDayNum: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E3A2F',
  },
  upcomingEventName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A202C',
  },
  upcomingEventSub: {
    fontSize: 12,
    color: '#718096',
    marginTop: 2,
  },
  miniThumbnailRow: {
    flexDirection: 'row',
    gap: 4,
  },
  miniThumb: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#F7FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EDF2F7',
  },
  miniThumbImg: {
    width: 28,
    height: 28,
  },
  allScheduledCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  allSchedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  allSchedDate: {
    fontSize: 11,
    fontWeight: '600',
    color: '#718096',
  },
  allSchedName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A202C',
  },
  modalSectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#718096',
    marginBottom: 8,
  },
  modalOutfitOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
  },
  modalOutfitName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A202C',
  },
  modalOutfitSub: {
    fontSize: 12,
    color: '#718096',
    marginTop: 2,
  },
});
