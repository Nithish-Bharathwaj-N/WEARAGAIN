import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Lock, Unlock, X, Plus } from 'lucide-react-native';
import { ClothingItem, Category } from '../../types/database';
import { colors, typography, shadows } from '../../theme/colors';
import { getClothingImageSource } from '../../lib/clothing-images';

interface CanvasSlotProps {
  label: string;
  category: Category;
  item?: ClothingItem;
  isLocked: boolean;
  onPressSlot: () => void;
  onToggleLock: () => void;
  onRemove: () => void;
}

const CanvasSlot: React.FC<CanvasSlotProps> = ({
  label,
  item,
  isLocked,
  onPressSlot,
  onToggleLock,
  onRemove,
}) => {
  return (
    <View style={styles.slotContainer}>
      <View style={styles.slotHeader}>
        <Text style={styles.slotLabel}>{label.toUpperCase()}</Text>
        {item ? (
          <View style={styles.slotActions}>
            <TouchableOpacity onPress={onToggleLock} style={styles.iconBtn}>
              {isLocked ? (
                <Lock size={14} color={colors.forestGreen} />
              ) : (
                <Unlock size={14} color={colors.textMuted} />
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={onRemove} style={styles.iconBtn}>
              <X size={14} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPressSlot}
        style={[styles.slotBody, item && styles.slotFilled]}
      >
        {item ? (
          <View style={styles.itemWrapper}>
            <Image source={getClothingImageSource(item)} style={styles.itemImage} resizeMode="contain" />
            <View style={styles.itemInfoOverlay}>
              <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.itemColor}>{item.primary_color}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.emptySlot}>
            <Plus size={20} color={colors.textMuted} />
            <Text style={styles.emptySlotText}>Select {label}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

interface StudioCanvasProps {
  selectedItems: Record<string, ClothingItem | undefined>;
  lockedSlots: Record<string, boolean>;
  onSelectSlot: (category: Category) => void;
  onToggleLock: (category: string) => void;
  onRemoveItem: (category: string) => void;
}

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  selectedItems,
  lockedSlots,
  onSelectSlot,
  onToggleLock,
  onRemoveItem,
}) => {
  return (
    <View style={styles.canvasContainer}>
      <View style={styles.row}>
        <CanvasSlot
          label="Top"
          category="tops"
          item={selectedItems.tops}
          isLocked={!!lockedSlots.tops}
          onPressSlot={() => onSelectSlot('tops')}
          onToggleLock={() => onToggleLock('tops')}
          onRemove={() => onRemoveItem('tops')}
        />
        <CanvasSlot
          label="Outerwear"
          category="outerwear"
          item={selectedItems.outerwear}
          isLocked={!!lockedSlots.outerwear}
          onPressSlot={() => onSelectSlot('outerwear')}
          onToggleLock={() => onToggleLock('outerwear')}
          onRemove={() => onRemoveItem('outerwear')}
        />
      </View>

      <View style={styles.row}>
        <CanvasSlot
          label="Bottom"
          category="bottoms"
          item={selectedItems.bottoms}
          isLocked={!!lockedSlots.bottoms}
          onPressSlot={() => onSelectSlot('bottoms')}
          onToggleLock={() => onToggleLock('bottoms')}
          onRemove={() => onRemoveItem('bottoms')}
        />
        <CanvasSlot
          label="Shoes"
          category="shoes"
          item={selectedItems.shoes}
          isLocked={!!lockedSlots.shoes}
          onPressSlot={() => onSelectSlot('shoes')}
          onToggleLock={() => onToggleLock('shoes')}
          onRemove={() => onRemoveItem('shoes')}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  canvasContainer: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.md,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  slotContainer: {
    flex: 1,
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  slotLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  slotActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    padding: 2,
  },
  slotBody: {
    height: 140,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.cardSecondary,
    overflow: 'hidden',
  },
  slotFilled: {
    borderStyle: 'solid',
    borderColor: colors.forestGreen,
  },
  emptySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  emptySlotText: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    fontWeight: typography.weights.medium,
  },
  itemWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  itemImage: {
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
  itemInitial: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.bold,
    color: colors.forestGreen,
  },
  itemInfoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(23, 25, 24, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  itemName: {
    color: colors.white,
    fontSize: 11,
    fontWeight: typography.weights.semibold,
  },
  itemColor: {
    color: colors.taupeLight,
    fontSize: 9,
    textTransform: 'capitalize',
  },
});
