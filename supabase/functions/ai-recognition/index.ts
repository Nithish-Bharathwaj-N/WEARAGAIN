// Supabase Edge Function: ai-recognition
// Secure server-side execution. Provider secret keys stay strictly in environment secrets.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
  sand: 'beige',
  taupe: 'beige',
  camel: 'tan',
  rust: 'terracotta',
  burnt: 'terracotta',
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
};

const VALID_CATEGORIES = new Set([
  'tops',
  'bottoms',
  'dresses',
  'outerwear',
  'shoes',
  'accessories',
  'activewear',
  'other',
]);

function normalizeColor(raw: unknown): string {
  const cleaned = String(raw || 'unspecified').toLowerCase().trim();
  return COLOR_ALIASES[cleaned] || cleaned || 'unspecified';
}

function normalizeRecognition(parsed: Record<string, unknown>) {
  const rawCat = String(parsed.category || 'other').toLowerCase().trim();
  const category = VALID_CATEGORIES.has(rawCat) ? rawCat : 'other';
  const primaryColor = normalizeColor(parsed.primaryColor ?? parsed.primary_color);
  const rawSecondary = Array.isArray(parsed.secondaryColors)
    ? parsed.secondaryColors
    : Array.isArray(parsed.secondary_colors)
      ? parsed.secondary_colors
      : [];
  const secondaryColors = rawSecondary
    .map((c) => normalizeColor(c))
    .filter((c) => c !== 'unspecified' && c !== primaryColor);

  const formalityNum = Number(parsed.formality);
  const formality = Number.isFinite(formalityNum)
    ? Math.min(5, Math.max(1, Math.round(formalityNum)))
    : 2;

  const confNum = Number(parsed.confidence);
  const confidence = Number.isFinite(confNum)
    ? Math.min(1, Math.max(0, confNum))
    : 0;

  return {
    name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : undefined,
    category,
    subcategory: String(parsed.subcategory || '').toLowerCase().trim(),
    primaryColor,
    secondaryColors,
    pattern: String(parsed.pattern || '').toLowerCase().trim(),
    style: Array.isArray(parsed.style) && parsed.style.length > 0
      ? parsed.style.map((s) => String(s).toLowerCase().trim()).filter(Boolean)
      : [],
    season: Array.isArray(parsed.season) && parsed.season.length > 0
      ? parsed.season.map((s) => String(s).toLowerCase().trim()).filter(Boolean)
      : [],
    formality,
    description: String(parsed.description || '').trim(),
    material: typeof parsed.material === 'string' && parsed.material.trim() ? parsed.material.trim() : undefined,
    brand: typeof parsed.brand === 'string' && parsed.brand.trim() ? parsed.brand.trim() : undefined,
    confidence,
  };
}

async function callGemini(apiKey: string, model: string, prompt: string, mimeType: string, base64Data: string) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: base64Data } }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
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
    const { image, fileName, isLabelScan } = await req.json();
    const apiKey = Deno.env.get('GEMINI_API_KEY');

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY is not configured on Supabase secrets',
          fallback: true,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const match = typeof image === 'string' && /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(image);
    if (!match || match[2].length > 8000000) {
      return Response.json({ error: 'Invalid image' }, { status: 400, headers: corsHeaders });
    }

    const prompt = isLabelScan
      ? `You are a care label OCR engine. Analyze this clothing care label or tag image and extract ONLY information visible on the label. Return strict JSON with:
    - brand: brand name from label (or "" if not visible)
    - material: fabric composition e.g. "100% Cotton", "60% Polyester 40% Viscose" (or "" if not visible)
    - size: size label e.g. "M", "38", "XL" (or "" if not visible)
    - careInstructions: array of care instructions visible on the label e.g. ["Machine wash cold", "Do not tumble dry", "Iron low"]
    - category: best guess at clothing type based on label context, one of ["tops","bottoms","dresses","outerwear","shoes","accessories","activewear","other"]
    - primaryColor: if color is mentioned on label (or "unspecified")
    - confidence: float 0.0-1.0 based on label legibility
    Return JSON fields name, category, subcategory, primaryColor, secondaryColors, pattern, style, season, formality, brand, material, description and confidence. Leave unobservable pattern and tags empty.`
      : `You are an expert fashion cataloger for both global and Indian wardrobes.
Analyze this clothing or footwear image (${fileName || 'garment'}) carefully, focusing strictly on the garment itself (ignore background, hangers, or shadows).
Return a strict JSON object with:
- name: concise descriptive title like "Terracotta Oxford Shirt", "Classic Blue Jeans", "Maroon Floral Kurti", "White Street Sneakers"
- category: exact match from ["tops", "bottoms", "dresses", "outerwear", "shoes", "accessories", "activewear", "other"]
- subcategory: specific item type e.g. "t-shirt", "oxford shirt", "polo", "overshirt", "kurta", "kurti", "jeans", "chinos", "trousers", "cargo pants", "palazzo", "leggings", "anarkali", "midi dress", "jacket", "hoodie", "blazer", "sneakers", "running shoes", "loafers", "brogues", "jutti", "kolhapuri"
- primaryColor: choose the closest accurate garment color from ["black", "white", "off-white", "cream", "grey", "light grey", "charcoal", "beige", "khaki", "tan", "brown", "terracotta", "navy", "blue", "light blue", "denim", "green", "olive", "forest green", "mint green", "teal", "maroon", "burgundy", "red", "pink", "yellow", "mustard", "orange", "coral", "purple", "lavender", "gold"]
- secondaryColors: array of secondary/accent colors visible on the garment (empty array if solid)
- pattern: one of ["plain", "striped", "plaid", "checked", "floral", "graphic", "textured", "printed"]
- style: array of 1-3 tags from ["casual", "smart casual", "formal", "streetwear", "minimal", "athletic", "ethnic", "traditional", "festive", "indo-western", "college"]
- season: array from ["spring", "summer", "autumn", "winter", "all"]
- formality: integer 1 to 5 (1=gym/lounge, 2=casual/jeans/sneakers/tee, 3=smart casual/oxford/chinos/kurti, 4=business/formal/festive, 5=black tie/wedding)
- material: estimated fabric/material e.g. "100% Cotton", "Denim", "Linen", "Leather", "Mesh", "Silk Blend"
- brand: brand name if clearly visible on logo/tag, otherwise ""
- description: brief 1-sentence visual description
- confidence: float between 0.0 and 1.0`;

    const primaryModel = Deno.env.get('GEMINI_MODEL') || 'gemini-3.1-flash-lite';
    const modelsToTry = Array.from(new Set([primaryModel, 'gemini-3.1-flash-lite', 'gemini-flash-latest']));

    let data: any = null;
    for (const model of modelsToTry) {
      const res = await callGemini(apiKey, model, prompt, match[1], match[2]);
      if (res.ok) {
        data = await res.json();
        if (data?.candidates?.[0]?.content?.parts?.[0]?.text) break;
      }
    }

    const jsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const rawParsed = jsonText ? JSON.parse(jsonText) : null;
    const parsed = rawParsed ? normalizeRecognition(rawParsed) : null;

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error?.message || 'Recognition failed' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
