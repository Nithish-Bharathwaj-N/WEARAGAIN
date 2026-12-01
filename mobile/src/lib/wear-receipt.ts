import { Alert } from "react-native";
import { router } from "expo-router";
import { useWardrobeStore } from "../store/wardrobeStore";
import { showActionError } from "./action-error";

export function wearReceipt(ids: string[], name: string) {
  const store = useWardrobeStore.getState();
  const pieces = store.wearLogs
    .filter((l) => ids.includes(l.id))
    .map((l) => l.clothing_item_id)
    .filter(Boolean);
  Alert.alert("Wear recorded", name, [
    { text: "Done" },
    {
      text: "Undo wear",
      onPress: () => store.undoWear(ids).catch(showActionError),
    },
    {
      text: "Choose laundry",
      onPress: () =>
        router.push({
          pathname: "/(tabs)/wardrobe/style",
          params: { laundry: pieces.join(",") },
        }),
    },
  ]);
}
