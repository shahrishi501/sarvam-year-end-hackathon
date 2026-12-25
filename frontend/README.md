# Frontend

Run `npm ci` after cloning, then `npm run dev`. Open http://localhost:3000/projects.
Run `npm run lint` and `npm run build` before shipping.

## Adding a feature

Use `projects` as the example. Replace `<feature>` with the route name.

- `lib/<feature>/types.ts` defines API requests and responses.
- `lib/<feature>/api.ts` exports the feature's API calls.
- `app/<feature>/page.tsx` assembles the page.
- `app/<feature>/components/` holds feature-specific UI.
- `app/<feature>/hooks/` calls the API client and manages loading, errors and UI data.
- `app/<feature>/models/` defines the data used by the UI.

Keep shared UI in `components/`, shared values in `constants/`, and HTTP or external service integrations in `services/`. Use `@/` for imports from the frontend root.

The example reads sample data from `app/api/projects/route.ts`. Replace the endpoint in `lib/projects/api.ts` when a backend is available. Keep secret-bearing integrations on the server.
