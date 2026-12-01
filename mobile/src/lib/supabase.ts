import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ENV } from '../config/env';

// Resilient memory + AsyncStorage adapter ensuring zero fatal crashes in Expo Go
const inMemoryStore: Record<string, string> = {};

export const safeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      const value = await AsyncStorage.getItem(key);
      if (value !== null) return value;
    } catch (e) {
      // Fallback to memory
    }
    return inMemoryStore[key] ?? null;
  },
  setItem: async (key: string, value: string): Promise<void> => {
    inMemoryStore[key] = value;
    try {
      await AsyncStorage.setItem(key, value);
    } catch (e) {
      // Kept in memory
    }
  },
  removeItem: async (key: string): Promise<void> => {
    delete inMemoryStore[key];
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      // Cleared from memory
    }
  },
};

export const supabase = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_ANON_KEY, {
  auth: {
    storage: safeStorage,
    autoRefreshToken: true,
    persistSession: true,
    flowType: 'pkce',
    detectSessionInUrl: false,
  },
});
