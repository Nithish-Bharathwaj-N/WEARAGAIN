import { CATEGORIES as garmentCategories } from '../../../src/types/database';
import { showActionError } from '../../../src/lib/action-error';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, Plus, Heart, SlidersHorizontal, X } from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { ClothingItem } from '../../../src/types/database';
import { colors, typography } from '../../../src/theme/colors';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 40 - 12) / 2; // 2 columns with 20px padding and 12px gap

const CATEGORIES = [
  {label: 'All', value: null}, {label: 'Favorites', value: 'favorites'}, ...garmentCategories,
  {label: 'Archived', value: 'archived'},
];

export default function WardrobeCatalogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    items,
    selectedCategory,
    searchQuery,
    setSelectedCategory,
    setSearchQuery,
    toggleFavorite,
    syncError,
    loadWardrobe,
  } = useWardrobeStore();

  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0, archived: 0, favorites: 0 };
    items.forEach((item) => {
      if (item.archived) { counts.archived++; return; }
      counts.All++;
      if (item.favorite) counts.favorites++;
      const cat = item.category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [items]);

  // Color filters
  const uniqueColors = useMemo(() => {
    const colorSet = new Set<string>();
    items.forEach((item) => {
      if (item.primary_color) colorSet.add(item.primary_color.toLowerCase().trim());
    });
    return Array.from(colorSet);
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (!!item.archived !== (selectedCategory === 'archived')) return false;
      if (selectedCategory === 'favorites' && !item.favorite) return false;
      if (selectedCategory && !['archived', 'favorites'].includes(selectedCategory) && item.category !== selectedCategory) return false;
      if (
        selectedColor &&
        (item.primary_color || '').toLowerCase().trim() !== selectedColor.toLowerCase().trim()
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.name.toLowerCase().includes(q);
        const matchBrand = (item.brand || '').toLowerCase().includes(q);
        const matchColor = (item.primary_color || '').toLowerCase().includes(q);
        const matchStyle = (item.style || []).some((s) => s.toLowerCase().includes(q));
        if (!matchName && !matchBrand && !matchColor && !matchStyle) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedColor, searchQuery]);

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
        <View>
          <Text style={styles.headerTitle}>My Wardrobe</Text>
          <Text style={styles.headerSubtitle}>
            {items.length} pieces in student collection
          </Text>
        </View>
        <TouchableOpacity
          style={styles.headerAddBtn}
          onPress={() => router.push('/(tabs)/wardrobe/add')}
          activeOpacity={0.85}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.headerAddBtnText}>Add Item</Text>
        </TouchableOpacity>
      </View>

      {/* SyncError retry banner */}
      {syncError ? (
        <TouchableOpacity
          onPress={() => loadWardrobe()}
          style={styles.syncErrorBanner}
          activeOpacity={0.85}
        >
          <Text style={styles.syncErrorText}>⚠️ Sync failed — tap to retry</Text>
        </TouchableOpacity>
      ) : null}

      {/* Search Input Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Search size={18} color="#718096" style={styles.searchIcon} />
          <TextInput
            placeholder="Search clothes, brands, colors..."
            placeholderTextColor="#A0AEC0"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <X size={16} color="#718096" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Pills Strip */}
      <View style={styles.categoryStripWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryStripContent}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.value;
            const count = cat.value === null ? categoryCounts.All : categoryCounts[cat.value] || 0;
            return (
              <TouchableOpacity
                key={cat.label}
                onPress={() => setSelectedCategory(cat.value)}
                style={[styles.catPill, isSelected && styles.activeCatPill]}
                activeOpacity={0.8}
              >
                <Text style={[styles.catPillText, isSelected && styles.activeCatPillText]}>
                  {cat.label} {count > 0 ? `(${count})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Color Filter Dots Row */}
      {uniqueColors.length > 0 && (
        <View style={styles.colorRowWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.colorRowContent}
          >
            <TouchableOpacity
              onPress={() => setSelectedColor(null)}
              style={[styles.colorPill, !selectedColor && styles.activeColorPill]}
            >
              <Text style={[styles.colorPillText, !selectedColor && styles.activeColorPillText]}>
                All Colors
              </Text>
            </TouchableOpacity>
            {uniqueColors.map((colorName) => {
              const isSelected = selectedColor === colorName;
              return (
                <TouchableOpacity
                  key={colorName}
                  onPress={() => setSelectedColor(isSelected ? null : colorName)}
                  style={[styles.colorChip, isSelected && styles.activeColorChip]}
                >
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: getColorHex(colorName) },
                      colorName.includes('white') && styles.whiteDotBorder,
                    ]}
                  />
                  <Text style={[styles.colorChipText, isSelected && styles.activeColorChipText]}>
                    {colorName.charAt(0).toUpperCase() + colorName.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* 2-Column Garment Grid */}
      <ScrollView
        contentContainerStyle={styles.gridContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.gridRow}>
          {filteredItems.map((item) => (
            <ClothingCard
              key={item.id}
              item={item}
              onPress={() => router.push(`/(tabs)/wardrobe/${item.id}`)}
              onToggleFavorite={() => toggleFavorite(item.id).catch(showActionError)}
            />
          ))}
        </View>

        {filteredItems.length === 0 && (
          <EmptyState
            title="No garments found"
            description="Try choosing another category or clearing your search term."
            actionTitle="Add New Piece"
            onAction={() => router.push('/(tabs)/wardrobe/add')}
          />
        )}
      </ScrollView>
    </View>
  );
}

// ── SUB-COMPONENT: CLOTHING CARD ──────────────────────────────────────────
function ClothingCard({
  item,
  onPress,
  onToggleFavorite,
}: {
  item: ClothingItem;
  onPress: () => void;
  onToggleFavorite: () => void;
}) {
  const imageSource = getClothingImageSource(item);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.88}
    >
      {/* Image Area */}
      <View style={styles.cardImageBox}>
        <Image source={imageSource} style={styles.cardImage} resizeMode="contain" />

        {/* Favorite Heart Button */}
        <TouchableOpacity
          style={styles.cardHeartBtn}
          onPress={onToggleFavorite}
          activeOpacity={0.8}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Heart
            size={16}
            color={item.favorite ? '#E53E3E' : '#718096'}
            fill={item.favorite ? '#E53E3E' : 'transparent'}
          />
        </TouchableOpacity>

        {/* Wear Badge */}
        {item.wear_count !== undefined && item.wear_count > 0 && (
          <View style={styles.cardWearBadge}>
            <Text style={styles.cardWearBadgeText}>{item.wear_count}x worn</Text>
          </View>
        )}
      </View>

      {/* Info Area */}
      <View style={styles.cardInfo}>
        <Text style={styles.cardBrand} numberOfLines={1}>
          {[item.in_laundry ? 'IN LAUNDRY' : item.brand?.toUpperCase(), item.category.toUpperCase()].filter(Boolean).join(' • ')}
        </Text>
        <Text style={styles.cardName} numberOfLines={1}>
          {item.name}
        </Text>

        <View style={styles.cardBottomRow}>
          <View style={styles.cardColorRow}>
            <View
              style={[
                styles.miniColorDot,
                { backgroundColor: getColorHex(item.primary_color || 'black') },
                (item.primary_color || '').toLowerCase().includes('white') && styles.whiteDotBorder,
              ]}
            />
            <Text style={styles.cardColorText} numberOfLines={1}>
              {item.primary_color || 'Standard'}
            </Text>
          </View>

          {item.purchase_price ? (
            <Text style={styles.cardPriceText}>₹{item.purchase_price}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

// Helper: approximate hex colors
function getColorHex(name: string): string {
  const n = (name || '').toLowerCase();
  if (n.includes('black')) return '#1A202C';
  if (n.includes('white')) return '#FFFFFF';
  if (n.includes('blue') || n.includes('indigo') || n.includes('denim')) return '#2B6CB0';
  if (n.includes('beige') || n.includes('khaki') || n.includes('sand')) return '#D69E2E';
  if (n.includes('cream') || n.includes('ivory')) return '#ED8936';
  if (n.includes('green') || n.includes('olive')) return '#2F855A';
  if (n.includes('grey') || n.includes('gray') || n.includes('charcoal')) return '#4A5568';
  if (n.includes('mustard') || n.includes('yellow')) return '#D69E2E';
  if (n.includes('red') || n.includes('maroon')) return '#C53030';
  if (n.includes('teal')) return '#319795';
  return '#718096';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF9F6',
  },
  syncErrorBanner: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginHorizontal: 20,
    marginBottom: 6,
    alignItems: 'center',
  },
  syncErrorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B91C1C',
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
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A2F',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 4,
  },
  headerAddBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A202C',
  },
  categoryStripWrapper: {
    marginBottom: 8,
  },
  categoryStripContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  catPill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  activeCatPill: {
    backgroundColor: '#1E3A2F',
    borderColor: '#1E3A2F',
  },
  catPillText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4A5568',
  },
  activeCatPillText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  colorRowWrapper: {
    marginBottom: 12,
  },
  colorRowContent: {
    paddingHorizontal: 20,
    gap: 6,
    alignItems: 'center',
  },
  colorPill: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#EDF2F7',
  },
  activeColorPill: {
    backgroundColor: '#1E3A2F',
  },
  colorPillText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#4A5568',
  },
  activeColorPillText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 5,
  },
  activeColorChip: {
    borderColor: '#1E3A2F',
    backgroundColor: '#F0FFF4',
  },
  colorDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  whiteDotBorder: {
    borderWidth: 1,
    borderColor: '#CBD5E0',
  },
  colorChipText: {
    fontSize: 11,
    color: '#4A5568',
  },
  activeColorChipText: {
    color: '#1E3A2F',
    fontWeight: '600',
  },
  gridContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  card: {
    width: '48.3%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardImageBox: {
    width: '100%',
    height: 156,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    padding: 2,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardWearBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(30, 58, 47, 0.88)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  cardWearBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  cardInfo: {
    padding: 10,
  },
  cardBrand: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A0AEC0',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  cardName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1A202C',
    marginBottom: 6,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  miniColorDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  cardColorText: {
    fontSize: 11,
    color: '#718096',
    flexShrink: 1,
  },
  cardPriceText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2D3748',
  },
});
