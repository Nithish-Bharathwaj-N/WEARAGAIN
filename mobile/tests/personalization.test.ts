import { it, expect } from "vitest";
import { applySettings, changes, settings } from "../src/lib/routine-sync";
import {
  blank,
  ruleFor,
  hasClosedShoes,
  routineLooks,
} from "../src/lib/routine";
import { voteFor, tasteScore, stylePair } from "../src/lib/style-choices";
import { SAMPLE_WARDROBE } from "../src/store/wardrobeStore";
import { calculateOccasionScore } from "../src/lib/recommendation";

it("syncs single field deletions while keeping the diary on device", () => {
  const r = {
    ...blank,
    weekly: { "1": { occasion: "Lab", closed: true, later: ["Presentation"] } },
    pilot: { today: { outcome: "Abandoned", reason: "personal" } },
  };
  const old = settings(r),
    delta = changes(old, {});
  expect(delta).toEqual({ "weekly:1": null });
  expect(applySettings(r, { ...old, ...delta })).toMatchObject({
    weekly: {},
    pilot: r.pilot,
  });
  expect(settings(r)).not.toHaveProperty("pilot");
});
it("preferences apply to the different garments and the voted occasion", () => {
  const v = voteFor("College", ["shirt", "loafers"], ["shirt", "runners"], 0);
  expect(v.preferred).toEqual(["loafers"]);
  expect(
    tasteScore(["shirt", "loafers"], "College", { one: v }),
  ).toBeGreaterThan(tasteScore(["shirt", "runners"], "College", { one: v }));
  expect(tasteScore(["loafers"], "Office", { one: v })).toBe(0);
});
it("shoe corrections take precedence over inferred names", () => {
  const shoe = {
    ...SAMPLE_WARDROBE.find((i) => i.category === "shoes")!,
    name: "unknown",
    subcategory: "",
  };
  expect(hasClosedShoes([shoe])).toBe(false);
  expect(hasClosedShoes([{ ...shoe, closed_toe: true }])).toBe(true);
  expect(
    hasClosedShoes([{ ...shoe, name: "Black boots", closed_toe: false }]),
  ).toBe(false);
});
it("checks every commitment and preserves the shoe requirement", () => {
  const r = {
    ...blank,
    weekly: { "1": { occasion: "Lab", later: ["Presentation"], closed: true } },
  };
  const rule = ruleFor(r, "2026-11-30", "College");
  const looks = routineLooks(SAMPLE_WARDROBE, rule, [], [], false);
  expect(looks.length).toBeGreaterThan(0);
  expect(
    looks.every(
      (o) =>
        hasClosedShoes(o.items) &&
        calculateOccasionScore(o.items, "Presentation") >= 0.6,
    ),
  ).toBe(true);
  const pair = stylePair(looks, 0);
  expect(pair?.[0].id).not.toBe(pair?.[1].id);
});
