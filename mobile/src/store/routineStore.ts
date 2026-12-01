import { useEffect } from "react";
import { AppState } from "react-native";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeStorage, supabase } from "../lib/supabase";
import { blank, type Routine } from "../lib/routine";
import {
  settings,
  changes,
  applySettings,
  type Fields,
} from "../lib/routine-sync";
import { useAuthStore } from "./authStore";
type State = {
  accounts: Record<string, Routine>;
  pending: Record<string, Fields>;
  initialized: Record<string, boolean>;
  status: string;
  update: (owner: string, fn: (r: Routine) => Routine) => void;
};
const store = create<State>()(
  persist(
    (set) => ({
      accounts: {},
      pending: {},
      initialized: {},
      status: "",
      update: (owner, fn) =>
        set((s) => {
          const old = s.accounts[owner] ?? blank,
            next = fn(old);
          if (next === old) return s;
          const delta = changes(settings(old), settings(next));
          return {
            accounts: { ...s.accounts, [owner]: next },
            ...(owner !== "guest" && Object.keys(delta).length
              ? {
                  pending: {
                    ...s.pending,
                    [owner]: { ...s.pending[owner], ...delta },
                  },
                }
              : {}),
          };
        }),
    }),
    {
      name: "wearagain-routines-v1",
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ accounts, pending, initialized }) => ({
        accounts,
        pending,
        initialized,
      }),
    },
  ),
);
const syncing = new Set<string>();
async function sync(owner: string) {
  if (
    owner === "guest" ||
    syncing.has(owner) ||
    !store.persist.hasHydrated() ||
    useAuthStore.getState().user?.id !== owner
  )
    return;
  syncing.add(owner);
  try {
    const before = store.getState();
    const sent = { ...before.pending[owner] };
    const seed = before.initialized[owner]
      ? {}
      : settings(before.accounts[owner] ?? blank);
    const { data, error } = await supabase.rpc("sync_routine_settings", {
      edits: sent,
      initial_settings: seed,
    });
    if (error) throw error;
    if (useAuthStore.getState().user?.id !== owner) return;
    store.setState((s) => {
      const pending = { ...s.pending[owner] };
      for (const k of Object.keys(sent))
        if (JSON.stringify(pending[k]) === JSON.stringify(sent[k]))
          delete pending[k];
      return {
        status: "Settings synced",
        initialized: { ...s.initialized, [owner]: true },
        pending: { ...s.pending, [owner]: pending },
        accounts: {
          ...s.accounts,
          [owner]: applySettings(s.accounts[owner] ?? blank, {
            ...data,
            ...pending,
          }),
        },
      };
    });
  } catch {
    if (useAuthStore.getState().user?.id === owner)
      store.setState({
        status: "Settings saved on device · cloud sync pending",
      });
  } finally {
    syncing.delete(owner);
  }
}
export function useRoutineSync() {
  const owner = useAuthStore((s) => s.user?.id ?? "guest");
  const pending = store((s) => s.pending[owner]);
  useEffect(() => {
    if (owner === "guest") return;
    const pull = () => void sync(owner);
    const t = setTimeout(pull, 300);
    const interval = setInterval(pull, 30000);
    const hydrated = store.persist.onFinishHydration(pull);
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") pull();
    });
    return () => {
      clearTimeout(t);
      clearInterval(interval);
      sub.remove();
      hydrated();
    };
  }, [owner, pending && Object.keys(pending).length ? pending : null]);
  return store((s) =>
    owner === "guest" ? "Guest settings saved on device" : s.status,
  );
}
export function useRoutine() {
  const owner = useAuthStore((s) => s.user?.id ?? "guest");
  const routine = store((s) => s.accounts[owner] ?? blank);
  const update = store((s) => s.update);
  return {
    routine,
    update: (fn: (r: Routine) => Routine) => update(owner, fn),
    track: (event: string, date: string) =>
      update(owner, (r) => {
        const k = date + " " + event;
        return r.events.includes(k)
          ? r
          : { ...r, events: [...r.events, k].slice(-500) };
      }),
  };
}
