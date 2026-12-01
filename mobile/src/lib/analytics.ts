import { ClothingItem, Category, WardrobeAnalytics, WearLog } from '../types/database';

export function computeWardrobeAnalytics(
  items: ClothingItem[],
  wearLogs: WearLog[],
  outfitsCount: number
): WardrobeAnalytics {
  const activeItems = items.filter((i) => !i.archived);
  const totalItems = activeItems.length;

  // Calculate wear counts from wear logs
  const wearMap: Record<string, number> = {};
  const thisMonthLogs: WearLog[] = [];
  const now = new Date();
  const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  for (const log of wearLogs) {
    if (log.clothing_item_id) {
      wearMap[log.clothing_item_id] = (wearMap[log.clothing_item_id] || 0) + 1;
    }
    if (log.worn_at && log.worn_at.startsWith(currentYearMonth)) {
      thisMonthLogs.push(log);
    }
  }

  // Enrich active items with wear counts & cost per wear
  const enrichedItems = activeItems.map((item) => {
    const wearCount = wearMap[item.id] || item.wear_count || 0;
    const price = item.purchase_price || 0;
    const costPerWear = wearCount > 0 ? Number((price / wearCount).toFixed(2)) : price;
    return {
      ...item,
      wear_count: wearCount,
      cost_per_wear: costPerWear,
    };
  });

  // Worn this month unique items
  const wornThisMonthItemIds = new Set(thisMonthLogs.map((l) => l.clothing_item_id).filter(Boolean));
  const wornThisMonth = wornThisMonthItemIds.size;

  // Never worn items
  const neverWornItems = enrichedItems.filter((i) => (i.wear_count || 0) === 0);
  const neverWornCount = neverWornItems.length;

  // Rotation percentage
  const wornAtLeastOnce = totalItems - neverWornCount;
  const rotationPercentage = totalItems > 0 ? Math.round((wornAtLeastOnce / totalItems) * 100) : 0;

  // Average wear
  const totalWears = enrichedItems.reduce((acc, i) => acc + (i.wear_count || 0), 0);
  const averageWearsPerItem = totalItems > 0 ? Number((totalWears / totalItems).toFixed(1)) : 0;

  // Category breakdown
  const categoryCounts: Record<Category, number> = {
    tops: 0,
    bottoms: 0,
    dresses: 0,
    outerwear: 0,
    shoes: 0,
    accessories: 0,
    activewear: 0,
    other: 0,
  };

  for (const item of enrichedItems) {
    if (categoryCounts[item.category] !== undefined) {
      categoryCounts[item.category]++;
    } else {
      categoryCounts.other++;
    }
  }

  const categoryBreakdown = (Object.keys(categoryCounts) as Category[]).map((cat) => ({
    category: cat,
    count: categoryCounts[cat],
    percentage: totalItems > 0 ? Math.round((categoryCounts[cat] / totalItems) * 100) : 0,
  }));

  // Color distribution
  const colorMap: Record<string, number> = {};
  for (const item of enrichedItems) {
    const c = (item.primary_color || 'unspecified').toLowerCase().trim();
    colorMap[c] = (colorMap[c] || 0) + 1;
  }
  const colorDistribution = Object.entries(colorMap)
    .map(([color, count]) => ({ color, count }))
    .sort((a, b) => b.count - a.count);

  // Most worn and least worn
  const sortedByWear = [...enrichedItems].sort((a, b) => (b.wear_count || 0) - (a.wear_count || 0));
  const mostWornItems = sortedByWear.filter((i) => (i.wear_count || 0) > 0).slice(0, 5);
  const leastWornItems = [...sortedByWear].reverse().slice(0, 5);

  // Cost per wear analytics
  const itemsWithPrice = enrichedItems.filter((i) => (i.purchase_price || 0) > 0);
  const totalWardrobeValue = itemsWithPrice.reduce((sum, i) => sum + (i.purchase_price || 0), 0);
  const totalCostPerWear = itemsWithPrice.reduce((sum, i) => sum + (i.cost_per_wear || 0), 0);
  const averageCostPerWear = itemsWithPrice.length > 0 ? Number((totalCostPerWear / itemsWithPrice.length).toFixed(2)) : 0;

  const itemsWithHighCostPerWear = itemsWithPrice
    .filter((i) => (i.cost_per_wear || 0) > 25)
    .sort((a, b) => (b.cost_per_wear || 0) - (a.cost_per_wear || 0))
    .slice(0, 5);

  return {
    totalItems,
    totalOutfits: outfitsCount,
    wornThisMonth,
    neverWornCount,
    rotationPercentage,
    averageWearsPerItem,
    categoryBreakdown,
    colorDistribution,
    mostWornItems,
    leastWornItems,
    neverWornItems,
    averageCostPerWear,
    itemsWithHighCostPerWear,
    totalWardrobeValue,
  };
}

export interface WardrobeGap {
  title: string;
  category: Category;
  description: string;
  severity: 'low' | 'medium' | 'high';
  suggestedAction: string;
}

export function detectWardrobeGaps(items: ClothingItem[]): WardrobeGap[] {
  const activeItems = items.filter((i) => !i.archived);
  const gaps: WardrobeGap[] = [];

  const tops = activeItems.filter((i) => i.category === 'tops').length;
  const bottoms = activeItems.filter((i) => i.category === 'bottoms').length;
  const shoes = activeItems.filter((i) => i.category === 'shoes').length;
  const outerwear = activeItems.filter((i) => i.category === 'outerwear').length;

  if (tops > 0 && bottoms === 0) {
    gaps.push({
      title: 'Missing Core Bottoms',
      category: 'bottoms',
      description: `You have ${tops} tops cataloged but no bottoms. Adding 1-2 versatile trousers or jeans unlocks multiple outfits immediately.`,
      severity: 'high',
      suggestedAction: 'Consider adding a neutral pair of straight-leg trousers or classic denim.',
    });
  } else if (tops > 3 * bottoms && bottoms > 0) {
    gaps.push({
      title: 'Top-Heavy Silhouette Ratio',
      category: 'bottoms',
      description: `You have ${tops} tops to ${bottoms} bottoms. A 2:1 ratio generally maximizes outfit combinations without wardrobe bloat.`,
      severity: 'medium',
      suggestedAction: 'A versatile bottom like dark denim or tailored chinos would multiply your daily options.',
    });
  }

  if (shoes === 0 && activeItems.length > 2) {
    gaps.push({
      title: 'No Footwear Cataloged',
      category: 'shoes',
      description: 'Footwear anchors outfit formality. Adding everyday sneakers and smart shoes completes your ensemble formulas.',
      severity: 'high',
      suggestedAction: 'Add your primary pair of daily sneakers or boots.',
    });
  }

  if (outerwear === 0 && activeItems.length > 5) {
    gaps.push({
      title: 'Layering Staple Needed',
      category: 'outerwear',
      description: 'No outerwear found. Layering pieces bridge seasonal weather shifts effortlessly.',
      severity: 'low',
      suggestedAction: 'Catalog a clean trench coat, denim jacket, or lightweight blazer.',
    });
  }

  // Indian ethnic balance check
  const ethnicTops = activeItems.filter((i) =>
    (i.name + ' ' + (i.subcategory || '')).toLowerCase().includes('kurt') ||
    (i.style || []).some((s) => ['ethnic', 'traditional'].includes(s.toLowerCase()))
  ).length;

  const ethnicBottoms = activeItems.filter((i) =>
    (i.name + ' ' + (i.subcategory || '')).toLowerCase().includes('palazzo') ||
    (i.name + ' ' + (i.subcategory || '')).toLowerCase().includes('legging') ||
    (i.name + ' ' + (i.subcategory || '')).toLowerCase().includes('churidar') ||
    (i.name + ' ' + (i.subcategory || '')).toLowerCase().includes('pyjama')
  ).length;

  if (ethnicTops > 0 && ethnicBottoms === 0) {
    gaps.push({
      title: 'Missing Ethnic Bottoms',
      category: 'bottoms',
      description: `You have ${ethnicTops} ethnic kurti/kurta piece(s) but no traditional bottoms. A neutral white or beige palazzo/leggings completes multiple campus ethnic day looks.`,
      severity: 'medium',
      suggestedAction: 'Add an off-white cotton palazzo or versatile churidar.',
    });
  }

  return gaps;
}
