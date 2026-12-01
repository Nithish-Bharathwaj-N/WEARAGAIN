import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '../lib/supabase';
import { useAuthStore } from './authStore';

export const occasions = ['College', 'Smart Casual', 'Formal', 'Streetwear', 'Weekend', 'Presentation', 'Office', 'Wedding'] as const;
const store = create<{
  choices: Record<string, string>;
  select: (owner: string, occasion: string) => void;
}>()(persist(set => ({
  choices: {},
  select: (owner, occasion) => set(s => ({choices: {...s.choices, [owner]: occasion}})),
}), {name: 'wearagain-occasions-v1', storage: createJSONStorage(() => safeStorage),
  merge: (saved, current) => ({...current, choices: {...(saved as {choices?: Record<string,string>})?.choices, ...current.choices}}),
}));

export function useOccasion() {
  const owner = useAuthStore(s => s.user?.id ?? 'guest');
  const value = store(s => s.choices[owner] ?? occasions[0]);
  const select = store(s => s.select);
  return [value, (next: string) => select(owner, next)] as const;
}
