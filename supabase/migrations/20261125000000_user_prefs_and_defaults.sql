-- Migration: 20261125000000_user_prefs_and_defaults.sql
-- Description: Persist festival_alerts_enabled and align default campus coordinates.

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS festival_alerts_enabled BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.user_preferences
  ALTER COLUMN location_name SET DEFAULT 'Salem, Tamil Nadu',
  ALTER COLUMN latitude SET DEFAULT 11.6643,
  ALTER COLUMN longitude SET DEFAULT 78.1460;
