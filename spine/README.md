# Spine — trip companion

An offline-first progressive web app that holds a single trip and answers three
questions: what is happening now, what would break the trip if ignored, and
where you need to be and by when.

The distinguishing idea is the **connection chain**: transfer days are modelled
as ordered legs where each leg depends on the one before, so the app can
compute how much slack sits at each junction and tell you what breaks — a
missed ferry, a lost hotel night — before it happens.

No server, no accounts, no sync, no third-party API calls. Everything lives in
`localStorage` and the app is installable and fully usable in airplane mode.

## Running it

```
npm install
npm run dev       # local dev server
npm run test      # chain evaluator unit tests
npm run build     # production build to dist/
npm run preview   # serve the production build locally
```

## Structure

- `src/lib/chainEvaluator.ts` — the pure connection-chain algorithm (see its
  test file for the required cases: midnight crossing, flex legs, broken
  connections, single-leg chains).
- `src/lib/types.ts` — the three-layer data model (Booking → Segment → Chain).
- `src/lib/storage.ts` — the single-key `localStorage` persistence layer.
- `src/views/` — the five tabs: Now, Timeline, Chains, Wallet, Ready.
- `src/entry/` — trip/place/booking/chain/must creation and editing forms.
- `src/lib/sampleTrip.ts` — the bundled sample trip, dated relative to
  whenever it's loaded so it's always current.

## Fonts and icons

Fonts (Inter, Fraunces, JetBrains Mono; latin subset only) are self-hosted as
static files under `public/fonts` with their OFL licenses alongside them — no
CDN fetch at runtime. Icons are a generated PNG at 192px and 512px under
`public/icons`.

## Offline

`vite-plugin-pwa` precaches the full app shell, JS, CSS, fonts, and icons at
build time. There is no read path that touches the network. Verify with:
build → `npm run preview` → open devtools → Application → Service Workers →
confirm activated → go offline → reload → every view should render fully.
