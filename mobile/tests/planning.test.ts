import { expect, it } from "vitest";
import { looksFor, dayOffset } from "../src/lib/planning";
import { SAMPLE_WARDROBE, useWardrobeStore } from "../src/store/wardrobeStore";
import { useAuthStore } from "../src/store/authStore";

it("never includes laundry and preserves both locks", () => {
  const pieces = SAMPLE_WARDROBE.map((p, i) => ({ ...p, in_laundry: i === 1 }));
  const first = looksFor(pieces, "College", [pieces[0].id])[0];
  expect(first).toBeDefined();
  const second = first.items.find((i) => i.id !== pieces[0].id)!;
  const options = looksFor(pieces, "College", [pieces[0].id, second.id]);
  expect(options.length).toBeGreaterThan(0);
  for (const look of options) {
    expect(look.items).toContain(second);
    expect(look.items).toContain(pieces[0]);
    expect(look.items.some((i) => i.in_laundry)).toBe(false);
  }
  expect(looksFor(pieces, "College", [pieces[1].id])).toEqual([]);
});
it("spans month and year boundaries in local calendar days", () =>
  expect(dayOffset("2026-12-31", 1)).toBe("2027-01-01"));
it("undoes one wear without removing a second wear and tolerates retry", async () => {
  useAuthStore.setState({ user: null });
  const store = useWardrobeStore.getState();
  const piece = { ...SAMPLE_WARDROBE[0], wear_count: 0 };
  useWardrobeStore.setState({ items: [piece], wearLogs: [] });
  const first = await store.logWear([piece.id]);
  await store.logWear([piece.id]);
  await store.undoWear(first);
  await store.undoWear(first);
  expect(useWardrobeStore.getState().wearLogs).toHaveLength(1);
  expect(useWardrobeStore.getState().items[0].wear_count).toBe(1);
});
