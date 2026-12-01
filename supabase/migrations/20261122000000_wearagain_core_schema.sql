-- WearAgain Production Database Schema Migration
-- Migration: 20261122000000_wearagain_core_schema.sql
-- Description: Core 20 tables, indexes, triggers, and Row Level Security policies.

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. USER PREFERENCES
CREATE TABLE IF NOT EXISTS public.user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    gender_preference TEXT,
    preferred_styles TEXT[] DEFAULT '{}'::text[],
    favorite_colors TEXT[] DEFAULT '{}'::text[],
    disliked_colors TEXT[] DEFAULT '{}'::text[],
    preferred_occasions TEXT[] DEFAULT '{}'::text[],
    location_name TEXT DEFAULT 'London, UK',
    latitude NUMERIC(9, 6) DEFAULT 51.5074,
    longitude NUMERIC(9, 6) DEFAULT -0.1278,
    temperature_unit TEXT NOT NULL DEFAULT 'celsius' CHECK (temperature_unit IN ('celsius', 'fahrenheit')),
    style_goals TEXT[] DEFAULT '{}'::text[],
    notifications_enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. CLOTHING ITEMS
CREATE TABLE IF NOT EXISTS public.clothing_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- tops, bottoms, dresses, outerwear, shoes, accessories, etc.
    subcategory TEXT,
    primary_color TEXT NOT NULL DEFAULT 'unspecified',
    secondary_colors TEXT[] DEFAULT '{}'::text[],
    pattern TEXT DEFAULT 'plain',
    style TEXT[] DEFAULT '{}'::text[],
    season TEXT[] DEFAULT '{"all"}'::text[],
    formality INTEGER DEFAULT 1 CHECK (formality BETWEEN 1 AND 5),
    brand TEXT,
    size TEXT,
    material TEXT,
    purchase_price NUMERIC(10, 2),
    purchase_date DATE,
    notes TEXT,
    favorite BOOLEAN NOT NULL DEFAULT false,
    archived BOOLEAN NOT NULL DEFAULT false,
    image_url TEXT,
    image_path TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. CLOTHING IMAGES (Supports multi-angle & processed cutouts)
CREATE TABLE IF NOT EXISTS public.clothing_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clothing_item_id UUID NOT NULL REFERENCES public.clothing_items(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    image_type TEXT NOT NULL DEFAULT 'original' CHECK (image_type IN ('original', 'cutout', 'thumbnail')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. CLOTHING ATTRIBUTES (AI recognition metadata & inference confidence)
CREATE TABLE IF NOT EXISTS public.clothing_attributes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clothing_item_id UUID NOT NULL REFERENCES public.clothing_items(id) ON DELETE CASCADE,
    ai_confidence NUMERIC(4, 3),
    ai_provider TEXT,
    raw_ai_payload JSONB,
    detected_tags TEXT[] DEFAULT '{}'::text[],
    manual_override BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. CLOTHING TAGS
CREATE TABLE IF NOT EXISTS public.clothing_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clothing_item_id UUID NOT NULL REFERENCES public.clothing_items(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE (clothing_item_id, tag)
);

-- 7. OUTFITS
CREATE TABLE IF NOT EXISTS public.outfits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    occasion TEXT,
    season TEXT[] DEFAULT '{"all"}'::text[],
    favorite BOOLEAN NOT NULL DEFAULT false,
    is_ai_generated BOOLEAN NOT NULL DEFAULT false,
    styling_notes TEXT,
    item_ids TEXT[] DEFAULT '{}'::text[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. OUTFIT ITEMS (Normalized join table between outfits and clothing items)
CREATE TABLE IF NOT EXISTS public.outfit_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    outfit_id UUID NOT NULL REFERENCES public.outfits(id) ON DELETE CASCADE,
    clothing_item_id UUID NOT NULL REFERENCES public.clothing_items(id) ON DELETE CASCADE,
    slot TEXT, -- 'top', 'bottom', 'shoes', 'outerwear', 'accessory'
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE (outfit_id, clothing_item_id)
);

-- 9. WEAR LOGS (Usage tracking records)
CREATE TABLE IF NOT EXISTS public.wear_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    clothing_item_id UUID REFERENCES public.clothing_items(id) ON DELETE CASCADE,
    outfit_id UUID REFERENCES public.outfits(id) ON DELETE SET NULL,
    outfit_name TEXT,
    occasion TEXT,
    notes TEXT,
    worn_at DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. OUTFIT PLANS (Calendar scheduling)
CREATE TABLE IF NOT EXISTS public.outfit_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    outfit_id UUID REFERENCES public.outfits(id) ON DELETE SET NULL,
    planned_date DATE NOT NULL,
    occasion TEXT,
    outfit_name TEXT NOT NULL,
    item_ids UUID[] DEFAULT '{}'::UUID[],
    notes TEXT,
    is_worn BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. FAVOURITES
CREATE TABLE IF NOT EXISTS public.favourites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('clothing_item', 'outfit', 'stylist_tip')),
    entity_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(user_id, entity_type, entity_id)
);

-- 12. SHOPPING WISHLIST & GAP FINDER
CREATE TABLE IF NOT EXISTS public.shopping_wishlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    brand TEXT,
    price NUMERIC(10, 2),
    product_url TEXT,
    image_url TEXT,
    notes TEXT,
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    compatibility_score INTEGER DEFAULT 0,
    wardrobe_overlap_detected BOOLEAN NOT NULL DEFAULT false,
    purchased BOOLEAN NOT NULL DEFAULT false,
    cooloff_until DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. TRIPS (Travel & Packing Module)
CREATE TABLE IF NOT EXISTS public.trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    destination TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    trip_type TEXT DEFAULT 'vacation',
    activities TEXT[] DEFAULT '{}'::text[],
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. PACKING ITEMS
CREATE TABLE IF NOT EXISTS public.packing_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    clothing_item_id UUID REFERENCES public.clothing_items(id) ON DELETE SET NULL,
    custom_name TEXT,
    category TEXT NOT NULL,
    is_packed BOOLEAN NOT NULL DEFAULT false,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. WEATHER RECORDS (Historical & Cached Daily Forecasts)
CREATE TABLE IF NOT EXISTS public.weather_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    latitude NUMERIC(9, 6) NOT NULL,
    longitude NUMERIC(9, 6) NOT NULL,
    location_name TEXT NOT NULL,
    record_date DATE NOT NULL,
    temperature_max NUMERIC(4, 1),
    temperature_min NUMERIC(4, 1),
    precipitation_probability INTEGER,
    weather_code INTEGER,
    weather_description TEXT,
    raw_weather_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(latitude, longitude, record_date)
);

-- 16. STYLIST CONVERSATIONS
CREATE TABLE IF NOT EXISTS public.stylist_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Styling Session',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 17. STYLIST MESSAGES
CREATE TABLE IF NOT EXISTS public.stylist_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.stylist_conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    suggested_outfit_id UUID REFERENCES public.outfits(id) ON DELETE SET NULL,
    suggested_item_ids UUID[] DEFAULT '{}'::UUID[],
    tool_calls JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 18. USER FEEDBACK (Thumbs Up / Down feedback learning on outfits)
CREATE TABLE IF NOT EXISTS public.user_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    outfit_id UUID REFERENCES public.outfits(id) ON DELETE CASCADE,
    feedback_type TEXT NOT NULL CHECK (feedback_type IN ('loved', 'disliked', 'change_piece', 'try_another')),
    specific_piece_category TEXT,
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 19. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'reminder', -- 'reminder', 'insight', 'weather', 'trip'
    is_read BOOLEAN NOT NULL DEFAULT false,
    link_route TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 20. FEATURE ENTITLEMENTS (Subscriptions & Tiers)
CREATE TABLE IF NOT EXISTS public.feature_entitlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'premium', 'pro')),
    ai_monthly_quota INTEGER NOT NULL DEFAULT 30,
    ai_quota_used INTEGER NOT NULL DEFAULT 0,
    max_wardrobe_items INTEGER NOT NULL DEFAULT 500,
    quota_resets_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now() + INTERVAL '1 month'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- INDEXES FOR MAXIMUM QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_clothing_items_user_cat ON public.clothing_items(user_id, category);
CREATE INDEX IF NOT EXISTS idx_clothing_items_user_fav ON public.clothing_items(user_id, favorite);
CREATE INDEX IF NOT EXISTS idx_clothing_items_user_archived ON public.clothing_items(user_id, archived);
CREATE INDEX IF NOT EXISTS idx_outfits_user ON public.outfits(user_id);
CREATE INDEX IF NOT EXISTS idx_outfit_items_outfit ON public.outfit_items(outfit_id);
CREATE INDEX IF NOT EXISTS idx_outfit_items_item ON public.outfit_items(clothing_item_id);
CREATE INDEX IF NOT EXISTS idx_wear_logs_user_date ON public.wear_logs(user_id, worn_at);
CREATE INDEX IF NOT EXISTS idx_wear_logs_item ON public.wear_logs(clothing_item_id);
CREATE INDEX IF NOT EXISTS idx_outfit_plans_user_date ON public.outfit_plans(user_id, planned_date);
CREATE INDEX IF NOT EXISTS idx_wishlist_user ON public.shopping_wishlist(user_id);
CREATE INDEX IF NOT EXISTS idx_trips_user ON public.trips(user_id);
CREATE INDEX IF NOT EXISTS idx_packing_items_trip ON public.packing_items(trip_id);
CREATE INDEX IF NOT EXISTS idx_stylist_messages_conv ON public.stylist_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read);

-- ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clothing_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clothing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clothing_attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clothing_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfit_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wear_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outfit_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packing_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weather_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stylist_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stylist_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_entitlements ENABLE ROW LEVEL SECURITY;

-- Helper macro for standard user_id ownership policy
DO $$
DECLARE
    t text;
    tables text[] := ARRAY[
        'user_preferences', 'clothing_items', 'clothing_images', 'clothing_tags',
        'outfits', 'wear_logs', 'outfit_plans', 'favourites',
        'shopping_wishlist', 'trips', 'packing_items', 'stylist_conversations',
        'stylist_messages', 'user_feedback', 'notifications', 'feature_entitlements'
    ];
BEGIN
    -- Profiles table policies
    EXECUTE 'CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);';
    EXECUTE 'CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);';
    EXECUTE 'CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);';

    -- Weather records policies (public read for authenticated users)
    EXECUTE 'CREATE POLICY "Authenticated users can view weather records" ON public.weather_records FOR SELECT TO authenticated USING (true);';
    EXECUTE 'CREATE POLICY "Authenticated users can insert weather records" ON public.weather_records FOR INSERT TO authenticated WITH CHECK (true);';

    -- Outfit items policies (indirect ownership via outfits table)
    EXECUTE 'CREATE POLICY "Users can manage own outfit items" ON public.outfit_items FOR ALL USING (
        EXISTS (SELECT 1 FROM public.outfits WHERE public.outfits.id = outfit_items.outfit_id AND public.outfits.user_id = auth.uid())
    );';

    -- Clothing attributes policies (indirect ownership via clothing_items table)
    EXECUTE 'CREATE POLICY "Users can manage own clothing attributes" ON public.clothing_attributes FOR ALL USING (
        EXISTS (SELECT 1 FROM public.clothing_items WHERE public.clothing_items.id = clothing_attributes.clothing_item_id AND public.clothing_items.user_id = auth.uid())
    );';

    -- Standard user_id ownership tables
    FOREACH t IN ARRAY tables LOOP
        EXECUTE format('CREATE POLICY "Users can view own %I" ON public.%I FOR SELECT USING (auth.uid() = user_id);', t, t);
        EXECUTE format('CREATE POLICY "Users can insert own %I" ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id);', t, t);
        EXECUTE format('CREATE POLICY "Users can update own %I" ON public.%I FOR UPDATE USING (auth.uid() = user_id);', t, t);
        EXECUTE format('CREATE POLICY "Users can delete own %I" ON public.%I FOR DELETE USING (auth.uid() = user_id);', t, t);
    END LOOP;
END $$;

-- TRIGGER FOR AUTOMATIC PROFILE AND PREFERENCES INITIALIZATION
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
        COALESCE(new.raw_user_meta_data->>'avatar_url', '')
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name);

    INSERT INTO public.user_preferences (user_id)
    VALUES (new.id)
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.feature_entitlements (user_id)
    VALUES (new.id)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- POSTGREST API ROLE GRANTS
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

