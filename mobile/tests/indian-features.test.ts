import { describe, it, expect } from 'vitest';
import { getUpcomingFestival, INDIAN_FESTIVALS } from '../src/lib/festival-calendar';
import { calculateWearStreak, getStreakEmoji, getMilestone } from '../src/lib/gamification';
import {
  getHexForColor,
  extractWardrobePalette,
  computeStyleDNA,
  calculateSustainabilityScore,
  calculateCO2Saved,
} from '../src/lib/color-extractor';
import { isFashionCompatible } from '../src/lib/recommendation';
import { ClothingItem } from '../src/types/database';

describe('Indian Festival Calendar (#7)', () => {
  it('should define essential Indian festivals', () => {
    expect(INDIAN_FESTIVALS.length).toBeGreaterThanOrEqual(8);
    const names = INDIAN_FESTIVALS.map((f) => f.name);
    expect(names).toContain('Diwali');
    expect(names).toContain('Pongal');
    expect(names).toContain('Navratri');
    expect(names).toContain('Onam');
  });

  it('should find the next upcoming festival correctly', () => {
    const testDate = new Date(2026, 0, 10); // Jan 10, 2026 -> Pongal is Jan 14
    const upcoming = getUpcomingFestival(7, testDate);
    expect(upcoming).not.toBeNull();
    expect(upcoming?.name).toBe('Pongal');
  });
});

describe('Gamification & Streak System (#8)', () => {
  it('should calculate streak for consecutive logged days', () => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const yesterday = new Date(now.getTime() - 86400000).toISOString().split('T')[0];
    const twoDaysAgo = new Date(now.getTime() - 2 * 86400000).toISOString().split('T')[0];

    const logs = [
      { id: '1', user_id: 'u1', outfit_id: 'o1', worn_at: today, created_at: today },
      { id: '2', user_id: 'u1', outfit_id: 'o2', worn_at: yesterday, created_at: yesterday },
      { id: '3', user_id: 'u1', outfit_id: 'o3', worn_at: twoDaysAgo, created_at: twoDaysAgo },
    ];

    const streak = calculateWearStreak(logs as any);
    expect(streak.currentStreak).toBe(3);
    expect(streak.longestStreak).toBeGreaterThanOrEqual(3);
  });

  it('should assign appropriate emojis for streak levels', () => {
    expect(getStreakEmoji(0)).toBe('👗');
    expect(getStreakEmoji(3)).toBe('✨');
    expect(getStreakEmoji(7)).toBe('🔥');
    expect(getStreakEmoji(30)).toBe('🏆');
  });

  it('should trigger celebratory milestone messages', () => {
    expect(getMilestone(1)).toContain('First outfit logged');
    expect(getMilestone(10)).toContain('10 outfits logged');
    expect(getMilestone(4)).toBeNull();
  });
});

describe('Color Extractor & Style DNA (#12)', () => {
  it('should map standard Indian wardrobe colors to accurate hex codes', () => {
    expect(getHexForColor('white')).toBe('#FFFFFF');
    expect(getHexForColor('navy')).toBe('#1B2A6B');
    expect(getHexForColor('mustard')).toBe('#D97706');
    expect(getHexForColor('saffron')).toBe('#F97316');
    expect(getHexForColor('maroon')).toBe('#7F1D1D');
  });

  it('should extract sorted palette from clothing items', () => {
    const mockItems = [
      { primary_color: 'white' },
      { primary_color: 'navy' },
      { primary_color: 'white' },
      { primary_color: 'mustard' },
    ];
    const palette = extractWardrobePalette(mockItems);
    expect(palette[0].label).toBe('white');
    expect(palette[0].count).toBe(2);
  });

  it('should compute Style DNA percentages', () => {
    const mockStyles = [
      { style: ['ethnic', 'casual'] },
      { style: ['ethnic', 'festive'] },
      { style: ['casual'] },
    ];
    const dna = computeStyleDNA(mockStyles);
    expect(dna.length).toBeGreaterThan(0);
    const ethnic = dna.find((d) => d.style === 'ethnic');
    expect(ethnic).toBeDefined();
    expect(ethnic?.percentage).toBe(40);
  });

  it('should compute sustainability score and CO2 savings accurately', () => {
    const items: Partial<ClothingItem>[] = [
      { id: '1', wear_count: 5 },
      { id: '2', wear_count: 10 },
      { id: '3', wear_count: 0 },
    ];
    const score = calculateSustainabilityScore(items as any);
    const co2 = calculateCO2Saved(items as any);
    expect(score).toBeGreaterThan(0);
    expect(co2).toBeGreaterThan(0);
  });
});

describe('Indian Garment Compatibility (#2)', () => {
  it('should recognize Kurti and Palazzo / Leggings as compatible', () => {
    const kurti: Partial<ClothingItem> = {
      id: 'k1',
      name: 'Cotton Floral Kurti',
      category: 'tops',
      subcategory: 'kurti',
      formality: 2,
      style: ['ethnic', 'casual'],
      primary_color: 'yellow',
      secondary_colors: [],
      season: ['summer', 'all-season'],
    };

    const palazzo: Partial<ClothingItem> = {
      id: 'p1',
      name: 'White Cotton Palazzo',
      category: 'bottoms',
      subcategory: 'palazzo',
      formality: 2,
      style: ['ethnic', 'casual'],
      primary_color: 'white',
      secondary_colors: [],
      season: ['all-season'],
    };

    expect(isFashionCompatible([kurti as ClothingItem, palazzo as ClothingItem])).toBe(true);
  });

  it('should recognize Kurta and Pyjama / Churidar as compatible', () => {
    const kurta: Partial<ClothingItem> = {
      id: 'k2',
      name: 'Chikankari Kurta',
      category: 'tops',
      subcategory: 'kurta',
      formality: 3,
      style: ['ethnic'],
      primary_color: 'blue',
      secondary_colors: [],
      season: ['all-season'],
    };

    const pyjama: Partial<ClothingItem> = {
      id: 'py1',
      name: 'Churidar Pyjama',
      category: 'bottoms',
      subcategory: 'pyjama',
      formality: 3,
      style: ['ethnic'],
      primary_color: 'white',
      secondary_colors: [],
      season: ['all-season'],
    };

    expect(isFashionCompatible([kurta as ClothingItem, pyjama as ClothingItem])).toBe(true);
  });
});
