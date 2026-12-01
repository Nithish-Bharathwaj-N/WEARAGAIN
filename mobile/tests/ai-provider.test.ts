import { describe, it, expect, vi } from 'vitest';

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

import {
  GarmentRecognitionSchema,
  recognizeClothingImage,
  queryAIStylist,
} from '../src/lib/ai-provider';
import { ClothingItem } from '../src/types/database';

describe('AI Provider Layer & Deterministic Heuristics', () => {
  it('validates structured garment recognition schema correctly', () => {
    const validPayload = {
      category: 'tops',
      subcategory: 'tshirt',
      primaryColor: 'white',
      secondaryColors: ['grey'],
      pattern: 'plain',
      style: ['casual', 'minimal'],
      season: ['summer'],
      formality: 2,
      description: 'Clean white basic tee',
      confidence: 0.94,
    };

    const parsed = GarmentRecognitionSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid category in recognition schema', () => {
    const invalidPayload = {
      category: 'spaceship',
      primaryColor: 'white',
    };

    const parsed = GarmentRecognitionSchema.safeParse(invalidPayload);
    expect(parsed.success).toBe(false);
  });

  it('produces reliable deterministic fallback attributes from filename cues', async () => {
    const result = await recognizeClothingImage('file:///test.jpg', {
      originalFileName: 'blue_denim_jeans.jpg',
    });

    expect(result.category).toBe('bottoms');
    expect(result.primaryColor).toBe('blue');
    expect(result.confidence).toBe(0);
    expect(result.style).toEqual([]);
  });

  it('provides grounded conversational stylist responses using real wardrobe items', async () => {
    const mockWardrobe: ClothingItem[] = [
      {
        id: 'top-1',
        user_id: 'u1',
        name: 'Oversized Ivory Shirt',
        category: 'tops',
        primary_color: 'white',
        secondary_colors: [],
        style: ['minimal'],
        season: ['all'],
        formality: 3,
        favorite: false,
        archived: false,
        image_url: null,
        created_at: '2026-01-01',
      },
      {
        id: 'bottom-1',
        user_id: 'u1',
        name: 'Wide Leg Chinos',
        category: 'bottoms',
        primary_color: 'navy',
        secondary_colors: [],
        style: ['minimal'],
        season: ['all'],
        formality: 3,
        favorite: false,
        archived: false,
        image_url: null,
        created_at: '2026-01-01',
      },
    ];

    const response = await queryAIStylist('What should I wear today?', {
      wardrobe: mockWardrobe,
      weather: {
        current_temperature: 18,
        apparent_temperature: 18,
        weather_code: 1,
        weather_description: 'Clear',
        is_rainy: false,
        is_cold: false,
        is_hot: false,
        temperature_unit: 'celsius',
        location_name: 'London',
        forecast: [],
      },
    });

    expect(response.reply).toBeDefined();
    expect(response.reply.length).toBeGreaterThan(20);
    expect(response.suggestedOutfitItemIds).toContain('top-1');
  });
});
