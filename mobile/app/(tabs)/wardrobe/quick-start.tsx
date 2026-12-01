import {StylePoll} from "../../../src/components/outfits/StylePoll";
import React, { useState } from "react";
import { Alert, Image, ScrollView, Text, TextInput, View } from "react-native";
import * as Picker from "expo-image-picker";
import { Button } from "../../../src/components/ui/Button";
import { useWardrobeStore } from "../../../src/store/wardrobeStore";
import { useRoutine } from "../../../src/store/routineStore";
import { useOccasion } from "../../../src/store/occasionStore";
import { localDate } from "../../../src/lib/local-date";
import { generateOutfitRecommendations } from "../../../src/lib/recommendation";
import { recognizeClothingImage } from "../../../src/lib/ai-provider";
import { showActionError } from "../../../src/lib/action-error";
import type { ClothingItem } from "../../../src/types/database";
import { useRouter } from "expo-router";

type Slot = {
  category: "tops" | "bottoms" | "shoes";
  label: string;
  uri: string;
  name: string;
  color: string;
  type: string;
  formality: number;
  saved?: string;
};
const initial: Slot[] = (["tops", "bottoms", "shoes"] as const).map(
  (category, i) => ({
    category,
    label: ["Top", "Bottom", "Shoes (optional)"][i],
    uri: "",
    name: "",
    color: "",
    type: "",
    formality: 2,
  }),
);
export default function QuickStart() {
  const [slots, setSlots] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [start] = useState(Date.now);
  const router = useRouter();
  const { items, addItem, planOutfit } = useWardrobeStore();
  const [occasion] = useOccasion();
  const { track, update } = useRoutine();
  const change = (index: number, patch: Partial<Slot>) =>
    setSlots((old) =>
      old.map((i, n) => (n === index ? { ...i, ...patch } : i)),
    );
  const photo = async (n: number, camera: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
        Alert.alert(
          "Camera access needed",
          "Choose a photo from your gallery instead.",
        );
        return;
      }
      const result = camera
        ? await Picker.launchCameraAsync({ quality: 0.8 })
        : await Picker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
          });
      if (result.canceled) return;
      const asset = result.assets[0];
      change(n, {
        uri: asset.uri,
        name: "",
        color: "",
        type: "",
        formality: 2,
      });
      const rec = await recognizeClothingImage(asset.uri, {
        originalFileName: asset.fileName ?? "",
      });
      change(n, {
        name: rec.name ?? "",
        color: rec.primaryColor === "unspecified" ? "" : rec.primaryColor,
        type: rec.subcategory ?? "",
        formality: rec.formality ?? 2,
      });
    } catch (e) {
      showActionError(e);
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      for (let n = 0; n < slots.length; n++) {
        const s = slots[n];
        if (!s.uri || s.saved) continue;
        const item = await addItem({
          user_id: "current",
          category: s.category,
          name:
            s.name.trim() ||
            [s.color, s.type || s.label.replace(" (optional)", "")]
              .filter(Boolean)
              .join(" "),
          primary_color: s.color.trim(),
          subcategory: s.type,
          style: [],
          season: [],
          secondary_colors: [],
          formality: s.formality,
          favorite: false,
          archived: false,
          image_url: s.uri,
        });
        change(n, { saved: item.id });
      }
      setDone(true);
      track("photo start", localDate());
    } catch (e) {
      showActionError(e);
    } finally {
      setBusy(false);
    }
  };
  const [personalize,setPersonalize]=useState(false);
  const choices=React.useMemo(()=>done&&personalize?generateOutfitRecommendations(items.filter(i=>!(/^(sample|item)-(?:[1-9]|1[0-3])$/.test(i.id))),{occasion,returnAll:true,limit:24}):[],[done,personalize,items,occasion]);
  const selected = items.filter((i) => slots.some((s) => s.saved === i.id));
  const look = done
    ? generateOutfitRecommendations(selected, { occasion, limit: 1 })[0]
    : undefined;
  React.useEffect(() => {
    if (look)
      update((r) =>
        r.firstSessionSeconds !== undefined
          ? r
          : {
              ...r,
              firstSessionSeconds: Math.round((Date.now() - start) / 1000),
            },
      );
  }, [done, !!look]);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 18, gap: 12 }}
    >
      <Text style={{ fontSize: 23, fontWeight: "700" }}>
        {done ? "Your first pieces" : "Build a look from photos"}
      </Text>
      <Text>
        {done
          ? "Your garments are in the wardrobe."
          : "Add a top and bottom. Include shoes if you want a complete look."}
      </Text>
      {slots.map((s, n) => (
        <View
          key={s.category}
          style={{
            padding: 12,
            backgroundColor: "white",
            borderRadius: 12,
            gap: 6,
          }}
        >
          <Text style={{ fontWeight: "700" }}>
            {s.label}
            {s.saved ? " · Saved" : ""}
          </Text>
          {s.uri && (
            <Image
              source={{ uri: s.uri }}
              style={{ width: "100%", height: 110 }}
              resizeMode="contain"
            />
          )}
          {!s.saved && !done && (
            <>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button
                  disabled={busy}
                  title="Camera"
                  onPress={() => photo(n, true)}
                />
                <Button
                  disabled={busy}
                  variant="outline"
                  title="Gallery"
                  onPress={() => photo(n, false)}
                />
              </View>
              {s.uri && (
                <>
                  <Text>Garment name</Text>
                  <TextInput
                    editable={!busy}
                    accessibilityLabel="Garment name"
                    placeholder={s.label}
                    value={s.name}
                    onChangeText={(name) => change(n, { name })}
                  />
                  <Text>Main color</Text>
                  <TextInput
                    editable={!busy}
                    accessibilityLabel="Main color"
                    placeholder="e.g. navy"
                    value={s.color}
                    onChangeText={(color) => change(n, { color })}
                  />
                </>
              )}
            </>
          )}
        </View>
      ))}
      {!done ? (
        <Button
          title={busy ? "Working…" : "Save pieces and see my look"}
          disabled={busy || !slots[0].uri || !slots[1].uri}
          onPress={save}
        />
      ) : (
        <>
          <Text style={{ fontWeight: "700" }}>
            {look?.name ?? "Try another combination"}
          </Text>
          <Text>
            {look?.rationale ??
              "These pieces are saved. Open your wardrobe to add an alternative or correct the garment details."}
          </Text>
          {look && (
            <Button
              title="Plan for today"
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  await planOutfit(
                    localDate(),
                    look.name,
                    look.items.map((i) => i.id),
                    occasion,
                  );
                  track("ready", localDate());
                  router.replace("/(tabs)/planner");
                } catch (e) {
                  showActionError(e);
                } finally {
                  setBusy(false);
                }
              }}
            />
          )}
          <Button title="Compare styles from my wardrobe" variant="outline" onPress={()=>setPersonalize(!personalize)}/>
          {personalize&&<StylePoll looks={choices} occasion={occasion}/>}
          <Button
            title="Open wardrobe"
            variant="outline"
            onPress={() => router.replace("/(tabs)/wardrobe")}
          />
        </>
      )}
    </ScrollView>
  );
}
