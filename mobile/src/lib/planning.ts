import type { ClothingItem, OutfitRating } from "../types/database";
import { generateOutfitRecommendations } from "./recommendation";
import { localDate } from "./local-date";

export function dayOffset(start: string, offset: number) {
  const [y, m, d] = start.split("-").map(Number);
  return localDate(new Date(y, m - 1, d + offset, 12));
}

export function looksFor(
  items: ClothingItem[],
  occasion: string,
  pins: string[] = [],
  ratings: OutfitRating[] = [],
  previous: string[] = [],
) {
  const anchor =
    pins.find((id) =>
      items.some(
        (i) => i.id === id && ["accessories", "outerwear"].includes(i.category),
      ),
    ) ?? pins[0];
  const candidates = generateOutfitRecommendations(items, {
    occasion,
    ratings,
    anchorItemId: anchor,
    returnAll: true,
  }).filter((look) => pins.every((id) => look.items.some((i) => i.id === id)));
  const score = (look: (typeof candidates)[number]) =>
    look.score -
    look.items.reduce(
      (n, i) => n + previous.filter((id) => id === i.id).length * 0.045,
      0,
    );
  candidates.sort((a, b) => score(b) - score(a));
  const chosen: typeof candidates = [];
  while (candidates.length && chosen.length < 3) {
    const first = candidates.shift()!;
    chosen.push(first);
    const ids = new Set(
      first.items.filter((i) => !pins.includes(i.id)).map((i) => i.id),
    );
    const overlap = (look: typeof first) =>
      look.items.filter((i) => ids.has(i.id)).length;
    candidates.sort(
      (a, b) => score(b) - 0.06 * overlap(b) - (score(a) - 0.06 * overlap(a)),
    );
  }
  return chosen;
}
