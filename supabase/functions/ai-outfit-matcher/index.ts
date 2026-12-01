// Supabase Edge Function: ai-outfit-matcher
// Curates cohesive, visually compatible outfits from the user's real wardrobe using Gemini.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WardrobeItemInput {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  primary_color: string;
  secondary_colors?: string[];
  pattern?: string;
  style?: string[];
  season?: string[];
  formality?: number;
  material?: string;
  wear_count?: number;
}

async function callGemini(apiKey: string, model: string, prompt: string) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.25,
        },
      }),
    }
  );
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { wardrobe, occasion, weather, preferences, ratings } = await req.json();
    const apiKey = Deno.env.get('GEMINI_API_KEY');

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY is not configured', fallback: true, outfits: [] }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const items: WardrobeItemInput[] = Array.isArray(wardrobe) ? wardrobe.slice(0, 60) : [];
    if (items.length < 2) {
      return new Response(
        JSON.stringify({ outfits: [] }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const validIds = new Set(items.map((i) => i.id));

    const prompt = `You are an elite personal fashion stylist specializing in both modern global menswear/womenswear and Indian/Indo-Western styling.
Your job is to curate ALL genuinely cohesive, wearable, stylish outfits from ONLY the user's owned wardrobe items listed below for the target occasion and weather.

STRICT STYLING RULES:
1. NEVER invent or reference item IDs not in the wardrobe JSON below.
2. Each outfit MUST be a complete wearable look:
   - Either [top, bottom] (or [top, bottom, shoes], plus optional [outerwear] if weather is cold/rainy or smart layering fits)
   - Or [dress] / [dress, shoes] (+ optional [outerwear])
3. AVOID bad fashion clashes:
   - Never pair athletic/running shoes with formal tailored trousers or formal dress shirts.
   - Never pair graphic tees or gym hoodies with pleated formal trousers.
   - Never pair formal leather brogues/oxfords with gym shorts, sweatpants, or casual graphic tees.
   - Respect silhouette, fabric weight, color harmony, and cultural pairing (e.g., kurta + jeans/chinos/jutti is great; kurti + palazzo/leggings/jeans is great).
4. Rank outfits from best match to good match. Only include outfits with matchScore >= 70. Return up to 20 distinct, well-matched outfits (do not repeat the exact same itemIds).
5. Factor in user ratings if provided (prefer items from 4-5 star rated combos, avoid 1-2 star combos).

Target Occasion: ${occasion || 'College / Everyday'}
Weather: ${weather ? `${weather.current_temperature}°C, ${weather.weather_description}, rainy=${weather.is_rainy}, cold=${weather.is_cold}, hot=${weather.is_hot}` : 'Mild 24°C'}
User Preferences: ${JSON.stringify(preferences || {})}
Past Ratings: ${JSON.stringify((ratings || []).slice(0, 15))}

Owned Wardrobe:
${JSON.stringify(items)}

Return strict JSON matching this exact structure:
{
  "outfits": [
    {
      "name": "Concise editorial outfit name",
      "itemIds": ["id1", "id2", "id3"],
      "matchScore": 92,
      "colorHarmony": "High harmony",
      "weatherSuitability": "Optimal for conditions",
      "occasionSuitability": "Excellent match",
      "rationale": "1-2 specific sentences explaining why the colors, fabrics, silhouette, and shoes work together.",
      "scoreBreakdown": {
        "color": 94,
        "occasion": 92,
        "style": 90,
        "weather": 88,
        "rotation": 85
      }
    }
  ]
}`;

    const primaryModel = Deno.env.get('GEMINI_MODEL') || 'gemini-3.1-flash-lite';
    const modelsToTry = Array.from(new Set([primaryModel, 'gemini-3.1-flash-lite', 'gemini-flash-latest']));

    let data: any = null;
    for (const model of modelsToTry) {
      const res = await callGemini(apiKey, model, prompt);
      if (res.ok) {
        data = await res.json();
        if (data?.candidates?.[0]?.content?.parts?.[0]?.text) break;
      }
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = rawText ? JSON.parse(rawText) : { outfits: [] };
    const rawOutfits = Array.isArray(parsed?.outfits) ? parsed.outfits : [];

    // Validate every returned outfit strictly against owned wardrobe IDs and deduplicate
    const seen = new Set<string>();
    const validatedOutfits = rawOutfits
      .map((o: any) => {
        const cleanIds = Array.isArray(o?.itemIds)
          ? Array.from(new Set(o.itemIds.map((id: unknown) => String(id)).filter((id: string) => validIds.has(id))))
          : [];
        if (cleanIds.length < 2) return null;
        const key = [...cleanIds].sort().join(':');
        if (seen.has(key)) return null;
        seen.add(key);

        const score = Math.min(99, Math.max(50, Math.round(Number(o?.matchScore) || 82)));
        return {
          name: typeof o?.name === 'string' && o.name.trim() ? o.name.trim() : 'Curated Ensemble',
          itemIds: cleanIds,
          matchScore: score,
          colorHarmony: typeof o?.colorHarmony === 'string' ? o.colorHarmony : 'High harmony',
          weatherSuitability: typeof o?.weatherSuitability === 'string' ? o.weatherSuitability : 'Suitable',
          occasionSuitability: typeof o?.occasionSuitability === 'string' ? o.occasionSuitability : 'Suitable',
          rationale: typeof o?.rationale === 'string' ? o.rationale : 'Balanced colors, silhouette, and occasion fit.',
          scoreBreakdown: {
            color: Math.round(Number(o?.scoreBreakdown?.color) || score),
            occasion: Math.round(Number(o?.scoreBreakdown?.occasion) || score),
            style: Math.round(Number(o?.scoreBreakdown?.style) || score),
            weather: Math.round(Number(o?.scoreBreakdown?.weather) || score),
            rotation: Math.round(Number(o?.scoreBreakdown?.rotation) || 80),
          },
        };
      })
      .filter(Boolean);

    return new Response(JSON.stringify({ outfits: validatedOutfits }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error?.message || 'Outfit matching failed', outfits: [] }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  }
});
