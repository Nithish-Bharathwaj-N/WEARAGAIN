import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Heart } from 'lucide-react-native';
import { ClothingItem } from '../../types/database';
import { colors, typography, shadows } from '../../theme/colors';
import { Badge } from '../ui/Badge';

import { getClothingImageSource } from '../../lib/clothing-images';

interface ClothingCardProps {
  item: ClothingItem;
  onPress: () => void;
  onFavoriteToggle?: () => void;
  compact?: boolean;
}

export const ClothingCard: React.FC<ClothingCardProps> = ({
  item,
  onPress,
  onFavoriteToggle,
  compact = false,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[styles.container, compact && styles.compactContainer]}
    >
      <View style={styles.imageWrapper}>
        <Image source={getClothingImageSource(item)} style={styles.image} resizeMode="contain" />

        {onFavoriteToggle ? (
          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={(e) => {
              e.stopPropagation();
              onFavoriteToggle();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Heart
              size={18}
              color={item.favorite ? colors.error : colors.mutedGrey}
              fill={item.favorite ? colors.error : 'transparent'}
            />
          </TouchableOpacity>
        ) : null}

        {item.wear_count !== undefined && item.wear_count > 0 ? (
          <View style={styles.wearBadge}>
            <Text style={styles.wearText}>{item.wear_count}x</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.details}>
        {item.brand ? <Text style={styles.brand}>{item.brand.toUpperCase()}</Text> : null}
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>

        <View style={styles.footerRow}>
          <Badge label={item.category} variant="beige" style={styles.catBadge} />
          {item.cost_per_wear !== undefined && item.cost_per_wear !== null && item.cost_per_wear > 0 ? (
            <Text style={styles.costPerWear}>
              ${item.cost_per_wear.toFixed(0)}/w
            </Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 16,
    flex: 1,
  },
  compactContainer: {
    maxWidth: 160,
    marginRight: 12,
  },
  imageWrapper: {
    width: '100%',
    height: 180,
    backgroundColor: colors.lightGrey,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.softBeige,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: typography.sizes['3xl'],
    color: colors.forestGreen,
    fontWeight: typography.weights.bold,
  },
  favoriteButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 20,
    padding: 6,
  },
  wearBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(23, 25, 24, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  wearText: {
    color: colors.white,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  details: {
    padding: 12,
  },
  brand: {
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.textMuted,
    fontWeight: typography.weights.bold,
    marginBottom: 2,
  },
  name: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  costPerWear: {
    fontSize: typography.sizes.xs,
    color: colors.forestGreen,
    fontWeight: typography.weights.medium,
  },
});
