# FASTBite

FASTBite is a mobile-first university cafe pre-order web app built for **FAST NUCES Peshawar**.

---

## Problem and user

Between classes at FAST NUCES Peshawar, students have short break windows and face crowded cafe counter lines. They often wait without knowing which dishes are ready immediately, which take extra preparation time, or which items have sold out. At the same time, cafe counter staff handle verbal orders, payments, and stock updates manually under peak-hour pressure.

- **Primary users:** FAST NUCES Peshawar students ordering snacks and meals between lectures, and cafe counter staff preparing orders and updating live availability.

## Solution

FASTBite lets students browse the live cafe menu with real-time dish availability (`Ready now`, `Made to order`, `Out of stock`), see preparation time estimates before ordering, complete a fast demo checkout, and receive a pickup code with live order status tracking. Cafe staff use a dedicated live dashboard to process incoming orders and update item availability in real time.

## Features

- **Live Menu & Cart Builder (`/`):** Real-time menu synced with Firestore, status badges (`StatusBadge`), cart persistence (`CartContext` + `localStorage`), dynamic prep-time estimation (`lib/estimate.ts`), and an AI ordering assistant (`AssistantPanel`).
- **Checkout & Demo Payment (`/checkout`):** Order summary in PKR, Pakistani mobile number validation (`03XXXXXXXXX`), selectable JazzCash / Easypaisa / Card demo payment sheets, pre-order Firestore stock verification (blocking out-of-stock items), pickup code generation (`lib/orderCode.ts`), and confirmation screen with auto-redirect to tracking.
- **Real-Time Order Tracking (`/order/[id]`):** Live order progress from `placed` → `preparing` → `ready` → `collected` synced via Firestore `onSnapshot`.
- **Cafe Staff Dashboard (`/staff`):** Live 3-column queue (`New orders`, `Preparing`, `Ready for pickup`) sorted oldest-first, collapsed `Collected today` section, one-tap status buttons, Web Audio API new-order alert toggle, and instant menu availability controls.
- **Menu Seeder (`/seed`):** One-click utility to populate the 7 sample FASTBite dishes into Firestore `menu_items`.

## Tech stack and Google technologies used

- **Framework & UI:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Google Firebase (Cloud Firestore):** Real-time database (`menu_items` and `orders` collections) synced live across student and staff views with `onSnapshot` and `serverTimestamp()`
- **Google Gemini API (`@google/genai`):** Powers the natural-language cafe ordering assistant
- **Google Fonts:** `Poppins` and `Inter` loaded via `next/font/google`

## Architecture

FASTBite uses a serverless Next.js App Router architecture backed directly by Cloud Firestore. Client views (`/` menu, `/checkout`, `/order/[id]`, and `/staff`) subscribe to and update the `menu_items` and `orders` Firestore collections in real time via `lib/firebase.ts`, while the student cart is persisted locally in `localStorage` through `context/CartContext.tsx` and synced across navigation via `FloatingNav`.

**Gemini API & Key Protection:** The Gemini API is called exclusively on the server inside the Next.js Route Handler at [`app/api/assistant/route.ts`](app/api/assistant/route.ts). `GEMINI_API_KEY` (and `GEMINI_MODEL`) are stored in `.env.local` (excluded by `.gitignore`) **without** the `NEXT_PUBLIC_` prefix so the API key is never bundled into client-side JavaScript or exposed in the browser.

## Setup and run steps

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Firebase Web App credentials (`NEXT_PUBLIC_FIREBASE_*`) and your server-side Gemini credentials (`GEMINI_API_KEY`, `GEMINI_MODEL`) in `.env.local`.
3. **Start the development server:**
   ```bash
   npm run dev
   ```
4. **Seed sample menu data:**
   Open [http://localhost:3000/seed](http://localhost:3000/seed) and click **Load sample menu** to write the 7 sample dishes into Firestore `menu_items`.

## Demo steps

1. Open `/seed` and click **Load sample menu**.
2. Open `/staff` in one browser tab (or tablet window) to monitor the counter dashboard.
3. On `/` in another tab, add items to your cart and open `/checkout`.
4. Enter a name and valid Pakistani mobile number (`03XXXXXXXXX`), select **JazzCash**, **Easypaisa**, or **Card**, and click **Pay PKR ...** to complete the demo payment sheet (OTP `1234` is prefilled for mobile wallets).
5. Confirm the order appears on `/staff` under **New orders** immediately with a green **Paid** badge, while your browser shows the pickup code and redirects to `/order/[id]`.
6. Click **Start preparing**, **Mark ready**, and **Mark collected** on `/staff` and watch `/order/[id]` update live.
7. Toggle **Haleem** in the **Menu availability** panel on `/staff` between **Out of stock** and **Ready now** and observe the live update on `/`.

## Business model and scale path

- **Business model:** Low-friction campus SaaS subscription for university food vendors or a small per-order platform convenience fee, driving higher counter throughput during 10–15 minute break peaks without adding counter staff.
- **Scale path:** Start with a single-cafe pilot at FAST NUCES Peshawar, then expand to multi-vendor campus food courts, integrate official JazzCash/Easypaisa/card merchant gateways, add role-based staff authentication, and surface peak-hour demand forecasting for kitchen prep planning.

## Limitations

- **Mock payment only:** Checkout uses a simulated payment sheet labeled as a demo everywhere in the UI; no real payment gateway is connected and no real money is charged.
- **No staff login:** `/staff` does not require authentication for this hackathon build.
- **Pilot not yet validated:** The workflow has not yet been tested in live service with the FAST NUCES Peshawar cafe counter.

## Pre-existing assets and dependencies

- **Core frameworks & libraries:** Next.js (`next`), React (`react`, `react-dom`), Tailwind CSS (`tailwindcss`, `@tailwindcss/turbopack`), TypeScript (`typescript`), Firebase (`firebase`), Google GenAI SDK (`@google/genai`), and Lucide Icons (`lucide-react`).
- **Stock food imagery:** Unsplash/Pexels food photography configured via Next.js remote image patterns (`images.unsplash.com` and `images.pexels.com` in `next.config.ts`) and sample dish entries in `lib/seedData.ts`.

## Team

| Member | Branch | Owned files |
|---|---|---|
| **A** | `feat/menu` | `app/page.tsx`, `components/menu/*`, `components/cart/*` |
| **B** | `feat/staff` | `app/staff/*`, `components/staff/*` |
| **C** | `feat/checkout` | `app/checkout/*`, `components/checkout/*`, `README.md` |
| **D** | `feat/tracking-ai` | `app/order/*`, `components/tracking/*`, `components/AssistantPanel.tsx`, `app/api/assistant/*` |

Shared files (`app/layout.tsx`, `app/globals.css`, `components/FloatingNav.tsx`, `components/Logo.tsx`, `components/StatusBadge.tsx`, `context/CartContext.tsx`, `lib/*`) are maintained in `main`.
