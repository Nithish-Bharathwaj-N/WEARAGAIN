import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useWardrobeStore, SAMPLE_WARDROBE } from '../src/store/wardrobeStore';
import { computeWardrobeAnalytics } from '../src/lib/analytics';
import { generateOutfitRecommendations } from '../src/lib/recommendation';

vi.mock('expo-image-manipulator', () => ({
  manipulateAsync: vi.fn(async (uri: string) => ({
    uri: uri.replace('.jpg', '_cutout.png'),
    base64: 'mock_base64_data',
    width: 1024,
    height: 1024,
  })),
  SaveFormat: {
    PNG: 'png',
    JPEG: 'jpeg',
  },
}));

import { removeGarmentBackground } from '../src/lib/background-remover';

describe('Real-World Functionality & Data Integrity Audit Suite', () => {
  beforeEach(() => {
    // Reset store state
    useWardrobeStore.setState({
      items: [...SAMPLE_WARDROBE],
      outfits: [],
      wearLogs: [],
      plans: [],
      wishlist: [],
      trips: [],
    });
  });

  it('verifies clothing addition, editing, and deletion in store', async () => {
    const store = useWardrobeStore.getState();

    // 1. Add new clothing piece
    const initialCount = store.items.length;
    await store.addItem({
      user_id: 'test-user',
      name: 'Olive Linen Overshirt',
      category: 'tops',
      subcategory: 'shirt',
      primary_color: 'olive',
      secondary_colors: ['beige'],
      pattern: 'plain',
      style: ['minimal', 'casual'],
      season: ['spring', 'summer'],
      formality: 3,
      purchase_price: 90,
      favorite: false,
      archived: false,
      image_url: 'file:///mock_olive_shirt.jpg',
    });

    const afterAddItems = useWardrobeStore.getState().items;
    expect(afterAddItems.length).toBe(initialCount + 1);
    const addedItem = afterAddItems[0];
    expect(addedItem.name).toBe('Olive Linen Overshirt');
    expect(addedItem.purchase_price).toBe(90);

    // 2. Edit clothing piece
    await store.updateItem(addedItem.id, {
      name: 'Tailored Olive Linen Overshirt',
      brand: 'Arket',
      purchase_price: 95,
    });

    const afterEditItem = useWardrobeStore.getState().items.find((i) => i.id === addedItem.id);
    expect(afterEditItem?.name).toBe('Tailored Olive Linen Overshirt');
    expect(afterEditItem?.brand).toBe('Arket');
    expect(afterEditItem?.purchase_price).toBe(95);

    // 3. Delete clothing piece
    await store.deleteItem(addedItem.id);
    const afterDeleteItems = useWardrobeStore.getState().items;
    expect(afterDeleteItems.find((i) => i.id === addedItem.id)).toBeUndefined();
  });

  it('verifies wear logging and immediate Cost-Per-Wear reduction', async () => {
    const store = useWardrobeStore.getState();
    const item = store.items[0]; // Sample item 1 with price 79
    const initialWearCount = item.wear_count || 0;
    const initialCpw = item.cost_per_wear || 0;

    // Log wear
    await store.logWear([item.id], 'Casual workday', 'Work');

    const updatedItems = useWardrobeStore.getState().items;
    const updatedItem = updatedItems.find((i) => i.id === item.id);

    expect(updatedItem?.wear_count).toBe(initialWearCount + 1);
    const expectedCpw = Number(((item.purchase_price || 0) / (initialWearCount + 1)).toFixed(2));
    expect(updatedItem?.cost_per_wear).toBe(expectedCpw);
    expect(updatedItem?.cost_per_wear).toBeLessThanOrEqual(initialCpw);

    // Wear log history is recorded
    const logs = useWardrobeStore.getState().wearLogs;
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].clothing_item_id).toBe(item.id);
  });

  it('verifies analytics recalculation from actual wear logs', () => {
    const store = useWardrobeStore.getState();
    const analytics = computeWardrobeAnalytics(store.items, store.wearLogs, store.outfits.length);

    expect(analytics.totalItems).toBe(store.items.length);
    expect(analytics.rotationPercentage).toBeGreaterThanOrEqual(0);
    expect(analytics.rotationPercentage).toBeLessThanOrEqual(100);
    expect(analytics.categoryBreakdown.length).toBeGreaterThan(0);
  });

  it('verifies outfit creation, lookbook saving, and calendar scheduling', async () => {
    const store = useWardrobeStore.getState();
    const top = store.items.find((i) => i.category === 'tops')!;
    const bottom = store.items.find((i) => i.category === 'bottoms')!;

    // 1. Create Outfit
    const outfit = await store.createOutfit('Effortless Monochrome', [top.id, bottom.id], 'Casual');
    const outfits = useWardrobeStore.getState().outfits;
    expect(outfits.length).toBe(1);
    expect(outfits[0].name).toBe('Effortless Monochrome');
    expect(outfits[0].item_ids).toEqual([top.id, bottom.id]);

    // 2. Schedule Outfit on Calendar
    await store.planOutfit('2026-11-23', outfit.name, outfit.item_ids, outfit.occasion || 'Casual');
    const plans = useWardrobeStore.getState().plans;
    expect(plans.length).toBe(1);
    expect(plans[0].planned_date).toBe('2026-11-23');
    expect(plans[0].outfit_name).toBe('Effortless Monochrome');
  });

  it('verifies 6-factor deterministic recommendation accuracy', () => {
    const store = useWardrobeStore.getState();
    const recommendations = generateOutfitRecommendations(store.items, {
      occasion: 'Casual',
      weather: {
        current_temperature: 24,
        apparent_temperature: 24,
        weather_code: 1,
        weather_description: 'Partly cloudy',
        is_rainy: false,
        is_cold: false,
        is_hot: false,
        temperature_unit: 'celsius',
        location_name: 'Bangalore',
        forecast: [],
      },
    });

    expect(recommendations.length).toBeGreaterThan(0);
    const topRec = recommendations[0];
    expect(topRec.score).toBeGreaterThan(0);
    expect(topRec.items.length).toBeGreaterThanOrEqual(2);
    expect(topRec.scoreBreakdown.color).toBeGreaterThan(0);
    expect(topRec.scoreBreakdown.weather).toBeGreaterThan(0);
  });

  it('handles garment background removal with resilient fallback', async () => {
    const rawUri = 'file:///mock_garment_photo.jpg';
    const result = await removeGarmentBackground(rawUri);

    expect(result).toBeDefined();
    expect(result.uri).toBeDefined();
    expect(typeof result.isCutout).toBe('boolean');
  }, 10000);
});
