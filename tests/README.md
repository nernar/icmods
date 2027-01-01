# icmods E2E Tests

Standalone Playwright package isolated from `pnpm-workspace.yaml`, Docker builds, and production dependencies.

Layout:

- `tests/frontend/` — Nuxt web frontend (`apps/frontend`) smoke suite and dynamic file-based route discovery.
- `tests/app-frontend/` — Vue/Vite app frontend (`apps/app-frontend`) smoke suite, dynamic `routes.js` parser, static SPA server, and stateful `__ICMODS_BRIDGE__` mock.
- `tests/shared/` — shared offline/record mock API server, canonical entities, and screenshot gallery generator.

## Setup

```bash
cd tests
pnpm install
npx playwright install chromium
```

## Run

Build both frontends first (`pnpm --filter @icmods/frontend build` and `pnpm --filter @icmods/app-frontend build`), then:

```bash
cd tests
pnpm test:frontend
pnpm test:app-frontend
```

Full-page screenshots for `en-US` and `ru-RU` and a filterable gallery are saved to `tests/screenshots/<suite>/index.html` (gitignored).

Optional `GET`-only fixture recording (never forwards mutating requests or `POST session/refresh` to production):

```bash
E2E_API_MODE=record pnpm test:frontend
```
