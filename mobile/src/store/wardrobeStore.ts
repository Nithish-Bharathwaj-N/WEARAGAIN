import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { supabase, safeStorage } from '../lib/supabase';
import {
  ClothingItem,
  Outfit,
  WearLog,
  OutfitPlan,
  ShoppingWishlistItem,
  Trip,
  PackingItem,
  OutfitRating,
} from '../types/database';
import { localDate } from '../lib/local-date';
import { useAuthStore } from './authStore';

// ── 13 AUTHENTIC USER-UPLOADED STUDENT CAPSULE GARMENTS ────────────────────
export const SAMPLE_WARDROBE: ClothingItem[] = [
  {
    id: 'item-1',
    user_id: 'guest',
    name: 'Terracotta Oxford Shirt',
    category: 'tops',
    subcategory: 'shirt',
    primary_color: 'brown',
    secondary_colors: ['terracotta'],
    pattern: 'plain',
    style: ['smart casual', 'college', 'formal'],
    season: ['all'],
    formality: 3,
    brand: 'Beyours',
    size: 'L',
    material: '100% Oxford Cotton',
    purchase_price: 1699,
    purchase_date: '2026-01-15',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    wear_count: 11,
    cost_per_wear: 154.45,
  },
  {
    id: 'item-2',
    user_id: 'guest',
    name: 'Sky Blue Classic Shirt',
    category: 'tops',
    subcategory: 'shirt',
    primary_color: 'light blue',
    secondary_colors: ['white'],
    pattern: 'plain',
    style: ['formal', 'smart casual', 'college'],
    season: ['spring', 'summer'],
    formality: 3,
    brand: 'Beyours',
    size: 'M',
    material: 'Linen Cotton Blend',
    purchase_price: 1599,
    purchase_date: '2026-02-10',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    wear_count: 14,
    cost_per_wear: 114.21,
  },
  {
    id: 'item-3',
    user_id: 'guest',
    name: 'Solid Black Dress Shirt',
    category: 'tops',
    subcategory: 'shirt',
    primary_color: 'black',
    secondary_colors: ['grey'],
    pattern: 'plain',
    style: ['formal', 'evening', 'smart casual'],
    season: ['all'],
    formality: 4,
    brand: 'Zone Hook',
    size: 'L',
    material: 'Poplin Cotton',
    purchase_price: 1499,
    purchase_date: '2026-01-20',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 80 * 86400000).toISOString(),
    wear_count: 9,
    cost_per_wear: 166.55,
  },
  {
    id: 'item-4',
    user_id: 'guest',
    name: 'Grey Plaid Overshirt',
    category: 'tops',
    subcategory: 'shirt',
    primary_color: 'grey',
    secondary_colors: ['white'],
    pattern: 'plaid',
    style: ['casual', 'streetwear', 'college'],
    season: ['fall', 'winter', 'all'],
    formality: 1,
    brand: 'Campus',
    size: 'L',
    material: 'Brushed Cotton Flannel',
    purchase_price: 1299,
    purchase_date: '2026-02-01',
    favorite: false,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 70 * 86400000).toISOString(),
    wear_count: 8,
    cost_per_wear: 162.38,
  },
  {
    id: 'item-5',
    user_id: 'guest',
    name: 'Crisp White Dress Shirt',
    category: 'tops',
    subcategory: 'shirt',
    primary_color: 'white',
    secondary_colors: ['off-white'],
    pattern: 'plain',
    style: ['formal', 'interview', 'college'],
    season: ['all'],
    formality: 4,
    brand: 'Louis Philippe',
    size: '40',
    material: 'Giza Cotton',
    purchase_price: 1899,
    purchase_date: '2025-11-20',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 100 * 86400000).toISOString(),
    wear_count: 15,
    cost_per_wear: 126.6,
  },
  {
    id: 'item-6',
    user_id: 'guest',
    name: 'Classic Blue Denim Jeans',
    category: 'bottoms',
    subcategory: 'jeans',
    primary_color: 'blue',
    secondary_colors: ['indigo'],
    pattern: 'denim',
    style: ['casual', 'college', 'everyday'],
    season: ['all'],
    formality: 2,
    brand: "Levi's",
    size: '32',
    material: '100% Cotton Denim',
    purchase_price: 2499,
    purchase_date: '2025-12-05',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 110 * 86400000).toISOString(),
    wear_count: 22,
    cost_per_wear: 113.59,
  },
  {
    id: 'item-7',
    user_id: 'guest',
    name: 'Tailored Black Trousers',
    category: 'bottoms',
    subcategory: 'trousers',
    primary_color: 'black',
    secondary_colors: ['charcoal'],
    pattern: 'plain',
    style: ['formal', 'placement', 'interview'],
    season: ['all'],
    formality: 4,
    brand: 'Van Heusen',
    size: '32',
    material: 'Poly-Viscose Wool Blend',
    purchase_price: 1999,
    purchase_date: '2026-01-08',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 85 * 86400000).toISOString(),
    wear_count: 10,
    cost_per_wear: 199.9,
  },
  {
    id: 'item-8',
    user_id: 'guest',
    name: 'Beige Chino Trousers',
    category: 'bottoms',
    subcategory: 'chinos',
    primary_color: 'beige',
    secondary_colors: ['cream', 'khaki'],
    pattern: 'plain',
    style: ['smart casual', 'college', 'semi-formal'],
    season: ['all'],
    formality: 3,
    brand: 'Marks & Spencer',
    size: '32',
    material: 'Stretch Cotton Twill',
    purchase_price: 2199,
    purchase_date: '2026-01-28',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 75 * 86400000).toISOString(),
    wear_count: 12,
    cost_per_wear: 183.25,
  },
  {
    id: 'item-9',
    user_id: 'guest',
    name: 'Olive Relaxed Trousers',
    category: 'bottoms',
    subcategory: 'pants',
    primary_color: 'olive',
    secondary_colors: ['green'],
    pattern: 'plain',
    style: ['casual', 'streetwear', 'travel'],
    season: ['all'],
    formality: 2,
    brand: 'Uniqlo',
    size: 'M',
    material: 'Cotton Blend',
    purchase_price: 1990,
    purchase_date: '2026-02-12',
    favorite: false,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 55 * 86400000).toISOString(),
    wear_count: 7,
    cost_per_wear: 284.28,
  },
  {
    id: 'item-10',
    user_id: 'guest',
    name: 'Asian White Street Sneakers',
    category: 'shoes',
    subcategory: 'sneakers',
    primary_color: 'white',
    secondary_colors: ['grey'],
    pattern: 'plain',
    style: ['casual', 'streetwear', 'college'],
    season: ['all'],
    formality: 1,
    brand: 'Asian',
    size: '8',
    material: 'Synthetic Leather',
    purchase_price: 1299,
    purchase_date: '2026-01-14',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 95 * 86400000).toISOString(),
    wear_count: 24,
    cost_per_wear: 54.12,
  },
  {
    id: 'item-11',
    user_id: 'guest',
    name: 'Black & White Sport Runners',
    category: 'shoes',
    subcategory: 'sneakers',
    primary_color: 'black',
    secondary_colors: ['white'],
    pattern: 'colorblock',
    style: ['athletic', 'casual', 'college'],
    season: ['all'],
    formality: 1,
    brand: 'Puma',
    size: '8',
    material: 'Breathable Mesh & EVA',
    purchase_price: 2299,
    purchase_date: '2026-02-05',
    favorite: false,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 65 * 86400000).toISOString(),
    wear_count: 13,
    cost_per_wear: 176.85,
  },
  {
    id: 'item-12',
    user_id: 'guest',
    name: 'Louis Philippe Black Brogues',
    category: 'shoes',
    subcategory: 'formal shoes',
    primary_color: 'black',
    secondary_colors: ['dark charcoal'],
    pattern: 'brogue',
    style: ['formal', 'placement', 'business'],
    season: ['all'],
    formality: 5,
    brand: 'Louis Philippe',
    size: '8',
    material: 'Full Grain Genuine Leather',
    purchase_price: 3499,
    purchase_date: '2025-10-15',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 130 * 86400000).toISOString(),
    wear_count: 11,
    cost_per_wear: 318.09,
  },
  {
    id: 'item-13',
    user_id: 'guest',
    name: 'Bugatti Navy Casual Sneakers',
    category: 'shoes',
    subcategory: 'sneakers',
    primary_color: 'navy',
    secondary_colors: ['white', 'blue'],
    pattern: 'colorblock',
    style: ['smart casual', 'college', 'weekend'],
    season: ['all'],
    formality: 2,
    brand: 'Bugatti',
    size: '8',
    material: 'Suede & Textile',
    purchase_price: 2899,
    purchase_date: '2026-01-22',
    favorite: true,
    archived: false,
    image_url: '',
    created_at: new Date(Date.now() - 75 * 86400000).toISOString(),
    wear_count: 16,
    cost_per_wear: 181.18,
  },
];

// ── 8 COHESIVE STUDENT OUTFITS FROM AUTHENTIC PIECES ────────────────────────
export const SAMPLE_OUTFITS: Outfit[] = [
  {
    id: 'outfit-1',
    user_id: 'guest',
    name: 'Campus Presentation Look',
    occasion: 'College',
    styling_notes: 'Sky blue classic shirt paired with tailored beige chinos and bugatti navy sneakers.',
    favorite: true,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
    item_ids: ['item-2', 'item-8', 'item-13'],
  },
  {
    id: 'outfit-2',
    user_id: 'guest',
    name: 'Smart Placement & Interview',
    occasion: 'Formal',
    styling_notes: 'Crisp white dress shirt with tailored black trousers and Louis Philippe leather brogues.',
    favorite: true,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 35 * 86400000).toISOString(),
    item_ids: ['item-5', 'item-7', 'item-12'],
  },
  {
    id: 'outfit-3',
    user_id: 'guest',
    name: 'Weekend Casual Layering',
    occasion: 'Casual',
    styling_notes: 'Grey plaid overshirt with classic blue denim jeans and clean white sneakers.',
    favorite: true,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    item_ids: ['item-4', 'item-6', 'item-10'],
  },
  {
    id: 'outfit-4',
    user_id: 'guest',
    name: 'Evening Minimalist',
    occasion: 'Evening',
    styling_notes: 'Solid black dress shirt with beige chinos and black brogues.',
    favorite: true,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    item_ids: ['item-3', 'item-8', 'item-12'],
  },
  {
    id: 'outfit-5',
    user_id: 'guest',
    name: 'Terracotta Campus Everyday',
    occasion: 'College',
    styling_notes: 'Rich terracotta oxford shirt with relaxed olive trousers and white street sneakers.',
    favorite: true,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 22 * 86400000).toISOString(),
    item_ids: ['item-1', 'item-9', 'item-10'],
  },
  {
    id: 'outfit-6',
    user_id: 'guest',
    name: 'Tech Fest & Active Walk',
    occasion: 'Campus Fest',
    styling_notes: 'Grey plaid shirt over relaxed olive trousers with high-cushion sport runners.',
    favorite: false,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    item_ids: ['item-4', 'item-9', 'item-11'],
  },
  {
    id: 'outfit-7',
    user_id: 'guest',
    name: 'Date Night / Farewell Smart',
    occasion: 'Party',
    styling_notes: 'Solid black shirt with classic blue denim jeans and navy sneakers.',
    favorite: true,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 18 * 86400000).toISOString(),
    item_ids: ['item-3', 'item-6', 'item-13'],
  },
  {
    id: 'outfit-8',
    user_id: 'guest',
    name: 'Clean Monochrome Sharp',
    occasion: 'Smart Casual',
    styling_notes: 'Crisp white dress shirt tucked into blue denim jeans with white sneakers.',
    favorite: true,
    is_ai_generated: false,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    item_ids: ['item-5', 'item-6', 'item-10'],
  },
];

// ── REALISTIC WEAR LOGS (Reflects 78% rotation and student life) ───────────
export const SAMPLE_WEAR_LOGS: WearLog[] = [
  // Today
  { id: 'log-1', user_id: 'guest', clothing_item_id: 'item-2', outfit_name: 'Campus Presentation Look', occasion: 'College', worn_at: new Date().toISOString().split('T')[0] },
  { id: 'log-2', user_id: 'guest', clothing_item_id: 'item-8', outfit_name: 'Campus Presentation Look', occasion: 'College', worn_at: new Date().toISOString().split('T')[0] },
  { id: 'log-3', user_id: 'guest', clothing_item_id: 'item-13', outfit_name: 'Campus Presentation Look', occasion: 'College', worn_at: new Date().toISOString().split('T')[0] },
  // Yesterday
  { id: 'log-4', user_id: 'guest', clothing_item_id: 'item-1', outfit_name: 'Terracotta Campus Everyday', occasion: 'College', worn_at: new Date(Date.now() - 86400000).toISOString().split('T')[0] },
  { id: 'log-5', user_id: 'guest', clothing_item_id: 'item-9', outfit_name: 'Terracotta Campus Everyday', occasion: 'College', worn_at: new Date(Date.now() - 86400000).toISOString().split('T')[0] },
  { id: 'log-6', user_id: 'guest', clothing_item_id: 'item-10', outfit_name: 'Terracotta Campus Everyday', occasion: 'College', worn_at: new Date(Date.now() - 86400000).toISOString().split('T')[0] },
  // 3 days ago
  { id: 'log-7', user_id: 'guest', clothing_item_id: 'item-5', outfit_name: 'Clean Monochrome Sharp', occasion: 'Smart Casual', worn_at: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0] },
  { id: 'log-8', user_id: 'guest', clothing_item_id: 'item-6', outfit_name: 'Clean Monochrome Sharp', occasion: 'Smart Casual', worn_at: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0] },
  { id: 'log-9', user_id: 'guest', clothing_item_id: 'item-10', outfit_name: 'Clean Monochrome Sharp', occasion: 'Smart Casual', worn_at: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0] },
  // 5 days ago
  { id: 'log-10', user_id: 'guest', clothing_item_id: 'item-3', outfit_name: 'Evening Minimalist', occasion: 'Evening', worn_at: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0] },
  { id: 'log-11', user_id: 'guest', clothing_item_id: 'item-8', outfit_name: 'Evening Minimalist', occasion: 'Evening', worn_at: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0] },
  { id: 'log-12', user_id: 'guest', clothing_item_id: 'item-12', outfit_name: 'Evening Minimalist', occasion: 'Evening', worn_at: new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0] },
];

// ── REALISTIC WEEKLY PLANS (Matching Screen 4 of Reference) ─────────────────
export const SAMPLE_PLANS: OutfitPlan[] = [
  {
    id: 'plan-1',
    user_id: 'guest',
    planned_date: new Date().toISOString().split('T')[0], // Today
    outfit_name: 'Campus Presentation Look',
    occasion: 'College',
    item_ids: ['item-2', 'item-8', 'item-13'],
    is_worn: false,
  },
  {
    id: 'plan-2',
    user_id: 'guest',
    planned_date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
    outfit_name: 'Terracotta Campus Everyday',
    occasion: 'College',
    item_ids: ['item-1', 'item-9', 'item-10'],
    is_worn: false,
  },
  {
    id: 'plan-3',
    user_id: 'guest',
    planned_date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    outfit_name: 'Clean Monochrome Sharp',
    occasion: 'Smart Casual',
    item_ids: ['item-5', 'item-6', 'item-10'],
    is_worn: false,
  },
  {
    id: 'plan-4',
    user_id: 'guest',
    planned_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    outfit_name: 'Weekend Casual Layering',
    occasion: 'Casual',
    item_ids: ['item-4', 'item-6', 'item-11'],
    is_worn: false,
  },
  {
    id: 'plan-5',
    user_id: 'guest',
    planned_date: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
    outfit_name: 'Smart Placement & Interview',
    occasion: 'Formal',
    notes: 'Placement Drive • 9:30 AM — Mock Interview & Group Discussion',
    item_ids: ['item-5', 'item-7', 'item-12'],
    is_worn: false,
  },
  {
    id: 'plan-6',
    user_id: 'guest',
    planned_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    outfit_name: 'Evening Minimalist',
    occasion: 'Evening',
    notes: 'Department Dinner • 7:00 PM',
    item_ids: ['item-3', 'item-8', 'item-12'],
    is_worn: false,
  },
];

// ── REALISTIC WISHLIST (Matching Screen 6) ──────────────────────────────────
export const SAMPLE_WISHLIST: ShoppingWishlistItem[] = [
  {
    id: 'wish-1',
    user_id: 'guest',
    name: 'Nike Air Force 1',
    category: 'shoes',
    brand: 'Nike',
    price: 7495,
    priority: 'high',
    compatibility_score: 95,
    wardrobe_overlap_detected: true,
    purchased: false,
    image_url: '',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    id: 'wish-2',
    user_id: 'guest',
    name: 'Oversized Heavyweight Hoodie',
    category: 'tops',
    brand: 'H&M',
    price: 2199,
    priority: 'medium',
    compatibility_score: 88,
    wardrobe_overlap_detected: false,
    purchased: false,
    image_url: '',
    created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
  },
  {
    id: 'wish-3',
    user_id: 'guest',
    name: 'Casio Vintage Digital Watch',
    category: 'accessories',
    brand: 'Casio',
    price: 1695,
    priority: 'low',
    compatibility_score: 92,
    wardrobe_overlap_detected: false,
    purchased: false,
    image_url: '',
    created_at: new Date(Date.now() - 12 * 86400000).toISOString(),
  },
];

// ── REALISTIC TRAVEL CAPSULES (Matching Screen 7) ───────────────────────────
export const SAMPLE_TRIPS: Trip[] = [
  {
    id: 'trip-1',
    user_id: 'guest',
    name: 'Bangalore Campus Fest',
    destination: 'Bangalore',
    start_date: '2026-11-28',
    end_date: '2026-11-30',
    trip_type: 'Campus Fest',
    activities: ['Hackathon', 'Cultural Night', 'City Tour'],
    notes: '3 Days • 9 Items',
  },
];

export const SAMPLE_PACKING_ITEMS: PackingItem[] = [
  'item-1',
  'item-2',
  'item-4',
  'item-6',
  'item-8',
  'item-10',
].map((itemId, idx) => ({
  id: `pack-${idx + 1}`,
  trip_id: 'trip-1',
  user_id: 'guest',
  clothing_item_id: itemId,
  category: 'capsule',
  is_packed: true,
  quantity: 1,
}));

// ── REALISTIC RATINGS (Feedback loop) ───────────────────────────────────────
export const SAMPLE_RATINGS: OutfitRating[] = [
  {
    id: 'rating-1',
    outfit_id: 'outfit-1',
    rating: 5,
    occasion: 'College',
    feedback: ['loved_it', 'well_matched'],
    item_ids: ['item-2', 'item-8', 'item-13'],
    rated_at: new Date().toISOString().split('T')[0],
  },
  {
    id: 'rating-2',
    outfit_id: 'outfit-2',
    rating: 5,
    occasion: 'Formal',
    feedback: ['loved_it', 'versatile'],
    item_ids: ['item-5', 'item-7', 'item-12'],
    rated_at: new Date(Date.now() - 86400000).toISOString().split('T')[0],
  },
];

function verifyAccount(expected: string | undefined) {
  if (useAuthStore.getState().user?.id !== expected) throw new Error('Account changed. Open your wardrobe again.');
}

interface WardrobeState {
  owner: string | null;
  syncError: string | null;
  wearPlan: (id: string) => Promise<void>;
  items: ClothingItem[];
  outfits: Outfit[];
  wearLogs: WearLog[];
  plans: OutfitPlan[];
  wishlist: ShoppingWishlistItem[];
  trips: Trip[];
  packingItems: PackingItem[];
  outfitRatings: OutfitRating[];
  isLoading: boolean;
  selectedCategory: string | null;
  searchQuery: string;

  loadWardrobe: () => Promise<void>;
  setSelectedCategory: (cat: string | null) => void;
  setSearchQuery: (query: string) => void;

  addItem: (item: Omit<ClothingItem, 'id' | 'created_at'>) => Promise<ClothingItem>;
  updateItem: (id: string, updates: Partial<ClothingItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  toggleArchive: (id: string) => Promise<void>;

  logWear: (itemIds: string[], outfitName?: string, occasion?: string) => Promise<string[]>;
  undoWear: (ids: string[]) => Promise<void>;
  replacePlanItems: (id: string, ids: string[]) => Promise<void>;
  createOutfit: (name: string, itemIds: string[], occasion?: string, notes?: string) => Promise<Outfit>;
  deleteOutfit: (id: string) => Promise<void>;
  rateOutfit: (outfitId: string, rating: number, occasion?: string, feedback?: string[], itemIds?: string[]) => Promise<void>;

  planOutfit: (date: string, outfitName: string, itemIds: string[], occasion?: string) => Promise<void>;
  removePlan: (id: string) => Promise<void>;

  addToWishlist: (item: Omit<ShoppingWishlistItem, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  markWishlistPurchased: (id: string) => Promise<void>;
  removeFromWishlist: (id: string) => Promise<void>;

  createTrip: (trip: Omit<Trip, 'id' | 'user_id' | 'packing_items'> & { itemIds?: string[] }) => Promise<Trip>;
  togglePackingItem: (tripId: string, clothingItemId: string, category?: string) => Promise<void>;
  reset: (guest?: boolean) => void;
}

const guestCollections = {
      items: SAMPLE_WARDROBE,
      outfits: SAMPLE_OUTFITS,
      wearLogs: SAMPLE_WEAR_LOGS,
      plans: SAMPLE_PLANS,
      wishlist: SAMPLE_WISHLIST,
      trips: SAMPLE_TRIPS,
      packingItems: SAMPLE_PACKING_ITEMS,
      outfitRatings: SAMPLE_RATINGS,
};

let refreshVersion = 0;

async function readCollection<T>(table: string, userId: string, order: string, ascending: boolean) {
  const rows: T[] = [];
  for (let offset = 0; ; ) {
    let query = supabase.from(table).select('*').eq('user_id', userId).order(order, { ascending });
    if (order !== 'id') query = query.order('id');
    const { data, error } = await query.range(offset, offset + 499);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data as T[]);
    offset += data.length;
  }
}

export const useWardrobeStore = create<WardrobeState>()(
  persist(
    (set, get) => ({
      owner: null, syncError: null,
      ...guestCollections,
      isLoading: false,
      selectedCategory: null,
      searchQuery: '',

      setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),

      loadWardrobe: async () => {
        const user = useAuthStore.getState().user;
        if (!user) {
          if (get().owner) {
            set({ ...guestCollections, owner: null, syncError: null });
          }
          set({ isLoading: false });
          return;
        }
        if (get().owner !== user.id) {
          get().reset();
          set({ owner: user.id });
        }
        const version = ++refreshVersion;
        const snapshot = get();
        const failures: string[] = [];
        set({ isLoading: true });
        const load = async <T>(table: string, order: string, ascending = true) => {
          try {
            return await readCollection<T>(table, user.id, order, ascending);
          } catch {
            failures.push(table);
            return undefined;
          }
        };
        const [items, outfits, wearLogs, plans, wishlist, outfitRatings, trips, packingItems] = await Promise.all([
          load<ClothingItem>('clothing_items', 'created_at', false),
          load<Outfit>('outfits', 'created_at', false),
          load<WearLog>('wear_logs', 'worn_at', false),
          load<OutfitPlan>('outfit_plans', 'planned_date'),
          load<ShoppingWishlistItem>('shopping_wishlist', 'created_at', false),
          load<OutfitRating>('outfit_ratings', 'id'),
          load<Trip>('trips', 'start_date'),
          load<PackingItem>('packing_items', 'id'),
        ]);
        if (items) {
          const cached = new Map(snapshot.items.map(item => [item.image_path, item.image_url]));
          const photos = items.filter(item => item.image_path);
          for (const item of photos) item.image_url = cached.get(item.image_path) ?? null;
          for (let start = 0; start < photos.length; start += 100) {
            const batch = photos.slice(start, start + 100);
            try {
              const { data, error } = await supabase.storage.from('wardrobe-images')
                .createSignedUrls(batch.map(item => item.image_path!), 86400);
              if (error) throw error;
              const urls = new Map(data.map(row => [row.path, row.signedUrl]));
              for (const item of batch) {
                const url = urls.get(item.image_path!);
                if (url) item.image_url = url;
                else throw new Error('Missing photo');
              }
            } catch {
              if (!failures.includes('photos')) failures.push('photos');
            }
          }
        }
        if (version !== refreshVersion || useAuthStore.getState().user?.id !== user.id) return;
        set(state => {
          const next: Partial<WardrobeState> = {
            isLoading: false,
            syncError: failures.length ? 'Could not refresh ' + failures.join(', ') + '. Pull to retry.' : null,
          };
          if (outfits && state.outfits === snapshot.outfits) next.outfits = outfits;
          if (plans && state.plans === snapshot.plans) next.plans = plans;
          if (wishlist && state.wishlist === snapshot.wishlist) next.wishlist = wishlist;
          if (outfitRatings && state.outfitRatings === snapshot.outfitRatings) next.outfitRatings = outfitRatings;
          if (trips && state.trips === snapshot.trips) next.trips = trips;
          if (packingItems && state.packingItems === snapshot.packingItems) next.packingItems = packingItems;
          if (wearLogs && state.wearLogs === snapshot.wearLogs) next.wearLogs = wearLogs;
          if (items && state.items === snapshot.items || next.wearLogs) {
            const counts = new Map<string, number>();
            for (const log of next.wearLogs ?? state.wearLogs) {
              if (log.clothing_item_id) counts.set(log.clothing_item_id, (counts.get(log.clothing_item_id) ?? 0) + 1);
            }
            const previous = new Map(state.items.map(item => [item.id, item]));
            next.items = (items && state.items === snapshot.items ? items : state.items).map(item => {
              const count = next.wearLogs ? counts.get(item.id) ?? 0 : previous.get(item.id)?.wear_count ?? item.wear_count ?? 0;
              return { ...item, wear_count: count, cost_per_wear: count ? (item.purchase_price ?? 0) / count : 0 };
            });
          }
          return next;
        });
      },

      reset: (guest = false) => {
        refreshVersion++;
        set({
          owner: null, syncError: null,
          items: [],
          outfits: [],
          wearLogs: [],
          plans: [],
          wishlist: [],
          trips: [],
          packingItems: [],
          outfitRatings: [],
          ...(guest ? guestCollections : {}),
          isLoading: false,
          selectedCategory: null,
          searchQuery: '',
        });
      },

      addItem: async (itemData) => {
        const user = useAuthStore.getState().user;
        const newItem: ClothingItem = {
          ...itemData,
          id: `item-${Date.now()}`,
          user_id: user?.id || 'guest',
          created_at: new Date().toISOString(),
          wear_count: 0,
          cost_per_wear: itemData.purchase_price || 0,
        };

        if (user) {
          let path: string | undefined;
          if (itemData.image_url && !/^https?:/.test(itemData.image_url)) {
            const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');
            const photo = await manipulateAsync(itemData.image_url, [{resize: {width: 1200}}], {
              base64: true, format: SaveFormat.PNG,
            });
            if (!photo.base64) throw new Error('Could not prepare wardrobe photo');
            const bytes = Uint8Array.from(atob(photo.base64), char => char.charCodeAt(0));
            path = user.id + '/' + newItem.id + '-' + Math.random().toString(36).slice(2) + '.png';
            const { error } = await supabase.storage.from('wardrobe-images').upload(path, bytes.buffer, { contentType: 'image/png' });
            if (error) throw error;
          }
          const { data, error } = await supabase.from('clothing_items').insert([{
            user_id: user.id,
            name: itemData.name,
            category: itemData.category,
            subcategory: itemData.subcategory,
            primary_color: itemData.primary_color,
            secondary_colors: itemData.secondary_colors,
            pattern: itemData.pattern,
            style: itemData.style,
            season: itemData.season,
            formality: itemData.formality,
            brand: itemData.brand,
            size: itemData.size,
            material: itemData.material,
            purchase_price: itemData.purchase_price,
            purchase_date: itemData.purchase_date,
            notes: itemData.notes,
            favorite: itemData.favorite,
            archived: itemData.archived,
            image_url: path ? null : itemData.image_url,
            image_path: path,
          }]).select().single();

          if (error || !data) {
            if (path) await supabase.storage.from('wardrobe-images').remove([path]);
            throw error || new Error('Could not save garment');
          }
          newItem.image_path = path;
          newItem.id = data.id;
        }

        verifyAccount(user?.id);
        set((state) => ({ items: [newItem, ...state.items] }));
        return newItem;
      },

      updateItem: async (id, updates) => {

        const user = useAuthStore.getState().user;
        if (user) {
          const { error } = await supabase.from('clothing_items').update(updates).eq('id', id);
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        }));
      },

      deleteItem: async (id) => {
        const user = useAuthStore.getState().user;
        const target = get().items.find((item) => item.id === id);
        if (user) {
          const { error } = await supabase.from('clothing_items').delete().eq('id', id);
          if (error) throw error;
          if (target?.image_path) {
            supabase.storage.from('wardrobe-images').remove([target.image_path]).catch((err) => {
              console.warn('Storage cleanup skipped for deleted item:', err);
            });
          }
        }
        verifyAccount(user?.id);
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
          outfits: state.outfits.map((o) => ({
            ...o,
            item_ids: o.item_ids.filter((iId) => iId !== id),
          })),
        }));
      },

      toggleFavorite: async (id) => {
        const item = get().items.find((i) => i.id === id);
        if (!item) return;
        const newFav = !item.favorite;
        await get().updateItem(id, { favorite: newFav });
      },

      toggleArchive: async (id) => {
        const item = get().items.find((i) => i.id === id);
        if (!item) return;
        const newArchived = !item.archived;
        await get().updateItem(id, { archived: newArchived });
      },

      logWear: async (itemIds, outfitName, occasion) => {
        const user = useAuthStore.getState().user;
        const today = localDate();

        if (get().items.some(i => itemIds.includes(i.id) && (i.in_laundry || i.archived))) throw new Error('Choose available pieces before logging wear.');
        const eventKey = Date.now().toString(36) + Math.random().toString(36).slice(2);
        const eventTime = new Date().toISOString();
        let newLogs: WearLog[] = itemIds.map((clothing_item_id) => ({
          id: `log-${eventKey}-${clothing_item_id}`,
          created_at: eventTime,
          user_id: user?.id || 'guest',
          clothing_item_id,
          outfit_name: outfitName || 'Daily Outfit',
          occasion: occasion || 'Casual',
          worn_at: today,
        }));

        if (user) {
          const { data, error } = await supabase.from('wear_logs').insert(
            itemIds.map((clothing_item_id) => ({
              user_id: user.id,
              clothing_item_id,
              outfit_name: outfitName || 'Daily Outfit',
              occasion: occasion || 'Casual',
              worn_at: today,
            }))
          ).select('*');
          if (error) throw error;
          newLogs = data ?? [];
        }
        verifyAccount(user?.id);
        set((state) => ({
          wearLogs: [...newLogs, ...state.wearLogs],
          items: state.items.map((i) =>
            itemIds.includes(i.id)
              ? {
                  ...i,
                  wear_count: (i.wear_count || 0) + 1,
                  last_worn: today,
                  cost_per_wear: i.purchase_price ? Number((i.purchase_price / ((i.wear_count || 0) + 1)).toFixed(2)) : 0,
                }
              : i
          ),
        }));
        return newLogs.map(log => log.id);
      },

      undoWear: async ids => {
        if (!ids.length) return;
        const user = useAuthStore.getState().user;
        if (user) {
          const {error} = await supabase.from('wear_logs').delete().eq('user_id',user.id).in('id',ids);
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set(state => {
          const removed = state.wearLogs.filter(l => ids.includes(l.id));
          const wearLogs = state.wearLogs.filter(l => !ids.includes(l.id));
          const items = state.items.map(i => {
            const n = removed.filter(l => l.clothing_item_id === i.id).length;
            if (!n) return i;
            const count = Math.max(0,(i.wear_count ?? 0)-n);
            return {...i, wear_count:count, cost_per_wear:count ? (i.purchase_price ?? 0)/count : 0,
              last_worn:wearLogs.filter(l=>l.clothing_item_id===i.id).map(l=>l.worn_at).sort().pop() ?? null};
          });
          return {items, wearLogs};
        });
      },
      replacePlanItems: async (id, ids) => {
        const user = useAuthStore.getState().user;
        if (user) {
          const {error} = await supabase.from('outfit_plans').update({item_ids:ids}).eq('id',id).eq('is_worn',false).select('id').single();
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set(state=>({plans:state.plans.map(p=>p.id===id && !p.is_worn ? {...p,item_ids:ids}:p)}));
      },

      createOutfit: async (name, itemIds, occasion, notes) => {
        const user = useAuthStore.getState().user;
        const newOutfit: Outfit = {
          id: `outfit-${Date.now()}`,
          user_id: user?.id || 'guest',
          name,
          occasion,
          styling_notes: notes,
          favorite: false,
          is_ai_generated: false,
          created_at: new Date().toISOString(),
          item_ids: itemIds,
        };

        if (user) {
          const { data, error } = await supabase.from('outfits').insert([{
            user_id: user.id,
            name,
            styling_notes: notes,
            occasion,
            item_ids: itemIds,
          }]).select().single();

          if (error || !data) throw error || new Error("Unable to save record");
          newOutfit.id = data.id;
        }

        verifyAccount(user?.id);
        set((state) => ({ outfits: [newOutfit, ...state.outfits] }));
        return newOutfit;
      },

      deleteOutfit: async (id) => {

        const user = useAuthStore.getState().user;
        if (user) {
          const { error } = await supabase.from('outfits').delete().eq('id', id);
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set((state) => ({ outfits: state.outfits.filter((o) => o.id !== id) }));
      },

      planOutfit: async (date, outfitName, itemIds, occasion) => {
        if (get().items.some(i=>itemIds.includes(i.id) && (i.in_laundry || i.archived))) throw new Error('A selected piece is unavailable.');
        const user = useAuthStore.getState().user;
        const newPlan: OutfitPlan = {
          id: `plan-${Date.now()}`,
          user_id: user?.id || 'guest',
          planned_date: date,
          outfit_name: outfitName,
          item_ids: itemIds,
          occasion: occasion || 'Daily',
          is_worn: false,
        };

        if (user) {
          const {data, error} = await supabase.from('outfit_plans').insert([{
            user_id: user.id,
            planned_date: date,
            outfit_name: outfitName,
            item_ids: itemIds,
            occasion: occasion || 'Daily',
          }]).select("id").single();
          if (error) throw error;
          newPlan.id = data.id;
        }
        verifyAccount(user?.id);
        set((state) => ({ plans: [...state.plans, newPlan] }));
      },

      wearPlan: async (id) => {
        const plan = get().plans.find(row => row.id === id);
        if (!plan || plan.is_worn) return;
        if (plan.item_ids.some(id=>!get().items.some(i=>i.id===id && !i.in_laundry && !i.archived))) throw new Error('Replace unavailable pieces before wearing this plan.');
        if (useAuthStore.getState().user) {
          const { error } = await supabase.rpc('wear_planned_outfit', { plan_id: id, wear_date: localDate() });
          if (error) throw error;
          await get().loadWardrobe();
        } else {
          set(state => ({plans: state.plans.map(p => p.id === id ? {...p, is_worn: true} : p)}));
          await get().logWear(plan.item_ids, plan.outfit_name, plan.occasion || undefined);
        }
      },

      removePlan: async (id) => {

        const user = useAuthStore.getState().user;
        if (user) {
          const { error } = await supabase.from('outfit_plans').delete().eq('id', id);
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set((state) => ({ plans: state.plans.filter((p) => p.id !== id) }));
      },

      addToWishlist: async (itemData) => {
        const user = useAuthStore.getState().user;
        const defaultCooloff = localDate(new Date(Date.now() + 30 * 86400000));
        const cooloffUntil = itemData.cooloff_until || defaultCooloff;
        const newItem: ShoppingWishlistItem = {
          ...itemData,
          cooloff_until: cooloffUntil,
          id: `wish-${Date.now()}`,
          user_id: user?.id || 'guest',
          created_at: new Date().toISOString(),
        };

        if (user) {
          const {data, error} = await supabase.from('shopping_wishlist').insert([{
            user_id: user.id,
            name: itemData.name,
            category: itemData.category,
            brand: itemData.brand,
            price: itemData.price,
            product_url: itemData.product_url,
            image_url: itemData.image_url,
            notes: itemData.notes,
            priority: itemData.priority,
            compatibility_score: itemData.compatibility_score,
            wardrobe_overlap_detected: itemData.wardrobe_overlap_detected,
            purchased: false,
            cooloff_until: cooloffUntil,
          }]).select("id").single();
          if (error) throw error;
          newItem.id = data.id;
        }
        verifyAccount(user?.id);
        set((state) => ({ wishlist: [newItem, ...state.wishlist] }));
      },

      markWishlistPurchased: async (id) => {
        const user = useAuthStore.getState().user;
        if (user) {
          const { error } = await supabase
            .from('shopping_wishlist')
            .update({ purchased: true })
            .eq('id', id);
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set((state) => ({
          wishlist: state.wishlist.map((w) => (w.id === id ? { ...w, purchased: true } : w)),
        }));
      },

      removeFromWishlist: async (id) => {

        const user = useAuthStore.getState().user;
        if (user) {
          const { error } = await supabase.from('shopping_wishlist').delete().eq('id', id);
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set((state) => ({ wishlist: state.wishlist.filter((w) => w.id !== id) }));
      },

      createTrip: async (tripData) => {
        const user = useAuthStore.getState().user;
        const newTrip: Trip = {
          name: tripData.name,
          destination: tripData.destination,
          start_date: tripData.start_date,
          end_date: tripData.end_date,
          trip_type: tripData.trip_type,
          activities: tripData.activities,
          notes: tripData.notes,
          id: `trip-${Date.now()}`,
          user_id: user?.id || 'guest',
        };

        const initialItemIds = tripData.itemIds || [];
        let createdPacking: PackingItem[] = initialItemIds.map((itemId, idx) => ({
          id: `pack-${Date.now()}-${idx}`,
          trip_id: newTrip.id,
          user_id: user?.id || 'guest',
          clothing_item_id: itemId,
          category: 'capsule',
          is_packed: false,
          quantity: 1,
        }));

        if (user) {
          const { data, error } = await supabase.rpc('create_trip_with_packing', {
            trip_data: tripData, garment_ids: initialItemIds,
          });
          if (error) throw error;
          newTrip.id = data.trip_id;
          createdPacking = data.packing_items;
        }

        verifyAccount(user?.id);
        set((state) => ({
          trips: [newTrip, ...state.trips],
          packingItems: [...createdPacking, ...state.packingItems],
        }));
        return newTrip;
      },

      togglePackingItem: async (tripId, clothingItemId, category = 'capsule') => {
        const user = useAuthStore.getState().user;
        const existing = get().packingItems.find(
          (p) => p.trip_id === tripId && p.clothing_item_id === clothingItemId
        );

        if (existing) {
          const nextPacked = !existing.is_packed;
          if (user && !existing.id.startsWith('pack-')) {
            const { error } = await supabase
              .from('packing_items')
              .update({ is_packed: nextPacked })
              .eq('id', existing.id);
            if (error) throw error;
          }
          verifyAccount(user?.id);
          set((state) => ({
            packingItems: state.packingItems.map((p) =>
              p.id === existing.id ? { ...p, is_packed: nextPacked } : p
            ),
          }));
        } else {
          let newPack: PackingItem = {
            id: `pack-${Date.now()}`,
            trip_id: tripId,
            user_id: user?.id || 'guest',
            clothing_item_id: clothingItemId,
            category,
            is_packed: true,
            quantity: 1,
          };
          if (user) {
            const { data, error } = await supabase
              .from('packing_items')
              .insert([
                {
                  trip_id: tripId,
                  user_id: user.id,
                  clothing_item_id: clothingItemId,
                  category,
                  is_packed: true,
                  quantity: 1,
                },
              ])
              .select('*')
              .single();
            if (error) throw error;
            if (data) newPack = data as PackingItem;
          }
          verifyAccount(user?.id);
          set((state) => ({ packingItems: [newPack, ...state.packingItems] }));
        }
      },

      rateOutfit: async (outfitId: string, rating: number, occasion?: string, feedback?: string[], itemIds?: string[]) => {
        const newRating: OutfitRating = {
          id: `rating-${Date.now()}`,
          outfit_id: outfitId,
          rating,
          occasion,
          feedback,
          item_ids: itemIds,
          rated_at: localDate(),
        };
        const user = useAuthStore.getState().user;
        if (user) {
          const { id, ...row } = newRating;
          const {error} = await supabase.from('outfit_ratings').upsert(
            {...row, user_id: user.id}, {onConflict: 'user_id,outfit_id'});
          if (error) throw error;
        }
        verifyAccount(user?.id);
        set((state) => {
          const filtered = state.outfitRatings.filter((r) => r.outfit_id !== outfitId);
          return { outfitRatings: [newRating, ...filtered] };
        });
      },
    }),
    {
      name: 'wearagain-wardrobe-cache-v5',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        owner: state.owner,
        items: state.items,
        outfits: state.outfits,
        wearLogs: state.wearLogs,
        plans: state.plans,
        wishlist: state.wishlist,
        trips: state.trips,
        packingItems: state.packingItems,
        outfitRatings: state.outfitRatings,
      }),
    }
  )
);
