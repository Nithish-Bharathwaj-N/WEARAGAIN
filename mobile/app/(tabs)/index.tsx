import {dayOffset} from '../../src/lib/planning';
import {ruleFor,routineLooks,hasClosedShoes} from '../../src/lib/routine';
import {useRoutine} from '../../src/store/routineStore';
import {DailyRoutine} from '../../src/components/outfits/DailyRoutine';
import {wearReceipt} from '../../src/lib/wear-receipt';
import { useOccasion, occasions } from '../../src/store/occasionStore';
import { missingLook } from '../../src/lib/look-empty';
import { showActionError } from '../../src/lib/action-error';
import { localDate } from '../../src/lib/local-date';
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  Image,
  Alert,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Bell,
  Sun,
  RotateCcw,
  Heart,
  Calendar,
  SlidersHorizontal,
  Layers,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  Luggage,
  TrendingUp,
  X,
  Clock,
  CheckCircle2,
} from 'lucide-react-native';
import { useWardrobeStore } from '../../src/store/wardrobeStore';
import { useAuthStore } from '../../src/store/authStore';
import { swapOutfitPiece, generateOutfitRecommendations, OutfitRecommendation } from '../../src/lib/recommendation';
import { computeWardrobeAnalytics } from '../../src/lib/analytics';
import { fetchWeatherData } from '../../src/lib/weather';
import { WeatherData } from '../../src/types/database';
import { getClothingImageSource } from '../../src/lib/clothing-images';
import { getUpcomingFestival, getDaysUntilFestival } from '../../src/lib/festival-calendar';
import { BotanicalBackdrop } from '../../src/components/ui/BotanicalBackdrop';


export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, preferences, user } = useAuthStore();
  const {
    items,
    outfits,
    wearLogs,
    plans,
    wishlist,
    outfitRatings,
    loadWardrobe,
    syncError,
    createOutfit,
    logWear,
    planOutfit,
  } = useWardrobeStore();

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [selectedOccasion, setSelectedOccasion] = useOccasion();
  const getEmpty = (occasion:string) => missingLook(items, occasion);
  const handleEmpty = () => empty.category ? router.push({pathname: '/(tabs)/wardrobe/add', params: {category: empty.category}}) : router.push('/(tabs)/wardrobe');
  const [recIndex,setRecIndex]=useState(0);
  const [repeat,setRepeat]=useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [weatherModalOpen, setWeatherModalOpen] = useState(false);

  const [panel, setPanel] = useState<'routine'|null>(null);
  const {height,width} = useWindowDimensions();
  const compact = height < 690;
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),30000);return ()=>clearInterval(timer);},[]);
  const [manualDay,setDay]=useState<0|1|null>(null);
  const diff=manualDay ?? (now.getHours()>=17?1:0);
  const today=localDate(now), date=dayOffset(today,diff);
  const {routine,track,update}=useRoutine();
  const rule=ruleFor(routine,date,selectedOccasion);
  const saved=plans.find(p=>p.planned_date===date);
  const busyRef=React.useRef(false);
  const [working,setWorking]=useState(false);
  const conditions=useMemo(()=>{
    if(!weather || weather.weather_description==='Forecast unavailable') return undefined;
    if(!diff) return weather;
    const f=weather.forecast.find(row=>row.date===date);
    if(!f) return undefined;
    const c=weather.temperature_unit==='fahrenheit'?(f.temp_max-32)*5/9:f.temp_max;
    return {...weather,current_temperature:f.temp_max,is_hot:c>=24,is_cold:c<=14,is_rainy:f.precipitation_prob>=60};
  },[weather,diff,date]);
  const empty=getEmpty(rule.occasion);
  const greetingName = profile?.full_name ? profile.full_name.split(' ')[0] : 'there';
  const defaultLocation = preferences?.location_name || 'Salem, Tamil Nadu';

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Good Morning', emoji: '☀️' };
    if (hour < 17) return { text: 'Good Afternoon', emoji: '🌤️' };
    return { text: 'Good Evening', emoji: '🌙' };
  };
  const greeting = getGreeting();

  const analytics = useMemo(
    () => computeWardrobeAnalytics(items, wearLogs, outfits.length),
    [items, wearLogs, outfits.length]
  );

  const nextPlan = useMemo(() => {
    const todayStr = localDate();
    return [...plans]
      .filter((p) => p.planned_date >= todayStr)
      .sort((a, b) => a.planned_date.localeCompare(b.planned_date))[0];
  }, [plans]);

  useEffect(() => {
    loadWardrobe();
  }, []);

  useEffect(() => {
    let active = true;
    setWeather(null);
    fetchWeatherData(
      preferences?.latitude ?? undefined,
      preferences?.longitude ?? undefined,
      defaultLocation,
      preferences?.temperature_unit
    ).then(w => { if (active) setWeather(w); });
    return () => { active = false; };
  }, [preferences, defaultLocation]);

  const recommendations=useMemo(()=>routineLooks(items,rule,wearLogs,outfitRatings,repeat,conditions,preferences),[items,rule.occasion,rule.closed,wearLogs,outfitRatings,repeat,conditions,preferences]);
  useEffect(()=>setRecIndex(0),[date,rule.occasion,rule.closed]);
  const candidate =
    recommendations[recIndex % Math.max(1, recommendations.length)] || recommendations[0];
  const currentRec = saved ? {name:saved.outfit_name,items:saved.item_ids.flatMap(id=>items.filter(i=>i.id===id)),rationale:'Your saved plan for '+date} : candidate;
  const outfitPieces = currentRec?.items ?? [];
  const invalid=saved && (outfitPieces.length!==saved.item_ids.length || outfitPieces.some(p=>p.in_laundry || p.archived) || (rule.closed && !hasClosedShoes(outfitPieces)));
  const occasion=saved?.occasion || rule.occasion;

  async function confirmDailyLook() {
    if (busyRef.current || !currentRec || saved?.is_worn || (diff && saved)) return;
    if (invalid) {setPanel('routine');return;}
    busyRef.current=true;setWorking(true);
    try {
      const store=useWardrobeStore.getState;
      let plan=store().plans.find(p=>p.planned_date===date);
      if(plan && plan.id!==saved?.id) return;
      if(!plan) {
        const ids=outfitPieces.map(p=>p.id);
        await planOutfit(date,currentRec.name,ids,occasion);
        plan=store().plans.find(p=>p.planned_date===date && p.item_ids.length===ids.length && ids.every(id=>p.item_ids.includes(id)));
        if(!plan) throw new Error('Please reopen the day to check your plan.');
        track('ready',today);
      }
      if(!diff && !plan.is_worn) {
        await store().wearPlan(plan.id);
        track('wore',today);
        track('worn:'+date+':'+plan.item_ids.slice().sort().join(','),today);
      }
    } catch(error) {showActionError(error);}
    finally {busyRef.current=false;setWorking(false);}
  }

  const upcomingFestival = useMemo(() => {
    if (preferences?.festival_alerts_enabled === false) return null;
    return getUpcomingFestival(21);
  }, [preferences?.festival_alerts_enabled]);

  const unreadAlertsCount = (nextPlan ? 1 : 0) + (wishlist.length > 0 ? 1 : 0) + (upcomingFestival ? 1 : 0);

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />

      <View style={[home.frame,{paddingTop:insets.top+4,paddingHorizontal:width<360?10:16,gap:compact?5:10}]}>
        <View style={home.bar}><View style={{flex:1}}>
          <Text style={home.brand}>WEARAGAIN</Text>
          {!compact && <Text numberOfLines={1} style={home.sub}>{greeting.text}, {greetingName}</Text>}
        </View>
          <TouchableOpacity accessibilityLabel="Weather forecast" onPress={()=>setWeatherModalOpen(true)} style={home.pill}>
            <Sun size={16} color="#374835"/><Text style={home.label}>{weather && weather.weather_description!=='Forecast unavailable' ? weather.current_temperature+'°':'Weather'}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityLabel="Notifications" onPress={()=>setNotifModalOpen(true)} style={home.icon}><Bell size={20} color="#283B2D"/></TouchableOpacity>
        </View>
        {syncError && <TouchableOpacity onPress={()=>loadWardrobe()}><Text numberOfLines={1} style={styles.syncErrorText}>Wardrobe sync failed · Tap to retry</Text></TouchableOpacity>}
        <View style={home.hero}>
          <View style={home.bar}><View style={{flex:1,flexDirection:'row'}}>{(['Today','Tomorrow'] as const).map((label,i)=><TouchableOpacity key={label} disabled={working} accessibilityRole="button" accessibilityState={{selected:i===diff}} onPress={()=>setDay(i===0?0:1)} style={{flex:1,minHeight:42,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderBottomColor:i===diff?'#DAE9B6':'transparent'}}><Text numberOfLines={1} adjustsFontSizeToFit style={{color:i===diff?'#FFF':'#BED0BF',fontWeight:i===diff?'700':'400'}}>{label}</Text></TouchableOpacity>)}</View>
            <Text numberOfLines={1} style={{maxWidth:"38%",color:"#E7EFDE"}}>{occasion}</Text>
          </View>
          {currentRec ? <>
            <View style={home.collage}>{[outfitPieces.slice(0,1),outfitPieces.slice(1)].filter(group=>group.length).map((group,col)=>
              <View key={col} style={{flex:col===0?1.25:1,gap:4}}>{group.map(piece=>
                <View key={piece.id} style={home.tile}>
                  <Image source={getClothingImageSource(piece)} resizeMode="contain" style={{width:'100%',height:'100%'}}/>
                </View>)}</View>)}</View>
            <Text numberOfLines={1} style={home.lookName}>{currentRec.name}</Text>
          </> : <View style={home.empty}><Text style={home.lookName}>{empty.message}</Text></View>}
          {!!currentRec && <TouchableOpacity accessibilityRole="button" disabled={working || !!saved?.is_worn || (!!diff && !!saved)}
            onPress={confirmDailyLook} style={home.wear}><Text style={home.label}>{working?'Saving…':diff?(saved?'Planned for tomorrow ✓':'Plan for tomorrow'):(saved?.is_worn?'Worn today ✓':invalid?'Review outfit':'Wore it today')}</Text></TouchableOpacity>}
          <TouchableOpacity accessibilityRole="button" disabled={working} onPress={()=>setPanel('routine')} style={{alignItems:'center',justifyContent:'center',minHeight:42}}><Text style={{color:'#F4F7EA',fontWeight:'600'}}>Outfit actions →</Text></TouchableOpacity>
        </View>
        <View style={home.bar}><Text style={home.toolTitle}>Wardrobe tools</Text></View>
        <View style={home.tools}>{([
          ['Capsule Builder',Layers,'/(tabs)/profile/capsule?from=home','#DBE5D6'],
          ['Smart Shopping',ShoppingBag,'/(tabs)/profile/shopping?from=home','#ECE0CE'],
          ['Travel Capsule',Luggage,'/(tabs)/profile/travel?from=home','#DAE4E8'],
        ] as const).map(([label,Icon,path,color])=><TouchableOpacity key={label} onPress={()=>router.push(path)} style={[home.tool,{backgroundColor:color}]}>
          <Icon size={compact?17:21} color="#263C2F"/><Text numberOfLines={2} adjustsFontSizeToFit style={home.label}>{label}</Text>
        </TouchableOpacity>)}</View>
      </View>
      <Modal visible={panel!==null} animationType="slide" onRequestClose={()=>setPanel(null)}>
        <View style={[styles.modalContainer,{paddingTop:insets.top+12}]}>
          <View style={styles.modalHeader}><Text style={styles.modalTitle}>Outfit actions</Text>
          <TouchableOpacity accessibilityLabel="Close" style={home.icon} onPress={()=>setPanel(null)}><X size={20}/></TouchableOpacity></View>
          <ScrollView contentContainerStyle={{padding:16,gap:12,paddingBottom:insets.bottom+16}}>
            {panel==='routine' && <DailyRoutine weather={weather} initialDay={diff}
              selection={{index:recIndex,repeat,setIndex:setRecIndex,setRepeat,onDay:i=>setDay(i===0?0:1)}}
              onNavigate={()=>setPanel(null)}/>}
          </ScrollView>
        </View>
      </Modal>
      {/* ── Notifications Modal ────────────────────────────────────────────── */}
      <Modal
        visible={notifModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setNotifModalOpen(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: Math.max(insets.top, 20) + 12 }]}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Daily Style Digest</Text>
              <Text style={styles.modalSub}>{defaultLocation}</Text>
            </View>
            <TouchableOpacity onPress={() => setNotifModalOpen(false)} style={styles.modalCloseBtn}>
              <X size={20} color="#1A202C" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.notifList}>
            {upcomingFestival && (
              <TouchableOpacity
                style={styles.notifCard}
                onPress={() => {
                  setNotifModalOpen(false);
                  router.push('/(tabs)/outfits');
                }}
              >
                <View style={[styles.notifIcon, { backgroundColor: '#FFF5EB' }]}>
                  <Text style={{ fontSize: 18 }}>{upcomingFestival.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifTitle}>
                    {upcomingFestival.name} in {getDaysUntilFestival(upcomingFestival)} day{getDaysUntilFestival(upcomingFestival) === 1 ? '' : 's'}
                  </Text>
                  <Text style={styles.notifBody}>
                    Plan your {upcomingFestival.style.join(' / ')} look in advance.
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {nextPlan && (
              <TouchableOpacity
                style={styles.notifCard}
                onPress={() => {
                  setNotifModalOpen(false);
                  router.push('/(tabs)/planner');
                }}
              >
                <View style={styles.notifIcon}>
                  <Calendar size={18} color="#173B2A" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifTitle}>Scheduled: {nextPlan.outfit_name}</Text>
                  <Text style={styles.notifBody}>
                    Planned for {nextPlan.planned_date} ({nextPlan.occasion || 'Campus'}).
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {wishlist.length > 0 && (
              <TouchableOpacity
                style={styles.notifCard}
                onPress={() => {
                  setNotifModalOpen(false);
                  router.push('/(tabs)/profile/shopping?from=home');
                }}
              >
                <View style={[styles.notifIcon, { backgroundColor: '#FEF6E9' }]}>
                  <Clock size={18} color="#B7791F" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifTitle}>
                    {wishlist.length} Item{wishlist.length > 1 ? 's' : ''} in 30-Day Cool-Off
                  </Text>
                  <Text style={styles.notifBody}>
                    Review your shopping wishlist before buying.
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.notifCard}
              onPress={() => {
                setNotifModalOpen(false);
                router.push('/(tabs)/profile/insights?from=home');
              }}
            >
              <View style={[styles.notifIcon, { backgroundColor: '#E3EFE5' }]}>
                <TrendingUp size={18} color="#173B2A" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.notifTitle}>
                  Wardrobe Rotation at {analytics.rotationPercentage}%
                </Text>
                <Text style={styles.notifBody}>
                  {analytics.neverWornCount > 0
                    ? `${analytics.neverWornCount} items haven't been worn yet — tap to explore.`
                    : 'All active garments are in rotation!'}
                </Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Weather Forecast Modal */}
      <Modal
        visible={weatherModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setWeatherModalOpen(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: Math.max(insets.top, 20) }]}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Local Weather & Styling</Text>
              <Text style={styles.modalSub}>{defaultLocation}</Text>
            </View>
            <TouchableOpacity onPress={() => setWeatherModalOpen(false)} style={styles.modalCloseBtn}>
              <X size={20} color="#1A202C" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.notifList}>
            <View style={styles.notifCard}>
              <View style={[styles.notifIcon, { backgroundColor: '#FEF6E9' }]}>
                <Sun size={20} color="#E69526" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.notifTitle}>
                  {weather && weather.weather_description !== 'Forecast unavailable'
                    ? `${weather.current_temperature}°${weather.temperature_unit === 'fahrenheit' ? 'F' : 'C'} — ${weather.weather_description}`
                    : weather ? 'Forecast unavailable' : 'Loading forecast…'}
                </Text>
                <Text style={styles.notifBody}>
                  {!weather || weather.weather_description === 'Forecast unavailable' ? 'Weather advice requires a local forecast.' : weather.is_hot
                    ? 'Warm weather: breathable cotton/linen tops & light layers recommended.'
                    : weather?.is_cold
                      ? 'Cool weather: add an overshirt or jacket layer.'
                      : weather?.is_rainy
                        ? 'Rain expected: dark bottoms and water-friendly footwear recommended.'
                        : 'Pleasant weather: great for smart casual or cotton layers.'}
                </Text>
              </View>
            </View>

            {(weather?.forecast || []).slice(0, 7).map((day) => (
              <View key={day.date} style={[styles.notifCard, { justifyContent: 'space-between', alignItems: 'center' }]}>
                <Text style={[styles.notifTitle, { fontSize: 13 }]}>{day.date}</Text>
                <Text style={[styles.notifBody, { fontSize: 13 }]}>
                  {day.temp_min}° – {day.temp_max}°{weather?.temperature_unit === 'fahrenheit' ? 'F' : 'C'} • {day.precipitation_prob}% rain
                </Text>
              </View>
            ))}

            <TouchableOpacity
              style={[styles.notifCard, { backgroundColor: '#E3EFE5', borderColor: '#173B2A' }]}
              onPress={() => {
                setWeatherModalOpen(false);
                router.push('/(tabs)/profile/settings');
              }}
            >
              <Text style={[styles.notifTitle, { color: '#173B2A' }]}>
                Change City / Temperature Unit in Settings →
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5F0',
  },
  mainFrame: {
    flexGrow: 1,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  syncErrorBanner: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginBottom: 6,
    alignItems: 'center',
  },
  syncErrorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B91C1C',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  greetingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#12261B',
    letterSpacing: -0.3,
  },
  greetingSub: {
    fontSize: 11,
    color: '#5B6B60',
    marginTop: 1,
    fontWeight: '500',
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weatherPillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  weatherPillTemp: {
    fontSize: 12,
    fontWeight: '700',
    color: '#12261B',
    lineHeight: 14,
  },
  weatherPillDesc: {
    fontSize: 9,
    color: '#64748B',
    lineHeight: 11,
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8E1',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#173B2A',
  },
  occasionStripWrap: {
    height: 36,
    marginBottom: 8,
  },
  occasionStrip: {
    gap: 7,
    alignItems: 'center',
  },
  occasionChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE4DC',
  },
  occasionChipActive: {
    backgroundColor: '#173B2A',
    borderColor: '#173B2A',
  },
  occasionChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4A5D50',
  },
  occasionChipTextActive: {
    color: '#FFFFFF',
  },
  lookCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 14,
    marginBottom: 10,
    justifyContent: 'space-between',
    shadowColor: '#12261B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  lookCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lookCardEyebrow: {
    fontSize: 11,
    fontWeight: '600',
    color: '#5B6B60',
  },
  lookCardBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E3EFE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  matchPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#173B2A',
  },
  heartIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F5F6F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#12261B',
    marginTop: 2,
    marginBottom: 8,
  },
  garmentRow: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,

  },
  garmentBox: {
    width: '48%',
    aspectRatio: 0.88,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    padding: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  garmentImage: {
    width: '100%',
    height: '100%',
  },
  whySection: {
    backgroundColor: '#F8FAF7',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    gap: 4,
  },
  whyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  whyText: {
    flex: 1,
    fontSize: 11,
    color: '#4A5D50',
    fontWeight: '500',
  },
  wearLookBtn: {
    backgroundColor: '#173B2A',
    borderRadius: 22,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  wearLookBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 7,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#F3F5F0',
    borderRadius: 11,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#E3E8E1',
  },
  secondaryBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#173B2A',
  },
  emptyLook: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyLookText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#173B2A',
  },
  toolsSection: {
    paddingBottom: 2,
  },
  toolsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  toolsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#12261B',
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#173B2A',
  },
  toolsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toolCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  toolIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  toolCardTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#12261B',
    textAlign: 'center',
  },
  toolCardSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F3F5F0',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E3E8E1',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#12261B',
  },
  modalSub: {
    fontSize: 12,
    color: '#5B6B60',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifList: {
    padding: 20,
    gap: 12,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E3E8E1',
    gap: 12,
  },
  notifIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E3EFE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#12261B',
  },
  notifBody: {
    fontSize: 12,
    color: '#5B6B60',
    marginTop: 2,
    lineHeight: 17,
  },
});

const home=StyleSheet.create({
  frame:{flex:1,paddingBottom:8,backgroundColor:'#F8F6EE'},
  bar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  brand:{fontSize:19,fontWeight:'800',letterSpacing:1.4,color:'#24392B'},
  sub:{fontSize:13,color:'#516152'},label:{fontSize:13,fontWeight:'700',color:'#263D30'},
  hero:{flex:1,minHeight:0,padding:12,gap:8,borderRadius:22,backgroundColor:'#253E31',overflow:'hidden'},
  heading:{fontSize:22,color:'#FBF6E9',fontFamily:'serif',flexShrink:1},
  pill:{minHeight:42,paddingHorizontal:11,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:5,borderRadius:22,backgroundColor:'#EEEFE4'},
  icon:{width:44,height:44,borderRadius:22,backgroundColor:'#EFF0E7',alignItems:'center',justifyContent:'center'},
  collage:{flex:1,minHeight:0,flexDirection:'row',gap:4},tile:{flex:1,minHeight:0,backgroundColor:'#E7E3D6',borderRadius:11,overflow:'hidden'},
  lookName:{fontSize:21,fontFamily:'serif',color:'#FFFBF0',flexShrink:1},wear:{height:44,borderRadius:22,backgroundColor:'#DAE9B6',alignItems:'center',justifyContent:'center'},
  tools:{flexDirection:'row',gap:6},tool:{flex:1,minHeight:52,padding:7,borderRadius:12,justifyContent:'center',gap:3},
  toolTitle:{fontSize:21,fontFamily:'serif',color:'#263D30'},empty:{flex:1,alignItems:'center',justifyContent:'center',gap:14}
});
