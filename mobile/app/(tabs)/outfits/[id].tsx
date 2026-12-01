import {wearReceipt} from '../../../src/lib/wear-receipt';
import { showActionError } from '../../../src/lib/action-error';
import { localDate } from '../../../src/lib/local-date';
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Trash2, Calendar } from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { colors, typography, shadows } from '../../../src/theme/colors';
import { Button } from '../../../src/components/ui/Button';
import { Badge } from '../../../src/components/ui/Badge';
import { getClothingImageSource } from '../../../src/lib/clothing-images';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

export default function OutfitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { outfits, items, deleteOutfit, logWear, planOutfit } = useWardrobeStore();

  const outfit = outfits.find((o) => o.id === id);

  if (!outfit) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.notFoundText}>Outfit ensemble not found.</Text>
        <Button title="Back to Outfits" onPress={() => router.back()} />
      </View>
    );
  }

  const outfitItems = items.filter((i) => outfit.item_ids.includes(i.id));

  const handleWear = async () => {
    try {
      const receipt = await logWear(outfit.item_ids, outfit.name, outfit.occasion || 'Everyday');
      wearReceipt(receipt,outfit.name);
    } catch (error) {
      showActionError(error);
    }
  };

  const handleScheduleForTomorrow = async () => {
    try {
      const tomorrow = localDate(new Date(Date.now() + 86400000));
      await planOutfit(tomorrow, outfit.name, outfit.item_ids, outfit.occasion || 'Everyday');
      Alert.alert('Scheduled', `Outfit scheduled on the calendar for tomorrow (${tomorrow})!`);
    } catch (error) {
      showActionError(error);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Look', `Remove "${outfit.name}" from your lookbook?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteOutfit(outfit.id);
            router.back();
          } catch (error) {
            showActionError(error);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>{outfit.name}</Text>
        {outfit.occasion ? (
          <Badge label={outfit.occasion} variant="beige" style={{ marginTop: 6 }} />
        ) : null}
      </View>

      {/* Grid of pieces in this outfit */}
      <View style={styles.grid}>
        {outfitItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            onPress={() => router.push(`/(tabs)/wardrobe/${item.id}`)}
            style={styles.itemCard}
          >
            <Image source={getClothingImageSource(item)} style={styles.itemImage} resizeMode="contain" />
            <View style={styles.itemMeta}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.itemCat}>{item.category}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Primary Actions */}
      <View style={styles.actions}>
        <Button
          title="Wear Ensemble Today"
          onPress={handleWear}
          variant="primary"
          size="lg"
          icon={<Check size={18} color={colors.white} />}
        />

        <Button
          title="Schedule on Calendar"
          onPress={handleScheduleForTomorrow}
          variant="secondary"
          size="md"
          icon={<Calendar size={18} color={colors.forestGreen} />}
        />

        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
          <Trash2 size={16} color={colors.error} />
          <Text style={styles.deleteText}>Delete from Lookbook</Text>
        </TouchableOpacity>
      </View>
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
  centerContainer: {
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
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  itemCard: {
    width: '48%',
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.sm,
  },
  itemImage: {
    width: '100%',
    height: 140,
  },
  placeholderBox: {
    width: '100%',
    height: 140,
    backgroundColor: colors.softBeige,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.forestGreen,
  },
  itemMeta: {
    padding: 10,
  },
  itemName: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },
  itemCat: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  actions: {
    gap: 12,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 8,
  },
  deleteText: {
    color: colors.error,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
});
