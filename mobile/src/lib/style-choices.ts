import type { OutfitRecommendation } from "./recommendation";
export type Vote = { occasion: string; preferred: string[]; avoided: string[] };
export function stylePair(looks: OutfitRecommendation[], offset: number) {
  if (looks.length < 2) return undefined;
  const first = looks[offset % looks.length],
    ids = new Set(first.items.map((i) => i.id));
  const others = looks.filter((o) => o.id !== first.id);
  const overlap = (o: OutfitRecommendation) =>
    o.items.filter((i) => ids.has(i.id)).length;
  others.sort(
    (a, b) =>
      overlap(b) - overlap(a) ||
      Math.abs(a.items.length - first.items.length) -
        Math.abs(b.items.length - first.items.length),
  );
  return [first, others[0]] as const;
}
export function voteFor(
  occasion: string,
  a: string[],
  b: string[],
  side: 0 | 1 | "neither",
): Vote {
  if (side === "neither")
    return { occasion, preferred: [], avoided: [...new Set([...a, ...b])] };
  const [win, lose] = side === 0 ? [a, b] : [b, a];
  return {
    occasion,
    preferred: win.filter((i) => !lose.includes(i)),
    avoided: lose.filter((i) => !win.includes(i)),
  };
}
export function tasteScore(
  ids: string[],
  occasion: string,
  votes: Record<string, Vote> = {},
) {
  let total = 0;
  for (const v of Object.values(votes)) {
    if (v.occasion !== occasion) continue;
    total +=
      v.preferred.filter((i) => ids.includes(i)).length -
      v.avoided.filter((i) => ids.includes(i)).length;
  }
  return Math.max(-0.18, Math.min(0.18, total * 0.035));
}
