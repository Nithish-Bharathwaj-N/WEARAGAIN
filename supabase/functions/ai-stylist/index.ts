// Supabase Edge Function: ai-stylist
// Secure server-side execution. Provider secret keys stay strictly in environment secrets.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function callGemini(apiKey: string, model: string, prompt: string) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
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
    const { userQuery, wardrobe, weather, preferences } = await req.json();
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

    const safeQuery = String(userQuery || '').slice(0, 1000);
    const safeWardrobe = Array.isArray(wardrobe) ? wardrobe.slice(0, 40) : [];

    const systemPrompt = `You are the WearAgain AI Stylist. Your philosophy is: Wear more. Buy smarter. Waste less.
    Help the user style outfits exclusively from their owned wardrobe items below.
    Never invent clothes that do not exist in their wardrobe.
    Current weather: ${weather?.current_temperature ?? 24}°C, ${weather?.weather_description ?? 'mild'}.
    Wardrobe items: ${JSON.stringify(safeWardrobe)}
    User style goals: ${JSON.stringify(preferences?.style_goals || [])}
    Respond with warm, editorial, concise styling advice, and mention the exact names of recommended items.`;

    const primaryModel = Deno.env.get('GEMINI_MODEL') || 'gemini-3.1-flash-lite';
    const modelsToTry = Array.from(new Set([primaryModel, 'gemini-3.1-flash-lite', 'gemini-flash-latest']));

    let data: any = null;
    for (const model of modelsToTry) {
      const res = await callGemini(apiKey, model, `${systemPrompt}\nUser question: ${safeQuery}`);
      if (res.ok) {
        data = await res.json();
        if (data?.candidates?.[0]?.content?.parts?.[0]?.text) break;
      }
    }

    const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Extract any item IDs mentioned in the reply
    const matchedIds = safeWardrobe
      .filter((i: any) => replyText.includes(i.id) || replyText.toLowerCase().includes((i.name || '').toLowerCase()))
      .map((i: any) => i.id)
      .slice(0, 4);

    return new Response(
      JSON.stringify({
        reply: replyText,
        suggestedOutfitItemIds: matchedIds,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error?.message || 'Stylist error' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
