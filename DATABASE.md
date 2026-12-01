# WearAgain — Database Architecture & Data Dictionary

WearAgain uses **Supabase PostgreSQL** with a normalized 20-table schema, native UUID primary keys, and strict Row Level Security (RLS) guaranteeing 100% per-user isolation.

---

## 1. Entity-Relationship Model Overview

```
auth.users (Supabase Auth)
  ├── profiles (1:1)
  │     ├── user_preferences (1:1)
  │     ├── feature_entitlements (1:1)
  │     ├── clothing_items (1:N)
  │     │     ├── clothing_images (1:N)
  │     │     ├── clothing_attributes (1:1)
  │     │     ├── clothing_tags (1:N)
  │     │     ├── outfit_items (N:M join)
  │     │     └── wear_logs (1:N)
  │     ├── outfits (1:N)
  │     │     ├── outfit_items (1:N)
  │     │     ├── outfit_plans (1:N)
  │     │     └── user_feedback (1:N)
  │     ├── shopping_wishlist (1:N)
  │     ├── trips (1:N)
  │     │     └── packing_items (1:N)
  │     ├── stylist_conversations (1:N)
  │     │     └── stylist_messages (1:N)
  │     └── notifications (1:N)
  └── weather_records (Global Cache / Read by Authenticated)
```

---

## 2. Table Catalog (20 Tables)

| # | Table Name | Purpose | Primary Key | Key Relationships |
|---|---|---|---|---|
| 1 | `profiles` | User identity & display attributes | `id (UUID)` | `REFERENCES auth.users(id)` |
| 2 | `user_preferences` | Aesthetics, colors, styles & location | `id (UUID)` | `REFERENCES profiles(id)` |
| 3 | `clothing_items` | Core digital wardrobe catalog | `id (UUID)` | `REFERENCES profiles(id)` |
| 4 | `clothing_images` | Multi-angle & cutout image assets | `id (UUID)` | `REFERENCES clothing_items(id)` |
| 5 | `clothing_attributes` | AI confidence, detected tags & provider | `id (UUID)` | `REFERENCES clothing_items(id)` |
| 6 | `clothing_tags` | Dynamic user-defined tag taxonomy | `id (UUID)` | `REFERENCES clothing_items(id)` |
| 7 | `outfits` | Curated & AI-generated ensembles | `id (UUID)` | `REFERENCES profiles(id)` |
| 8 | `outfit_items` | Normalized outfit-clothing join table | `id (UUID)` | `outfits(id)` + `clothing_items(id)` |
| 9 | `wear_logs` | Immutable audit trail of clothing usage | `id (UUID)` | `clothing_items(id)`, `outfits(id)` |
| 10 | `outfit_plans` | Calendar schedule entries & events | `id (UUID)` | `profiles(id)`, `outfits(id)` |
| 11 | `favourites` | Unified favorites registry | `id (UUID)` | Polymorphic entity pointer |
| 12 | `shopping_wishlist` | 30-day cool-off & gap purchase intent | `id (UUID)` | `REFERENCES profiles(id)` |
| 13 | `trips` | Travel capsules & destinations | `id (UUID)` | `REFERENCES profiles(id)` |
| 14 | `packing_items` | Packing checklist records | `id (UUID)` | `trips(id)`, `clothing_items(id)` |
| 15 | `weather_records` | Cached regional forecasts & history | `id (UUID)` | `(latitude, longitude, date)` |
| 16 | `stylist_conversations`| AI Stylist sessions | `id (UUID)` | `REFERENCES profiles(id)` |
| 17 | `stylist_messages` | Chat history & suggested ensemble IDs | `id (UUID)` | `REFERENCES stylist_conversations(id)`|
| 18 | `user_feedback` | Thumbs up/down on outfit formulas | `id (UUID)` | `REFERENCES outfits(id)` |
| 19 | `notifications` | In-app reminders and wear alerts | `id (UUID)` | `REFERENCES profiles(id)` |
| 20 | `feature_entitlements` | Free vs Premium tiers & quotas | `id (UUID)` | `REFERENCES profiles(id)` |

---

## 3. Row Level Security (RLS) Guarantee

Every user-owned table has Row Level Security enabled. Policies enforce:
```sql
CREATE POLICY "Users can view own records"
ON public.<table_name> FOR SELECT
USING (auth.uid() = user_id);
```
No client can query, update, or delete records belonging to another `user_id`.

---

## 4. Automatic User Provisioning Trigger

When an account is created in `auth.users`, a database trigger automatically invokes `public.handle_new_user()` to instantiate corresponding rows in `profiles`, `user_preferences`, and `feature_entitlements`.
