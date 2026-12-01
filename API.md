# WearAgain — API & Integrations Specification

---

## 1. AI Vision, Styling & Edge Functions (Supabase)

Set `EXPO_PUBLIC_AI_PROVIDER` to `supabase_edge` (default) or `local_fallback`.
Store `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-2.5-flash`), and optional `HUGGINGFACE_API_TOKEN` in Supabase Edge Function Secrets.

| Edge Function | Purpose |
| :--- | :--- |
| `ai-recognition` | Garment attribute & canonical color detection + care-label OCR (`isLabelScan`) via Gemini |
| `ai-outfit-matcher` | Curates cohesive, occasion- & weather-aware outfits from the user's owned wardrobe |
| `ai-stylist` | Grounded conversational styling assistant (`stylist_conversations` / `stylist_messages`) |
| `ai-background-removal` | Transparent garment cutouts via Hugging Face `briaai/RMBG-1.4` |
| `fetch-product-metadata` | OpenGraph product import (`title`, `brand`, `price`, `imageUrl`) with SSRF protection |
| `delete-account` | Permanently deletes user account, database rows, and `wardrobe-images` storage objects |

Optional local Python microservice (`server/bg_removal_service.py`): runs `rembg` (`u2netp`) + **FashionCLIP** (`patrickjohncyh/fashion-clip`) with `MobileNetV2` ONNX + HSV color extraction fallback.

---

## 2. Weather Integration — Open-Meteo REST API

- **Endpoint:** `https://api.open-meteo.com/v1/forecast`
- **Authentication:** Free tier, no API key required.
- **Parameters:**
  ```
  ?latitude={lat}&longitude={lon}&current=temperature_2m,apparent_temperature,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto
  ```
- **WMO Code Mapping:** Automatically interprets rain, snow, clear skies, and cold/hot temperature thresholds to influence outfit layer suggestions.

---

## 3. Supabase REST API & Storage

- **Base URL:** `EXPO_PUBLIC_SUPABASE_URL`
- **Anon Key:** `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- **Storage Bucket:** `wardrobe-images` (Private bucket, authenticated signed upload/download).
- **Auto Session Refresh:** Handled transparently by Supabase JS with AsyncStorage persistence.
