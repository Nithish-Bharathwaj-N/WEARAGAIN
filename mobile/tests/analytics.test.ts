import { describe, it, expect } from 'vitest';
import { computeWardrobeAnalytics, detectWardrobeGaps } from '../src/lib/analytics';
import { ClothingItem, WearLog } from '../src/types/database';

const mockItems: ClothingItem[] = [
  {
    id: 'item-1',
    user_id: 'u1',
    name: 'Cashmere Knit',
    category: 'tops',
    primary_color: 'black',
    secondary_colors: [],
    style: ['minimal'],
    season: ['all'],
    formality: 3,
    purchase_price: 150,
    favorite: false,
    archived: false,
    image_url: null,
    created_at: '2026-01-01',
  },
  {
    id: 'item-2',
    user_id: 'u1',
    name: 'Raw Denim Jeans',
    category: 'bottoms',
    primary_color: 'blue',
    secondary_colors: [],
    style: ['casual'],
    season: ['all'],
    formality: 2,
    purchase_price: 100,
    favorite: false,
    archived: false,
    image_url: null,
    created_at: '2026-01-01',
  },
  {
    id: 'item-3',
    user_id: 'u1',
    name: 'Silk Evening Dress',
    category: 'dresses',
    primary_color: 'burgundy',
    secondary_colors: [],
    style: ['formal'],
    season: ['all'],
    formality: 5,
    purchase_price: 200,
    favorite: false,
    archived: false,
    image_url: null,
    created_at: '2026-01-01',
  },
  {
    id: 'item-unpriced',
    user_id: 'u1',
    name: 'Vintage Gifted Scarf',
    category: 'accessories',
    primary_color: 'beige',
    secondary_colors: [],
    style: ['vintage'],
    season: ['all'],
    formality: 2,
    purchase_price: null, // Test handling of unpriced items
    favorite: false,
    archived: false,
    image_url: null,
    created_at: '2026-01-01',
  },
];

const mockLogs: WearLog[] = [
  {
    id: 'log-1',
    user_id: 'u1',
    clothing_item_id: 'item-1',
    worn_at: '2026-11-20',
  },
  {
    id: 'log-2',
    user_id: 'u1',
    clothing_item_id: 'item-1',
    worn_at: '2026-11-21',
  },
  {
    id: 'log-3',
    user_id: 'u1',
    clothing_item_id: 'item-2',
    worn_at: '2026-11-22',
  },
];

describe('Wardrobe Analytics & Gap Detection Engine', () => {
  it('correctly calculates wear counts from actual wear log entries', () => {
    const analytics = computeWardrobeAnalytics(mockItems, mockLogs, 2);

    expect(analytics.totalItems).toBe(4);
    const item1 = analytics.mostWornItems.find((i) => i.id === 'item-1');
    expect(item1?.wear_count).toBe(2);
  });

  it('correctly computes cost-per-wear based on price and wear count', () => {
    const analytics = computeWardrobeAnalytics(mockItems, mockLogs, 2);

    const item1 = analytics.mostWornItems.find((i) => i.id === 'item-1');
    // Price = 150, Worn = 2 => CPW = 75.00
    expect(item1?.cost_per_wear).toBe(75);
  });

  it('accurately identifies unworn pieces (closet blindness candidates)', () => {
    const analytics = computeWardrobeAnalytics(mockItems, mockLogs, 2);

    expect(analytics.neverWornCount).toBe(2); // item-3 and item-unpriced
    const neverWornIds = analytics.neverWornItems.map((i) => i.id);
    expect(neverWornIds).toContain('item-3');
    expect(neverWornIds).toContain('item-unpriced');
  });

  it('accurately calculates rotation percentage', () => {
    const analytics = computeWardrobeAnalytics(mockItems, mockLogs, 2);
    // 2 worn out of 4 total items = 50%
    expect(analytics.rotationPercentage).toBe(50);
  });

  it('handles items with missing purchase prices without NaN errors', () => {
    const analytics = computeWardrobeAnalytics(mockItems, mockLogs, 2);
    expect(Number.isNaN(analytics.averageCostPerWear)).toBe(false);
    expect(analytics.totalWardrobeValue).toBe(450); // 150 + 100 + 200
  });

  it('detects structural wardrobe gaps when key categories are missing', () => {
    // Only tops provided
    const topsOnly: ClothingItem[] = [mockItems[0]];
    const gaps = detectWardrobeGaps(topsOnly);

    expect(gaps.length).toBeGreaterThan(0);
    const missingBottoms = gaps.find((g) => g.category === 'bottoms');
    expect(missingBottoms).toBeDefined();
    expect(missingBottoms?.severity).toBe('high');
  });
});
