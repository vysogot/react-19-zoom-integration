# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server with Turbopack at http://localhost:3000
npm run build    # Production build (Turbopack)
npm run start    # Start production server
npm run lint     # Run ESLint
```

No test runner is configured.

## Environment

Copy `.env.local.example` to `.env.local` and fill in:

```
ZOOM_SDK_KEY=...      # Client ID from Zoom Marketplace → General App (Meeting SDK)
ZOOM_SDK_SECRET=...   # Client Secret from the same app
```

## Stack

- **Next.js 15** with App Router (`app/`)
- **React 19**
- **TypeScript** (strict mode, `moduleResolution: bundler`)
- **Tailwind CSS v4** via PostCSS
- **jose** for JWT signing
- Path alias: `@/*` → repo root

## Architecture

### The React 18 / React 19 problem

The Zoom Meeting SDK v5.1.4 depends on React 18 internally. Importing it via `npm` inside a React 19 app causes a fatal crash because both React instances end up in the same tree (React 19 has breaking internal API changes). The fix is two-part:

**1. Use Client View (`ZoomMtg`), not Component View (`ZoomMtgEmbedded`)**

`ZoomMtgEmbedded` renders into a `<div>` inside the React 19 tree → collision. `ZoomMtg` renders into `#zmmtg-root` which is appended to `<body>` outside `#__next` → the two React instances never touch.

**2. Load the SDK as a CDN-style bundle via `<script>` tags**

The SDK bundle reads globals (`window.React`, `window.ReactDOM`, etc.) rather than the app's module-scoped React 19. Scripts must be loaded **strictly sequentially** (each depends on the previous):

```
/react18.min.js      → window.React (React 18.2.0)
/react-dom18.min.js  → window.ReactDOM (React DOM 18.2.0)
/redux.min.js        → window.Redux
/redux-thunk.min.js  → window.ReduxThunk
/zoom-sdk.min.js     → window.ZoomMtg (Zoom Meeting SDK 5.1.4)
```

All five files live in `public/`. They were copied from `take-from/public/` (the reference app). Do **not** `import` anything from `@zoom/meetingsdk` in application code.

### Key files

- [app/page.tsx](app/page.tsx) — Form (meeting number + passcode) that renders `<ZoomMeeting>` on submit
- [app/components/ZoomMeeting.client.tsx](app/components/ZoomMeeting.client.tsx) — Client component that orchestrates script loading, `ZoomMtg.init`, and `ZoomMtg.join`; owns `idle | loading | joined | error` state
- [app/api/zoom/signature/route.ts](app/api/zoom/signature/route.ts) — POST endpoint that signs the SDK JWT with `jose` (HS256); both `appKey` and `sdkKey` fields are required by SDK v5+
- [app/api/zoom/helper/route.ts](app/api/zoom/helper/route.ts) — GET endpoint serving an HTML page for the SDK's captcha iframe (`/helper.html` rewrites here via `next.config.ts`)
- [next.config.ts](next.config.ts) — CSP headers (including `blob:` in `script-src` for AV workers) and the `/helper.html` rewrite

### Signature JWT shape

```json
{ "appKey": "<ZOOM_SDK_KEY>", "sdkKey": "<ZOOM_SDK_KEY>", "mn": "<digits-only>", "role": 0, "iat": <unix>, "exp": <iat+7200>, "tokenExp": <iat+7200> }
```

Meeting number must be digits only — strip spaces and dashes before signing and before passing to `ZoomMtg.join`.
