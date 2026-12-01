# WearAgain — Local Development Setup Guide

Follow this guide to get the WearAgain mobile application running locally.

---

## 1. Prerequisites

- **Node.js:** v20.x or higher (v24.x recommended)
- **Package Manager:** `npm` (or `bun`)
- **Mobile Simulator / Device:** Expo Go app installed on your physical device, or an Android/iOS emulator configured.

---

## 2. Quick Start

### Step 1: Install Mobile Dependencies
```sh
cd mobile
npm install --legacy-peer-deps
```

### Step 2: Configure Environment
Copy `.env.example` to `.env`:
```sh
cp .env.example .env
```
*(The repository is pre-configured with default demo Supabase credentials and graceful fallbacks so the app works immediately.)*

### Step 3: Run the Test Suite
Verify that all unit tests pass:
```sh
npm test
```

### Step 4: Verify TypeScript Types
```sh
npm run typecheck
```

### Step 5: Start the Expo Development Server
```sh
npm start
```
From the interactive terminal:
- Press `a` to run on an Android emulator or device connected via ADB.
- Press `i` to run on an iOS simulator (macOS required).
- Press `w` to run on web.
- Scan the QR code using the **Expo Go** app on your iPhone or Android phone.

---

## 3. Web Companion Setup (Optional)

If you wish to run the companion TanStack Start web project:
```sh
cd screenshot-exact-match
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.
