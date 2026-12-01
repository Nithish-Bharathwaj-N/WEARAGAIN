import { describe, it, expect } from 'vitest';
import {
  calculateColorScore,
  calculateOccasionScore,
  calculateWeatherScore,
  generateOutfitRecommendations,
} from '../src/lib/recommendation';
import { ClothingItem } from '../src/types/database';

const mockWardrobe: ClothingItem[] = [
  {
    id: 'top-1',
    user_id: 'u1',
    name: 'White Linen Shirt',
    category: 'tops',
    primary_color: 'white',
    secondary_colors: [],
    style: ['minimal', 'casual'],
    season: ['all'],
    formality: 3,
    favorite: false,
    archived: false,
    image_url: null,
    created_at: '2026-01-01',
    wear_count: 5,
  },
  {
    id: 'bottom-1',
    user_id: 'u1',
    name: 'Dark Navy Chinos',
    category: 'bottoms',
    primary_color: 'navy',
    secondary_colors: [],
    style: ['minimal', 'smart casual'],
    season: ['all'],
    formality: 3,
    favorite: false,
    archived: false,
    image_url: null,
    created_at: '2026-01-01',
    wear_count: 8,
  },
  {
    id: 'shoes-1',
    user_id: 'u1',
    name: 'White Leather Sneakers',
    category: 'shoes',
    primary_color: 'white',
    secondary_colors: [],
    style: ['minimal', 'casual'],
    season: ['all'],
    formality: 2,
    favorite: false,
    archived: false,
    image_url: null,
    created_at: '2026-01-01',
    wear_count: 12,
  },
  {
    id: 'archived-top',
    user_id: 'u1',
    name: 'Old Stained Tee',
    category: 'tops',
    primary_color: 'grey',
    secondary_colors: [],
    style: ['casual'],
    season: ['all'],
    formality: 1,
    favorite: false,
    archived: true, // Should be excluded!
    image_url: null,
    created_at: '2025-01-01',
    wear_count: 30,
  },
];

describe('Recommendation Engine — Deterministic Scoring', () => {
  it('awards high color score for monochromatic or neutral harmony', () => {
    const items = [mockWardrobe[0], mockWardrobe[1], mockWardrobe[2]];
    const score = calculateColorScore(items);
    expect(score).toBeGreaterThanOrEqual(0.85);
  });

  it('matches formality to target occasion correctly', () => {
    const items = [mockWardrobe[0], mockWardrobe[1]];
    const smartCasualScore = calculateOccasionScore(items, 'Dinner & Smart Casual');
    expect(smartCasualScore).toBeGreaterThanOrEqual(0.8);
  });

  it('generates recommendations using only active wardrobe items', () => {
    const recs = generateOutfitRecommendations(mockWardrobe, { occasion: 'Casual' });

    expect(recs.length).toBeGreaterThan(0);
    const topRec = recs[0];
    expect(topRec.items.length).toBe(3); // top + bottom + shoes

    // Verify archived item was never used
    const allUsedItemIds = recs.flatMap((r) => r.items.map((i) => i.id));
    expect(allUsedItemIds).not.toContain('archived-top');
  });

  it('never invents clothing items not present in input wardrobe', () => {
    const recs = generateOutfitRecommendations(mockWardrobe);
    const validIds = new Set(mockWardrobe.map((i) => i.id));

    for (const rec of recs) {
      for (const item of rec.items) {
        expect(validIds.has(item.id)).toBe(true);
      }
    }
  });

  it('adjusts scores based on weather constraints', () => {
    const coldWeather = {
      current_temperature: 5,
      apparent_temperature: 3,
      weather_code: 3,
      weather_description: 'Overcast & Cold',
      is_rainy: false,
      is_cold: true,
      is_hot: false,
      temperature_unit: 'celsius' as const,
      location_name: 'London',
      forecast: [],
    };

    const items = [mockWardrobe[0], mockWardrobe[1], mockWardrobe[2]];
    const scoreWithoutCoat = calculateWeatherScore(items, coldWeather);

    // Without outerwear in cold weather, score is reduced
    expect(scoreWithoutCoat).toBeLessThan(0.8);
  });

  it('normalizes color aliases and scores earth-tone pairs (terracotta + olive) accurately', () => {
    const terracottaTop: ClothingItem = {
      ...mockWardrobe[0],
      id: 'top-terra',
      name: 'Terracotta Oxford Shirt',
      primary_color: 'terracotta',
    };
    const oliveBottom: ClothingItem = {
      ...mockWardrobe[1],
      id: 'bot-olive',
      name: 'Olive Trousers',
      primary_color: 'olive',
    };
    const skyBlueTop: ClothingItem = {
      ...mockWardrobe[0],
      id: 'top-sky',
      name: 'Sky Blue Shirt',
      primary_color: 'sky blue',
    };

    expect(calculateColorScore([terracottaTop, oliveBottom])).toBeGreaterThanOrEqual(0.85);
    expect(calculateColorScore([skyBlueTop, mockWardrobe[1]])).toBeGreaterThanOrEqual(0.85);
  });

  it('returns all matching outfits when returnAll is true and handles wardrobes without shoes', () => {
    const topsAndBottoms: ClothingItem[] = [
      mockWardrobe[0],
      { ...mockWardrobe[0], id: 'top-2', name: 'Black Shirt', primary_color: 'black' },
      mockWardrobe[1],
      { ...mockWardrobe[1], id: 'bottom-2', name: 'Beige Chinos', primary_color: 'beige' },
    ];

    const recs = generateOutfitRecommendations(topsAndBottoms, {
      occasion: 'Smart Casual',
      returnAll: true,
    });

    // 2 tops x 2 bottoms = 4 matching 2-piece outfits
    expect(recs.length).toBe(4);
    expect(recs.every((r) => r.items.length === 2)).toBe(true);
  });
});
