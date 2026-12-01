# WearAgain — Deployment & Release Guide

---

## 1. Prerequisites

- **Node.js:** v20+ or v24+
- **Expo CLI:** `npx expo`
- **Supabase Account & Project:** For PostgreSQL, Auth, and Storage.
- **EAS CLI (for Mobile native builds):** `npm install -g eas-cli`

---

## 2. Mobile App Deployment (iOS & Android via EAS)

### A. EAS Setup
```sh
cd mobile
eas login
eas project:init
```

### B. EAS Configuration (`eas.json`)
```json
{
  "cli": {
    "version": ">= 12.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

### C. Trigger Production Builds
```sh
# Android App Bundle (.aab for Google Play Store)
eas build --platform android --profile production

# iOS Archive (.ipa for Apple App Store / TestFlight)
eas build --platform ios --profile production
```

---

## 3. Database Deployment (Supabase)

1. Apply the core schema migration:
   ```sh
   supabase db push
   # or execute the SQL file directly in Supabase SQL Editor:
   # supabase/migrations/20261122000000_wearagain_core_schema.sql
   ```
2. Verify that Row Level Security (RLS) is enabled across all 20 tables.
3. Create the private storage bucket `wardrobe-images`.

---

## 4. Web Companion Deployment

The web companion in `screenshot-exact-match` can be built and deployed to Cloudflare Pages, Vercel, or Netlify:
```sh
cd screenshot-exact-match
npm install
npm run build
```
Output directory: `.output/server` (Nitro) or `dist/client`.

## November 2026 wardrobe update

The Expo client uses the root Supabase schema. Apply the core migration and then
`20261124000000_wardrobe_integrity.sql` to that project. The separate web client
uses its existing Lovable/Drizzle schema. Keep the two project URLs assigned to
their respective clients.

Deploy the updated `ai-recognition`, `ai-stylist`, and `ai-background-removal`
functions to the mobile backend. Set the Gemini credential in backend secrets.
Rotate any previously distributed provider keys and remove old EXPO_PUBLIC
provider key entries from your local and hosted build environments. Use
`EXPO_PUBLIC_AI_PROVIDER=local_fallback` for on-device styling or
`supabase_edge` for hosted inference. Add `wearagain://reset-password` to
the mobile project's allowed recovery redirects.

Recovery emails must be opened on the installation that requested the link.
Travel lists are device-local. Web archives restore missing records to the
exporting account. Photos referenced by private storage paths require their
original storage objects.
