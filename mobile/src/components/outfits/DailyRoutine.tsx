import React, { useEffect, useMemo, useState } from "react";
import { Alert, AppState, Image, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../ui/Button";
import { useRoutine } from "../../store/routineStore";
import { useWardrobeStore } from "../../store/wardrobeStore";
import { useAuthStore } from "../../store/authStore";
import { useOccasion, occasions } from "../../store/occasionStore";
import {
  ruleFor,
  routineLooks,
  hasClosedShoes,
  type Rule,
} from "../../lib/routine";
import { dayOffset } from "../../lib/planning";
import { localDate } from "../../lib/local-date";
import { getClothingImageSource } from "../../lib/clothing-images";
import { showActionError } from "../../lib/action-error";
import type { WeatherData } from "../../types/database";

const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function DailyRoutine({ weather, initialDay, selection, onNavigate }: { weather: WeatherData | null; initialDay?:number; onNavigate?:()=>void; selection?:{index:number;repeat:boolean;setIndex:(i:number)=>void;setRepeat:(v:boolean)=>void;onDay:(i:number)=>void} }) {
  const router = useRouter();
  const { routine, update, track } = useRoutine();
  const [overrideDate, setOverrideDate] = useState<string | null>(null);
  const {
    items,
    plans,
    wearLogs,
    outfitRatings,
    planOutfit,
    wearPlan,
    replacePlanItems,
    removePlan,
  } = useWardrobeStore();
  const { preferences, user } = useAuthStore();
  const [fallback] = useOccasion();
  const [now, setNow] = useState(() => new Date());
  const [offset, setOffset] = useState<number | null>(initialDay ?? null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 60000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") tick();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  const today = localDate(now);
  const diff = offset ?? (now.getHours() >= 17 ? 1 : 0);
  const date = dayOffset(today, diff);
  const rule = ruleFor(routine, date, fallback);
  const [edit, setEdit] = useState(false);
  const [single, setSingle] = useState(false);
  const [dow, setDow] = useState(1);
  const [localRepeat, setLocalRepeat] = useState(false);
  const [localIndex, setLocalIndex] = useState(0);
  const repeat=selection?.repeat ?? localRepeat, index=selection?.index ?? localIndex;
  const setRepeat=selection?.setRepeat ?? setLocalRepeat, setIndex=selection?.setIndex ?? setLocalIndex;
  const [chooseOccasion,setChooseOccasion]=useState(false);
  const [busy, setBusy] = useState(false);
  const [skip, setSkip] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => {
    track("opened", today);
  }, [today, user?.id]);
  const saved = plans.find((p) => p.planned_date === date);
  const forecast = weather?.forecast.find((f) => f.date === date);
  const conditions = useMemo(() => {
    if (!weather || weather.weather_description === "Forecast unavailable")
      return undefined;
    if (diff === 0) return weather;
    if (!forecast) return undefined;
    const c =
      weather.temperature_unit === "fahrenheit"
        ? ((forecast.temp_max - 32) * 5) / 9
        : forecast.temp_max;
    return {
      ...weather,
      current_temperature: forecast.temp_max,
      is_hot: c >= 24,
      is_cold: c <= 14,
      is_rainy: forecast.precipitation_prob >= 60,
    };
  }, [diff, forecast, weather]);
  const effectiveRule = { ...rule, occasion: saved?.occasion ?? rule.occasion };
  const options = useMemo(
    () =>
      routineLooks(
        items,
        effectiveRule,
        wearLogs,
        outfitRatings,
        repeat,
        conditions,
        preferences,
      ),
    [
      items,
      effectiveRule.occasion,
      rule.closed,
      wearLogs,
      outfitRatings,
      repeat,
      conditions,
      preferences,
    ],
  );
  useEffect(() => {
    if(!selection) setIndex(0);
    setSwap(false);
  }, [date, rule.occasion, rule.closed]);
  const candidate = options[index % Math.max(options.length, 1)];
  const pieces = saved
    ? saved.item_ids.flatMap((id) => items.filter((i) => i.id === id))
    : (candidate?.items ?? []);
  const invalid =
    !!saved &&
    (pieces.length !== saved.item_ids.length ||
      pieces.some((i) => i.in_laundry || i.archived) ||
      (rule.closed && !hasClosedShoes(pieces)));
  const lookKey = date + ":" + pieces.map(i => i.id).sort().join(",");
  useEffect(() => {
    if (!saved && candidate) track("seen:" + lookKey,today);
  },[lookKey,today,user?.id,Boolean(saved)]);
  const seen = new Set(routine.events.filter(e=>e.slice(11).startsWith("seen:")).map(e=>e.slice(16)));
  const worn = new Set(routine.events.filter(e=>e.slice(11).startsWith("worn:")).map(e=>e.slice(16)));
  const activeDays = routine.events.filter(e=>e.endsWith(" opened")).map(e=>e.slice(0,10)).sort();
  const weekTwo = activeDays.length>0 && activeDays.some(d=>d>=dayOffset(activeDays[0],7) && d<dayOffset(activeDays[0],14));
  const [swap, setSwap] = useState(false);
  const targetDate = overrideDate ?? date;
  const shownRule = single
    ? ruleFor(routine, targetDate, fallback)
    : (routine.weekly[String(dow)] ?? { occasion: fallback, closed: false });
  const setRule = (v: Rule) => {
    const section = single ? "exceptions" : "weekly";
    update((r) => ({
      ...r,
      [section]: { ...r[section], [single ? targetDate : dow]: v },
    }));
    setIndex(0);
  };
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      showActionError(e);
    } finally {
      setBusy(false);
    }
  };
  const removeSaved = () =>
    saved &&
    Alert.alert("Change this plan?", saved.outfit_name, [
      { text: "Keep plan" },
      { text: "Remove plan", onPress: () => run(() => removePlan(saved.id)) },
    ]);
  return (
    <View
      style={{
        padding: 16,
        gap: 10,
        marginBottom: 14,
        borderRadius: 18,
        backgroundColor: "#f2f4ea",
      }}
    >
      <View style={{ flexDirection: "row", gap: 8 }}>
        {["Today", "Tomorrow"].map((t, i) => (
          <Button
            key={t}
            title={t}
            size="sm"
            variant={diff === i ? "primary" : "outline"}
            onPress={() => {
              selection?.onDay(i);
              setOffset(i);
              setSwap(false);
              setSkip(false);
              setIndex(0);
            }}
          />
        ))}
      </View>
      <Text style={{ fontSize: 21, fontWeight: "700" }}>
        {saved?.occasion ?? rule.occasion} · {date.slice(5)}
      </Text>
      {!!(saved?.outfit_name || candidate?.name) && <Text>{saved?.outfit_name ?? candidate?.name}</Text>}
      {!saved && <Button size="sm" variant="outline" title="Change occasion" onPress={()=>setChooseOccasion(!chooseOccasion)}/>}
      {chooseOccasion && !saved && <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{occasions.map(o=><Button key={o} title={o} size="sm" onPress={()=>{
        update(r=>({...r,exceptions:{...r.exceptions,[date]:{...rule,occasion:o}}})); setChooseOccasion(false);setIndex(0);
      }}/>)}</View>}
      {!user &&
        pieces.some((i) => /^(sample|item)-(?:[1-9]|1[0-3])$/.test(i.id)) && (
          <Text>Includes sample garments</Text>
        )}
      <Text>
        {saved
          ? saved.is_worn
            ? "Recorded as worn"
            : "Your saved outfit"
          : rule.closed
            ? "Closed-toe shoes required"
            : "Suggested from your available wardrobe"}
        {conditions && conditions.is_rainy ? " · Rain expected" : ""}
      </Text>
      <ScrollView horizontal>
        {pieces.map((i) => (
          <View key={i.id} style={{ width: 96, padding: 3 }}>
            <Image
              source={getClothingImageSource(i)}
              resizeMode="contain"
              style={{ height: 88, width: "100%" }}
            />
            <Text numberOfLines={2}>
              {i.name}
              {i.in_laundry ? " · Laundry" : ""}
            </Text>
          </View>
        ))}
      </ScrollView>
      {!saved && (
        <>
          <Text>
            {candidate?.rationale ??
              (rule.closed
                ? "No complete look with confirmed closed-toe shoes. Review the shoe type or choose another occasion."
                : "Add a top and bottom or a dress to get started.")}
          </Text>
          <Button
            title={diff ? "Ready for tomorrow" : "Save today’s look"}
            disabled={busy || !candidate}
            onPress={() =>
              run(async () => {
                if (
                  useWardrobeStore
                    .getState()
                    .plans.some((p) => p.planned_date === date)
                )
                  return;
                await planOutfit(
                  date,
                  candidate.name,
                  candidate.items.map((i) => i.id),
                  rule.occasion,
                );
                track("ready", today);
              })
            }
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            <Button
              title={repeat ? "Repeat a favorite ✓" : "Repeat a favorite"}
              size="sm"
              variant="outline"
              onPress={() => {
                setRepeat(true);
                setIndex(0);
              }}
            />
            <Button
              title="Give me variety"
              size="sm"
              variant="outline"
              onPress={() => {
                setRepeat(false);
                setIndex(repeat ? 0 : index + 1);
                setSkip(true);
              }}
            />
          </View>
          {skip && (
            <>
              <Text>Why skip this look? (optional)</Text>
              <ScrollView horizontal>
                {[
                  "Wrong occasion",
                  "Uncomfortable",
                  "Unavailable",
                  "Not my style",
                ].map((k) => (
                  <Button
                    key={k}
                    size="sm"
                    title={k}
                    variant="outline"
                    onPress={() => {
                      update((r) => ({
                        ...r,
                        skips: { ...r.skips, [k]: (r.skips[k] ?? 0) + 1 },
                      }));
                      setSkip(false);
                    }}
                  />
                ))}
              </ScrollView>
            </>
          )}
        </>
      )}
      {!saved && candidate && <><Button title={swap?'Close swaps':'Swap a piece'} size="sm" variant="outline" onPress={()=>setSwap(!swap)}/>
        {swap && pieces.map(target=><Button key={target.id} title={'Replace '+target.name} size="sm" onPress={()=>{
          const keep=pieces.filter(i=>i.id!==target.id);
          const next=options.findIndex(o=>o.items.length===pieces.length && keep.every(k=>o.items.some(i=>i.id===k.id)) && !o.items.some(i=>i.id===target.id) && o.items.some(i=>i.category===target.category));
          if(next<0) return Alert.alert('No compatible swap','Try another look or add a garment in this category.');
          setIndex(next);setSwap(false);
        }}/>)}</>}
      {!!pieces.length && !invalid && <Button title="Save to lookbook" size="sm" variant="outline" disabled={busy} onPress={()=>run(async()=>{
        await useWardrobeStore.getState().createOutfit(saved?.outfit_name ?? candidate?.name ?? rule.occasion,pieces.map(i=>i.id),effectiveRule.occasion);
        Alert.alert('Saved to lookbook');
      })}/>}
      <Button title="Open outfit studio" size="sm" variant="outline" onPress={()=>{onNavigate?.();router.push('/(tabs)/outfits/studio');}}/>
      {saved && !saved.is_worn && (
        <>
          {invalid && (
            <Text>
              A piece or dress requirement has changed. Review a replacement.
            </Text>
          )}
          {!diff && (
            <Button
              title="Wore it"
              disabled={busy || invalid}
              onPress={() =>
                run(async () => {
                  await wearPlan(saved.id);
                  track("wore", today);
                  track("worn:"+lookKey,today);
                })
              }
            />
          )}
          <Button
            title={invalid ? "Review replacement" : "Swap a piece"}
            variant="outline"
            onPress={() => setSwap(!swap)}
          />
          {swap &&
            pieces.map((target) => (
              <Button
                key={target.id}
                title={"Replace " + target.name}
                size="sm"
                variant="outline"
                onPress={() => {
                  const keep = saved.item_ids.filter((id) => id !== target.id);
                  const match = options.find(
                    (o) =>
                      o.items.length === saved.item_ids.length &&
                      keep.every((id) => o.items.some((i) => i.id === id)) &&
                      o.items.some(
                        (i) =>
                          i.category === target.category && i.id !== target.id,
                      ),
                  );
                  if (!match)
                    return Alert.alert(
                      "No compatible swap",
                      "Try changing the plan while keeping the original saved.",
                    );
                  Alert.alert(
                    "Use this replacement?",
                    match.items.map((i) => i.name).join(" + "),
                    [
                      { text: "Keep original" },
                      {
                        text: "Use replacement",
                        onPress: () =>
                          run(async () => {
                            await replacePlanItems(
                              saved.id,
                              match.items.map((i) => i.id),
                            );
                            setSwap(false);
                          }),
                      },
                    ],
                  );
                }}
              />
            ))}
          <Button
            title="Plans changed"
            size="sm"
            variant="outline"
            onPress={removeSaved}
          />
        </>
      )}
      <Button
        title={edit ? "Close timetable" : "Edit timetable"}
        variant="outline"
        size="sm"
        onPress={() => setEdit(!edit)}
      />
      {edit && (
        <>
          <Button
            title={
              single
                ? "Editing this date · Switch to weekly"
                : "Editing weekly · Switch to this date"
            }
            variant="outline"
            size="sm"
            onPress={() => setSingle(!single)}
          />
          {single && (
            <ScrollView horizontal>
              {Array.from({ length: 28 }, (_, i) => dayOffset(today, i)).map(
                (d) => (
                  <Button
                    key={d}
                    size="sm"
                    title={d.slice(5)}
                    variant={targetDate === d ? "primary" : "outline"}
                    onPress={() => setOverrideDate(d)}
                  />
                ),
              )}
            </ScrollView>
          )}
          {!single && (
            <ScrollView horizontal>
              {labels.map((d, i) => (
                <Button
                  key={d}
                  title={d}
                  size="sm"
                  variant={dow === i ? "primary" : "outline"}
                  onPress={() => setDow(i)}
                />
              ))}
            </ScrollView>
          )}
          <ScrollView horizontal>
            {[...occasions, "Lecture", "Lab", "Internship", "Interview"].map(
              (o) => (
                <Button
                  key={o}
                  title={o}
                  size="sm"
                  variant={shownRule.occasion === o ? "primary" : "outline"}
                  onPress={() => setRule({ ...shownRule, occasion: o })}
                />
              ),
            )}
          </ScrollView>
          <Button
            title={
              "Require closed-toe shoes · " + (shownRule.closed ? "On" : "Off")
            }
            variant="outline"
            onPress={() => setRule({ ...shownRule, closed: !shownRule.closed })}
          />
          <Button
            title={single ? "Clear date override" : "Clear weekday"}
            size="sm"
            variant="outline"
            onPress={() => {
              const section = single ? "exceptions" : "weekly";
              update((r) => {
                const next = { ...r[section] };
                delete next[single ? targetDate : dow];
                return { ...r, [section]: next };
              });
            }}
          />
        </>
      )}
      <Button
        title="Start with wardrobe photos"
        size="sm"
        variant="outline"
        onPress={() => {onNavigate?.();router.push("/(tabs)/wardrobe/quick-start");}}
      />
      <Text onPress={() => setMore(!more)} accessibilityRole="button">
        My activity {more ? "−" : "+"}
      </Text>
      {more && (
        <Text>
          {routine.events.filter((e) => e.endsWith(" opened")).length} active
          days · {routine.events.filter((e) => e.endsWith(" ready")).length}{" "}
          planning days ·{" "}
          {routine.events.filter((e) => e.endsWith(" wore")).length}{" "}
          wear-confirmation days. {Array.from(seen).filter(k=>worn.has(k)).length} of {seen.size} displayed date-and-outfit combinations confirmed worn here. Second-week return: {weekTwo?"yes":"not observed"}.{" "}
          {routine.firstSessionSeconds !== undefined
            ? "First photo session: " +
              routine.firstSessionSeconds +
              " seconds. "
            : ""}{" "}
          {Object.entries(routine.skips)
            .map(([k, v]) => k + ": " + v)
            .join(" · ")}
        </Text>
      )}
    </View>
  );
}
