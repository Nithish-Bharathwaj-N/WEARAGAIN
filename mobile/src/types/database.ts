// Domain Types and Database Interfaces

export type Category =
  | 'tops'
  | 'bottoms'
  | 'dresses'
  | 'outerwear'
  | 'shoes'
  | 'accessories'
  | 'activewear'
  | 'other';

export const CATEGORIES: { label: string; value: Category; icon: string }[] = [
  { label: 'Tops', value: 'tops', icon: 'shirt' },
  { label: 'Bottoms', value: 'bottoms', icon: 'scissors' },
  { label: 'Dresses', value: 'dresses', icon: 'sparkles' },
  { label: 'Outerwear', value: 'outerwear', icon: 'cloud-snow' },
  { label: 'Shoes', value: 'shoes', icon: 'footprints' },
  { label: 'Accessories', value: 'accessories', icon: 'watch' },
  { label: 'Activewear', value: 'activewear', icon: 'activity' },
  { label: 'Other', value: 'other', icon: 'tag' },
];

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at?: string;
}

export interface UserPreferences {
  id?: string;
  user_id: string;
  gender_preference?: string | null;
  preferred_styles: string[];
  favorite_colors: string[];
  disliked_colors: string[];
  preferred_occasions: string[];
  location_name: string;
  latitude: number;
  longitude: number;
  temperature_unit: 'celsius' | 'fahrenheit';
  style_goals: string[];
  notifications_enabled: boolean;
  festival_alerts_enabled?: boolean;
}

export interface ClothingItem {
  closed_toe?: boolean|null;
  in_laundry?: boolean;
  id: string;
  user_id: string;
  name: string;
  category: Category;
  subcategory?: string | null;
  primary_color: string;
  secondary_colors: string[];
  pattern?: string;
  style: string[];
  season: string[];
  formality: number; // 1 to 5
  brand?: string | null;
  size?: string | null;
  material?: string | null;
  purchase_price?: number | null;
  purchase_date?: string | null;
  notes?: string | null;
  favorite: boolean;
  archived: boolean;
  image_url: string | null;
  image_path?: string | null;
  created_at: string;
  updated_at?: string;
  // Computed client-side fields
  wear_count?: number;
  last_worn?: string | null;
  cost_per_wear?: number | null;
}

export interface Outfit {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  occasion?: string | null;
  season?: string[];
  favorite: boolean;
  is_ai_generated: boolean;
  styling_notes?: string | null;
  created_at: string;
  item_ids: string[];
  items?: ClothingItem[];
  wear_count?: number;
}

export interface WearLog {
  id: string;
  user_id: string;
  clothing_item_id?: string | null;
  outfit_id?: string | null;
  outfit_name?: string | null;
  occasion?: string | null;
  notes?: string | null;
  worn_at: string; // YYYY-MM-DD
  created_at?: string;
}

export interface OutfitPlan {
  id: string;
  user_id: string;
  outfit_id?: string | null;
  planned_date: string; // YYYY-MM-DD
  occasion?: string | null;
  outfit_name: string;
  item_ids: string[];
  notes?: string | null;
  is_worn: boolean;
  created_at?: string;
}

export interface StylistMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  suggested_outfit_id?: string | null;
  suggested_item_ids?: string[];
  suggested_items?: ClothingItem[];
  created_at: string;
}

export interface ShoppingWishlistItem {
  id: string;
  user_id: string;
  name: string;
  category: Category;
  brand?: string | null;
  price?: number | null;
  product_url?: string | null;
  image_url?: string | null;
  notes?: string | null;
  priority: 'low' | 'medium' | 'high';
  compatibility_score: number;
  wardrobe_overlap_detected: boolean;
  purchased: boolean;
  cooloff_until?: string | null;
  created_at: string;
}

export interface Trip {
  id: string;
  user_id: string;
  name: string;
  destination: string;
  start_date: string;
  end_date: string;
  trip_type: string;
  activities: string[];
  notes?: string | null;
  packing_items?: PackingItem[];
}

export interface PackingItem {
  id: string;
  trip_id: string;
  user_id: string;
  clothing_item_id?: string | null;
  custom_name?: string | null;
  category: string;
  is_packed: boolean;
  quantity: number;
}

export interface WeatherData {
  current_temperature: number;
  apparent_temperature: number;
  weather_code: number;
  weather_description: string;
  is_rainy: boolean;
  is_cold: boolean;
  is_hot: boolean;
  temperature_unit: 'celsius' | 'fahrenheit';
  location_name: string;
  forecast: {
    date: string;
    temp_max: number;
    temp_min: number;
    precipitation_prob: number;
    weather_code: number;
  }[];
}

export interface WardrobeAnalytics {
  totalItems: number;
  totalOutfits: number;
  wornThisMonth: number;
  neverWornCount: number;
  rotationPercentage: number;
  averageWearsPerItem: number;
  categoryBreakdown: { category: Category; count: number; percentage: number }[];
  colorDistribution: { color: string; count: number }[];
  mostWornItems: ClothingItem[];
  leastWornItems: ClothingItem[];
  neverWornItems: ClothingItem[];
  averageCostPerWear: number;
  itemsWithHighCostPerWear: ClothingItem[];
  totalWardrobeValue: number;
}

export interface OutfitRating {
  id: string;
  outfit_id: string;
  rating: number; // 1 to 5
  occasion?: string;
  feedback?: string[];
  item_ids?: string[];
  rated_at: string; // YYYY-MM-DD
}
