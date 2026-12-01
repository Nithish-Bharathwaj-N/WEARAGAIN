import { ClothingItem, WeatherData, UserPreferences, OutfitRating } from '../types/database';

export interface OutfitRecommendation {
  id: string;
  name: string;
  items: ClothingItem[];
  score: number;
  matchPercentage: number;
  rationale: string;
  occasionSuitability: string;
  weatherSuitability: string;
  colorHarmony: string;
  scoreBreakdown: {
    color: number;
    occasion: number;
    style: number;
    weather: number;
    userPreference: number;
    rotation: number;
    feedback?: number;
  };
}

const COLOR_ALIASES: Record<string, string> = {
  gray: 'grey',
  'dark gray': 'charcoal',
  'dark grey': 'charcoal',
  'light gray': 'light grey',
  'sky blue': 'light blue',
  'baby blue': 'light blue',
  'powder blue': 'light blue',
  'dark blue': 'navy',
  'navy blue': 'navy',
  'off white': 'off-white',
  offwhite: 'off-white',
  ecru: 'cream',
  ivory: 'cream',
  taupe: 'beige',
  sand: 'beige',
  camel: 'tan',
  rust: 'terracotta',
  'burnt orange': 'terracotta',
  wine: 'maroon',
  oxblood: 'maroon',
  crimson: 'red',
  emerald: 'forest green',
  'dark green': 'forest green',
  sage: 'olive',
  mint: 'mint green',
  aqua: 'teal',
  turquoise: 'teal',
  violet: 'purple',
  lilac: 'lavender',
  unspecified: 'neutral',
};

export function normalizeColor(raw?: string): string {
  const cleaned = (raw || 'neutral').toLowerCase().trim();
  return COLOR_ALIASES[cleaned] || cleaned || 'neutral';
}

// Color compatibility harmony rules — includes global & Indian fashion palettes
const NEUTRAL_COLORS = [
  'black', 'white', 'grey', 'light grey', 'beige', 'navy', 'cream',
  'khaki', 'denim', 'charcoal', 'tan', 'off-white', 'gold', 'brown', 'neutral',
];

const COLOR_FAMILIES: Record<string, string> = {
  blue: 'blue', 'light blue': 'blue', navy: 'blue', denim: 'blue', indigo: 'blue', teal: 'blue',
  green: 'green', 'forest green': 'green', 'mint green': 'green', olive: 'green',
  red: 'red', maroon: 'red', burgundy: 'red', terracotta: 'warm', coral: 'warm', orange: 'warm',
  pink: 'pink', lavender: 'purple', purple: 'purple',
  yellow: 'yellow', mustard: 'yellow', gold: 'yellow',
};

const COMPATIBLE_PAIRS: Record<string, string[]> = {
  blue: ['white', 'grey', 'beige', 'brown', 'black', 'denim', 'navy', 'cream', 'off-white', 'tan', 'olive', 'terracotta', 'mustard', 'yellow'],
  navy: ['white', 'beige', 'grey', 'burgundy', 'pink', 'tan', 'denim', 'light grey', 'cream', 'terracotta', 'olive', 'mustard', 'gold', 'maroon'],
  'light blue': ['white', 'navy', 'grey', 'beige', 'cream', 'off-white', 'denim', 'tan', 'brown', 'olive', 'charcoal', 'pink'],
  green: ['white', 'beige', 'black', 'navy', 'grey', 'cream', 'denim', 'gold', 'tan', 'brown'],
  'mint green': ['white', 'grey', 'black', 'navy', 'denim', 'charcoal', 'light grey', 'beige', 'cream', 'pink'],
  teal: ['white', 'grey', 'black', 'navy', 'denim', 'beige', 'gold', 'cream', 'maroon', 'mustard', 'coral'],
  'forest green': ['white', 'beige', 'black', 'navy', 'grey', 'cream', 'denim', 'tan', 'gold', 'terracotta', 'brown'],
  olive: ['black', 'white', 'beige', 'burgundy', 'denim', 'tan', 'cream', 'terracotta', 'navy', 'brown', 'mustard', 'maroon'],
  brown: ['beige', 'white', 'blue', 'green', 'cream', 'denim', 'navy', 'off-white', 'olive', 'terracotta', 'tan', 'mustard'],
  tan: ['white', 'navy', 'black', 'blue', 'light blue', 'olive', 'forest green', 'maroon', 'burgundy', 'denim', 'cream'],
  terracotta: ['olive', 'beige', 'cream', 'off-white', 'white', 'navy', 'denim', 'black', 'brown', 'tan', 'charcoal', 'teal'],
  red: ['black', 'white', 'navy', 'grey', 'denim', 'gold', 'cream', 'beige'],
  burgundy: ['grey', 'navy', 'black', 'white', 'beige', 'denim', 'gold', 'cream', 'olive', 'tan'],
  maroon: ['gold', 'cream', 'white', 'green', 'navy', 'black', 'off-white', 'beige', 'olive', 'tan', 'mustard'],
  pink: ['grey', 'navy', 'white', 'denim', 'black', 'teal', 'green', 'cream', 'light blue', 'beige', 'mint green'],
  coral: ['white', 'navy', 'beige', 'cream', 'teal', 'denim', 'olive'],
  yellow: ['navy', 'grey', 'white', 'black', 'denim', 'teal', 'olive', 'blue'],
  mustard: ['navy', 'black', 'white', 'teal', 'maroon', 'olive', 'brown', 'denim', 'cream', 'charcoal'],
  orange: ['navy', 'white', 'black', 'denim', 'beige', 'olive', 'cream'],
  saffron: ['white', 'cream', 'navy', 'green', 'maroon', 'gold'],
  purple: ['white', 'black', 'grey', 'beige', 'cream', 'denim', 'silver'],
  lavender: ['white', 'grey', 'navy', 'denim', 'beige', 'cream', 'black', 'mint green'],
  indigo: ['white', 'cream', 'beige', 'tan', 'grey', 'mustard', 'gold'],
  gold: ['maroon', 'navy', 'black', 'green', 'teal', 'white', 'cream', 'burgundy', 'forest green'],
  cream: ['maroon', 'teal', 'green', 'navy', 'black', 'gold', 'brown', 'olive', 'terracotta', 'burgundy'],
  'off-white': ['maroon', 'teal', 'navy', 'black', 'gold', 'green', 'brown', 'olive', 'terracotta'],
};

export function calculateColorScore(items: ClothingItem[]): number {
  if (items.length <= 1) return 1.0;
  if (items.some(i => !i.primary_color || i.primary_color === 'unspecified')) return 0.68;
  const colors = items.map((i) => normalizeColor(i.primary_color));

  // Rule 1: Monochromatic matching
  const uniqueColors = new Set(colors);
  if (uniqueColors.size === 1) return 0.96;

  // Rule 2: All neutrals
  const allNeutral = colors.every((c) => NEUTRAL_COLORS.includes(c));
  if (allNeutral) return 0.94;

  // Rule 3: Mix of neutrals and 1 accent
  const nonNeutrals = Array.from(new Set(colors.filter((c) => !NEUTRAL_COLORS.includes(c))));
  if (nonNeutrals.length <= 1) return 0.91;

  // Rule 4: 2 accents check compatibility or tonal family harmony
  if (nonNeutrals.length === 2) {
    const [c1, c2] = nonNeutrals;
    if (COMPATIBLE_PAIRS[c1]?.includes(c2) || COMPATIBLE_PAIRS[c2]?.includes(c1)) {
      return 0.88;
    }
    if (COLOR_FAMILIES[c1] && COLOR_FAMILIES[c1] === COLOR_FAMILIES[c2]) {
      return 0.86;
    }
    return 0.52;
  }

  // Rule 5: 3+ distinct accents — check if all pairs are mutually compatible
  let allCompatible = true;
  for (let i = 0; i < nonNeutrals.length; i++) {
    for (let j = i + 1; j < nonNeutrals.length; j++) {
      const a = nonNeutrals[i];
      const b = nonNeutrals[j];
      if (!COMPATIBLE_PAIRS[a]?.includes(b) && !COMPATIBLE_PAIRS[b]?.includes(a)) {
        allCompatible = false;
        break;
      }
    }
  }
  return allCompatible ? 0.80 : 0.40;
}

/**
 * Strict fashion compatibility check — supports Indian fashion combos:
 * kurta + jeans (indo-western), kurti + leggings/palazzo, ethnic shoes with ethnic tops.
 */
export function isFashionCompatible(items: ClothingItem[]): boolean {
  const top = items.find((i) => i.category === 'tops');
  const bottom = items.find((i) => i.category === 'bottoms');
  const shoe = items.find((i) => i.category === 'shoes');

  // Detect Indian garment types
  const isIndianTop = (item?: ClothingItem) => {
    const name = ((item?.name || '') + ' ' + (item?.subcategory || '')).toLowerCase();
    const styles = (item?.style || []).map(s => s.toLowerCase());
    return name.includes('kurta') || name.includes('kurti') || name.includes('anarkali')
      || styles.includes('ethnic') || styles.includes('traditional') || styles.includes('indo-western');
  };

  const isEthnicShoe = (item?: ClothingItem) => {
    const sub = (item?.subcategory || '').toLowerCase();
    const styles = (item?.style || []).map(s => s.toLowerCase());
    return sub.includes('ethnic') || sub.includes('jutti') || sub.includes('kolhapuri')
      || styles.includes('ethnic') || styles.includes('traditional');
  };

  if (top && shoe) {
    const topName = (top.name + ' ' + (top.subcategory || '')).toLowerCase();
    const shoeName = (shoe.name + ' ' + (shoe.subcategory || '')).toLowerCase();
    const topFormality = top.formality || 2;
    const shoeFormality = shoe.formality || 2;

    const isRunningShoe = shoeName.includes('running') || shoeName.includes('runner') || shoeName.includes('athletic') || shoeName.includes('sport');
    const isDressShirt = (topName.includes('shirt') && !topName.includes('t-shirt') && !topName.includes('tee') && !topName.includes('kurta') && !topName.includes('overshirt')) || (topFormality >= 4 && !isIndianTop(top));
    const isFlannel = topName.includes('flannel') || topName.includes('plaid') || topName.includes('overshirt');
    const isFormalShoe = shoeName.includes('oxford') || shoeName.includes('brogue') || (shoeFormality >= 5);

    // Allow: Kurta/Kurti with jeans, sneakers, or ethnic shoes — always valid
    if (isIndianTop(top)) return true;

    // Allow: Ethnic shoes with any casual/ethnic wear
    if (isEthnicShoe(shoe) && (topFormality >= 2 && topFormality <= 4)) return true;

    // Disqualify: Running/sport shoes with formal button-up dress shirt
    if (isRunningShoe && isDressShirt && topFormality >= 4) return false;

    // Disqualify: Brogue oxford dress shoes with rugged flannel/overshirt or basic tee (not Indian context)
    if (isFormalShoe && (isFlannel || (topName.includes('t-shirt') && topFormality <= 1))) return false;
  }

  if (top && bottom) {
    const topName = (top.name + ' ' + (top.subcategory || '')).toLowerCase();
    const bottomName = (bottom.name + ' ' + (bottom.subcategory || '')).toLowerCase();
    const isGraphicOrSportTop =
      topName.includes('graphic') ||
      topName.includes('hoodie') ||
      topName.includes('sweatshirt') ||
      topName.includes('gym') ||
      (top.formality || 2) <= 1;
    const isFormalTrouser =
      (bottomName.includes('formal') || bottomName.includes('pleated') || bottomName.includes('dress pant')) &&
      !bottomName.includes('jean');

    if (isGraphicOrSportTop && isFormalTrouser && !isIndianTop(top)) return false;
  }

  if (bottom && shoe) {
    const bottomName = (bottom.name + ' ' + (bottom.subcategory || '')).toLowerCase();
    const shoeName = (shoe.name + ' ' + (shoe.subcategory || '')).toLowerCase();
    const isRunningShoe = shoeName.includes('running') || shoeName.includes('runner') || shoeName.includes('athletic') || shoeName.includes('sport');
    const isFormalShoe = shoeName.includes('oxford') || shoeName.includes('brogue') || shoeName.includes('loafer');
    const isSandal = shoeName.includes('sandal') || shoeName.includes('flip') || shoeName.includes('chappal');

    // Allow: Kurti + leggings/palazzo with any shoe
    const isEthnicBottom = bottomName.includes('legging') || bottomName.includes('palazzo')
      || (bottom.style || []).some(s => ['ethnic', 'traditional'].includes(s.toLowerCase()));
    if (isEthnicBottom) return true;

    // Allow: Ethnic shoes with leggings/palazzo/jeans — all valid
    if (isEthnicShoe(shoe)) return true;

    // Disqualify: Formal dress shoes or sandals with casual shorts or sweatpants
    if ((isFormalShoe || isSandal) && (bottomName.includes('short') || bottomName.includes('sweat') || bottomName.includes('jogger'))) return false;

    // Disqualify: Sandals with formal tailored trousers
    if (isSandal && (bottom.formality || 2) >= 4) return false;

    // Disqualify: Athletic running shoes with formal tailored trousers or chinos + dress shirt
    if (isRunningShoe && (bottom.formality || 2) >= 3 && bottomName.includes('trouser')) return false;
  }

  // Formality delta: maximum difference cannot exceed 2 (Indian ethnic items get a wider tolerance)
  const formalities = items.map((i) => i.formality || 2);
  const maxF = Math.max(...formalities);
  const minF = Math.min(...formalities);
  const hasEthnic = items.some(i => (i.style || []).some(s => ['ethnic', 'traditional', 'festive', 'indo-western'].includes(s.toLowerCase())));

  // Indian ethnic items can bridge a wider formality range (e.g., kurta formality:3 + jeans formality:2 is fine)
  if (hasEthnic && maxF - minF >= 4) return false;
  if (!hasEthnic && maxF - minF >= 3) return false;

  return true;
}

export function calculateOccasionScore(items: ClothingItem[], targetOccasion?: string): number {
  if (!targetOccasion) return 0.85;
  const formalityScores = items.map((i) => i.formality || 2);
  const avgFormality = formalityScores.reduce((a, b) => a + b, 0) / formalityScores.length;

  const occasion = targetOccasion.toLowerCase();
  let expectedFormality = 2; // default: casual

  // ── Indian-specific + global occasions ───────────────────────────────────
  if (
    occasion.includes('wedding') || occasion.includes('family function') ||
    occasion.includes('reception') || occasion.includes('gala') || occasion.includes('formal')
  ) {
    expectedFormality = 5;
  } else if (
    occasion.includes('pongal') || occasion.includes('diwali') || occasion.includes('navratri') ||
    occasion.includes('onam') || occasion.includes('eid') || occasion.includes('holi') ||
    occasion.includes('ugadi') || occasion.includes('baisakhi') || occasion.includes('festival')
  ) {
    expectedFormality = 4; // festive ethnic wear
  } else if (
    occasion.includes('ethnic day') || occasion.includes('cultural') || occasion.includes('annual day') ||
    occasion.includes('traditional day') || occasion.includes('college cultural')
  ) {
    expectedFormality = 3; // smart ethnic / semi-formal
  } else if (
    occasion.includes('presentation') || occasion.includes('office') || /\bwork\b/.test(occasion) || occasion.includes('meeting') ||
    occasion.includes('internship') || occasion.includes('seminar') || occasion.includes('interview')
  ) {
    expectedFormality = 4;
  } else if (
    occasion.includes('date') || occasion.includes('dinner') || occasion.includes('smart') ||
    occasion.includes('outing') || occasion.includes('party')
  ) {
    expectedFormality = 3;
  } else if (
    occasion.includes('college') || occasion.includes('university') || occasion.includes('campus') ||
    occasion.includes('class') || occasion.includes('weekend') || occasion.includes('casual') ||
    occasion.includes('travel') || occasion.includes('trip')
  ) {
    expectedFormality = 2;
  } else if (
    occasion.includes('gym') || occasion.includes('sport') || occasion.includes('active') ||
    occasion.includes('workout') || occasion.includes('yoga')
  ) {
    expectedFormality = 1;
  }

  // Bonus: ethnic garments get a perfect score for ethnic/festival occasions
  const isEthnicOccasion = ['pongal','diwali','navratri','onam','festival','ethnic','cultural','wedding','function']
    .some(kw => occasion.includes(kw));
  const hasEthnicItem = items.some(i =>
    (i.style || []).some(s => ['ethnic','traditional','festive'].includes(s.toLowerCase()))
  );
  if (isEthnicOccasion && hasEthnicItem) return 1.0;

  const diff = Math.abs(avgFormality - expectedFormality);
  if (diff <= 0.5) return 1.0;
  if (diff <= 1.0) return 0.85;
  if (diff <= 2.0) return 0.60;
  return 0.30;
}

export function calculateStyleScore(items: ClothingItem[]): number {
  if (items.length <= 1) return 0.85;
  const allStyles = items.flatMap((i) => i.style || []);
  if (allStyles.length === 0) return 0.80;

  const styleFrequency: Record<string, number> = {};
  for (const s of allStyles) {
    const normalized = s.toLowerCase();
    styleFrequency[normalized] = (styleFrequency[normalized] || 0) + 1;
  }

  const sharedStyles = Object.values(styleFrequency).filter((count) => count > 1).length;
  if (sharedStyles >= 2) return 0.95;
  if (sharedStyles === 1) return 0.85;
  return 0.70;
}

export function calculateWeatherScore(items: ClothingItem[], weather?: WeatherData): number {
  if (!weather) return 0.80;
  let score = 0.80;

  const hasOuterwear = items.some((i) => i.category === 'outerwear');

  if (weather.is_cold) {
    if (hasOuterwear) score += 0.15;
    else score -= 0.20;
  }

  if (weather.is_hot) {
    if (hasOuterwear) score -= 0.30;
    else score += 0.15;
  }

  if (weather.is_rainy) {
    if (hasOuterwear) score += 0.10;
  }

  const heavy = items.some(i => /wool|fleece|cashmere/i.test(i.material ?? '') || (i.season?.length === 1 && i.season[0] === 'winter'));
  const light = items.some(i => /linen|cotton/i.test(i.material ?? '') || i.season?.includes('summer'));
  if (weather.is_hot && heavy) score -= 0.25;
  if (weather.is_hot && light && !heavy) score += 0.04;
  if (weather.is_cold && heavy) score += 0.08;
  return Math.min(Math.max(score, 0.2), 1.0);
}

export function calculateUserPreferenceScore(items: ClothingItem[], prefs?: UserPreferences | null): number {
  if (!prefs) return 0.75;
  let bonus = 0;

  for (const item of items) {
    const color = (item.primary_color || '').toLowerCase();
    if (prefs.favorite_colors?.map((c) => c.toLowerCase()).includes(color)) {
      bonus += 0.05;
    }
    if (prefs.disliked_colors?.map((c) => c.toLowerCase()).includes(color)) {
      bonus -= 0.15;
    }
    const styles = (item.style || []).map((s) => s.toLowerCase());
    for (const s of styles) {
      if (prefs.preferred_styles?.map((p) => p.toLowerCase()).includes(s)) {
        bonus += 0.03;
      }
    }
  }

  return Math.min(Math.max(0.70 + bonus, 0.2), 1.0);
}

export function calculateRotationScore(items: ClothingItem[]): number {
  const wears = items.map((i) => i.wear_count || 0);
  const avgWear = wears.reduce((a, b) => a + b, 0) / (items.length || 1);

  if (avgWear === 0) return 1.0;
  if (avgWear < 3) return 0.90;
  if (avgWear < 8) return 0.75;
  return 0.60;
}

/**
 * Outfit Rating & Feedback Loop Learning Score (#8)
 * Boosts item combinations that the user previously rated 4-5 stars or tagged with praise.
 * Penalizes combinations that received 1-2 stars or negative feedback.
 */
export function calculateFeedbackScore(items: ClothingItem[], ratings?: OutfitRating[]): number {
  if (!ratings || ratings.length === 0) return 0.75;
  const currentItemIds = new Set(items.map((i) => i.id));
  let scoreDelta = 0;
  let matches = 0;

  for (const r of ratings) {
    if (!r.item_ids || r.item_ids.length === 0) continue;
    const overlap = r.item_ids.filter((id) => currentItemIds.has(id)).length;
    if (overlap >= 2) {
      matches++;
      // High rating boosts, low rating penalizes
      if (r.rating >= 4) {
        scoreDelta += 0.15;
      } else if (r.rating <= 2) {
        scoreDelta -= 0.20;
      }
      if (r.feedback?.includes('Loved It') || r.feedback?.includes('Great Colors')) {
        scoreDelta += 0.05;
      }
      if (r.feedback?.includes('Uncomfortable') || r.feedback?.includes('Too Formal')) {
        scoreDelta -= 0.10;
      }
    }
  }

  if (matches === 0) return 0.75;
  return Math.min(Math.max(0.75 + scoreDelta / matches, 0.2), 1.0);
}

/**
 * Editorial title generator — Indian fashion + global styles
 */
export function generateEditorialOutfitTitle(items: ClothingItem[], occasion?: string): string {
  const top = items.find((i) => i.category === 'tops');
  const bottom = items.find((i) => i.category === 'bottoms');
  const dress = items.find((i) => i.category === 'dresses');
  const shoe = items.find((i) => i.category === 'shoes');

  const topName = (top?.name || '').toLowerCase();
  const bottomName = (bottom?.name || '').toLowerCase();
  const shoeName = (shoe?.name || '').toLowerCase();
  const topStyles = (top?.style || []).map(s => s.toLowerCase());
  const dressStyles = (dress?.style || []).map(s => s.toLowerCase());

  // ── Indian garment titles ──────────────────────────────────────────────
  if (dress) {
    if (dress.subcategory === 'anarkali' || dressStyles.includes('ethnic')) {
      const occ = (occasion || '').toLowerCase();
      if (occ.includes('festival') || occ.includes('pongal') || occ.includes('diwali') || occ.includes('navratri')) {
        return `Festive ${dress.primary_color ? capitalise(dress.primary_color) + ' ' : ''}Anarkali Ensemble`;
      }
      return `The ${dress.name} Ethnic Look`;
    }
    return dress.name.includes('Dress') ? dress.name : `${dress.name} Ensemble`;
  }

  if (topName.includes('kurta') || (topStyles.includes('ethnic') && topStyles.includes('indo-western'))) {
    if (bottomName.includes('jean') || bottomName.includes('denim')) {
      return 'The Indo-Western Kurta & Denim';
    }
    if (bottomName.includes('chino') || bottomName.includes('trouser')) {
      return 'Smart Ethnic Kurta Look';
    }
    return 'The Classic Kurta Casual';
  }

  if (topName.includes('kurti') || topStyles.includes('ethnic')) {
    if (bottomName.includes('jean') || bottomName.includes('denim')) {
      return 'The College Kurti Chic';
    }
    if (bottomName.includes('legging') || bottomName.includes('churidar')) {
      return 'Everyday Kurti & Leggings';
    }
    if (bottomName.includes('palazzo')) {
      return 'The Boho Kurti & Palazzo';
    }
    return 'Casual Ethnic Day Look';
  }

  if (shoeName.includes('jutti') || shoeName.includes('kolhapuri') || shoeName.includes('ethnic')) {
    return `Ethnic Footwear ${top ? '& ' + capitalise(top.primary_color || '') + ' Top' : 'Ensemble'}`;
  }

  // ── Global style titles ───────────────────────────────────────────────
  if (topName.includes('polo')) {
    if (bottomName.includes('chino')) return 'Smart Polo & Chinos';
    if (bottomName.includes('jean')) return 'The Classic Polo Denim';
    return 'Preppy Polo Look';
  }

  if (topName.includes('plaid') || topName.includes('overshirt') || topName.includes('flannel')) {
    if (bottomName.includes('jean') || bottomName.includes('denim')) return 'Campus Plaid & Denim';
    if (bottomName.includes('olive') || bottomName.includes('relaxed')) return 'Relaxed Streetwear Layers';
    if (bottomName.includes('chino')) return 'Weekend Plaid & Chinos';
    return 'Layered Overshirt Casual';
  }

  if (topName.includes('black') && topName.includes('shirt')) {
    if (bottomName.includes('black') && bottomName.includes('trouser')) return 'Midnight Monochrome Formal';
    if (bottomName.includes('chino') || bottomName.includes('beige')) return 'Black Shirt & Beige Chinos';
    if (bottomName.includes('jean')) return 'Sharp Evening Denim';
    return 'Sleek Monochrome Look';
  }

  if (topName.includes('white') && topName.includes('shirt')) {
    if (bottomName.includes('black') && bottomName.includes('trouser')) return 'Placement & Interview Classic';
    if (bottomName.includes('olive')) return 'Crisp White & Olive Fit';
    if (bottomName.includes('chino')) return 'Ivy League Chinos Edit';
    if (bottomName.includes('jean')) return 'Clean White & Classic Denim';
    return 'Crisp White Tailored Look';
  }

  if (topName.includes('terracotta') || topName.includes('oxford')) {
    if (bottomName.includes('chino') || bottomName.includes('beige')) return 'Terracotta & Chino Smart Casual';
    if (bottomName.includes('olive')) return 'Earth-Tone Campus Ensemble';
    if (bottomName.includes('jean')) return 'Oxford & Denim Daily Fit';
    return 'Warm Oxford Smart Casual';
  }

  if (topName.includes('sky blue') || topName.includes('classic shirt') || topName.includes('linen') || topName.includes('shirt')) {
    if (bottomName.includes('chino') || bottomName.includes('beige')) return 'Sky Blue & Chinos Classic';
    if (bottomName.includes('jean') || bottomName.includes('denim')) return 'Breezy Shirt & Denim';
    if (bottomName.includes('cargo')) return 'Relaxed Shirt & Cargo';
    if (bottomName.includes('olive')) return 'Coastal Blue & Olive';
    if (bottomName.includes('trouser')) return 'Smart Presentation Edit';
    return 'Smart Casual Edit';
  }

  if (topName.includes('tee') || topName.includes('t-shirt') || topName.includes('graphic') || topName.includes('oversized')) {
    if (bottomName.includes('cargo')) return 'Streetwear Tee & Cargo';
    if (bottomName.includes('jean')) return 'Clean Everyday Denim';
    return 'The Minimalist Essential';
  }

  if (topName.includes('crop')) {
    if (bottomName.includes('jean')) return 'Crop Top Denim Edit';
    if (bottomName.includes('palazzo')) return 'Indo-Western Crop Palazzo';
    return 'The Elevated Crop Look';
  }

  if (topName.includes('hoodie') || topName.includes('sweatshirt')) {
    if (bottomName.includes('cargo')) return 'Cosy Campus Cargo Look';
    return 'Campus Comfort Essential';
  }

  if (top && bottom) {
    return `${capitalise(top.primary_color || top.name.split(' ')[0])} & ${capitalise(bottom.name.split(' ')[0])} Look`;
  }

  return occasion ? `${capitalise(occasion)} Ensemble` : 'Curated Ensemble';
}

function capitalise(str: string): string {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

/**
 * Deterministic recommendation engine combining 6 weighted factors
 * and filtering out styling/formality clashes
 */
export function generateOutfitRecommendations(
  wardrobe: ClothingItem[],
  options?: {
    occasion?: string;
    weather?: WeatherData;
    preferences?: UserPreferences | null;
    anchorItemId?: string;
    limit?: number;
    returnAll?: boolean;
    minMatch?: number;
    ratings?: OutfitRating[];
  }
): OutfitRecommendation[] {
  const activeItems = wardrobe.filter((item) => !item.archived && !item.in_laundry);

  const tops = activeItems.filter((i) => i.category === 'tops');
  const bottoms = activeItems.filter((i) => i.category === 'bottoms');
  const dresses = activeItems.filter((i) => i.category === 'dresses');
  const shoes = activeItems.filter((i) => i.category === 'shoes');
  const outerwear = activeItems.filter((i) => i.category === 'outerwear');

  const combinations: ClothingItem[][] = [];
  const anchor = options?.anchorItemId ? activeItems.find((i) => i.id === options.anchorItemId) : undefined;
  const occasionLower = (options?.occasion || '').toLowerCase();
  const allowOuterwear =
    outerwear.length > 0 &&
    ((options?.weather && (options.weather.is_cold || options.weather.is_rainy)) ||
      occasionLower.includes('smart') ||
      occasionLower.includes('street') ||
      occasionLower.includes('formal'));

  if (options?.anchorItemId && !anchor) return [];
  const add = (pieces: ClothingItem[]) => {
    if (anchor && !pieces.some(piece => piece.id === anchor.id)) return;
    if (isFashionCompatible(pieces)) combinations.push(pieces);
  };
  const complete = (base: ClothingItem[]) => {
    for (const shoe of shoes.length ? shoes : [undefined]) {
      const pieces = shoe ? [...base, shoe] : base;
      add(pieces);
      if (allowOuterwear || anchor?.category === 'outerwear') {
        for (const coat of outerwear) add([...pieces, coat]);
      }
      if (anchor?.category === 'accessories') add([...pieces, anchor]);
    }
  };
  for (const top of tops) for (const bottom of bottoms) complete([top, bottom]);
  for (const dress of dresses) complete([dress]);

  // Score each combination
  const scoredOutfits: OutfitRecommendation[] = combinations.map((items, idx) => {
    const repeatedAccent = items.find(piece => piece.secondary_colors?.some(accent =>
      items.some(other => other.id !== piece.id && normalizeColor(other.primary_color) === normalizeColor(accent))));
    const colorScore = Math.min(1, calculateColorScore(items) + (repeatedAccent ? 0.04 : 0));
    const occasionScore = calculateOccasionScore(items, options?.occasion);
    const boldPatterns = items.filter(i => i.pattern && !['plain','solid','unknown'].includes(i.pattern.toLowerCase()));
    const styleScore = Math.max(0, calculateStyleScore(items) - (boldPatterns.length > 1 ? 0.12 : 0));
    const weatherScore = calculateWeatherScore(items, options?.weather);
    const userPrefScore = calculateUserPreferenceScore(items, options?.preferences);
    const rotationScore = calculateRotationScore(items);
    const feedbackScore = calculateFeedbackScore(items, options?.ratings?.filter(r => !r.occasion || r.occasion === options.occasion));

    const totalScore =
      0.22 * colorScore +
      0.22 * occasionScore +
      0.18 * styleScore +
      0.12 * weatherScore +
      0.08 * userPrefScore +
      0.08 * rotationScore +
      0.10 * feedbackScore;

    const matchPercentage = Math.round(totalScore * 100);
    const name = generateEditorialOutfitTitle(items, options?.occasion);

    const palette = [...new Set(items.map(i => i.primary_color).filter(c => c && c !== 'unspecified'))];
    const neutral = palette.filter(c => NEUTRAL_COLORS.includes(normalizeColor(c)));
    const patterns = items.filter(i => i.pattern && !['plain','solid','unknown'].includes(i.pattern.toLowerCase()));
    const reasons: string[] = [];
    if (repeatedAccent) reasons.push(`An accent in ${repeatedAccent.name} repeats another piece’s main color.`);
    if (palette.length === 1) reasons.push(`The recorded pieces share a ${palette[0]} palette.`);
    else if (neutral.length && palette.length > 1) reasons.push(`${capitalise(neutral[0])} provides a neutral base for ${palette.filter(c => c !== neutral[0]).join(' and ')}.`);
    if (patterns.length === 1) reasons.push(`${patterns[0].name} brings the ${patterns[0].pattern} pattern.`);
    const occasion = options?.occasion;
    if (occasion && occasionScore >= 0.85) {
      const levels = items.map(i => i.formality).filter(Boolean);
      if (levels.length) reasons.push(`For ${occasion}, these pieces fall at ${Math.min(...levels)}–${Math.max(...levels)} on your 1–5 dressiness scale.`);
    }
    if (options?.weather?.is_hot && !items.some(i => i.category === 'outerwear')) reasons.push('The warm forecast favors leaving off an outer layer.');
    if (!reasons.length) reasons.push('These pieces fill complementary wardrobe roles. Add color or style details to refine this pairing.');
    const rationale = reasons.join(' ');

    return {
      id: `rec-${idx}-${items.map((i) => i.id).join('-')}`,
      name,
      items,
      score: totalScore,
      matchPercentage,
      rationale,
      occasionSuitability: occasionScore > 0.8 ? 'Excellent match' : 'Suitable',
      weatherSuitability: weatherScore > 0.8 ? 'Optimal for conditions' : 'Acceptable',
      colorHarmony: colorScore > 0.85 ? 'High harmony' : 'Balanced mix',
      scoreBreakdown: {
        color: Math.round(colorScore * 100),
        occasion: Math.round(occasionScore * 100),
        style: Math.round(styleScore * 100),
        weather: Math.round(weatherScore * 100),
        userPreference: Math.round(userPrefScore * 100),
        rotation: Math.round(rotationScore * 100),
        feedback: Math.round(feedbackScore * 100),
      },
    };
  });

  // Sort descending by score
  scoredOutfits.sort((a, b) => b.score - a.score);

  // Deduplicate exact item combinations
  const minMatch = options?.minMatch ?? 65;
  const pool = scoredOutfits.filter((o) => o.matchPercentage >= minMatch && o.scoreBreakdown.color >= 65);
  const sourceList = pool.filter(rec => {
    if (/workout|gym|yoga/i.test(options?.occasion ?? '') && !rec.items.some(i => /sport|athletic|workout|gym|activewear/.test([i.name, i.subcategory, ...(i.style || [])].join(' ').toLowerCase()))) return false;
    if (rec.scoreBreakdown.occasion < 60) return false;
    if (/presentation|interview|formal|office/i.test(options?.occasion ?? '') && rec.scoreBreakdown.occasion < 85) return false;
    return !options?.ratings?.some(r => (r.feedback?.includes('Avoid this combination') ||
      (r.feedback?.includes('Too Formal') && r.occasion === options.occasion) ||
      (r.feedback?.includes('Too warm') && options?.weather?.is_hot)) &&
      r.item_ids?.length === rec.items.length && rec.items.every(i => r.item_ids?.includes(i.id)));
  });

  const uniqueOutfits: OutfitRecommendation[] = [];
  const seenCombos = new Set<string>();
  for (const rec of sourceList) {
    const comboKey = rec.items.map((i) => i.id).sort().join(':');
    if (seenCombos.has(comboKey)) continue;
    seenCombos.add(comboKey);
    uniqueOutfits.push(rec);
  }

  // If returnAll is requested, return all properly matching outfits without artificial cap
  if (options?.returnAll) {
    return options?.limit ? uniqueOutfits.slice(0, options.limit) : uniqueOutfits;
  }

  // Default diversified mode (for Home spotlight or compact callers)
  const targetLimit = options?.limit || 10;
  const diverse: OutfitRecommendation[] = [];
  const seenPairs = new Set<string>();
  const topUsageCount: Record<string, number> = {};

  for (const rec of uniqueOutfits) {
    const topId = rec.items.find((i) => i.category === 'tops')?.id || '';
    const bottomId = rec.items.find((i) => i.category === 'bottoms')?.id || '';
    const pairKey = `${topId}:${bottomId}`;
    if (seenPairs.has(pairKey)) continue;
    if ((topUsageCount[topId] || 0) >= 2 && diverse.length < 6) continue;
    seenPairs.add(pairKey);
    if (topId) topUsageCount[topId] = (topUsageCount[topId] || 0) + 1;
    diverse.push(rec);
    if (diverse.length >= targetLimit) break;
  }

  if (diverse.length < targetLimit) {
    for (const rec of uniqueOutfits) {
      if (diverse.includes(rec)) continue;
      diverse.push(rec);
      if (diverse.length >= targetLimit) break;
    }
  }

  return diverse.length > 0 ? diverse : uniqueOutfits.slice(0, targetLimit);
}


export function swapOutfitPiece(wardrobe: ClothingItem[], current: ClothingItem[], pieceId: string,
  options: NonNullable<Parameters<typeof generateOutfitRecommendations>[1]> = {}) {
  const target = current.find(piece => piece.id === pieceId);
  if (!target) return undefined;
  const keep = current.filter(piece => piece.id !== pieceId);
  const alternatives = wardrobe.filter(piece => !piece.archived && piece.category === target.category &&
    piece.id !== pieceId && !keep.some(other => other.id === piece.id));
  const valid = alternatives.flatMap(piece => {
    const pool = [...keep, piece];
    const anchor = pool.find(i => i.category === 'accessories') ?? pool.find(i => i.category === 'outerwear') ?? piece;
    return generateOutfitRecommendations(pool, { ...options, anchorItemId: anchor.id, returnAll: true, limit: undefined })
      .filter(look => look.items.length === pool.length && pool.every(i => look.items.some(p => p.id === i.id)));
  });
  return valid.sort((first, second) => second.score - first.score)[0];
}
