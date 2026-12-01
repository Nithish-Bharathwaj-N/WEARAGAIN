import { z } from 'zod';
import * as ImageManipulator from 'expo-image-manipulator';
import { ENV } from '../config/env';
import { supabase } from './supabase';
import { generateOutfitRecommendations, swapOutfitPiece } from './recommendation';
import { OutfitRating, Category, ClothingItem, UserPreferences, WeatherData } from '../types/database';

export const GarmentRecognitionSchema = z.object({
  name: z.string().optional(),
  category: z.enum(['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories', 'activewear', 'other']),
  subcategory: z.string().optional().default(''),
  primaryColor: z.string().min(1),
  secondaryColors: z.array(z.string()).default([]),
  pattern: z.string().default(''),
  style: z.array(z.string()).default([]),
  season: z.array(z.string()).default([]),
  formality: z.number().int().min(1).max(5).default(2),
  description: z.string().default(''),
  material: z.string().optional(),
  brand: z.string().optional(),
  confidence: z.number().min(0).max(1).default(0),
});

export type GarmentRecognitionResult = z.infer<typeof GarmentRecognitionSchema>;

/**
 * Recognizes clothing attributes from an image using Google Gemini 3.5 Flash Multimodal Vision
 * with graceful fallback to server Edge Functions or local deterministic heuristics.
 */
export async function recognizeClothingImage(
  imageUriOrBase64: string,
  hints?: { originalFileName?: string; isLabelScan?: boolean }
): Promise<GarmentRecognitionResult> {
  const fileName = (hints?.originalFileName || '').toLowerCase();
  const isLabelScan = hints?.isLabelScan === true;


  // Mode 2: Supabase Edge Function
  if (ENV.AI_PROVIDER === 'supabase_edge') {
    try {
      let image = imageUriOrBase64;
      if (!image.startsWith('data:')) {
        const normalized = await ImageManipulator.manipulateAsync(image, [{ resize: { width: 1024 } }], {
          base64: true, format: ImageManipulator.SaveFormat.JPEG, compress: 0.8,
        });
        image = 'data:image/jpeg;base64,' + normalized.base64;
      }
      const { data, error } = await supabase.functions.invoke('ai-recognition', {
        body: { image, fileName, isLabelScan },
      });

      if (!error && data) {
        const validated = GarmentRecognitionSchema.safeParse(data);
        if (validated.success) {
          return validated.data;
        }
      }
    } catch (e) {
      console.warn('Server Edge Function recognition error, using deterministic fallback', e);
    }
  }


  // Use only category and color words actually present in the filename.
  const words = fileName.replace(/[^a-z]+/g, ' ').trim().split(/\s+/);
  const categories: [Category, string[]][] = [
    ['bottoms', ['jeans','trousers','pants','chinos','palazzo','leggings','churidar']],
    ['tops', ['shirt','kurta','kurti','tee','top','blouse']], ['dresses', ['dress','anarkali','gown']],
    ['shoes', ['shoes','sneakers','boots','jutti','juttis']], ['outerwear', ['jacket','coat','blazer','hoodie']],
  ];
  const entry = categories.find(([, names]) => names.some(name => words.includes(name)));
  const color = words.find(word => ['red','blue','navy','green','olive','black','white','cream','grey','pink','maroon','yellow','brown','beige'].includes(word));
  return {
    category: entry?.[0] ?? 'other', subcategory: entry?.[1].find(word => words.includes(word)) ?? '',
    primaryColor: color ?? '', secondaryColors: [], pattern: '', style: [], season: [],
    formality: 2, description: '', confidence: 0,
  };
}

/**
 * Conversational Stylist reasoning engine powered by Google Gemini 3.5 Flash
 * Grounded in the user's real wardrobe items, live local weather, and personal aesthetic.
 */
export async function queryAIStylist(
  userQuery: string,
  context: {
    wardrobe: ClothingItem[];
    ratings?: OutfitRating[];
    lastLookIds?: string[];
    weather?: WeatherData;
    preferences?: UserPreferences | null;
  }
): Promise<{ reply: string; suggestedOutfitItemIds?: string[] }> {
  const availableItems = context.wardrobe.filter((i) => !i.archived && !i.in_laundry);

  const query = userQuery.toLowerCase();
  const occasion = query.match(/presentation|interview|wedding|festival|diwali|office|formal|smart casual|college|streetwear|weekend|gym|workout|dinner|casual/i)?.[0];
  const named = availableItems.filter(i => i.name && query.includes(i.name.toLowerCase()));
  const wantsAnchor = /keep|pair|style my|wear my|match my/.test(query);
  const matches = named.length || !wantsAnchor ? named : availableItems.filter(i =>
    i.subcategory && query.split(/[^a-z]+/).includes(i.subcategory.toLowerCase()));
  if (matches.length > 1) return { reply: 'Which piece should I keep? ' + matches.map(i => i.name).join(', ') };
  const anchor = matches[0];
  if (wantsAnchor && !anchor && /my |keep /.test(query)) return { reply: 'Which garment should I keep? Use its wardrobe name so I can match the right piece.' };
  const previous = (context.lastLookIds ?? []).flatMap(id => availableItems.filter(piece => piece.id === id));
  const slot = /shoes?|footwear|sneakers?/.test(query) ? 'shoes'
    : /trousers?|pants|bottoms?|jeans/.test(query) ? 'bottoms'
    : /shirts?|tops?|kurta/.test(query) ? 'tops' : undefined;
  if (/swap|change|replace/.test(query) && slot && previous.length) {
    const target = previous.find(piece => piece.category === slot);
    if (anchor && !previous.some(piece => piece.id === anchor.id)) return { reply: 'That piece is outside the last suggested outfit. Ask me to style it first.' };
    const next = target && swapOutfitPiece(availableItems, previous, target.id, {
      occasion, ratings: context.ratings, preferences: context.preferences, weather: context.weather,
    });
    if (!next) return { reply: 'I could not swap that piece while keeping the rest of your last look.' };
    return { reply: next.items.map(piece => piece.name).join(' + ') + '. ' + next.rationale,
      suggestedOutfitItemIds: next.items.map(piece => piece.id) };
  }
  if (occasion || anchor || /wear today|should i wear|outfit|pair|style my|match|look for|dress me/.test(query)) {
    const excluded = /no (jacket|coat)|without (a |an )?(jacket|coat)|lighter outfit/.test(query);
    const pool = excluded ? availableItems.filter(i => i.category !== 'outerwear') : availableItems;
    const look = generateOutfitRecommendations(pool, {
      occasion: occasion ?? 'College', anchorItemId: anchor?.id, preferences: context.preferences,
      weather: context.weather, ratings: context.ratings, limit: 1,
    })[0];
    if (!look) return { reply: 'I could not build a compatible look for that request. Try another occasion or review the category and dressiness of your available pieces.' };
    return { reply: look.items.map(i => i.name).join(' + ') + '. ' + look.rationale, suggestedOutfitItemIds: look.items.map(i => i.id) };
  }
  if (query.includes('rare') || query.includes('never wear') || query.includes('unworn')) {
    const unworn = availableItems.filter((i) => (i.wear_count || 0) === 0);
    if (unworn.length > 0) {
      const item = unworn[0];
      return {
        reply: `You have ${unworn.length} pieces that haven't been worn yet. A great candidate to rotate back into your week is your "${item.name}". Try styling it with neutral staples to rediscover its versatility.`,
        suggestedOutfitItemIds: [item.id],
      };
    }
  }

  if (query.includes('trip') || query.includes('pack')) {
    const looks = generateOutfitRecommendations(availableItems, {
      occasion: 'Travel', preferences: context.preferences, weather: context.weather, ratings: context.ratings, limit: 3,
    });
    if (!looks.length) return { reply: 'I could not build a travel outfit from the available pieces. Add a dress or a complementary top and bottom.' };
    const pieces = [...new Set(looks.flatMap(look => look.items.map(piece => piece.name)))];
    return { reply: `For ${looks.length} travel look${looks.length === 1 ? '' : 's'}, pack ${pieces.join(', ')}. Start with ${looks[0].items.map(i => i.name).join(' + ')}.`,
      suggestedOutfitItemIds: looks[0].items.map(piece => piece.id) };
  }

  if (ENV.AI_PROVIDER === 'supabase_edge' && availableItems.length && process.env.NODE_ENV !== 'test') {
    try {
      const { data, error } = await supabase.functions.invoke('ai-stylist', {
        body: { userQuery, wardrobe: availableItems.map(({id, name, category, primary_color, pattern, style, formality}) =>
          ({id, name, category, primary_color, pattern, style, formality})), weather: context.weather, preferences: context.preferences },
      });
      if (!error && typeof data?.reply === 'string' && data.reply.trim()) {
        const ids = data.suggestedOutfitItemIds;
        if (!ids?.length) return { reply: data.reply };
        if (Array.isArray(ids)) {
          const proposed = availableItems.filter(i => ids.includes(i.id));
          const valid = generateOutfitRecommendations(proposed, {weather: context.weather, preferences: context.preferences,
            ratings: context.ratings, returnAll: true}).find(look => look.items.length === ids.length);
          if (valid) return {reply: valid.items.map(i => i.name).join(' + ') + '. ' + valid.rationale,
            suggestedOutfitItemIds: valid.items.map(i => i.id)};
        }
      }
    } catch { /* The wardrobe matcher also works offline. */ }
  }
  return { reply: 'Tell me the occasion or name a piece from your wardrobe, for example “What should I wear for a presentation?”' };
}
