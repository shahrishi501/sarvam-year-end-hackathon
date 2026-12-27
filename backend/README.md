# Sarvam hackathon backend

Node.js (22.12+), Express 5, TypeScript/ESM, Prisma 7 with PostgreSQL, Better Auth, Zod and Winston. Application modules follow Route → Controller → Service with constructor injection; services access the shared Prisma client directly.

## Local setup

From the repository root:

```bash
cd backend
npm install
```

The ignored `.env` is provided locally. On a fresh clone, copy `.env.example` to `.env`. Open it and fill the database URLs and authentication secret. Generate a strong secret locally:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the result into `BETTER_AUTH_SECRET`. Never commit `.env` or disclose its values.

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development`, `production` or `test` |
| `PORT` | Express port (default `3000`) |
| `DATABASE_URL` | Runtime PostgreSQL connection |
| `DIRECT_URL` | Prisma CLI/migration connection |
| `BETTER_AUTH_SECRET` | Random secret of at least 32 characters |
| `BETTER_AUTH_URL` | Public backend origin; use HTTPS in production |
| `CLIENT_URL` | Frontend origin(s), comma-separated, without trailing slash |
| `LOG_LEVEL` | `error`, `warn`, `info` or `debug` |

The defaults assume frontend port 5173. If the frontend uses port 3000, change the backend `PORT` and `BETTER_AUTH_URL` together and set `CLIENT_URL` to the actual frontend origin. Frontend authentication requests must include credentials. Deploy the frontend and API on the same site where possible; cross-site cookie deployments need additional cookie and CSRF configuration.

## Supabase PostgreSQL

1. Open your Supabase project's **Connect** panel.
2. For this persistent Node server, use the **Session pooler** connection on port `5432` for `DATABASE_URL`. It works in IPv4-only environments. Use the same session-mode connection for `DIRECT_URL`, or the direct connection if IPv6 is available.
3. Use your actual database password, URL-encoded if it contains reserved characters. Follow Supabase guidance for SSL and certificate verification; do not disable verification.
4. Prefer a dedicated database role with only the required permissions. Keep Better Auth tables inaccessible to anonymous/authenticated Supabase Data API roles (enable RLS with no public policies or use a non-exposed schema). Authentication is handled by Better Auth, not Supabase Auth.

Prisma 7 loads the migration URL from the root `prisma.config.ts` and uses `PrismaPg` with the runtime URL in `src/config/prisma.config.ts`. The adapter pool is limited to five connections per process. If deploying a serverless workload in the future, review transaction pooler settings separately; do not use transaction-mode port `6543` for migrations.

See [Supabase Prisma setup](https://supabase.com/docs/guides/database/prisma) and [Prisma PostgreSQL configuration](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql).

## Database schema and migration

The schema contains the four core Better Auth models: User, Session, Account and Verification. The schema draft was based on the official core schema. Generate the client and run the official Better Auth schema generator once dependencies and `.env` are configured:

```bash
npm run db:generate
npm run auth:generate
npm run db:generate
```

Review the generator's changes before accepting them. On a development database, create the initial migration:

```bash
npm run db:migrate -- --name init_auth --create-only
```

Review the generated SQL, including table access controls as described above, then apply it with `npm run db:migrate`. Prisma's development migration command may require a separate shadow database if the user cannot create databases. If so, follow Prisma's shadow database instructions and configure a separate disposable database; never point the shadow database at your application database.

Commit the generated migration directory, then use `npm run db:deploy` to apply committed migrations in production. Never reset an existing database or run a destructive migration without reviewing it.

## Run and verify

```bash
npm run dev
```

```bash
curl.exe http://localhost:3000/api/v1/health
```

Expected application response shape (uptime and timestamp vary):

```json
{
  "success": true,
  "message": "Server is healthy",
  "data": { "status": "healthy", "uptime": 0, "timestamp": "2026-01-01T00:00:00.000Z" }
}
```

Health is a liveness check, not a database readiness check. Better Auth owns its native protocol response format under `/api/auth/*`; standardized application responses are used under `/api/v1/*`.

## Business onboarding

`POST /api/v1/onboard` requires an authenticated Better Auth session. Send JSON with `name`, `businessType` (`RETAIL`, `WHOLESALE`, `SERVICE`, `MANUFACTURING` or `OTHER`), `city`, `state`, and a nonempty `categories` array. Optional fields are `description`, `pincode` (six digits), `estimatedSkus` (string), `spokenLanguage` and `catalogLanguage` (default `hi-IN` and `en-IN`). Omit unused optional fields. Do not send `ownerId`; the backend takes it from the session.

The endpoint returns `201` with the created business, `401` for an unauthenticated request, `400` for an invalid payload, or `409` if the user already owns a business. Browser requests must include credentials.

### User and business APIs

These endpoints require a Better Auth session. Business ownership is resolved from the authenticated user ID; no business ID is required in the URL, query, or body.

| Method and path | Description |
| --- | --- |
| `GET /api/v1/users/me` | Returns `{ user, isOnboarded, business, productCount }`. `business` is `null` and `productCount` is `0` before onboarding. The count includes all persisted products, not drafts. |
| `POST /api/v1/onboard` | Creates the user's one business via the existing onboarding handler. Duplicate creation returns `409`. |
| `GET /api/v1/business` | Returns the authenticated user's business. Incomplete onboarding returns `403`. |
| `PATCH /api/v1/business` | Updates only supplied fields of the authenticated user's business. Unknown/protected fields and empty bodies return `400`; incomplete onboarding returns `403`. |

For example, PATCH with `{ "name": "New Store Name", "categories": ["Grocery", "Dairy"] }`. The other permitted fields are `businessType`, `description`, `city`, `state`, `pincode`, `estimatedSkus`, `spokenLanguage`, and `catalogLanguage`. Send `null` to clear `description`, `pincode`, or `estimatedSkus`; omitted fields are unchanged. Business IDs, ownership, and timestamps cannot be set by the client. The user context is obtained from one Prisma user lookup with a relational product count, not a separate onboarding status flag.

### Creating catalog drafts after onboarding

`POST /api/v1/catalog/drafts` requires the Better Auth session cookie and a JSON body containing only `transcript`. Do not send `userId` or `businessId`. The authentication middleware resolves the user, and `requireBusiness` looks up the business by its unique `ownerId` and attaches it to the request. If no business exists, the endpoint returns `403` with an instruction to complete onboarding. The controller passes the verified business ID to the catalog service before creating a product draft. The frontend must send credentials for cross-origin browser requests.



## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | TSX watch mode |
| `npm run build` | Generate Prisma client and compile TypeScript |
| `npm start` | Run compiled server |
| `npm run typecheck` | TypeScript check (generate Prisma client first) |
| `npm run lint` / `npm run lint:fix` | ESLint check / fix |
| `npm run format` / `npm run format:check` | Prettier write / check |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Development migration |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:studio` | Browse database |
| `npm run auth:generate` | Generate Better Auth schema using its CLI |

Before running the production build, configure the environment. After installing, run `npm run db:generate`, `npm run format`, `npm run typecheck`, `npm run lint` and `npm run build`.

## Feature conventions

Add feature code under `src/features/<feature-name>/`. Instantiate the service and injected controller in the route file; access Prisma inside services. Use `asyncWrapper` for handlers, `sendSuccess` for application responses, and `http-errors` for expected errors. `validate({ body, params, query })` stores the parsed and transformed values in `res.locals.validated`. Use the exported `ValidatedLocals<typeof schemas>` type as the controller response's locals type; do not overwrite `req.query`.

Authentication is email/password only. No OAuth, email verification workflow, worker queue, Sarvam business integration or frontend changes are included.


## Category migration

Back up the database and check migration history before deployment. The prerequisite migration 20261227080231 adds a required product category with no default and drops older fields. If it is pending on a populated database, review and backfill those fields separately before proceeding.

Run the read-only prisma/category-preflight.sql on the legacy string schema. Review every reported row and correct its source category or business list explicitly. The normalization migration collapses whitespace and merges case variants within each business using the first spelling. Null draft categories remain null. No fuzzy matches are made.

Schedule a maintenance window with the old application stopped. The migration holds exclusive locks on businesses, products and product_drafts while backfilling. After review, apply the pending migrations with npm run db:deploy and regenerate the client with npm run db:generate before running the new build. The migration aborts on blank category names or unmapped references and drops the legacy columns only after validation. If it fails, confirm rollback and resolve the failed Prisma migration entry before retrying. See API_REFERENCE.md for categoryOptions, the rename endpoint and catalog response changes.
