# FASTBite

FASTBite is a pre-order web app for the FAST NUCES Peshawar university cafe. Students can browse the live menu, build a cart with preparation time estimates, pay with mock payment, use the Gemini AI ordering assistant, and track their order status in real time while cafe staff manage incoming orders and item stock.

## Running locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Firebase web config and Gemini credentials:
   ```bash
   cp .env.example .env.local
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Visit `/seed` and click **Load sample menu** to populate the sample dishes in Firestore.

## Folder ownership

| Member | Branch | Owned files |
|---|---|---|
| **A** | `feat/menu` | `app/page.tsx`, `components/menu/*`, `components/cart/*` |
| **B** | `feat/staff` | `app/staff/*`, `components/staff/*` |
| **C** | `feat/checkout` | `app/checkout/*`, `components/checkout/*` |
| **D** | `feat/tracking-ai` | `app/order/*`, `components/tracking/*`, `components/AssistantPanel.tsx`, `app/api/assistant/*` |

Shared files (`app/layout.tsx`, `app/globals.css`, `components/FloatingNav.tsx`, `components/Logo.tsx`, `components/StatusBadge.tsx`, `context/CartContext.tsx`, `lib/*`) are maintained in base and should not be edited without coordinating with Member C.

## Security rule

**Never commit secrets.** `.env.local` is ignored by `.gitignore`. `GEMINI_API_KEY` must only be read on the server (never prefixed with `NEXT_PUBLIC_`).
