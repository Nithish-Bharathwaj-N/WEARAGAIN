# WearAgain
> **Wear more. Buy smarter. Waste less.**  
> Complete AI-Powered Personal Wardrobe Intelligence Platform.

WearAgain is a consumer fashion-technology platform designed to help young adults and conscious dressers organize their wardrobe, eliminate morning decision fatigue, discover new combinations with existing clothes, and curb impulse purchases.

## 📦 Download Android APK

- **[Download WearAgain.apk (v1.0.0)](https://github.com/Nithish-Bharathwaj-N/WEARAGAIN/releases/download/v1.0.0/WearAgain.apk)** — Standalone Android release build ([All Releases](https://github.com/Nithish-Bharathwaj-N/WEARAGAIN/releases/tag/v1.0.0))

---

## 🌟 Core Product Pillars

1. **Organize:** Digitize and catalog physical clothing pieces with AI visual attribute recognition (category, subcategory, primary color, pattern, style, formality).
2. **Discover:** Deterministic 6-factor recommendation engine combining color harmony, occasion formality, weather forecast, and wear rotation.
3. **Plan:** 7-day visual calendar scheduler linked to real-time Open-Meteo forecasts.
4. **Understand:** Deep wardrobe analytics, rotation percentages, usage timelines, and exact cost-per-wear metrics.
5. **Optimize:** 30-day impulse-purchase cool-off wishlist and closet overlap redundancy checker.

---

## 📱 Repository Structure

```
WEARAGAIN/
├── mobile/                        # Complete React Native / Expo Mobile App
│   ├── app/                       # Expo Router file-based screens
│   │   ├── _layout.tsx            # Global provider setup
│   │   ├── index.tsx              # Splash / Auth gate
│   │   ├── (auth)/                # Welcome, Login, Register, Forgot PW, Onboarding
│   │   └── (tabs)/                # Home, Wardrobe, Outfits, Planner, Profile
│   ├── src/                       # Components, Stores, Theme, and Pure Algorithms
│   │   ├── components/            # UI, Wardrobe, Outfits & Stylist components
│   │   ├── lib/                   # AI provider, Weather, Scoring engine & Analytics
│   │   ├── store/                 # Zustand state stores (auth & wardrobe)
│   │   ├── theme/                 # Editorial design tokens
│   │   └── types/                 # Database and domain interfaces
│   └── tests/                     # Vitest test suite (All passing)
├── supabase/                      # PostgreSQL Backend & Migrations
│   └── migrations/                # 20-table core schema with strict RLS & triggers
├── screenshot-exact-match/        # Responsive Web Companion (TanStack Start)
├── ARCHITECTURE.md                # System design & architecture matrix
├── DATABASE.md                    # 20-table database dictionary & RLS policies
├── API.md                         # Multi-provider AI & Open-Meteo integration
├── SECURITY.md                    # Zero AI deception & privacy commitments
├── DEPLOYMENT.md                  # EAS Mobile & Supabase deployment guides
└── SETUP.md                       # Local installation instructions
```

---

## 🎨 Editorial Design System

- **Warm Ivory:** `#F7F5F0` (Canvas Background)
- **Forest Green:** `#26332F` (Primary Accent & Action)
- **Charcoal:** `#171918` (Typography & Heavy Elements)
- **Soft Beige:** `#E6DFD3` (Cards & Secondary Surfaces)
- **Taupe:** `#B58D69` (Tertiary Badges)

---

## 🧪 Verification & Testing

Run all unit tests in the mobile suite:
```sh
cd mobile
npm test
```

Run TypeScript compilation check:
```sh
cd mobile
npm run typecheck
```
*(15 passing tests across Recommendation, Analytics, and AI Provider layers, with 0 TypeScript compiler warnings or errors.)*

---

## 🚀 Running the Mobile App

```sh
cd mobile
npm install --legacy-peer-deps
npm start
```
Scan the QR code with **Expo Go** on Android or iOS.
