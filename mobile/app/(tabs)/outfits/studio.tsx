import { showActionError } from '../../../src/lib/action-error';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  FlatList,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Shuffle, Save, X, Share2 } from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { Category, ClothingItem } from '../../../src/types/database';
import { colors, typography } from '../../../src/theme/colors';
import { StudioCanvas } from '../../../src/components/outfits/StudioCanvas';
import { ClothingCard } from '../../../src/components/wardrobe/ClothingCard';
import { Button } from '../../../src/components/ui/Button';
import { Input } from '../../../src/components/ui/Input';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

export default function OutfitStudioScreen() {
  const router = useRouter();
  const { items, createOutfit } = useWardrobeStore();

  const [selectedItems, setSelectedItems] = useState<Record<string, ClothingItem | undefined>>({});
  const [lockedSlots, setLockedSlots] = useState<Record<string, boolean>>({});

  // Modal for picking pieces
  const [pickerModalVisible, setPickerModalVisible] = useState(false);
  const [activePickingCategory, setActivePickingCategory] = useState<Category>('tops');

  // Save Modal
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [outfitName, setOutfitName] = useState('');
  const [outfitOccasion, setOutfitOccasion] = useState('Casual');

  // Open item picker for category
  const handleOpenSlot = (cat: Category) => {
    setActivePickingCategory(cat);
    setPickerModalVisible(true);
  };

  const handleSelectItem = (item: ClothingItem) => {
    setSelectedItems((prev) => ({
      ...prev,
      [activePickingCategory]: item,
    }));
    setPickerModalVisible(false);
  };

  const handleToggleLock = (slot: string) => {
    setLockedSlots((prev) => ({
      ...prev,
      [slot]: !prev[slot],
    }));
  };

  const handleRemoveItem = (slot: string) => {
    setSelectedItems((prev) => ({
      ...prev,
      [slot]: undefined,
    }));
  };

  // Randomize unlocked pieces from wardrobe
  const handleRandomize = () => {
    const activeItems = items.filter((i) => !i.archived);
    const slots: Category[] = ['tops', 'bottoms', 'shoes', 'outerwear'];
    const updated = { ...selectedItems };

    slots.forEach((cat) => {
      if (!lockedSlots[cat]) {
        const catItems = activeItems.filter((i) => i.category === cat);
        if (catItems.length > 0) {
          const randomIndex = Math.floor(Math.random() * catItems.length);
          updated[cat] = catItems[randomIndex];
        }
      }
    });

    setSelectedItems(updated);
  };

  // Pre-populate flat-lay canvas on screen open so it's not an empty canvas
  React.useEffect(() => {
    if (Object.keys(selectedItems).length === 0 && items.length > 0) {
      handleRandomize();
    }
  }, [items]);

  const handleSaveOutfit = async () => {
    try {
      const itemIds = Object.values(selectedItems)
        .filter((i): i is ClothingItem => Boolean(i))
        .map((i) => i.id);

      if (itemIds.length < 2) {
        Alert.alert('Incomplete Outfit', 'Select at least 2 pieces to save an ensemble.');
        return;
      }

      if (!outfitName.trim()) {
        Alert.alert('Name Required', 'Please provide a name for this outfit.');
        return;
      }

      await createOutfit(outfitName.trim(), itemIds, outfitOccasion);
      setSaveModalVisible(false);
      Alert.alert('Success', 'Outfit saved to your personal lookbook!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      showActionError(error);
    }
  };

  const handleShareLook = async () => {
    const chosen = Object.values(selectedItems).filter((i): i is ClothingItem => Boolean(i));
    if (chosen.length < 2) {
      Alert.alert('Incomplete Outfit', 'Select at least 2 pieces before sharing your look.');
      return;
    }
    const itemsText = chosen.map((i) => `• ${i.name} (${i.primary_color})`).join('\n');
    const message = `✨ My Flat-Lay Outfit from WearAgain:\n\n${itemsText}\n\nStyled consciously from 100% owned wardrobe pieces 🌿 #WearAgain #FlatLay #CollegeStyle #OOTD`;
    try {
      await Share.share({ message, title: 'My WearAgain Outfit' });
    } catch (error) {
      console.warn('Share error:', error);
    }
  };

  const candidateItems = items.filter(
    (i) => !i.archived && i.category === activePickingCategory
  );

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Curate Ensemble</Text>
        <Text style={styles.subheading}>
          Lock foundational staples with the padlock, then shuffle or replace layers.
        </Text>

        {/* The Studio Canvas */}
        <StudioCanvas
          selectedItems={selectedItems}
          lockedSlots={lockedSlots}
          onSelectSlot={handleOpenSlot}
          onToggleLock={handleToggleLock}
          onRemoveItem={handleRemoveItem}
        />

        {/* Action Controls */}
        <View style={styles.actionsRow}>
          <Button
            title="Shuffle"
            onPress={handleRandomize}
            variant="secondary"
            size="md"
            icon={<Shuffle size={15} color={colors.forestGreen} />}
            style={{ flex: 1 }}
          />

          <Button
            title="Share"
            onPress={handleShareLook}
            variant="secondary"
            size="md"
            icon={<Share2 size={15} color={colors.forestGreen} />}
            style={{ flex: 1 }}
          />

          <Button
            title="Save"
            onPress={() => {
              const count = Object.values(selectedItems).filter(Boolean).length;
              if (count < 2) {
                Alert.alert('Select Pieces', 'Select at least a top and bottom first.');
                return;
              }
              setSaveModalVisible(true);
            }}
            variant="primary"
            size="md"
            icon={<Save size={15} color={colors.white} />}
            style={{ flex: 1 }}
          />
        </View>
      </ScrollView>

      {/* Piece Selection Modal */}
      <Modal visible={pickerModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose {activePickingCategory}</Text>
              <TouchableOpacity onPress={() => setPickerModalVisible(false)}>
                <X size={20} color={colors.charcoal} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={candidateItems}
              keyExtractor={(item) => item.id}
              numColumns={2}
              columnWrapperStyle={{ gap: 12 }}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <ClothingCard
                  item={item}
                  onPress={() => handleSelectItem(item)}
                />
              )}
              ListEmptyComponent={
                <View style={{ padding: 24, alignItems: 'center' }}>
                  <Text style={{ color: colors.textSecondary }}>
                    No {activePickingCategory} available in your wardrobe.
                  </Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Save Outfit Modal */}
      <Modal visible={saveModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: 320 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Save Outfit</Text>
              <TouchableOpacity onPress={() => setSaveModalVisible(false)}>
                <X size={20} color={colors.charcoal} />
              </TouchableOpacity>
            </View>

            <View style={{ padding: 16 }}>
              <Input
                label="Outfit Name"
                placeholder="e.g. Rainy Day Layered Look"
                value={outfitName}
                onChangeText={setOutfitName}
              />
              <Input
                label="Occasion"
                placeholder="e.g. Casual, Dinner, College"
                value={outfitOccasion}
                onChangeText={setOutfitOccasion}
              />
              <Button title="Save to Lookbook" onPress={handleSaveOutfit} size="lg" />
            </View>
          </View>
        </View>
      </Modal>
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
  heading: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
    marginBottom: 4,
  },
  subheading: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: 20,
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.warmIvory,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.charcoal,
    textTransform: 'capitalize',
  },
});
