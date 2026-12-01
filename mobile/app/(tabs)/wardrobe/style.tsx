import React, { useMemo, useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useWardrobeStore } from "../../../src/store/wardrobeStore";
import { useOccasion, occasions } from "../../../src/store/occasionStore";
import { localDate } from "../../../src/lib/local-date";
import { looksFor, dayOffset } from "../../../src/lib/planning";
import {
  getClothingImageSource,
  getWishlistImageSource,
} from "../../../src/lib/clothing-images";
import { Button } from "../../../src/components/ui/Button";
import { showActionError } from "../../../src/lib/action-error";
import type { ClothingItem } from "../../../src/types/database";

export default function StylePiece() {
  const { piece, laundry, wish } = useLocalSearchParams<{
    piece?: string;
    laundry?: string;
    wish?: string;
  }>();
  const { items, wishlist, outfitRatings, planOutfit, updateItem } =
    useWardrobeStore();
  const [occasion, select] = useOccasion();
  const [pin, setPin] = useState("");
  const [date, setDate] = useState(localDate());
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const width = useWindowDimensions().width;
  const candidate = wishlist.find((w) => w.id === wish);
  const wardrobe = useMemo(() => {
    if (!candidate) return items;
    const preview: ClothingItem = {
      id: candidate.id,
      user_id: "preview",
      name: candidate.name,
      category: candidate.category,
      primary_color: "",
      secondary_colors: [],
      style: [],
      season: [],
      formality: 2,
      archived: false,
      favorite: false,
      image_url: candidate.image_url ?? null,
      created_at: "",
    };
    return [...items, preview];
  }, [items, candidate]);
  const anchor = wardrobe.find((i) => i.id === (piece ?? wish));
  const looks = useMemo(
    () =>
      anchor
        ? looksFor(
            wardrobe,
            occasion,
            [anchor.id, ...(pin ? [pin] : [])],
            outfitRatings,
          )
        : [],
    [wardrobe, occasion, anchor, pin, outfitRatings],
  );
  if (laundry)
    return (
      <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
        <Text>Choose the pieces going into laundry.</Text>
        {items
          .filter((i) => laundry.split(",").includes(i.id))
          .map((i) => (
            <Button
              key={i.id}
              variant="outline"
              title={i.name + (i.in_laundry ? " · In laundry" : " · Available")}
              onPress={() =>
                updateItem(i.id, { in_laundry: !i.in_laundry }).catch(
                  showActionError,
                )
              }
            />
          ))}
        <Button title="Done" onPress={() => router.back()} />
      </ScrollView>
    );
  if (!anchor)
    return (
      <Text style={{ padding: 20 }}>This piece is no longer available.</Text>
    );
  const same = items.filter(
    (i) => i.category === anchor.category && !i.archived,
  );
  return (
    <ScrollView
      contentContainerStyle={{
        padding: 16,
        gap: 12,
        backgroundColor: "#f6f6ef",
      }}
    >
      <Text style={{ fontSize: 25, fontWeight: "700", color: "#173b2a" }}>
        {anchor.name}
      </Text>
      {candidate && (
        <Text>
          Wishlist preview · You own {same.length} available or stored pieces in
          this category.{" "}
          {same.length
            ? same
                .slice(0, 3)
                .map((i) => i.name)
                .join(", ") + ". "
            : ""}
          Color and dressiness need confirmation.
        </Text>
      )}
      <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
        {occasions.map((o) => (
          <Button
            key={o}
            title={o}
            variant={occasion === o ? "primary" : "outline"}
            onPress={() => select(o)}
          />
        ))}
      </ScrollView>
      {!candidate && (
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
          {Array.from({ length: 14 }, (_, i) => dayOffset(localDate(), i)).map(
            (d) => (
              <Button
                key={d}
                title={d === localDate() ? "Today" : d.slice(5)}
                variant={date === d ? "primary" : "outline"}
                onPress={() => setDate(d)}
              />
            ),
          )}
        </ScrollView>
      )}
      {pin && (
        <Button
          title="Release second piece"
          variant="outline"
          onPress={() => setPin("")}
        />
      )}
      {!looks.length && (
        <Text>
          No available combination fits these pieces and this occasion.
        </Text>
      )}
      <ScrollView horizontal contentContainerStyle={{ gap: 10 }}>
        {looks.map((look, index) => (
          <View
            key={look.id}
            style={{
              width: Math.max(155, Math.min(290, (width - 44) / 2)),
              backgroundColor: "white",
              borderRadius: 14,
              padding: 10,
              gap: 7,
            }}
          >
            <Text style={{ fontWeight: "700" }}>Look {index + 1}</Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "flex-start",
              }}
            >
              {[...look.items]
                .sort(
                  (a, b) =>
                    [
                      "tops",
                      "dresses",
                      "outerwear",
                      "bottoms",
                      "shoes",
                      "accessories",
                    ].indexOf(a.category) -
                    [
                      "tops",
                      "dresses",
                      "outerwear",
                      "bottoms",
                      "shoes",
                      "accessories",
                    ].indexOf(b.category),
                )
                .map((i) => (
                  <TouchableOpacity
                    key={i.id}
                    disabled={i.id === anchor.id}
                    accessibilityLabel={"Lock " + i.name}
                    onPress={() => setPin(pin === i.id ? "" : i.id)}
                    style={{
                      width:
                        i.category === "outerwear" ||
                        (i.category === "tops" &&
                          look.items.some((p) => p.category === "outerwear"))
                          ? "50%"
                          : "100%",
                      padding: 2,
                    }}
                  >
                    <Image
                      source={
                        candidate && i.id === candidate.id
                          ? getWishlistImageSource(candidate)
                          : getClothingImageSource(i)
                      }
                      resizeMode="contain"
                      style={{
                        width: "100%",
                        height:
                          i.category === "dresses"
                            ? 155
                            : i.category === "shoes"
                              ? 62
                              : 92,
                      }}
                    />
                    <Text style={{ fontSize: 12 }}>
                      {i.name}
                      {i.id === anchor.id || i.id === pin ? " · Locked" : ""}
                    </Text>
                  </TouchableOpacity>
                ))}
            </View>
            {!candidate && (
              <Button
                title="Plan look"
                disabled={saving}
                onPress={async () => {
                  setSaving(true);
                  try {
                    await planOutfit(
                      date,
                      look.name,
                      look.items.map((i) => i.id),
                      occasion,
                    );
                    Alert.alert("Look planned", date);
                    router.back();
                  } catch (e) {
                    showActionError(e);
                  } finally {
                    setSaving(false);
                  }
                }}
              />
            )}
          </View>
        ))}
      </ScrollView>
    </ScrollView>
  );
}
