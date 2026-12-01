import type {
  ClothingItem,
  WearLog,
  OutfitRating,
  WeatherData,
  UserPreferences,
} from "../types/database";
import { tasteScore, type Vote } from "./style-choices";
import {
  calculateOccasionScore,
  generateOutfitRecommendations,
} from "./recommendation";
export type Rule = { occasion: string; closed: boolean; later?: string[] };
export type Routine = {
  votes?: Record<string, Vote>;
  pilotStart?: string;
  pilot?: Record<string, { outcome: string; reason: string }>;
  firstSessionSeconds?: number;
  weekly: Record<string, Rule>;
  exceptions: Record<string, Rule>;
  events: string[];
  skips: Record<string, number>;
};
export const blank: Routine = {
  weekly: {},
  exceptions: {},
  events: [],
  skips: {},
};
export function ruleFor(r: Routine, date: string, fallback: string): Rule {
  return (
    r.exceptions[date] ??
    r.weekly[String(new Date(date + "T12:00:00").getDay())] ?? {
      occasion: fallback,
      closed: false,
    }
  );
}
export function shoeClosure(i: ClothingItem): boolean | undefined {
  if (i.category !== "shoes") return undefined;
  if (typeof i.closed_toe === "boolean") return i.closed_toe;
  const label = i.name + " " + (i.subcategory ?? "");
  if (/open.toe|sandal|flip.flop/i.test(label)) return false;
  if (
    /sneaker|runner|running shoe|loafer|oxford|brogue|boot|trainer|closed.toe|derby|school shoe/i.test(
      label,
    )
  )
    return true;
  return undefined;
}
export function hasClosedShoes(items: ClothingItem[]) {
  return items.some((i) => shoeClosure(i) === true);
}
export function wearEvents(logs: WearLog[]) {
  const events = new Map<
    string,
    { date: string; occasion: string; pieces: string[]; ids: string[] }
  >();
  for (const log of logs) {
    const key = JSON.stringify([
      log.worn_at,
      log.outfit_name,
      log.occasion,
      log.id.match(/^log-(.+?)-(?=item-|sample-)/)?.[1] ??
        log.created_at ??
        log.id,
    ]);
    const row = events.get(key) ?? {
      date: log.worn_at,
      occasion: log.occasion ?? "",
      pieces: [],
      ids: [],
    };
    if (log.clothing_item_id && !row.pieces.includes(log.clothing_item_id))
      row.pieces.push(log.clothing_item_id);
    row.ids.push(log.id);
    events.set(key, row);
  }
  return [...events.values()].sort((a, b) => b.date.localeCompare(a.date));
}
export function routineLooks(
  items: ClothingItem[],
  rule: Rule,
  logs: WearLog[],
  ratings: OutfitRating[],
  repeat: boolean,
  weather?: WeatherData,
  prefs?: UserPreferences | null,
  votes: Record<string, Vote> = {},
) {
  const past = wearEvents(logs).filter(
    (e) => e.occasion.toLowerCase() === rule.occasion.toLowerCase(),
  );
  const commitments = [...new Set([rule.occasion, ...(rule.later ?? [])])];
  const candidates = commitments.flatMap((occasion) =>
    generateOutfitRecommendations(items, {
      occasion,
      ratings,
      weather,
      preferences: prefs,
      returnAll: true,
    }),
  );
  const unique = new Map<string, (typeof candidates)[number]>();
  for (const o of candidates) {
    if (rule.closed && !hasClosedShoes(o.items)) continue;
    if (
      commitments.length > 1 &&
      !commitments.every((occ) => calculateOccasionScore(o.items, occ) >= 0.6)
    )
      continue;
    const k = o.items
      .map((i) => i.id)
      .sort()
      .join("|");
    if (!unique.has(k)) unique.set(k, o);
  }
  const looks = [...unique.values()];
  const counts = new Map<string, number>();
  const key = (ids: string[]) => [...ids].sort().join("|");
  for (const e of past) {
    const k = key(e.pieces);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return looks.sort((a, b) => {
    const diff =
      (counts.get(key(b.items.map((i) => i.id))) ?? 0) -
      (counts.get(key(a.items.map((i) => i.id))) ?? 0);
    const rank = (look: typeof a) =>
      look.score +
      tasteScore(
        look.items.map((i) => i.id),
        rule.occasion,
        votes,
      );
    return (repeat ? diff : -diff) || rank(b) - rank(a);
  });
}
