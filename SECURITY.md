# WearAgain — Security & Privacy Architecture

---

## 1. Zero AI Deception Commitment

- **100% User Asset Ownership:** User clothing photos are private personal assets. They are never sold, exposed to unauthorized users, or used for model training.
- **Explainable Recommendations:** The app never claims random combinations are AI; the 6-factor deterministic model clearly exposes its scoring breakdown (Color, Occasion, Style, Weather, Preferences, Rotation).
- **Grounding in Reality:** The recommendation engine strictly uses items in the user's wardrobe. It never hallucinates unowned clothes as though the user possesses them.

---

## 2. Row Level Security (RLS) & Authorization

- All 20 tables enforce strict database-level policies: `auth.uid() = user_id`.
- Client applications cannot supply arbitrary user IDs; all operations resolve identity from the verified Supabase JWT token.
- Cascading foreign key deletes guarantee that when an item or account is deleted, all associated logs, image records, and tags are cleanly purged.

---

## 3. Storage Security

- Storage bucket `wardrobe-images` is strictly private.
- Files are saved with paths prefixed by the user's UUID: `${user.id}/${uuid}.jpg`.
- RLS policies on `storage.objects` ensure only the owner can read or mutate their images.

---

## 4. Key Management & Client Protection

- Never commit secrets or service-role keys.
- Environment variables are partitioned into `EXPO_PUBLIC_*` for public client consumption and server-side secret management.
- Complete data export functionality is built into the client (`SettingsScreen`), allowing users to extract a JSON archive of their data at any time.
