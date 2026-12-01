import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Check, Sparkles } from 'lucide-react-native';
import { Outfit, ClothingItem } from '../../types/database';
import { colors, typography, shadows } from '../../theme/colors';
import { Badge } from '../ui/Badge';
import { getClothingImageSource } from '../../lib/clothing-images';

interface OutfitCardProps {
  outfit: Outfit;
  items: ClothingItem[];
  onPress: () => void;
  onWear?: () => void;
  matchScore?: number;
  rationale?: string;
}

export const OutfitCard: React.FC<OutfitCardProps> = ({
  outfit,
  items,
  onPress,
  onWear,
  matchScore,
  rationale,
}) => {
  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleCol}>
          <Text style={styles.name}>{outfit.name}</Text>
          {outfit.occasion ? <Text style={styles.occasion}>{outfit.occasion}</Text> : null}
        </View>
        {matchScore !== undefined ? (
          <View style={styles.scorePill}>
            <Sparkles size={12} color={colors.forestGreen} />
            <Text style={styles.scoreText}>{matchScore}% match</Text>
          </View>
        ) : null}
      </View>

      {/* Outfit Grid Collage */}
      <View style={styles.collage}>
        {items.slice(0, 4).map((item, idx) => (
          <View key={item.id || idx} style={styles.collageSlot}>
            <Image source={getClothingImageSource(item)} style={styles.itemImage} resizeMode="contain" />
          </View>
        ))}
      </View>

      {rationale ? <Text style={styles.rationale}>{rationale}</Text> : null}

      <View style={styles.footer}>
        <Text style={styles.itemCount}>{items.length} items</Text>
        {onWear ? (
          <TouchableOpacity
            style={styles.wearButton}
            onPress={(e) => {
              e.stopPropagation();
              onWear();
            }}
          >
            <Check size={14} color={colors.forestGreen} />
            <Text style={styles.wearBtnText}>Wear today</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleCol: {
    flex: 1,
    marginRight: 8,
  },
  name: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
  },
  occasion: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  scorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.softBeige,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  scoreText: {
    fontSize: typography.sizes.xs,
    color: colors.forestGreen,
    fontWeight: typography.weights.bold,
  },
  collage: {
    flexDirection: 'row',
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.lightGrey,
    gap: 2,
    marginBottom: 12,
  },
  collageSlot: {
    flex: 1,
    height: '100%',
    backgroundColor: colors.cardSecondary,
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  placeholderSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.softBeige,
  },
  slotText: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.forestGreen,
    textTransform: 'uppercase',
  },
  rationale: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: 12,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  itemCount: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
  wearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.softBeige,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  wearBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.forestGreen,
  },
});
