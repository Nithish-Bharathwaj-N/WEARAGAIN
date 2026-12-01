import React, { useState } from "react";
import { Share, Text, TextInput, View } from "react-native";
import { useRoutine } from "../../store/routineStore";
import { Button } from "../ui/Button";
import { dayOffset } from "../../lib/planning";
import { showActionError } from "../../lib/action-error";
const outcomes = [
  "Wore first suggestion",
  "Wore after one swap",
  "Wore after more changes",
  "Abandoned",
];
export function MorningDiary({ today }: { today: string }) {
  const { routine, update } = useRoutine();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);
  const entry = routine.pilot?.[date];
  const days = routine.pilotStart
    ? Array.from({ length: 7 }, (_, i) => dayOffset(routine.pilotStart!, i))
    : [];
  const save = (outcome: string, reason: string) =>
    update((r) => ({
      ...r,
      pilot: { ...r.pilot, [date]: { outcome, reason } },
    }));
  return (
    <View style={{ gap: 6 }}>
      <Button
        title={open ? "Close morning diary" : "Seven-morning diary"}
        size="sm"
        variant="outline"
        onPress={() => setOpen(!open)}
      />
      {open && (
        <>
          {!days.length ? (
            <>
              <Text>
                For one week, record what happened after seeing the first
                suggestion. Your answers stay on this device unless you share
                them.
              </Text>
              <Button
                title="Start my week"
                onPress={() => {
                  update((r) => ({ ...r, pilotStart: today, pilot: {} }));
                  setDate(today);
                }}
              />
            </>
          ) : (
            <>
              <Text>
                {days[0]} – {days[6]} ·{" "}
                {Object.keys(routine.pilot ?? {}).length}/7 mornings recorded
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                {days
                  .filter((d) => d <= today)
                  .map((d) => (
                    <Button
                      key={d}
                      title={d.slice(5)}
                      variant={date === d ? "primary" : "outline"}
                      size="sm"
                      onPress={() => setDate(d)}
                    />
                  ))}
              </View>
              {days.includes(date) && date <= today && (
                <>
                  <Text>What happened on {date}?</Text>
                  {outcomes.map((o) => (
                    <Button
                      key={o}
                      title={o}
                      size="sm"
                      variant={entry?.outcome === o ? "primary" : "outline"}
                      onPress={() => save(o, entry?.reason ?? "")}
                    />
                  ))}
                  {entry && (
                    <TextInput
                      accessibilityLabel="Reason in your own words"
                      placeholder="Why? In your own words (optional)"
                      value={entry.reason}
                      onChangeText={(v) => save(entry.outcome, v)}
                      multiline
                    />
                  )}
                </>
              )}
              <Button
                title="Share diary summary"
                size="sm"
                variant="outline"
                onPress={() =>
                  Share.share({
                    message: [
                      "WEARAGAIN morning diary",
                      ...days.map((d) => {
                        const e = routine.pilot?.[d];
                        return (
                          d +
                          " — " +
                          (e
                            ? e.outcome + (e.reason ? " · " + e.reason : "")
                            : "No entry")
                        );
                      }),
                    ].join("\n"),
                  }).catch(showActionError)
                }
              />
            </>
          )}
        </>
      )}
    </View>
  );
}
