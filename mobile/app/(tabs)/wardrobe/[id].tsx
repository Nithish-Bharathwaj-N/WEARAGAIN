import {wearEvents} from '../../../src/lib/routine';
import {wearReceipt} from '../../../src/lib/wear-receipt';
import { MatchingFields, matchingAttributes, matchingDetails } from '../../../src/components/wardrobe/MatchingFields';
import { showActionError } from '../../../src/lib/action-error';
import { localDate } from '../../../src/lib/local-date';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, Archive, Trash2, Check, Clock, IndianRupee, Pencil, X, Sparkles, Calendar } from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { colors, typography, shadows } from '../../../src/theme/colors';
import { Badge } from '../../../src/components/ui/Badge';
import { Button } from '../../../src/components/ui/Button';
import { Input } from '../../../src/components/ui/Input';
import { calculateColorScore, isFashionCompatible } from '../../../src/lib/recommendation';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

export default function ClothingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { items, wearLogs, logWear, planOutfit, toggleFavorite, toggleArchive, deleteItem, updateItem } = useWardrobeStore();

  const item = items.find((i) => i.id === id);

  // Edit Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState(item?.name || '');
  const [editBrand, setEditBrand] = useState(item?.brand || '');
  const [editColor, setEditColor] = useState(item?.primary_color || '');
  const [editPrice, setEditPrice] = useState(item?.purchase_price ? String(item.purchase_price) : '');
  const [editSize, setEditSize] = useState(item?.size || '');
  const [editMaterial, setEditMaterial] = useState(item?.material || '');
  const [details, setDetails] = useState(matchingDetails(item));
  const [editFormality, setEditFormality] = useState(2);
  const [editCategory, setEditCategory] = useState(item?.category ?? 'other');
  const [editSub, setEditSub] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // "Pairs Well With" — complementary compatible pieces (never same category)
  const pairsWell = useMemo(() => {
    if (!item) return [];
    const complementaryCategories: Record<string, string[]> = {
      tops: ['bottoms', 'shoes', 'outerwear'],
      bottoms: ['tops', 'shoes', 'outerwear'],
      shoes: ['tops', 'bottoms'],
      outerwear: ['tops', 'bottoms', 'shoes'],
      dresses: ['shoes', 'outerwear', 'accessories'],
      accessories: ['tops', 'bottoms', 'dresses'],
    };
    const allowedCats = complementaryCategories[item.category] || [];

    const candidates = items
      .filter(
        (other) =>
          other.id !== item.id &&
          !other.archived &&
          other.category !== item.category &&
          (allowedCats.length === 0 || allowedCats.includes(other.category)) &&
          isFashionCompatible([item, other])
      )
      .map((other) => {
        const formalityDiff = Math.abs((item.formality || 2) - (other.formality || 2));
        const formalityScore = Math.max(0, 1 - formalityDiff * 0.25);
        return {
          item: other,
          score: calculateColorScore([item, other]) * 0.65 + formalityScore * 0.35,
        };
      })
      .sort((a, b) => b.score - a.score);

    // Pick diverse categories first (e.g. best bottom + best shoe + next best match)
    const picked: typeof items = [];
    const seenCats = new Set<string>();
    for (const c of candidates) {
      if (!seenCats.has(c.item.category)) {
        seenCats.add(c.item.category);
        picked.push(c.item);
      }
      if (picked.length >= 3) break;
    }
    if (picked.length < 3) {
      for (const c of candidates) {
        if (!picked.some((p) => p.id === c.item.id)) {
          picked.push(c.item);
        }
        if (picked.length >= 3) break;
      }
    }
    return picked;
  }, [items, item]);

  if (!item) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Piece not found in wardrobe.</Text>
        <Button title="Back to Wardrobe" onPress={() => router.back()} />
      </View>
    );
  }

  // Filter wear history for this specific clothing item
  const itemWearHistory = wearLogs.filter((log) => log.clothing_item_id === item.id);

  const handleWear = async () => {
    try {
      const receipt = await logWear([item.id], item.name, 'Casual wear');
      wearReceipt(receipt,item.name);
    } catch (error) {
      showActionError(error);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Piece',
      `Are you sure you want to permanently remove "${item.name}" from your wardrobe?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(item.id);
              router.back();
            } catch (error) {
              showActionError(error);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
      {/* High-Res Image Showcase */}
      <View style={styles.imageWrapper}>
        <Image source={getClothingImageSource(item)} style={styles.image} resizeMode="contain" />

        <TouchableOpacity
          onPress={() => toggleFavorite(item.id).catch(showActionError)}
          style={styles.favoriteButton}
        >
          <Heart
            size={22}
            color={item.favorite ? colors.error : colors.mutedGrey}
            fill={item.favorite ? colors.error : 'transparent'}
          />
        </TouchableOpacity>
      </View>

      {/* Title & Brand */}
      <View style={styles.titleSection}>
        {item.brand ? <Text style={styles.brandText}>{item.brand.toUpperCase()}</Text> : null}
        <Text style={styles.nameText}>{item.name}</Text>
        <View style={styles.badgesRow}>
          <Badge label={item.category} variant="forest" />
          <Badge label={item.primary_color} variant="beige" />
          <Badge label={`Formality ${item.formality}/5`} variant="taupe" />
          {item.archived ? <Badge label="Archived" variant="charcoal" /> : null}
        </View>
      </View>

      {/* Economics & Usage Metrics */}
      <View style={styles.statsCard}>
        <View style={styles.statCol}>
          <Text style={styles.statValue}>{item.wear_count || 0}x</Text>
          <Text style={styles.statLabel}>Times Worn</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCol}>
          <Text style={styles.statValue}>
            {item.cost_per_wear !== undefined && item.cost_per_wear !== null && item.cost_per_wear > 0
              ? `₹${item.cost_per_wear.toFixed(0)}`
              : 'N/A'}
          </Text>
          <Text style={styles.statLabel}>Cost per Wear</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCol}>
          <Text style={styles.statValue}>
            {item.purchase_price ? `₹${item.purchase_price}` : '—'}
          </Text>
          <Text style={styles.statLabel}>Purchase Price</Text>
        </View>
      </View>

      <Button title="Style this piece" disabled={item.archived || item.in_laundry} onPress={() => router.push({pathname:'/(tabs)/wardrobe/style',params:{piece:item.id}})} />
      <Button title={item.in_laundry ? 'In laundry · Mark available' : 'Move to laundry'} variant="outline" onPress={async () => {
        const before = Boolean(item.in_laundry);
        try {
          await updateItem(item.id,{in_laundry:!before});
          Alert.alert(before ? 'Available again' : 'Moved to laundry',item.name,[
            {text:'Done'}, {text:'Undo',onPress:()=>updateItem(item.id,{in_laundry:before}).catch(showActionError)}]);
        } catch(error) {showActionError(error);}
      }} />
      {item.category==='shoes'&&<Button title={'Toe coverage: '+(item.closed_toe===true?'closed':item.closed_toe===false?'open':'unconfirmed')+' · Edit'} variant="outline" onPress={()=>Alert.alert('Toe coverage',item.name,[{text:'Closed',onPress:()=>updateItem(item.id,{closed_toe:true}).catch(showActionError)},{text:'Open',onPress:()=>updateItem(item.id,{closed_toe:false}).catch(showActionError)},{text:'Cancel',style:'cancel'}])}/>}
      <Text style={styles.detailKey}>Occasion history</Text>
      {wearEvents(wearLogs).filter(event=>event.pieces.includes(item.id)).slice(0,5).map(event=><View key={event.ids.join(':')} style={{paddingVertical:8}}>
        <Text>{event.date} · {event.occasion || 'Everyday'}</Text>
        <Text>{event.pieces.map(id=>items.find(i=>i.id===id)?.name??'Removed garment').join(' + ')}</Text>
        <Text accessibilityRole="button" onPress={()=>Alert.alert('Remove this wear?', 'This removes the listed wear records for the entire look.', [
          {text:'Cancel'}, {text:'Remove wear',onPress:()=>useWardrobeStore.getState().undoWear(event.ids).catch(showActionError)}])}>Correct wear history</Text>
      </View>)}
      {/* Primary Action Button Row */}
      <View style={styles.actionButtonsRow}>
        <Button
          title="Worn Today"
          onPress={handleWear}
          variant="primary"
          size="md"
          icon={<Check size={18} color={colors.white} />}
          style={{ flex: 1.1 }}
        />
        <Button
          title="Plan Tomorrow"
          onPress={async () => {
            try {
              const tomorrow = localDate(new Date(Date.now() + 86400000));
              await planOutfit(tomorrow, item.name, [item.id], 'College');
              Alert.alert(
                'Look Planned! 🗓️',
                `"${item.name}" has been scheduled for tomorrow (${tomorrow}) in your style calendar.`,
                [
                  { text: 'View Calendar', onPress: () => router.push('/(tabs)/planner') },
                  { text: 'Done', style: 'cancel' },
                ]
              );
            } catch (error) {
              showActionError(error);
            }
          }}
          variant="outline"
          size="md"
          icon={<Calendar size={18} color={colors.forestGreen} />}
          style={{ flex: 1 }}
        />
      </View>

      {/* Item Metadata Details */}
      <View style={styles.detailsCard}>
        <Text style={styles.sectionHeading}>Garment Attributes</Text>
        {item.material ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Material</Text>
            <Text style={styles.detailVal}>{item.material}</Text>
          </View>
        ) : null}
        {item.size ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Size</Text>
            <Text style={styles.detailVal}>{item.size}</Text>
          </View>
        ) : null}
        {item.subcategory ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Subcategory</Text>
            <Text style={styles.detailVal}>{item.subcategory}</Text>
          </View>
        ) : null}
        {item.purchase_date ? (
          <View style={styles.detailRow}>
            <Text style={styles.detailKey}>Purchased On</Text>
            <Text style={styles.detailVal}>{item.purchase_date}</Text>
          </View>
        ) : null}
      </View>

      {/* Wear History Timeline */}
      <View style={styles.historyCard}>
        <Text style={styles.sectionHeading}>Usage Timeline</Text>
        {itemWearHistory.length > 0 ? (
          itemWearHistory.map((log) => (
            <View key={log.id} style={styles.historyItem}>
              <Clock size={16} color={colors.forestGreen} />
              <View style={styles.historyDetails}>
                <Text style={styles.historyDate}>{log.worn_at}</Text>
                <Text style={styles.historyOccasion}>{log.outfit_name || 'Individual piece'}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyHistoryText}>
            No wear sessions recorded yet. Tap "Mark as Worn Today" to start calculating your cost-per-wear.
          </Text>
        )}
      </View>

      {/* Pairs Well With */}
      {pairsWell.length > 0 && (
        <View style={styles.pairsCard}>
          <View style={styles.pairsHeader}>
            <Sparkles size={16} color={colors.forestGreen} />
            <Text style={styles.sectionHeading}>Pairs Well With</Text>
          </View>
          <Text style={styles.pairsSub}>AI-matched from your wardrobe</Text>
          <View style={styles.pairsRow}>
            {pairsWell.map((match) => (
              <TouchableOpacity
                key={match.id}
                style={styles.pairItem}
                onPress={() => router.push(`/(tabs)/wardrobe/${match.id}`)}
                activeOpacity={0.78}
              >
                <Image source={getClothingImageSource(match)} style={styles.pairThumb} resizeMode="contain" />
                <Text style={styles.pairName} numberOfLines={2}>{match.name}</Text>
                <Text style={styles.pairColor}>{match.primary_color}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Secondary Actions */}
      <View style={styles.secondaryActions}>
        <TouchableOpacity
          onPress={() => {
            setDetails(matchingDetails(item)); setEditCategory(item.category); setEditFormality(item.formality || 2); setEditSub(item.subcategory ?? '');
            setEditName(item.name);
            setEditBrand(item.brand || '');
            setEditColor(item.primary_color || '');
            setEditPrice(item.purchase_price ? String(item.purchase_price) : '');
            setEditSize(item.size || '');
            setEditMaterial(item.material || '');
            setEditModalVisible(true);
          }}
          style={styles.actionOutlineBtn}
        >
          <Pencil size={16} color={colors.charcoal} />
          <Text style={styles.actionBtnText}>Edit Piece</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => toggleArchive(item.id).catch(showActionError)}
          style={styles.actionOutlineBtn}
        >
          <Archive size={16} color={colors.charcoal} />
          <Text style={styles.actionBtnText}>
            {item.archived ? 'Restore' : 'Archive'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleDelete} style={styles.actionDeleteBtn}>
          <Trash2 size={16} color={colors.error} />
          <Text style={styles.actionDeleteText}>Delete</Text>
        </TouchableOpacity>
      </View>

      {/* Edit Piece Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Garment Details</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <X size={20} color={colors.charcoal} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 18, gap: 12 }}>
              <Input
                label="Garment Name"
                value={editName}
                onChangeText={setEditName}
                placeholder="e.g. Oversized Linen Shirt"
              />
              <Input
                label="Brand"
                value={editBrand}
                onChangeText={setEditBrand}
                placeholder="e.g. Arket, COS, Uniqlo"
              />
              <Input
                label="Primary Color"
                value={editColor}
                onChangeText={setEditColor}
                placeholder="e.g. Navy, White, Olive"
              />
              <Input
                label="Purchase Price (₹)"
                value={editPrice}
                onChangeText={setEditPrice}
                placeholder="e.g. 1499"
                keyboardType="numeric"
              />
              <Input
                label="Size"
                value={editSize}
                onChangeText={setEditSize}
                placeholder="e.g. M, 32, L"
              />
              <Input
                label="Material"
                value={editMaterial}
                onChangeText={setEditMaterial}
                placeholder="e.g. 100% Cotton, Silk"
              />

              <Text>Category</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(['tops','bottoms','shoes','dresses','outerwear','accessories','activewear','other'] as const).map(category => (
                  <Button key={category} title={category} variant={editCategory === category ? 'primary' : 'outline'} onPress={() => setEditCategory(category)} />
                ))}
              </View>
              <Input label="Garment type" value={editSub} onChangeText={setEditSub} />
              <MatchingFields value={details} onChange={setDetails} />
              <Text>Dressiness · 1 relaxed to 5 formal</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[1,2,3,4,5].map(n => <Button key={n} title={String(n)} variant={editFormality === n ? 'primary' : 'outline'} onPress={() => setEditFormality(n)} />)}
              </View>
              <Button
                title={savingEdit ? 'Saving Changes...' : 'Save Changes'}
                onPress={async () => {
                  if (!editName.trim()) {
                    Alert.alert('Required', 'Please enter a name for the garment.');
                    return;
                  }
                  setSavingEdit(true);
                  try {
                    await updateItem(item.id, {
                      ...matchingAttributes(details), category: editCategory, subcategory: editSub.trim(), formality: editFormality,
                      name: editName.trim(),
                      brand: editBrand.trim() || undefined,
                      primary_color: editColor.trim().toLowerCase(),
                      purchase_price: editPrice ? parseFloat(editPrice) : undefined,
                      size: editSize.trim() || undefined,
                      material: editMaterial.trim() || undefined,
                    });
                    setEditModalVisible(false);
                    Alert.alert('Success', 'Garment details updated!');
                  } catch (e) {
                    Alert.alert('Error', 'Could not update garment details.');
                  } finally {
                    setSavingEdit(false);
                  }
                }}
                variant="primary"
                size="lg"
                style={{ marginTop: 8 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.warmIvory,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  notFoundContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundText: {
    fontSize: typography.sizes.base,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  imageWrapper: {
    width: '100%',
    height: 340,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#FAF9F6',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EDEBE6',
    marginBottom: 20,
    ...shadows.sm,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderBox: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.softBeige,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderInitial: {
    fontSize: 64,
    fontWeight: typography.weights.bold,
    color: colors.forestGreen,
  },
  favoriteButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 24,
    padding: 8,
  },
  titleSection: {
    marginBottom: 20,
  },
  brandText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    letterSpacing: 1,
    color: colors.textMuted,
    marginBottom: 4,
  },
  nameText: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
    marginBottom: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 20,
    ...shadows.sm,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: '100%',
    backgroundColor: colors.border,
  },
  statValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.forestGreen,
  },
  statLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  wearBtn: {
    width: '100%',
    marginBottom: 20,
  },
  detailsCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 20,
  },
  sectionHeading: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  detailKey: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  detailVal: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.charcoal,
  },
  historyCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 24,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  historyDetails: {
    flex: 1,
  },
  historyDate: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.charcoal,
  },
  historyOccasion: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  emptyHistoryText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  actionBtnText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.charcoal,
  },
  actionDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.errorLight,
  },
  actionDeleteText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.error,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.charcoal,
  },
  // Pairs Well With
  pairsCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.sm,
  },
  pairsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  pairsSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginBottom: 14,
  },
  pairsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pairItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  pairThumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: colors.softBeige,
  },
  pairThumbPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: colors.softBeige,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  pairInitial: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.forestGreen,
  },
  pairName: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.charcoal,
    textAlign: 'center',
    lineHeight: 14,
  },
  pairColor: {
    fontSize: 9,
    color: colors.textMuted,
    textTransform: 'capitalize',
    textAlign: 'center',
  },
});
