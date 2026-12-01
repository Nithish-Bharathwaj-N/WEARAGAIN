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
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Plus,
  Clock,
  Sparkles,
  X,
  ShoppingBag,
  Calculator,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
  Trash2,
} from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { Category, CATEGORIES } from '../../../src/types/database';
import { Input } from '../../../src/components/ui/Input';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { getWishlistImageSource } from '../../../src/lib/clothing-images';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

export default function SmartShoppingScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();
  const { wishlist, items, addItem, addToWishlist, markWishlistPurchased, removeFromWishlist } = useWardrobeStore();

  const [modalVisible, setModalVisible] = useState(false);
  const [calculatorModalVisible, setCalculatorModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('tops');
  const [price, setPrice] = useState('');
  const [brand, setBrand] = useState('');

  // CPW Simulator state
  const [simPrice, setSimPrice] = useState('2499');
  const [simEstimatedWears, setSimEstimatedWears] = useState(25);

  const totalCoolOffValue = useMemo(
    () => wishlist.reduce((sum, item) => sum + (item.price || 0), 0),
    [wishlist]
  );

  const earliestDays = useMemo(() => {
    if (wishlist.length === 0) return 0;
    const days = wishlist.map((w) => {
      if (!w.cooloff_until) return 18;
      const diff = Math.ceil((new Date(w.cooloff_until).getTime() - Date.now()) / 86400000);
      return Math.max(1, Math.min(30, diff));
    });
    return Math.min(...days);
  }, [wishlist]);

  const simulatedCpw = (parseFloat(simPrice) || 0) / Math.max(1, simEstimatedWears);

  const handleAddWishlist = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a product name.');
      return;
    }

    const parsedPrice = price ? parseFloat(price) : null;
    const existingInCat = items.filter((i) => !i.archived && i.category === category);
    const hasOverlap = existingInCat.length > 3;

    await addToWishlist({
      name: name.trim(),
      category,
      brand: brand.trim() || undefined,
      price: parsedPrice,
      priority: hasOverlap ? 'low' : 'medium',
      compatibility_score: hasOverlap ? 64 : 91,
      wardrobe_overlap_detected: hasOverlap,
      purchased: false,
    });

    setModalVisible(false);
    setName('');
    setPrice('');
    setBrand('');

    Alert.alert(
      'Added to 30-Day Cool-Off ⏳',
      hasOverlap
        ? `"${name}" overlaps with ${existingInCat.length} ${category} you already own. Cool off for 30 days before buying!`
        : `"${name}" is now in 30-day reflection to prevent impulse spending.`
    );
  };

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
        <Text style={styles.headerTitle}>Smart Shopping & Cool-Off</Text>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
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
        {/* Hero Banner Card */}
        <View style={styles.heroBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Shop Smart,{'\n'}Save More!</Text>
            <Text style={styles.heroSub}>
              Reflect for 30 days before buying new pieces.
            </Text>
          </View>
          <View style={styles.heroBagBadge}>
            <ShoppingBag size={30} color="#FFFFFF" />
          </View>
        </View>

        {/* Saved Highlight Pill */}
        <TouchableOpacity
          style={styles.savedHighlightPill}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
        >
          <View style={styles.savedPillLeft}>
            <Sparkles size={16} color="#173B2A" />
            <Text style={styles.savedPillText}>
              ₹{totalCoolOffValue.toLocaleString('en-IN')} Under Reflection
            </Text>
          </View>
          <ArrowRight size={16} color="#173B2A" />
        </TouchableOpacity>

        {/* 3-Metric Glass Row */}
        <View style={styles.metricsRow}>
          <View style={styles.metricTile}>
            <Text style={styles.metricValue}>₹{totalCoolOffValue.toLocaleString('en-IN')}</Text>
            <Text style={styles.metricLabel}>Paused Spend</Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricValue}>{wishlist.length} Items</Text>
            <Text style={styles.metricLabel}>Active Cooldowns</Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricValue}>{earliestDays} Days</Text>
            <Text style={styles.metricLabel}>Earliest Decision</Text>
          </View>
        </View>

        {/* Cost-Per-Wear (CPW) Simulator Card */}
        <View style={styles.cpwCard}>
          <View style={styles.cpwIconBox}>
            <Calculator size={22} color="#173B2A" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cpwTitle}>Cost-Per-Wear (CPW)</Text>
            <Text style={styles.cpwDesc}>
              See how many wears a piece needs to be worth its price tag.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.tryNowBtn}
            onPress={() => setCalculatorModalVisible(true)}
            activeOpacity={0.85}
          >
            <Text style={styles.tryNowText}>Try Now →</Text>
          </TouchableOpacity>
        </View>

        {/* Decision Milestones Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>30-Day Reflection List</Text>
          <TouchableOpacity onPress={() => setModalVisible(true)} activeOpacity={0.7}>
            <Text style={styles.addLinkText}>+ Add Item</Text>
          </TouchableOpacity>
        </View>

        {wishlist.length === 0 ? (
          <EmptyState
            title="No items in cool-off"
            description="Pause impulse buys by logging wishlist items here for a 30-day compatibility check."
            actionTitle="Add Wishlist Item"
            onAction={() => setModalVisible(true)}
          />
        ) : (
          <View style={styles.milestoneList}>
            {wishlist.map((w) => {
              const daysLeft = w.cooloff_until
                ? Math.max(
                    1,
                    Math.min(30, Math.ceil((new Date(w.cooloff_until).getTime() - Date.now()) / 86400000))
                  )
                : 24;

              return (
                <View key={w.id} style={styles.milestoneCard}>
                  <View style={styles.milestoneThumbBox}>
                    <Image
                      source={getWishlistImageSource(w)}
                      style={styles.milestoneThumb}
                      resizeMode="contain"
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.milestoneTopRow}>
                      <Text style={styles.milestoneCategory}>
                        {(w.brand || w.category).toUpperCase()}
                      </Text>
                      <View style={styles.daysBadge}>
                        <Clock size={10} color="#92400E" />
                        <Text style={styles.daysBadgeText}>{daysLeft} Days Left</Text>
                      </View>
                    </View>

                    <Text style={styles.milestoneName} numberOfLines={1}>
                      {w.name}
                    </Text>

                    <View style={styles.milestoneBottomRow}>
                      <Text style={styles.milestonePrice}>
                        ₹{(w.price || 0).toLocaleString('en-IN')}
                      </Text>
                      <TouchableOpacity style={styles.matchMintPill} onPress={()=>router.push({pathname:'/(tabs)/wardrobe/style',params:{wish:w.id}})}>
                        <Text style={styles.matchMintText}>Preview with my wardrobe</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => {
                      Alert.alert(
                        'Wishlist Decision',
                        `What would you like to do with "${w.name}"?`,
                        [
                          { text: 'Keep Waiting', style: 'cancel' },
                          ...(!w.purchased
                            ? [
                                {
                                  text: 'Mark Purchased',
                                  onPress: async () => {
                                    await markWishlistPurchased(w.id);
                                    Alert.alert(
                                      'Marked as Purchased! 🎉',
                                      `Want to add "${w.name}" directly to your digital wardrobe?`,
                                      [
                                        { text: 'Later', style: 'cancel' },
                                        {
                                          text: 'Add to Wardrobe',
                                          onPress: async () => {
                                            await addItem({
                                              user_id: 'current',
                                              name: w.name,
                                              category: w.category || 'tops',
                                              primary_color: 'unspecified',
                                              secondary_colors: [],
                                              pattern: '',
                                              style: [],
                                              season: [],
                                              formality: 2,
                                              brand: w.brand,
                                              purchase_price: w.price ?? undefined,
                                              favorite: false,
                                              archived: false,
                                              image_url: w.image_url ?? null,
                                            });
                                            Alert.alert('Added! 👕', `"${w.name}" is now in your wardrobe.`);
                                          },
                                        },
                                      ]
                                    );
                                  },
                                },
                              ]
                            : []),
                          {
                            text: 'Skip & Save',
                            style: 'destructive',
                            onPress: () => removeFromWishlist(w.id),
                          },
                        ]
                      );
                    }}
                    style={styles.trashBtn}
                  >
                    <Trash2 size={16} color={w.purchased ? '#173B2A' : '#94A3B8'} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Add to Cool-Off Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: Math.max(insets.top, 20) + 12 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add to 30-Day Cool-Off</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
              <X size={20} color="#12261B" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Input
              label="Item Name"
              placeholder="e.g. Oversized Olive Jacket"
              value={name}
              onChangeText={setName}
            />
            <Input
              label="Estimated Price (₹)"
              placeholder="e.g. 1999"
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
            />
            <Input
              label="Brand (Optional)"
              placeholder="e.g. Roadster, Zara"
              value={brand}
              onChangeText={setBrand}
            />

            <Text style={styles.catLabel}>Category</Text>
            <View style={styles.catChipsRow}>
              {CATEGORIES.slice(0, 5).map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[styles.catChip, category === cat.value && styles.catChipActive]}
                  onPress={() => setCategory(cat.value)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      category === cat.value && styles.catChipTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleAddWishlist}>
              <Text style={styles.submitBtnText}>Start 30-Day Reflection</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* CPW Simulator Modal */}
      <Modal
        visible={calculatorModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCalculatorModalVisible(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: Math.max(insets.top, 20) + 12 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Cost-Per-Wear Simulator</Text>
            <TouchableOpacity
              onPress={() => setCalculatorModalVisible(false)}
              style={styles.modalCloseBtn}
            >
              <X size={20} color="#12261B" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Input
              label="Garment Price (₹)"
              value={simPrice}
              onChangeText={setSimPrice}
              keyboardType="numeric"
            />

            <Text style={styles.catLabel}>Estimated Wears: {simEstimatedWears}x</Text>
            <View style={styles.wearBtnsRow}>
              {[10, 25, 50, 100].map((w) => (
                <TouchableOpacity
                  key={w}
                  style={[styles.catChip, simEstimatedWears === w && styles.catChipActive]}
                  onPress={() => setSimEstimatedWears(w)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      simEstimatedWears === w && styles.catChipTextActive,
                    ]}
                  >
                    {w} wears
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.simResultCard}>
              <Text style={styles.simResultLabel}>Estimated Cost Per Wear</Text>
              <Text style={styles.simResultValue}>₹{simulatedCpw.toFixed(0)} / wear</Text>
              <Text style={styles.simResultSub}>
                {simulatedCpw <= 100
                  ? 'Great value! Under ₹100 per wear makes this a smart staple.'
                  : 'High cost-per-wear. Consider if you will wear it often enough.'}
              </Text>
            </View>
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
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#12261B' },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 100 },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E4EDE5',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D2E0D4',
    padding: 18,
    marginBottom: 12,
  },
  heroTitle: { fontSize: 20, fontWeight: '700', color: '#12261B', lineHeight: 24 },
  heroSub: { fontSize: 12, color: '#4A5D50', marginTop: 4 },
  heroBagBadge: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: '#173B2A',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  savedHighlightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D2E0D4',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
  },
  savedPillLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  savedPillText: { fontSize: 15, fontWeight: '700', color: '#173B2A' },
  metricsRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  metricTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  metricValue: { fontSize: 14, fontWeight: '700', color: '#12261B' },
  metricLabel: { fontSize: 10, color: '#64748B', marginTop: 2, textAlign: 'center' },
  cpwCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 14,
    marginBottom: 18,
    gap: 10,
  },
  cpwIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#E3EFE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cpwTitle: { fontSize: 14, fontWeight: '700', color: '#12261B' },
  cpwDesc: { fontSize: 11, color: '#5B6B60', marginTop: 2, lineHeight: 15 },
  tryNowBtn: {
    backgroundColor: '#173B2A',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  tryNowText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#12261B' },
  addLinkText: { fontSize: 13, fontWeight: '700', color: '#173B2A' },
  milestoneList: { gap: 10 },
  milestoneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 12,
  },
  milestoneThumbBox: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: '#F5F6F2',
    borderWidth: 1,
    borderColor: '#E6EAE4',
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneThumb: { width: '100%', height: '100%' },
  milestoneTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  milestoneCategory: { fontSize: 10, fontWeight: '700', color: '#94A3B8' },
  daysBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  daysBadgeText: { fontSize: 10, fontWeight: '700', color: '#92400E' },
  milestoneName: { fontSize: 14, fontWeight: '700', color: '#12261B' },
  milestoneBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },
  milestonePrice: { fontSize: 13, fontWeight: '700', color: '#173B2A' },
  matchMintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#E3EFE5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  matchMintText: { fontSize: 10, fontWeight: '700', color: '#173B2A' },
  trashBtn: { padding: 8 },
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
  catLabel: { fontSize: 13, fontWeight: '700', color: '#12261B', marginTop: 4 },
  catChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wearBtnsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE4DC',
  },
  catChipActive: { backgroundColor: '#173B2A', borderColor: '#173B2A' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#4A5D50' },
  catChipTextActive: { color: '#FFFFFF' },
  submitBtn: {
    backgroundColor: '#173B2A',
    borderRadius: 24,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  simResultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D2E0D4',
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  simResultLabel: { fontSize: 12, color: '#5B6B60', fontWeight: '600' },
  simResultValue: { fontSize: 28, fontWeight: '800', color: '#173B2A', marginVertical: 6 },
  simResultSub: { fontSize: 12, color: '#4A5D50', textAlign: 'center', lineHeight: 17 },
});
