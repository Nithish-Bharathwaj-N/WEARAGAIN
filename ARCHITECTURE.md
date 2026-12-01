# WearAgain — System Architecture & Technical Blueprint

**Tagline:** *Wear more. Buy smarter. Waste less.*  
**Product:** AI-Powered Personal Wardrobe Intelligence Platform

---

## 1. System Overview

WearAgain is an end-to-end wardrobe intelligence platform with:
- **Mobile First App:** Built with **React Native / Expo SDK 58**, **TypeScript**, **Expo Router**, **Zustand**, **TanStack Query**, **React Hook Form**, and **Zod**.
- **Backend & Cloud:** **Supabase PostgreSQL**, **Supabase Auth**, **Supabase Storage**, with comprehensive Row-Level Security (RLS) enforcing strict per-user boundaries.
- **AI Core:** Provider-agnostic AI layer supporting Google Gemini, OpenRouter, and Groq with fallback deterministic rule engines for outfit generation and closet gap analysis.
- **External Services:** Open-Meteo for hyper-local weather & temperature; client-side canvas and edge background isolation; Expo Notifications for outfit reminders.
- **Web Companion:** Responsive TanStack Start / React web dashboard sharing the same database schema and business logic.

---

## 2. Technical Stack Matrix

| Domain | Technology | Rationale |
|---|---|---|
| **Mobile Runtime** | React Native + Expo SDK 58 | Seamless cross-platform iOS & Android mobile performance with OTA update capabilities |
| **Navigation** | Expo Router (File-based) | Deep linking, typed route parameters, tab bar integration, stack transitions |
| **State Management** | Zustand + TanStack Query v5 | Lightweight client UI state + robust caching/invalidation for server state |
| **Form & Validation** | React Hook Form + Zod | Type-safe form schemas, zero-drift validation for clothing attributes and auth |
| **Design System** | Editorial Minimalist Palette | DM Serif Display + Inter, Warm Ivory (`#F7F5F0`), Forest Green (`#26332F`), Charcoal (`#171918`) |
| **Database** | Supabase PostgreSQL | Normalized 20-table schema, native JSONB, spatial/time indexing, strict RLS |
| **Auth** | Supabase Auth (JWT) | Email/password, OAuth with automatic profile & preference provisioning via database triggers |
| **Storage** | Supabase Private Storage | Partitioned bucket structure `wardrobe-images/{user_id}/*` with signed access |
| **AI Architecture** | Multi-Provider Engine | Modular adapters for Google Gemini, Groq, OpenRouter with deterministic fallback |

---

## 3. Directory & Folder Structure (`mobile/`)

```
mobile/
├── app/                           # Expo Router file-based route tree
│   ├── _layout.tsx                # Root layout with QueryClient, AuthProvider & Toast
│   ├── index.tsx                  # Splash / Auth gate redirect
│   ├── (auth)/                    # Authentication group
│   │   ├── _layout.tsx
│   │   ├── welcome.tsx            # High-conversion editorial welcome screen
│   │   ├── login.tsx              # Email/password login with error feedback
│   │   ├── register.tsx           # Registration with terms check & validation
│   │   ├── forgot-password.tsx    # Password reset link dispatcher
│   │   └── onboarding.tsx         # 4-step interactive personal style wizard
│   └── (tabs)/                    # Main application bottom navigation
│       ├── _layout.tsx            # Tab bar with Editorial icons
│       ├── index.tsx              # Home Dashboard (Weather, Daily Pick, Quick Actions)
│       ├── wardrobe/              # Digital Wardrobe catalog
│       │   ├── index.tsx          # Grid/List with Category filters, Search & Sorting
│       │   ├── [id].tsx           # Detailed clothing view, wear history, actions
│       │   └── add.tsx            # Camera / Image picker + AI attribute detector
│       ├── outfits/               # Outfit Studio & AI Generator
│       │   ├── index.tsx          # Saved outfits & generator
│       │   ├── studio.tsx         # Interactive touch-friendly canvas
│       │   └── [id].tsx           # Outfit details & wear logging
│       ├── planner/               # 7-day schedule & Calendar
│       │   └── index.tsx          # Day/Week planner with weather forecast
│       └── profile/               # Profile, Analytics, Settings & Wishlist
│           ├── index.tsx          # Profile summary & quick metrics
│           ├── insights.tsx       # Wardrobe insights, cost-per-wear charts
│           ├── shopping.tsx       # Wishlist & Impulse purchase cool-off
│           ├── travel.tsx         # Travel capsules & packing checklists
│           └── settings.tsx       # Notification toggles, export, delete account
├── src/
│   ├── components/                # Reusable UI component library
│   │   ├── ui/                    # Base primitives: Button, Card, Input, Badge, Dialog
│   │   ├── wardrobe/              # ClothingCard, CategoryPills, FilterSheet
│   │   ├── outfits/               # OutfitCard, CanvasItemSlot, ScoreBadge
│   │   ├── stylist/               # StylistMessageBubble, OutfitRecommendationCard
│   │   └── common/                # EmptyState, ErrorBoundary, SkeletonLoader
│   ├── config/                    # Environment, constants & theme
│   ├── hooks/                     # Custom React hooks (useWardrobe, useWeather, etc.)
│   ├── lib/                       # Pure business logic & algorithms
│   │   ├── ai-provider.ts         # Multi-provider AI adapter (Gemini/Groq/OpenRouter)
│   │   ├── recommendation.ts      # Deterministic 6-factor outfit scoring engine
│   │   ├── weather.ts             # Open-Meteo REST client & caching
│   │   ├── supabase.ts            # Typed Supabase client with AsyncStorage session
│   │   └── analytics.ts           # Cost-per-wear and rotation calculation algorithms
│   ├── store/                     # Zustand stores (useAuthStore, useWardrobeStore)
│   └── types/                     # Database models & domain types
```

---

## 4. Outfit Recommendation Scoring Formula

The deterministic recommendation engine calculates outfit compatibility score using 6 weighted dimensions:

$$\text{Score} = 0.25 C_{\text{color}} + 0.20 C_{\text{occasion}} + 0.20 C_{\text{style}} + 0.15 W_{\text{weather}} + 0.10 P_{\text{user}} + 0.10 R_{\text{rotation}}$$

- **Color Compatibility ($C_{\text{color}}$):** Color wheel harmony (monochromatic, complementary, neutral anchors).
- **Occasion Suitability ($C_{\text{occasion}}$):** Formality match against targeted event.
- **Style Coherence ($C_{\text{style}}$):** Overlap in aesthetic tags (e.g. minimalist, casual, streetwear).
- **Weather Suitability ($W_{\text{weather}}$):** Temperature ranges and precipitation protection.
- **User Preferences ($P_{\text{user}}$):** Boosts for favorite colors and liked silhouettes.
- **Clothing Rotation ($R_{\text{rotation}}$):** Bonus for neglected items ($>30$ days unworn) to combat closet stagnation.

---

## 5. Security & Isolation

- **Row Level Security (RLS):** All tables strictly require `auth.uid() = user_id`.
- **Client Storage:** Supabase auth tokens stored securely via `@react-native-async-storage/async-storage`.
- **Private Buckets:** Image assets uploaded to private Supabase storage; public access prohibited without signed URLs.
- **Zero API Key Exposure:** AI models are called with server-delegated tokens or secure environment configuration.
