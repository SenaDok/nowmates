# NowMates frontend

React + Vite + TypeScript website for NowMates. It talks to the backend in the repo root
(contract: [`../docs/openapi.yaml`](../docs/openapi.yaml)).

## Run it

1. Start the backend from the repo root (see the root README):
   ```bash
   docker compose --profile full up -d --build
   ```
   The API runs at http://localhost:3000. Its `CORS_ORIGIN` must include http://localhost:5173 (the default).
2. Start the frontend:
   ```bash
   cd frontend
   npm install
   cp .env.example .env.local   # optional, only if the API is not on localhost:3000
   npm run dev                  # http://localhost:5173
   ```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server on port 5173 |
| `npm run build` | Type check and production build into `dist/` |
| `npm run lint` | oxlint |
| `npm test` | Unit and component tests (Vitest, Testing Library) |

## Structure

```
src/
  config/      env.ts, limits.ts, plans.ts, copy.ts. No numbers, prices or labels in screens
  services/    The only code that calls the API (apiClient.ts adds the JWT and parses errors)
  state/       Theme (light/dark/system) and auth (session, login, logout)
  components/  App shell, route guard, buttons, form fields
  screens/     One file per page
  styles/      Design tokens (both themes) and global styles
```

- The JWT is kept in `localStorage`. Any `401` from the API clears it and sends the user to the login page.
- Missing backend features are faked in `services/` and listed in
  [`../docs/FRONTEND_TODO_BACKEND.md`](../docs/FRONTEND_TODO_BACKEND.md).
