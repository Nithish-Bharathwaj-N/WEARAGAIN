import React, { useMemo, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useWardrobeStore } from "../../store/wardrobeStore";
import { occasions, useOccasion } from "../../store/occasionStore";
import { dayOffset, looksFor } from "../../lib/planning";
import { Button } from "../ui/Button";
import { showActionError } from "../../lib/action-error";
import type { OutfitRecommendation } from "../../lib/recommendation";

export function WeekDraft({ start }: { start: string }) {
  const { items, plans, outfitRatings, planOutfit } = useWardrobeStore();
  const [occasion] = useOccasion();
  const [open, setOpen] = useState(false);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [pins, setPins] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<
    Record<string, OutfitRecommendation | undefined>
  >({});
  const [busy, setBusy] = useState(false);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => dayOffset(start, i)),
    [start],
  );
  const build = (dates: string[]) => {
    const next = { ...draft };
    for (const date of dates) {
      if (plans.some((p) => p.planned_date === date)) continue;
      if (!choices[date])
        setChoices((previous) => ({ ...previous, [date]: occasion }));
      const used = days
        .filter((d) => d !== date)
        .flatMap(
          (d) =>
            plans.find((p) => p.planned_date === d)?.item_ids ??
            next[d]?.items.map((i) => i.id) ??
            [],
        );
      const options = looksFor(
        items,
        choices[date] ?? occasion,
        pins[date] ? [pins[date]] : [],
        outfitRatings,
        used,
      );
      next[date] = options.find((o) => o.id !== draft[date]?.id) ?? options[0];
    }
    setDraft(next);
  };
  if (!open)
    return (
      <Button
        title="Draft a week"
        variant="outline"
        onPress={() => {
          build(days);
          setOpen(true);
        }}
      />
    );
  return (
    <View
      style={{
        padding: 12,
        gap: 8,
        backgroundColor: "white",
        borderRadius: 14,
      }}
    >
      <Text style={{ fontSize: 20, fontWeight: "700" }}>Week of {start}</Text>
      {days.map((date) => {
        const existing = plans.find((p) => p.planned_date === date);
        const look = draft[date];
        return (
          <View
            key={date}
            style={{
              borderBottomWidth: 1,
              borderColor: "#e1e4db",
              paddingVertical: 8,
              gap: 4,
            }}
          >
            <Text style={{ fontWeight: "700" }}>
              {date} · {existing ? "Scheduled" : (choices[date] ?? occasion)}
            </Text>
            {existing ? (
              <Text>{existing.outfit_name}</Text>
            ) : (
              <>
                <ScrollView horizontal contentContainerStyle={{ gap: 5 }}>
                  {occasions.map((o) => (
                    <Button
                      key={o}
                      title={o}
                      size="sm"
                      variant={
                        (choices[date] ?? occasion) === o
                          ? "primary"
                          : "outline"
                      }
                      onPress={() => {
                        setChoices({ ...choices, [date]: o });
                        setDraft({ ...draft, [date]: undefined });
                      }}
                    />
                  ))}
                </ScrollView>
                {look?.items.map((i) => (
                  <Text
                    key={i.id}
                    accessibilityRole="button"
                    onPress={() =>
                      setPins({
                        ...pins,
                        [date]: pins[date] === i.id ? "" : i.id,
                      })
                    }
                  >
                    {i.name}
                    {pins[date] === i.id ? " · Pinned" : " · Tap to pin"}
                  </Text>
                ))}
                {!look && <Text>No draft selected for this day.</Text>}
                <Button
                  title={
                    look ? "Try another for this day" : "Generate this day"
                  }
                  variant="outline"
                  size="sm"
                  onPress={() => build([date])}
                />
              </>
            )}
          </View>
        );
      })}
      <Button
        title="Save drafted days"
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          try {
            for (const d of days) {
              const look = draft[d];
              if (
                look &&
                !useWardrobeStore
                  .getState()
                  .plans.some((p) => p.planned_date === d)
              )
                await planOutfit(
                  d,
                  look.name,
                  look.items.map((i) => i.id),
                  choices[d] ?? occasion,
                );
            }
            Alert.alert(
              "Weekly draft saved",
              "Your selected looks are in the planner.",
            );
            setOpen(false);
          } catch (e) {
            showActionError(e);
          } finally {
            setBusy(false);
          }
        }}
      />
      <Button
        title="Close draft"
        variant="outline"
        onPress={() => setOpen(false)}
      />
    </View>
  );
}
