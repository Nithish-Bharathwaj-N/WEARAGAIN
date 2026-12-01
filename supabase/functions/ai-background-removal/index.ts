// Supabase Edge Function: ai-background-removal
// 1. Uses Hugging Face RMBG-1.4 if HUGGINGFACE_API_TOKEN is set.
// 2. Falls back to Gemini Image isolation if image quota is available.
// 3. Falls back to fast pure-Deno border-seeded flood-fill + alpha feathering via ImageScript
//    so background removal always produces a real transparent PNG cutout.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Pure-Deno border-seeded flood-fill background remover.
 * Samples border pixels, removes connected background regions matching border colors,
 * and applies 1px soft alpha feathering around garment edges.
 */
async function removeBackgroundLocalEdge(rawBytes: Uint8Array): Promise<Uint8Array> {
  const img = await Image.decode(rawBytes);
  // Resize down for fast Edge Function execution while keeping crisp quality
  const maxDim = 640;
  if (img.width > maxDim || img.height > maxDim) {
    if (img.width >= img.height) {
      img.resize(maxDim, Image.RESIZE_AUTO);
    } else {
      img.resize(Image.RESIZE_AUTO, maxDim);
    }
  }

  const w = img.width;
  const h = img.height;
  const data = img.bitmap; // Uint8Array RGBA (4 bytes per pixel)

  // Sample border pixels (top, bottom, left, right) to compute median-ish background RGB
  const borderSamples: [number, number, number][] = [];
  const step = Math.max(1, Math.floor(Math.min(w, h) / 40));
  for (let x = 0; x < w; x += step) {
    const topIdx = x * 4;
    const botIdx = ((h - 1) * w + x) * 4;
    if (data[topIdx + 3] > 200) borderSamples.push([data[topIdx], data[topIdx + 1], data[topIdx + 2]]);
    if (data[botIdx + 3] > 200) borderSamples.push([data[botIdx], data[botIdx + 1], data[botIdx + 2]]);
  }
  for (let y = 0; y < h; y += step) {
    const leftIdx = (y * w) * 4;
    const rightIdx = (y * w + (w - 1)) * 4;
    if (data[leftIdx + 3] > 200) borderSamples.push([data[leftIdx], data[leftIdx + 1], data[leftIdx + 2]]);
    if (data[rightIdx + 3] > 200) borderSamples.push([data[rightIdx], data[rightIdx + 1], data[rightIdx + 2]]);
  }

  // If image already has significant transparency, return as PNG directly
  if (borderSamples.length < 8) {
    return await img.encode(1);
  }

  // Compute average border color
  let sumR = 0, sumG = 0, sumB = 0;
  for (const [r, g, b] of borderSamples) {
    sumR += r; sumG += g; sumB += b;
  }
  const bgR = sumR / borderSamples.length;
  const bgG = sumG / borderSamples.length;
  const bgB = sumB / borderSamples.length;

  // Compute color spread on border to adapt tolerance
  let totalDist = 0;
  for (const [r, g, b] of borderSamples) {
    totalDist += Math.hypot(r - bgR, g - bgG, b - bgB);
  }
  const avgSpread = totalDist / borderSamples.length;
  const tol = Math.min(72, Math.max(30, avgSpread * 2.1 + 26));

  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    visited[p] = 1;
    const idx = p * 4;
    const a = data[idx + 3];
    if (a < 30) {
      isBg[p] = 1;
      queue[tail++] = p;
      return;
    }
    const d = Math.hypot(data[idx] - bgR, data[idx + 1] - bgG, data[idx + 2] - bgB);
    if (d <= tol) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  // BFS flood-fill from image edges
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    const pIdx = p * 4;
    const curR = data[pIdx];
    const curG = data[pIdx + 1];
    const curB = data[pIdx + 2];

    const neighbors = [
      x > 0 ? p - 1 : -1,
      x < w - 1 ? p + 1 : -1,
      y > 0 ? p - w : -1,
      y < h - 1 ? p + w : -1,
    ];

    for (const np of neighbors) {
      if (np < 0 || visited[np]) continue;
      visited[np] = 1;
      const nIdx = np * 4;
      if (data[nIdx + 3] < 30) {
        isBg[np] = 1;
        queue[tail++] = np;
        continue;
      }
      const dGlobal = Math.hypot(data[nIdx] - bgR, data[nIdx + 1] - bgG, data[nIdx + 2] - bgB);
      const dLocal = Math.hypot(data[nIdx] - curR, data[nIdx + 1] - curG, data[nIdx + 2] - curB);
      if (dGlobal <= tol || (dLocal <= 18 && dGlobal <= tol * 1.45)) {
        isBg[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // Apply alpha mask + 1px edge feathering
  for (let p = 0; p < w * h; p++) {
    if (isBg[p]) {
      data[p * 4 + 3] = 0;
    } else {
      const x = p % w;
      const y = (p - x) / w;
      let bgNeighbors = 0;
      if (x > 0 && isBg[p - 1]) bgNeighbors++;
      if (x < w - 1 && isBg[p + 1]) bgNeighbors++;
      if (y > 0 && isBg[p - w]) bgNeighbors++;
      if (y < h - 1 && isBg[p + w]) bgNeighbors++;
      if (bgNeighbors >= 2) {
        data[p * 4 + 3] = Math.round(data[p * 4 + 3] * 0.45);
      } else if (bgNeighbors === 1) {
        data[p * 4 + 3] = Math.round(data[p * 4 + 3] * 0.78);
      }
    }
  }

  return await img.encode(1);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { imageBase64 } = await req.json();

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return new Response(JSON.stringify({ error: 'imageBase64 is required' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const mimeMatch = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageBase64);
    const mimeType = mimeMatch?.[1] || 'image/png';
    const rawBase64 = mimeMatch?.[2] || imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const binaryData = Uint8Array.from(atob(rawBase64), (c) => c.charCodeAt(0));

    // 1. Try Hugging Face RMBG-1.4 if HUGGINGFACE_API_TOKEN is configured
    const hfToken = Deno.env.get('HUGGINGFACE_API_TOKEN') || '';
    if (hfToken) {
      try {
        const response = await fetch(
          'https://router.huggingface.co/hf-inference/models/briaai/RMBG-1.4',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/octet-stream',
              Authorization: `Bearer ${hfToken}`,
            },
            body: binaryData,
          }
        );

        if (response.ok) {
          const bytes = new Uint8Array(await response.arrayBuffer());
          return new Response(
            JSON.stringify({
              cutoutBase64: `data:image/png;base64,${uint8ToBase64(bytes)}`,
              success: true,
              provider: 'huggingface-rmbg',
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
          );
        }
      } catch {
        // Fall through
      }
    }

    // 2. Fallback: Gemini Image studio isolation (when quota available)
    const geminiKey = Deno.env.get('GEMINI_API_KEY') || '';
    if (geminiKey) {
      const imageModels = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image-preview'];
      const prompt =
        'Remove the entire background, floor, hands, hangers, and clutter from this photo. Isolate ONLY the main clothing garment or footwear centered on a clean, uniform, solid #F4EFE6 soft cream studio background. Preserve the exact garment shape, colors, texture, and pattern.';

      for (const model of imageModels) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${geminiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { text: prompt },
                      { inline_data: { mime_type: mimeType, data: rawBase64 } },
                    ],
                  },
                ],
                generationConfig: {
                  responseModalities: ['IMAGE'],
                },
              }),
            }
          );

          if (res.ok) {
            const json = await res.json();
            const parts = json?.candidates?.[0]?.content?.parts || [];
            const imgPart = parts.find((p: any) => p.inlineData?.data || p.inline_data?.data);
            const outData = imgPart?.inlineData?.data || imgPart?.inline_data?.data;
            const outMime = imgPart?.inlineData?.mimeType || imgPart?.inline_data?.mime_type || 'image/png';
            if (outData) {
              return new Response(
                JSON.stringify({
                  cutoutBase64: `data:${outMime};base64,${outData}`,
                  success: true,
                  provider: model,
                }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
              );
            }
          }
        } catch {
          // Fall through to local edge cutout
        }
      }
    }

    // 3. Guaranteed Pure-Deno Transparent PNG Cutout Fallback
    try {
      const cutoutBytes = await removeBackgroundLocalEdge(binaryData);
      return new Response(
        JSON.stringify({
          cutoutBase64: `data:image/png;base64,${uint8ToBase64(cutoutBytes)}`,
          success: true,
          provider: 'edge-floodfill',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    } catch (localErr) {
      console.warn('Edge cutout failed:', localErr);
    }

    return new Response(
      JSON.stringify({
        success: false,
        message: 'Background removal unavailable, using original image.',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error?.message || 'Background removal error' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
