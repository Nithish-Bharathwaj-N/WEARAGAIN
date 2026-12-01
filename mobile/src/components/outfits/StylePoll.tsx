import React, { useState } from "react";
import { Image, Text, View } from "react-native";
import { Button } from "../ui/Button";
import type { OutfitRecommendation } from "../../lib/recommendation";
import { getClothingImageSource } from "../../lib/clothing-images";
import { stylePair, voteFor } from "../../lib/style-choices";
import { useRoutine } from "../../store/routineStore";
export function StylePoll({
  looks,
  occasion,
}: {
  looks: OutfitRecommendation[];
  occasion: string;
}) {
  const { update } = useRoutine();
  const [step, next] = useState(0);
  const [last, setLast] = useState("");
  const pair = stylePair(looks, step);
  const pick = (side: 0 | 1 | "neither") => {
    if (!pair) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    const vote = voteFor(
      occasion,
      pair[0].items.map((i) => i.id),
      pair[1].items.map((i) => i.id),
      side,
    );
    update((r) => ({ ...r, votes: { ...r.votes, [id]: vote } }));
    setLast(id);
    next((s) => s + 1);
  };
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontWeight: "700" }}>
        Which would you wear for {occasion}?
      </Text>
      {pair ? (
        <>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {pair.map((o, n) => (
              <View
                key={o.id}
                style={{ flex: 1, backgroundColor: "white", padding: 8 }}
              >
                {o.items.map((i) => (
                  <View key={i.id}>
                    <Image
                      source={getClothingImageSource(i)}
                      resizeMode="contain"
                      style={{ height: 64, width: "100%" }}
                    />
                    <Text>{i.name}</Text>
                  </View>
                ))}
                <Button
                  size="sm"
                  title={"Choose " + (n ? "B" : "A")}
                  onPress={() => pick(n === 0 ? 0 : 1)}
                />
              </View>
            ))}
          </View>
          <Button
            size="sm"
            variant="outline"
            title="Neither"
            onPress={() => pick("neither")}
          />
          <Button
            size="sm"
            variant="outline"
            title="Skip pair"
            onPress={() => next((s) => s + 1)}
          />
        </>
      ) : (
        <Text>Add another compatible piece to compare two looks.</Text>
      )}
      {!!last && (
        <Button
          size="sm"
          variant="outline"
          title="Undo last choice"
          onPress={() => {
            update((r) => {
              const votes = { ...r.votes };
              delete votes[last];
              return { ...r, votes };
            });
            setLast("");
          }}
        />
      )}
    </View>
  );
}
