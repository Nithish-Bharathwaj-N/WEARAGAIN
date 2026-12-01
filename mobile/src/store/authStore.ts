import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { Profile, UserPreferences } from '../types/database';

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  preferences: UserPreferences | null;
  isLoading: boolean;
  isInitialized: boolean;
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

let observingAuth = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  preferences: null,
  isLoading: true,
  isInitialized: false,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        set({ user: session.user, session, isLoading: false, isInitialized: true });
        // Fetch profile & preferences
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        const { data: preferences } = await supabase
          .from('user_preferences')
          .select('*')
          .eq('user_id', session.user.id)
          .single();

        set({
          profile: profile || { id: session.user.id, email: session.user.email || '', full_name: '', avatar_url: null },
          preferences: preferences || {
            user_id: session.user.id,
            gender_preference: null,
            preferred_styles: ['casual', 'ethnic', 'minimal'],
            favorite_colors: ['white', 'navy', 'teal', 'maroon'],
            disliked_colors: [],
            preferred_occasions: ['college', 'casual', 'festival'],
            location_name: 'Salem, Tamil Nadu',
            latitude: 11.6643,
            longitude: 78.1460,
            temperature_unit: 'celsius',
            style_goals: ['wear more of what I own', 'build a capsule wardrobe'],
            notifications_enabled: true,
            festival_alerts_enabled: true,
          },
        });
      } else {
        // High-fidelity student guest profile and preferences matching reference
        const guestProfile: Profile = {
          id: 'guest',
          full_name: 'Guest',
          email: '',
          avatar_url: null,
          created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
        };
        const guestPreferences: UserPreferences = {
          user_id: 'guest',
          gender_preference: 'male',
          preferred_styles: ['casual', 'minimal', 'streetwear', 'college'],
          favorite_colors: ['black', 'white', 'blue', 'olive', 'tan'],
          disliked_colors: [],
          preferred_occasions: ['college', 'casual', 'formal'],
          location_name: 'Salem, Tamil Nadu',
          latitude: 11.6643,
          longitude: 78.1460,
          temperature_unit: 'celsius',
          style_goals: ['wear more of what I own', 'build a capsule wardrobe'],
          notifications_enabled: true,
          festival_alerts_enabled: true,
        };
        set({
          user: null,
          session: null,
          profile: guestProfile,
          preferences: guestPreferences,
          isLoading: false,
          isInitialized: true,
        });
      }

      // Listen to auth state transitions
      if (observingAuth) return;
      observingAuth = true;
      supabase.auth.onAuthStateChange((_event, newSession) => {
        if (_event === 'INITIAL_SESSION') return;
        setTimeout(async () => {
        if (newSession?.access_token !== (await supabase.auth.getSession()).data.session?.access_token) return;
        if (newSession?.user) {
          set({ user: newSession.user, session: newSession });
          try {
            const { useWardrobeStore } = await import('./wardrobeStore');
            await useWardrobeStore.getState().loadWardrobe();
          } catch (err) {
            console.warn('Failed to load user wardrobe on auth change:', err);
          }
        } else {
          set({ user: null, session: null, profile: null, preferences: null });
          try {
            const { useWardrobeStore } = await import('./wardrobeStore');
            useWardrobeStore.getState().reset(true);
          } catch (err) {
            console.warn('Failed to reset wardrobe on sign out:', err);
          }
        }
        }, 0);
      });
    } catch (e) {
      console.warn('Auth initialization fallback:', e);
      set({ isLoading: false, isInitialized: true });
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error && data.user) {
      set({ user: data.user, session: data.session, isLoading: false });
      await get().initialize();
      try {
        const { useWardrobeStore } = await import('./wardrobeStore');
        await useWardrobeStore.getState().loadWardrobe();
      } catch (err) {}
      return { error: null };
    }
    set({ isLoading: false });
    return { error: error ? new Error(error.message) : null };
  },

  signUp: async (email, password, fullName) => {
    set({ isLoading: true });
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });
    if (!error && data.user) {
      if (data.session) {
        set({ user: data.user, session: data.session, isLoading: false });
        await get().initialize();
        const { useWardrobeStore } = await import('./wardrobeStore');
        await useWardrobeStore.getState().loadWardrobe();
      } else {
        set({ isLoading: false });
      }
      return { error: null };
    }
    set({ isLoading: false });
    return { error: error ? new Error(error.message) : null };
  },

  signOut: async () => {
    const {error} = await supabase.auth.signOut();
    if (error) throw error;
    // Wipe persisted wardrobe cache so the next user starts with a clean slate
    try {
      await AsyncStorage.removeItem('wearagain-wardrobe-cache-v5');
    } catch (err) {
      console.warn('Failed to clear wardrobe storage on sign out:', err);
    }
    set({ user: null, session: null, profile: null, preferences: null });
    try {
      const { useWardrobeStore } = await import('./wardrobeStore');
      useWardrobeStore.getState().reset(true);
    } catch (err) {}
  },

  updatePreferences: async (updates) => {
    const current = get().preferences;
    const user = get().user;
    if (!current && !user) return;
    const userId = user?.id || current?.user_id;
    if (!userId) return;

    const merged = { ...current, ...updates, user_id: userId } as UserPreferences;
    if (user) {
      const { error } = await supabase.from('user_preferences').upsert(merged, {onConflict: 'user_id'});
      if (error) throw error;
    }
    set({ preferences: merged });
  },

  updateProfile: async (updates) => {
    const current = get().profile;
    const user = get().user;
    if (!current || !user) return;
    const updated = { ...current, ...updates };
    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
    if (error) throw error;
    set({ profile: updated });
  },

  deleteAccount: async () => {
    const user = get().user;
    if (!user) throw new Error('You must be signed in to delete your account.');
    const { data, error } = await supabase.functions.invoke('delete-account');
    if (error || !data?.success) {
      throw new Error(error?.message || data?.error || 'Could not delete account.');
    }
    try {
      await AsyncStorage.removeItem('wearagain-wardrobe-cache-v5');
    } catch {}
    await supabase.auth.signOut().catch(() => {});
    set({ user: null, session: null, profile: null, preferences: null });
    try {
      const { useWardrobeStore } = await import('./wardrobeStore');
      useWardrobeStore.getState().reset(true);
    } catch {}
  },
}));
