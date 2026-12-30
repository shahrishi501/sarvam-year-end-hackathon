# Backend API Reference

All examples use fictional data. Replace example IDs with actual IDs returned by the API.

- Auth base path: `/api/auth`. Application base path: `/api/v1`.
- JSON requests: `Content-Type: application/json`. Browser requests: use `credentials: "include"` (or Axios `withCredentials: true`) and the configured frontend origin.
- Protected application endpoints use the Better Auth session cookie set by login. No bearer token, user ID or business ID is required from the client. For Postman, retain the cookie from `Set-Cookie` in the cookie jar. Development header example: `Cookie: better-auth.session_token=<actual-cookie-value>`. Production HTTPS may use the secure cookie prefix; preserve the name and value issued by the server.
- No path/query parameters are required unless listed. Use the frontend's actual configured origin in callback URLs.
- Better Auth responses use their own format. Application responses normally use `{ success, message, data }`.

## 1. Authentication

### Sign up

`POST /api/auth/sign-up/email`

**Request** — No existing session required; JSON.

```json
{
  "name": "Avery Morgan",
  "email": "avery@example.com",
  "password": "ExamplePassword123!"
}
```

**Response — 200**

```json
{
  "token": "demo-session-token",
  "user": {
    "id": "user_demo_001",
    "name": "Avery Morgan",
    "email": "avery@example.com",
    "image": null,
    "emailVerified": false,
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z"
  }
}
```

On success, the server sets the session cookie.

### Sign in

`POST /api/auth/sign-in/email`

**Request** — No existing session required; JSON.

```json
{
  "email": "avery@example.com",
  "password": "ExamplePassword123!",
  "rememberMe": true
}
```

**Response — 200**

```json
{
  "redirect": false,
  "token": "demo-session-token",
  "user": {
    "id": "user_demo_001",
    "name": "Avery Morgan",
    "email": "avery@example.com",
    "image": null,
    "emailVerified": false,
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z"
  }
}
```

On success, the server sets the session cookie.

### Google sign in

`POST /api/auth/sign-in/social`

**Request** — No existing session required; JSON.

```json
{
  "provider": "google",
  "callbackURL": "http://localhost:5173/dashboard"
}
```

**Response — 200**

```json
{
  "url": "https://accounts.google.com/o/oauth2/v2/auth?state=demo-state",
  "redirect": true
}
```

Navigate to the returned URL. Better Auth handles the Google callback and session cookie.

### Get session

`GET /api/auth/get-session`

**Request** — Session cookie if signed in.

No body.

**Response — 200**

```json
{
  "session": {
    "id": "session_demo_001",
    "userId": "user_demo_001",
    "token": "demo-session-token",
    "expiresAt": "2026-01-08T09:00:00.000Z",
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z",
    "ipAddress": "192.0.2.10",
    "userAgent": "Example Browser"
  },
  "user": {
    "id": "user_demo_001",
    "name": "Avery Morgan",
    "email": "avery@example.com",
    "image": null,
    "emailVerified": false,
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z"
  }
}
```

Returns JSON `null` without a valid session.

### Sign out

`POST /api/auth/sign-out`

**Request** — Session cookie required; JSON.

```json
{}
```

**Response — 200**

```json
{
  "success": true
}
```

Clears the session cookie.

## 2. User

### Get current user

`GET /api/v1/users/me`

**Request** — Session cookie required.

No body.

**Response — 200**

```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "user": {
      "id": "user_demo_001",
      "name": "Avery Morgan",
      "email": "avery@example.com",
      "image": null
    },
    "isOnboarded": false,
    "business": null,
    "productCount": 0
  }
}
```

After onboarding, the response data becomes:

```json
{
  "user": {
    "id": "user_demo_001",
    "name": "Avery Morgan",
    "email": "avery@example.com",
    "image": null
  },
  "isOnboarded": true,
  "business": {
    "id": "11111111-1111-4111-8111-111111111111",
    "name": "Harbor Market",
    "categories": [
      "Dairy",
      "Snacks"
    ],
    "categoryOptions": [
      {
        "id": "33333333-3333-4333-8333-333333333333",
        "name": "Dairy"
      },
      {
        "id": "66666666-6666-4666-8666-666666666666",
        "name": "Snacks"
      }
    ]
  },
  "productCount": 1
}
```

## 3. Onboarding

### Create business

`POST /api/v1/onboard`

**Request** — Session cookie required; JSON.

```json
{
  "name": "Harbor Market",
  "businessType": "RETAIL",
  "description": "Grocery store",
  "city": "Jaipur",
  "state": "Rajasthan",
  "pincode": "302001",
  "categories": [
    "Dairy",
    "Snacks"
  ],
  "estimatedSkus": "101-500",
  "spokenLanguage": "hi-IN",
  "catalogLanguage": "en-IN"
}
```

**Response — 201**

```json
{
  "success": true,
  "message": "Business created successfully"
}
```

Required: `name`, `businessType`, `city`, `state`, `categories` (1–100 names). Other fields are optional; languages default to `hi-IN` and `en-IN`. `estimatedSkus` is a string. `businessType`: `RETAIL`, `WHOLESALE`, `SERVICE`, `MANUFACTURING`, `OTHER`. Duplicate onboarding: 409.

**Current implementation:** the service creates the business but its return statement is commented out, so `data` is omitted. Call `/api/v1/users/me` or `/api/v1/business` after onboarding to retrieve it.

## 4. Business

### Get business

`GET /api/v1/business`

**Request** — Session cookie required.

No body.

**Response — 200**

```json
{
  "success": true,
  "message": "Business retrieved successfully",
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "ownerId": "user_demo_001",
    "name": "Harbor Market",
    "businessType": "RETAIL",
    "description": "Grocery store",
    "city": "Jaipur",
    "state": "Rajasthan",
    "pincode": "302001",
    "categories": [
      "Dairy",
      "Snacks"
    ],
    "estimatedSkus": "101-500",
    "spokenLanguage": "hi-IN",
    "catalogLanguage": "en-IN",
    "categoryOptions": [
      {
        "id": "33333333-3333-4333-8333-333333333333",
        "name": "Dairy"
      },
      {
        "id": "66666666-6666-4666-8666-666666666666",
        "name": "Snacks"
      }
    ],
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z"
  }
}
```

### Update business

`PATCH /api/v1/business`

**Request** — Session cookie required; JSON.

```json
{
  "name": "Harbor Supermarket",
  "categories": [
    "Dairy",
    "Snacks"
  ]
}
```

**Response — 200**

```json
{
  "success": true,
  "message": "Business updated successfully",
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "ownerId": "user_demo_001",
    "name": "Harbor Supermarket",
    "businessType": "RETAIL",
    "description": "Grocery store",
    "city": "Jaipur",
    "state": "Rajasthan",
    "pincode": "302001",
    "categories": [
      "Dairy",
      "Snacks"
    ],
    "estimatedSkus": "101-500",
    "spokenLanguage": "hi-IN",
    "catalogLanguage": "en-IN",
    "categoryOptions": [
      {
        "id": "33333333-3333-4333-8333-333333333333",
        "name": "Dairy"
      },
      {
        "id": "66666666-6666-4666-8666-666666666666",
        "name": "Snacks"
      }
    ],
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:05:00.000Z"
  }
}
```

Send any one or more onboarding fields. `description`, `pincode`, `estimatedSkus` also accept `null`. `categories` replaces the existing list; referenced categories cannot be removed (409).

### Rename category

`PATCH /api/v1/business/categories/:categoryId`

**Request** — Session cookie required; JSON; path param `categoryId` (UUID), e.g. `66666666-6666-4666-8666-666666666666`.

```json
{
  "name": "Snacks & Drinks"
}
```

**Response — 200**

```json
{
  "success": true,
  "message": "Category renamed successfully",
  "data": {
    "id": "66666666-6666-4666-8666-666666666666",
    "name": "Snacks & Drinks"
  }
}
```

Use an ID from `categoryOptions`. Associated products and drafts retain their category IDs.

## 5. Catalog

### Create product draft

`POST /api/v1/catalog/drafts`

**Request** — Session cookie required; JSON.

```json
{
  "transcript": "Add 20 packets of whole milk at 45 rupees per packet"
}
```

**Response — 201**

```json
{
  "success": true,
  "message": "Product draft created successfully",
  "data": {
    "id": "22222222-2222-4222-8222-222222222222",
    "businessId": "11111111-1111-4111-8111-111111111111",
    "name": "Whole Milk",
    "description": null,
    "imageUrl": null,
    "price": "45",
    "stock": 20,
    "categoryId": "33333333-3333-4333-8333-333333333333",
    "category": {
      "id": "33333333-3333-4333-8333-333333333333",
      "name": "Dairy"
    },
    "status": "PENDING",
    "revisionCount": 0,
    "productId": null,
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z"
  }
}
```

`name`, `price`, `stock`, `categoryId`, `category` may be null. Prisma decimal prices are JSON strings. The LLM output varies with the transcript and available categories.

### List pending drafts

`GET /api/v1/catalog/drafts`

**Request** — Session cookie required.

No body.

**Response — 200**

```json
{
  "success": true,
  "message": "Product drafts retrieved successfully",
  "data": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "businessId": "11111111-1111-4111-8111-111111111111",
      "name": "Whole Milk",
      "description": null,
      "imageUrl": null,
      "price": "45",
      "stock": 20,
      "categoryId": "33333333-3333-4333-8333-333333333333",
      "category": {
        "id": "33333333-3333-4333-8333-333333333333",
        "name": "Dairy"
      },
      "status": "PENDING",
      "revisionCount": 0,
      "productId": null,
      "createdAt": "2026-01-01T09:00:00.000Z",
      "updatedAt": "2026-01-01T09:00:00.000Z"
    },
    {
      "id": "55555555-5555-4555-8555-555555555555",
      "businessId": "11111111-1111-4111-8111-111111111111",
      "name": "Milk Powder",
      "description": null,
      "imageUrl": null,
      "price": null,
      "stock": 10,
      "categoryId": "33333333-3333-4333-8333-333333333333",
      "category": {
        "id": "33333333-3333-4333-8333-333333333333",
        "name": "Dairy"
      },
      "status": "PENDING",
      "revisionCount": 0,
      "productId": null,
      "createdAt": "2026-01-01T09:00:00.000Z",
      "updatedAt": "2026-01-01T09:00:00.000Z"
    }
  ]
}
```

Newest first; returns `data: []` if none.

### Update product draft

`PATCH /api/v1/catalog/drafts/:draftId`

**Request** — Session cookie required; JSON; path param `draftId` (UUID), e.g. `22222222-2222-4222-8222-222222222222`.

```json
{
  "transcript": "Change the price to 90 rupees and stock to 50"
}
```

**Response — 200**

```json
{
  "success": true,
  "message": "Product draft updated successfully",
  "data": {
    "draft": {
      "id": "22222222-2222-4222-8222-222222222222",
      "businessId": "11111111-1111-4111-8111-111111111111",
      "name": "Whole Milk",
      "description": null,
      "imageUrl": null,
      "price": "90",
      "stock": 50,
      "categoryId": "33333333-3333-4333-8333-333333333333",
      "category": {
        "id": "33333333-3333-4333-8333-333333333333",
        "name": "Dairy"
      },
      "status": "PENDING",
      "revisionCount": 1,
      "productId": null,
      "createdAt": "2026-01-01T09:00:00.000Z",
      "updatedAt": "2026-01-01T09:05:00.000Z"
    },
    "missingFields": [],
    "canApprove": true,
    "canVoiceUpdate": true,
    "remainingRevisions": 2
  }
}
```

Requires a pending draft. Default limit: three successful voice updates. `missingFields` may contain `name`, `price`, `stock`, `category`. Zero stock is valid.

### Approve product draft

`POST /api/v1/catalog/drafts/approve/:draftId`

**Request** — Session cookie required; path param `draftId` (UUID), e.g. `22222222-2222-4222-8222-222222222222`.

No body.

**Response — 200**

```json
{
  "success": true,
  "message": "Product draft approved successfully",
  "data": {
    "id": "44444444-4444-4444-8444-444444444444",
    "businessId": "11111111-1111-4111-8111-111111111111",
    "name": "Whole Milk",
    "description": null,
    "imageUrl": null,
    "price": "90",
    "unit": null,
    "stock": 50,
    "categoryId": "33333333-3333-4333-8333-333333333333",
    "category": {
      "id": "33333333-3333-4333-8333-333333333333",
      "name": "Dairy"
    },
    "status": "ACTIVE",
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z"
  }
}
```

Returns the created Product record. Incomplete draft: 422. Non-pending draft: 409.

### Discard product draft

`POST /api/v1/catalog/drafts/:draftId/discard`

**Request** — Session cookie required; path param `draftId` (UUID), e.g. `55555555-5555-4555-8555-555555555555`.

No body.

**Response — 200**

```json
{
  "success": true,
  "message": "Product draft discarded successfully",
  "data": {
    "id": "55555555-5555-4555-8555-555555555555",
    "businessId": "11111111-1111-4111-8111-111111111111",
    "name": "Milk Powder",
    "description": null,
    "imageUrl": null,
    "price": null,
    "stock": 10,
    "categoryId": "33333333-3333-4333-8333-333333333333",
    "category": {
      "id": "33333333-3333-4333-8333-333333333333",
      "name": "Dairy"
    },
    "status": "DISCARDED",
    "revisionCount": 0,
    "productId": null,
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:05:00.000Z"
  }
}
```

Use a different pending draft if you already approved the first one.

### List approved products

`GET /api/v1/catalog/products`

**Request** — Session cookie required.

No body.

**Response — 200**

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": "44444444-4444-4444-8444-444444444444",
      "businessId": "11111111-1111-4111-8111-111111111111",
      "name": "Whole Milk",
      "description": null,
      "imageUrl": null,
      "price": "90",
      "unit": null,
      "stock": 50,
      "categoryId": "33333333-3333-4333-8333-333333333333",
      "category": {
        "id": "33333333-3333-4333-8333-333333333333",
        "name": "Dairy"
      },
      "status": "ACTIVE",
      "createdAt": "2026-01-01T09:00:00.000Z",
      "updatedAt": "2026-01-01T09:00:00.000Z"
    }
  ]
}
```

Returns non-archived products (ACTIVE or INACTIVE), newest first; `data: []` if none.

## 6. Health

### Health check

`GET /api/v1/health`

**Request** — Public.

No body.

**Response — 200**

```json
{
  "success": true,
  "message": "Server is healthy",
  "data": {
    "status": "healthy",
    "uptime": 120,
    "timestamp": "2026-01-01T09:00:00.000Z"
  }
}
```

## 7. Common application errors

| HTTP status | Meaning | Example response |
| --- | --- | --- |
| 400 | Invalid body or UUID | `{"success":false,"message":"Validation failed","error":{"code":"VALIDATION_ERROR","details":[{"path":"body.transcript","code":"too_small","message":"Too small: expected string to have >=1 characters"}]}}` |
| 401 | No session | `{"success":false,"message":"Unauthorized"}` |
| 403 | Onboarding incomplete | `{"success":false,"message":"Complete business onboarding first","error":{"code":"FORBIDDEN"}}` |
| 404 | Draft/category not found or not owned | `{"success":false,"message":"Draft not found","error":{"code":"NOT_FOUND"}}` |
| 409 | Duplicate business, revision limit, invalid draft state, referenced category, or concurrent modification | `{"success":false,"message":"Maximum draft revision count reached","error":{"code":"CONFLICT"}}` |
| 422 | Incomplete product or invalid extraction | `{"success":false,"message":"Incomplete or invalid product details","error":{"code":"HTTP_ERROR"}}` |
| 500 / 502 / 503 / 504 | Server, upstream LLM, availability or timeout failure | `{"success":false,"message":"Internal server error","error":{"code":"INTERNAL_SERVER_ERROR"}}` |

## 8. Other Better Auth endpoints

The installed Better Auth package also registers the following endpoints under `/api/auth`. These are separate from the catalog/business workflow. All POST bodies shown are JSON. Cookie column indicates whether an authenticated session is required (OAuth callback uses the flow's own state). Examples are abbreviated in this table where they reference the complete user or session object above.

| Name | Method and path | Cookie | Request example | Response example |
| --- | --- | --- | --- | --- |
| OAuth callback | GET / POST `/api/auth/callback/:id` | OAuth flow | Path ID `google`; GET query or POST body `{"code":"demo-code","state":"demo-state"}` | `302` redirect to configured callback; sets session cookie on successful sign-in |
| Update profile | POST `/api/auth/update-user` | Yes | `{"name":"Avery Lane","image":"https://example.com/avatar.png"}` | 200 `{"status":true}` |
| Change password | POST `/api/auth/change-password` | Yes | `{"currentPassword":"ExamplePassword123!","newPassword":"NewExamplePassword456!","revokeOtherSessions":false}` | 200 `{"token":null,"user":{...}}` (auth user above) |
| Verify password | POST `/api/auth/verify-password` | Yes | `{"password":"ExamplePassword123!"}` | 200 `{"status":true}` |
| List sessions | GET `/api/auth/list-sessions` | Yes | No body | 200 array of session objects shown above |
| Revoke session | POST `/api/auth/revoke-session` | Yes | `{"token":"demo-other-session-token"}` | 200 `{"status":true}` |
| Revoke all sessions | POST `/api/auth/revoke-sessions` | Yes | No body | 200 `{"status":true}` |
| Revoke other sessions | POST `/api/auth/revoke-other-sessions` | Yes | No body | 200 `{"status":true}` |
| Link Google account | POST `/api/auth/link-social` | Yes | `{"provider":"google","callbackURL":"http://localhost:5173/dashboard"}` | 200 `{"url":"https://accounts.google.com/o/oauth2/v2/auth?state=demo-state","redirect":true}` for a new link |
| List linked accounts | GET `/api/auth/list-accounts` | Yes | No body | 200 `[{"id":"account_demo_001","accountId":"google_demo_id","providerId":"google","userId":"user_demo_001","scopes":["openid","email","profile"],"createdAt":"2026-01-01T09:00:00.000Z","updatedAt":"2026-01-01T09:00:00.000Z"}]` |
| Unlink account | POST `/api/auth/unlink-account` | Yes | `{"accountId":"account_demo_001"}` | 200 `{"status":true}` (subject to account unlink restrictions) |
| Get OAuth access token | POST `/api/auth/get-access-token` | Yes | `{"accountId":"account_demo_001"}` | 200 `{"accessToken":"demo-access-token","accessTokenExpiresAt":"2026-01-01T09:00:00.000Z","scopes":["openid"],"idToken":"demo-id-token"}` |
| Refresh OAuth token | POST `/api/auth/refresh-token` | Yes | `{"accountId":"account_demo_001"}` | 200 `{"accessToken":"demo-access-token","refreshToken":"demo-refresh-token","accessTokenExpiresAt":"2026-01-01T09:00:00.000Z","scope":"openid","idToken":"demo-id-token","providerId":"google","accountId":"account_demo_001"}` (expiry/token fields can vary) |
| OAuth account information | GET `/api/auth/account-info` | Yes | Query `?accountId=account_demo_001` | 200 `{"user":{"id":"google_demo_id","name":"Avery Morgan","email":"avery@example.com","emailVerified":true},"data":{},"account":{"id":"account_demo_001","providerId":"google","accountId":"google_demo_id"}}` (provider-dependent fields) |
| Verify email | GET `/api/auth/verify-email` | No | Query `?token=demo-verification-token` | 200 `{"status":true,"user":null}` with a valid token; optional callback redirects |
| Reset password with token | POST `/api/auth/reset-password` | No | `{"token":"demo-reset-token","newPassword":"NewExamplePassword456!"}` | 200 `{"status":true}` with a valid token |
| Password reset callback | GET `/api/auth/reset-password/:token` | No | Path token `demo-reset-token`; query `?callbackURL=http%3A%2F%2Flocalhost%3A5173%2Freset-password` | 302 to callback with token or error |
| Auth health | GET `/api/auth/ok` | No | No body | 200 `{"ok":true}` |
| Auth error page | GET `/api/auth/error` | No | Query `?error=UNKNOWN` | HTML error page in development, redirect in production |

### Registered but disabled or unavailable with current configuration

These routes should not be used for frontend features until configured. The example responses are errors.

| Name | Method and path | Cookie | Request example | Response |
| --- | --- | --- | --- | --- |
| Request password reset | POST `/api/auth/request-password-reset` | No | `{"email":"avery@example.com","redirectTo":"http://localhost:5173/reset-password"}` | 400 `{"code":"RESET_PASSWORD_DISABLED","message":"Reset password isn't enabled"}` |
| Send verification email | POST `/api/auth/send-verification-email` | No | `{"email":"avery@example.com"}` | 400, verification email delivery disabled |
| Change email | POST `/api/auth/change-email` | Yes | `{"newEmail":"avery.new@example.com"}` | 400, email changes disabled |
| Delete user | POST `/api/auth/delete-user` | Yes | `{"password":"ExamplePassword123!"}` | 404, user deletion disabled |
| Delete user callback | GET `/api/auth/delete-user/callback` | Verification flow | Query `?token=demo-delete-token` | 404, user deletion disabled |
| Update session | POST `/api/auth/update-session` | Yes | `{}` | 400 `{"message":"No fields to update"}` (no custom writable session fields) |
| Refresh deferred session | POST `/api/auth/get-session` | Yes | No body | 405, deferred refresh is disabled |

Email verification and password reset token routes require valid tokens, which the current email delivery configuration does not issue to users. OAuth provider token endpoints are not required for the current frontend workflow. Do not log or store actual session or OAuth tokens in browser storage.

## 9. Money management

Use the **`/api/v1/transactions`** prefix for every path below. Include the session cookie and use JSON for request bodies. The server resolves the business. Replace each path parameter with the returned UUID.

| Action | Method and path | Request example | Successful response in `data` |
| --- | --- | --- | --- |
| Extract drafts | POST `/drafts` | `{"transcript":"Received 900 for sales and paid 500 for diesel today"}` | 201 array of two draft reviews |
| Pending drafts | GET `/drafts` | No body | 200 array of draft reviews |
| Voice edit | POST `/drafts/:draftId/update` | `{"transcript":"Change diesel to 550 rupees","version":0}` | 200 updated draft review |
| Manual draft edit | PATCH `/drafts/:draftId` | `{"amount":550,"version":0}` | 200 updated draft review |
| Approve | POST `/drafts/:draftId/approve` | `{"version":1}` | 200 confirmed transaction |
| Discard | POST `/drafts/:draftId/discard` | `{"version":0}` | 200 draft with `status: "DISCARDED"` |
| Confirmed entries | GET `/` | `?from=2026-12-01&to=2026-12-31&type=EXPENSE&category=Fuel` | 200 array of confirmed transactions |
| Correct entry | PATCH `/:transactionId` | `{"amount":560.25,"version":0}` | 200 corrected transaction |
| Cash flow | GET `/summary` | `?from=2026-12-01&to=2026-12-31` | 200 totals for confirmed records |

Send the latest `version` on both PATCH routes. It is optional on voice edits, approval and discard. Refresh after a 409. Only successful voice edits count toward the three-edit limit. Manual draft edits remain available while pending.

Both PATCH routes accept any subset of `name`, `type`, `amount`, `category`, `description` and `transactionDate`. Only `description` can be cleared with `null`. Send amounts as positive INR numbers with up to two decimal places. Responses use decimal strings.

Both confirmed lists and summaries support optional inclusive `from` and `to` dates (YYYY-MM-DD), `type` (INCOME or EXPENSE), and `category`. Supported categories are Sales, Services, Fuel, Labour, Raw Materials, Inventory, Rent, Utilities, Transport, Maintenance, Refunds and Other. Business time defaults to Asia/Kolkata. Change it via `PATCH /api/v1/business` with `{"timezone":"Asia/Kolkata"}`.

**Example draft review after a voice edit**

```json
{
  "success": true,
  "message": "Transaction draft updated",
  "data": {
    "draft": {
      "id": "77777777-7777-4777-8777-777777777777",
      "businessId": "11111111-1111-4111-8111-111111111111",
      "name": "Diesel",
      "type": "EXPENSE",
      "amount": "550.00",
      "category": "Fuel",
      "description": null,
      "transactionDate": "2026-12-30",
      "status": "PENDING",
      "revisionCount": 1,
      "version": 1,
      "transactionId": null,
      "createdAt": "2026-12-30T09:00:00.000Z",
      "updatedAt": "2026-12-30T09:01:00.000Z"
    },
    "missingFields": [],
    "canApprove": true,
    "canVoiceUpdate": true,
    "remainingRevisions": 2
  }
}
```

Confirmed records have their own ID, version starting at 0 and timestamps. They omit `status`, `revisionCount` and `transactionId`. An incomplete draft returns 422 on approval. Missing values are null and listed in `missingFields`.

**Example summary after approving both entries**

```json
{
  "success": true,
  "message": "Transaction summary retrieved",
  "data": {
    "totalIncome": "900.00",
    "totalExpenses": "550.00",
    "netCashFlow": "350.00"
  }
}
```

