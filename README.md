# ESS Predictive Intelligence — Frontend

AI-powered Environmental Stress Screening intelligence platform for QA Engineers,
Reliability Engineers, QA Managers and Administrators.

Frontend only. No backend, no database, no ML runtime — but architected so a
production backend drops in behind it without touching a single UI component.

---

## Quick start

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:5173
```

Sign in with any of the demo accounts listed on the login screen (any password
is accepted while `VITE_USE_MOCKS=true`). Each account has a different role, so
you can see the RBAC behaviour change:

| Email | Role |
| --- | --- |
| `anita.raghavan@nexgen-aero.com` | Administrator |
| `marcus.feld@nexgen-aero.com` | QA Manager |
| `priya.deshmukh@nexgen-aero.com` | Reliability Engineer |
| `tomas.bergstrom@nexgen-aero.com` | QA Engineer |
| `emily.carter@nexgen-aero.com` | Viewer |

Other scripts:

```bash
npm run build        # tsc -b && vite build
npm run typecheck    # tsc --noEmit
npm run preview      # serve the production build
npm run lint
```

---

## Connecting a real backend

This is the whole migration:

```diff
# .env
- VITE_USE_MOCKS=true
+ VITE_USE_MOCKS=false
  VITE_API_BASE_URL=https://api.your-host.com/api/v1
  VITE_WS_URL=wss://api.your-host.com/ws
```

No component, hook, page or route changes. The seam is `src/api/mockTransport.ts`:

```ts
export async function resolve<T>(mock: () => T | Promise<T>, live: () => Promise<T>): Promise<T> {
  if (!env.useMocks) return live();
  await delay();
  return mock();
}
```

Every service method is written against it, so both branches already exist and
are type-checked together:

```ts
// src/services/lotService.ts
async getLots(params?: QueryParams): Promise<Paginated<Lot>> {
  return resolve(
    () => queryCollection(mockLots, params, ['lotNumber', 'product', 'batch']),
    () => get<Paginated<Lot>>(endpoints.lots.list, { params }),
  );
}
```

The in-memory query engine (`src/utils/collections.ts`) deliberately mirrors the
semantics the server will implement — case-insensitive substring search, OR
within a filter and AND across filters, stable sort, 1-indexed pages — so
filtering behaviour does not shift when the flag flips.

### What the backend must provide

- **Routes** — every path the frontend calls is declared in `src/api/endpoints.ts`.
- **Shapes** — the response contract is `src/types/`. `Paginated<T>` for every list.
- **Auth** — `POST /auth/login` returns `{ user, tokens }`; `POST /auth/refresh`
  exchanges a refresh token. The Axios interceptor handles 401 → refresh → retry
  with a shared in-flight promise, so ten parallel 401s produce one refresh.
- **Realtime** — one multiplexed socket at `VITE_WS_URL` emitting
  `{ type, payload, emittedAt }`. Event types and the cache keys each invalidates
  are in `src/hooks/useRealtime.ts`.

---

## Architecture

```
src/
├── api/            transport — client, endpoints, interceptors, mock/live switch
├── app/            App, router, providers, route guards
├── components/
│   ├── ui/         design-system primitives (shadcn/ui style, Radix-backed)
│   ├── common/     DataTable, FilterBar, states, badges, MetricCard, ExportMenu
│   ├── charts/     typed Recharts wrappers + hand-drawn BoxPlot/Heatmap/Sparkline
│   ├── layout/     AppLayout, Sidebar, Navbar, Breadcrumbs, CommandPalette
│   ├── ai/         explainability, confidence, recommendations, model badges
│   ├── risk/       matrix, heatmap, distribution, alert cards
│   ├── ingestion/  uploader, pipeline stepper, validation table
│   └── audit/      audit trail with field-level diffs
├── config/         navigation model, typed environment
├── data/           deterministic mock dataset
├── hooks/          TanStack Query hooks, table state, realtime, media queries
├── pages/          one folder per route group
├── services/       one module per domain — the only thing that talks to `api/`
├── stores/         zustand: auth, ui/theme, notifications/toasts
├── styles/         design tokens + global stylesheet
├── types/          the domain model
└── utils/          formatting, dates, risk semantics, collections, export
```

**The dependency rule:** `pages → hooks → services → api`. Components never
import a service; services never import a component. Nothing below `services`
knows React exists.

### Decisions worth knowing

**RBAC is capability-based.** Components ask `can('lot:write')`, never
`role === 'admin'`. Adding a role is one entry in `ROLE_PERMISSIONS`
(`src/types/user.ts`) rather than an audit of forty screens. Route guards are a
usability layer only — the API enforces the same matrix.

**The mock dataset is deterministic.** `src/utils/random.ts` is a seeded
`mulberry32` generator, so charts have the same shape on every reload and a
screenshot taken today matches one taken next week. Measurement series are
generated on demand from a hash of `componentId + channel` rather than stored:
950 components × 8 channels × 96 points would be ~700k objects in memory for no
benefit, since only the component on screen is ever charted.

**Colour is never the only signal.** Every status is icon + text + colour
(`StatusBadge`, `RiskBadge`). The palette clears WCAG AA in both themes.

**Model output is visually distinct from measurement.** Solid line = observed,
dashed = predicted, shaded band = uncertainty, and violet is reserved
platform-wide for anything a model produced. `ModelBadge` names the exact
version, so any number on screen traces back to a registry artefact.

**Recommendations are never executed.** Acknowledging records that a qualified
engineer read the finding. Nothing physical changes until a person acts — a
regulatory requirement in aerospace QA, enforced in the UI by making every
action either navigate or annotate.

**Every list screen shares `useTableState`.** Search, filters, sort and paging
live in the URL, so a filtered table is a shareable link and survives a refresh.
Lots, Components, Anomalies, Alerts, Reports, Users and Audit all use it, which
is why they behave identically.

**Every async surface has four states.** Loading (layout-preserving skeletons),
success, empty (which names the reason and offers the next step), and error
(mapped to an actionable message — a 403 needs an administrator, a 0 needs the
network checked). No screen can render blank.

---

## Design system

Tokens live in `src/styles/tokens.css` as HSL channels, consumed through
`tailwind.config.ts`. Nothing hard-codes a colour.

| Role | Light | Dark |
| --- | --- | --- |
| Background / surface | `213 27% 96%` / white | `218 39% 8%` / `218 33% 11%` |
| Foreground | `215 41% 15%` | `213 30% 91%` |
| Primary | `217 79% 46%` | `214 88% 62%` |
| Healthy | `154 62% 30%` | `152 52% 48%` |
| Warning | `33 92% 38%` | `38 88% 57%` |
| Critical | `356 72% 45%` | `357 78% 63%` |
| AI | `264 58% 50%` | `264 78% 71%` |

8px spacing grid · 6px radius · 40px table rows · 36px controls · tabular
figures on every compared number · hairline borders and near-flat shadows.

Dark mode is a class on `<html>`, applied by an inline script in `index.html`
before first paint so the app never flashes the wrong theme. The preference
persists and follows the OS when set to `system`.

---

## Accessibility

- Semantic landmarks, one `h1` per route (owned by `PageHeader`)
- Skip link as the first tab stop
- Radix primitives for focus trapping, escape handling and ARIA on every overlay
- Sortable table headers expose `aria-sort`; the command palette uses
  `aria-activedescendant` over a real `listbox`
- Charts are `<figure>` with a text alternative; the heatmap is a real `<table>`
  so it is navigable by row and column
- Visible focus rings everywhere, never removed
- `prefers-reduced-motion` respected globally

## Responsive

1920 / 1440 / 1280 → sidebar + content. 1024 → collapsible sidebar. 768 and
390 → drawer navigation, and `DataTable` switches from a table to one card per
record, because a 10-column table on a phone is unusable however well it
scrolls. Charts resize through `ResponsiveContainer`.

## Performance

Route-level code splitting (23 lazy chunks), vendor chunks split for
long-lived caching, TanStack Query with a 30s stale window and no retry on 4xx,
debounced search, memoised derived data, and `isAnimationActive={false}` on
charts that re-render on live updates.

## Security

Only `VITE_*` variables reach the bundle, all read through
`src/config/environment.ts` — no secrets, credentials or keys. Tokens are
isolated in `src/api/tokenStorage.ts`, the single module to change when the
backend can issue httpOnly cookies on a shared origin. CSV export escapes
formula-injection prefixes. Idle sessions terminate after
`VITE_SESSION_IDLE_MINUTES`.

---

## Notes

- `noUnusedLocals` / `noUnusedParameters` are off in `tsconfig.app.json` so a
  single stray import never breaks a production build; enable them in CI behind
  the lint gate if you prefer.
- `src/components/dashboard/RiskDistribution.tsx` and `RiskHeatmap.tsx` are thin
  re-exports of the canonical implementations in `src/components/risk/` — the
  architecture lists both paths, but each component exists exactly once.
