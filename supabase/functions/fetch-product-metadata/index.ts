import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function extractMeta(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, 'i');
  const match = html.match(re1) || html.match(re2);
  return match?.[1]?.trim() || null;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')) return true;
  if (h === '::1' || h === '0:0:0:0:0:0:0:1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:')) return true;
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4) {
    const [, a, b] = ipv4.map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();
    if (!url || typeof url !== 'string') {
      return new Response(
        JSON.stringify({ success: false, error: 'A valid product URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url.trim());
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      if (isBlockedHost(parsedUrl.hostname)) {
        throw new Error('Blocked host');
      }
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid or disallowed HTTP/HTTPS URL' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const res = await fetch(parsedUrl.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WearAgainBot/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ success: false, error: `Remote server returned ${res.status}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const html = (await res.text()).slice(0, 200_000);
    const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);

    const rawTitle =
      extractMeta(html, 'og:title') ||
      extractMeta(html, 'twitter:title') ||
      titleTagMatch?.[1] ||
      '';
    const imageUrl =
      extractMeta(html, 'og:image') ||
      extractMeta(html, 'twitter:image') ||
      null;
    const brand =
      extractMeta(html, 'product:brand') ||
      extractMeta(html, 'og:site_name') ||
      parsedUrl.hostname.replace(/^www\./, '').split('.')[0];
    const priceRaw =
      extractMeta(html, 'product:price:amount') ||
      extractMeta(html, 'og:price:amount');
    const price = priceRaw ? parseFloat(priceRaw.replace(/[^\d.]/g, '')) : null;

    const cleanTitle = decodeHtml(rawTitle).split('|')[0].split(' - ')[0].trim();

    return new Response(
      JSON.stringify({
        success: true,
        title: cleanTitle || null,
        brand: brand ? decodeHtml(brand) : null,
        price: Number.isFinite(price) ? price : null,
        currency: (extractMeta(html, "product:price:currency") || extractMeta(html, "og:price:currency") || "").trim().toUpperCase(),
        imageUrl,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ success: false, error: error?.message || 'Metadata fetch failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
