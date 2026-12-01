import { expect, it } from "vitest";
import {
  blank,
  ruleFor,
  routineLooks,
  wearEvents,
  hasClosedShoes,
} from "../src/lib/routine";
import { SAMPLE_WARDROBE } from "../src/store/wardrobeStore";

it("keeps recurring lab rules after a single-date change", () => {
  const week = {
    weekly: { "1": { occasion: "Lab", closed: true } },
    exceptions: { "2026-11-30": { occasion: "Interview", closed: false } },
    events: [],
    skips: {},
  };
  expect(ruleFor(week, "2026-11-30", "College").occasion).toBe("Interview");
  expect(ruleFor(week, "2026-12-07", "College")).toEqual({
    occasion: "Lab",
    closed: true,
  });
  expect(ruleFor(blank, "2026-12-07", "Weekend").occasion).toBe("Weekend");
});
it("requires known closed shoes and available garments", () => {
  const shoes = {
    ...SAMPLE_WARDROBE.find((i) => i.category === "shoes")!,
    name: "Canvas sneakers",
  };
  expect(hasClosedShoes([shoes])).toBe(true);
  expect(
    hasClosedShoes([
      { ...shoes, name: "Open-toe sandal", subcategory: "sandal" },
    ]),
  ).toBe(false);
  expect(
    routineLooks(
      SAMPLE_WARDROBE.map((i) => ({
        ...i,
        in_laundry: i.category === "shoes",
      })),
      { occasion: "Lab", closed: true },
      [],
      [],
      false,
    ),
  ).toEqual([]);
});
it("recognizes a worn combination and offers variety for the same occasion", () => {
  const rule = { occasion: "College", closed: false };
  const opts = routineLooks(SAMPLE_WARDROBE, rule, [], [], false);
  const look = opts[opts.length - 1];
  const logs = look.items.map((i) => ({
    id: i.id,
    user_id: "guest",
    clothing_item_id: i.id,
    outfit_name: look.name,
    occasion: "College",
    worn_at: "2026-11-25",
    created_at: "2026-11-25T10:00:00Z",
  }));
  expect(wearEvents(logs)).toHaveLength(1);
  expect(routineLooks(SAMPLE_WARDROBE, rule, logs, [], true)[0].id).toBe(
    look.id,
  );
  expect(routineLooks(SAMPLE_WARDROBE, rule, logs, [], false)[0].id).not.toBe(
    look.id,
  );
});
