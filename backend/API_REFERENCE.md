# API Reference

## Authentication

### POST /api/auth/sign-up/email

Request (JSON, credentials: include):

```json
{
  "name": "Avery Morgan",
  "email": "avery@example.com",
  "password": "ExamplePassword123!"
}
```

Response — 200 OK:

```json
{
  "token": "example-session-token",
  "user": {
    "id": "user_example_001",
    "name": "Avery Morgan",
    "email": "avery@example.com",
    "emailVerified": false,
    "image": null,
    "createdAt": "2026-12-26T09:00:00.000Z",
    "updatedAt": "2026-12-26T09:00:00.000Z"
  }
}
```

### POST /api/auth/sign-in/email

Request (JSON, credentials: include):

```json
{
  "email": "avery@example.com",
  "password": "ExamplePassword123!"
}
```

Response — 200 OK:

```json
{
  "redirect": false,
  "token": "example-session-token",
  "user": {
    "id": "user_example_001",
    "name": "Avery Morgan",
    "email": "avery@example.com",
    "emailVerified": false,
    "image": null,
    "createdAt": "2026-12-26T09:00:00.000Z",
    "updatedAt": "2026-12-26T09:00:00.000Z"
  }
}
```

### POST /api/auth/sign-in/social

Request (JSON, credentials: include; replace callbackURL with an allowed frontend URL):

```json
{
  "provider": "google",
  "callbackURL": "http://localhost:5173/dashboard"
}
```

Response — 200 OK:

```json
{
  "url": "https://accounts.google.com/o/oauth2/v2/auth?state=example-state",
  "redirect": true
}
```

### GET /api/auth/get-session

Request: no body; credentials: include.

Response — 200 OK:

```json
{
  "session": {
    "id": "session_example_001",
    "userId": "user_example_001",
    "token": "example-session-token",
    "expiresAt": "2027-01-02T09:00:00.000Z",
    "createdAt": "2026-12-26T09:00:00.000Z",
    "updatedAt": "2026-12-26T09:00:00.000Z",
    "ipAddress": "192.0.2.10",
    "userAgent": "Example Browser"
  },
  "user": {
    "id": "user_example_001",
    "name": "Avery Morgan",
    "email": "avery@example.com",
    "emailVerified": false,
    "image": null,
    "createdAt": "2026-12-26T09:00:00.000Z",
    "updatedAt": "2026-12-26T09:00:00.000Z"
  }
}
```

Response — 200 OK (no session):

```json
null
```

### POST /api/auth/sign-out

Request (JSON, credentials: include):

```json
{}
```

Response — 200 OK:

```json
{
  "success": true
}
```

## User

### GET /api/v1/users/me

Request: no body; credentials: include.

Response — 200 OK (before onboarding):

```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "user": {
      "id": "user_example_001",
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

Response — 200 OK (after onboarding):

```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "user": {
      "id": "user_example_001",
      "name": "Avery Morgan",
      "email": "avery@example.com",
      "image": null
    },
    "isOnboarded": true,
    "business": {
      "id": "11111111-1111-4111-8111-111111111111",
      "name": "Harbor Market",
      "categories": ["Grocery", "Dairy", "Snacks"]
    },
    "productCount": 0
  }
}
```

Response — 401 Unauthorized:

```json
{
  "success": false,
  "message": "Unauthorized"
}
```

## Onboarding

### POST /api/v1/onboard

Request (JSON, credentials: include):

```json
{
  "name": "Harbor Market",
  "businessType": "RETAIL",
  "description": "Grocery and household supplies",
  "city": "Jaipur",
  "state": "Rajasthan",
  "pincode": "302001",
  "categories": ["Grocery", "Dairy", "Snacks"],
  "estimatedSkus": "101-500",
  "spokenLanguage": "hi-IN",
  "catalogLanguage": "en-IN"
}
```

Required: name, businessType, city, state, categories. Optional: description, pincode, estimatedSkus, spokenLanguage (default hi-IN), catalogLanguage (default en-IN).

businessType: RETAIL | WHOLESALE | SERVICE | MANUFACTURING | OTHER.

Response — 201 Created:

```json
{
  "success": true,
  "message": "Business created successfully",
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "ownerId": "user_example_001",
    "name": "Harbor Market",
    "businessType": "RETAIL",
    "description": "Grocery and household supplies",
    "city": "Jaipur",
    "state": "Rajasthan",
    "pincode": "302001",
    "categories": ["Grocery", "Dairy", "Snacks"],
    "estimatedSkus": "101-500",
    "spokenLanguage": "hi-IN",
    "catalogLanguage": "en-IN",
    "createdAt": "2026-12-26T09:05:00.000Z",
    "updatedAt": "2026-12-26T09:05:00.000Z"
  }
}
```

Response — 409 Conflict:

```json
{
  "success": false,
  "message": "Business already exists for this user",
  "error": {
    "code": "CONFLICT"
  }
}
```

## Business

### GET /api/v1/businesses/:businessId

Request: no body; credentials: include.

```http
GET /api/v1/businesses/11111111-1111-4111-8111-111111111111
```

Response — 200 OK:

```json
{
  "success": true,
  "message": "Business retrieved successfully",
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "ownerId": "user_example_001",
    "name": "Harbor Market",
    "businessType": "RETAIL",
    "description": "Grocery and household supplies",
    "city": "Jaipur",
    "state": "Rajasthan",
    "pincode": "302001",
    "categories": ["Grocery", "Dairy", "Snacks"],
    "estimatedSkus": "101-500",
    "spokenLanguage": "hi-IN",
    "catalogLanguage": "en-IN",
    "createdAt": "2026-12-26T09:05:00.000Z",
    "updatedAt": "2026-12-26T09:05:00.000Z"
  }
}
```

Response — 404 Not Found (nonexistent or not owned):

```json
{
  "success": false,
  "message": "Business not found",
  "error": {
    "code": "NOT_FOUND"
  }
}
```

### PATCH /api/v1/businesses/:businessId

Request (JSON, credentials: include):

```http
PATCH /api/v1/businesses/11111111-1111-4111-8111-111111111111
```

```json
{
  "name": "Harbor Supermarket",
  "categories": ["Grocery", "Dairy", "Snacks", "Beverages"]
}
```

Optional fields (send at least one): name, businessType, description, city, state, pincode, categories, estimatedSkus, spokenLanguage, catalogLanguage. Nullable fields: description, pincode, estimatedSkus. Protected fields: id, ownerId, createdAt, updatedAt.

Response — 200 OK:

```json
{
  "success": true,
  "message": "Business updated successfully",
  "data": {
    "id": "11111111-1111-4111-8111-111111111111",
    "ownerId": "user_example_001",
    "name": "Harbor Supermarket",
    "businessType": "RETAIL",
    "description": "Grocery and household supplies",
    "city": "Jaipur",
    "state": "Rajasthan",
    "pincode": "302001",
    "categories": ["Grocery", "Dairy", "Snacks", "Beverages"],
    "estimatedSkus": "101-500",
    "spokenLanguage": "hi-IN",
    "catalogLanguage": "en-IN",
    "createdAt": "2026-12-26T09:05:00.000Z",
    "updatedAt": "2026-12-26T09:10:00.000Z"
  }
}
```

Response — 404 Not Found (nonexistent or not owned):

```json
{
  "success": false,
  "message": "Business not found",
  "error": {
    "code": "NOT_FOUND"
  }
}
```

## Catalog

### POST /api/v1/catalog/drafts

Request (JSON, credentials: include):

```json
{
  "transcript": "Add 20 packets of whole milk at 45 rupees per packet"
}
```

Response — 201 Created (example AI extraction):

```json
{
  "success": true,
  "message": "Product draft created successfully",
  "data": {
    "id": "22222222-2222-4222-8222-222222222222",
    "businessId": "11111111-1111-4111-8111-111111111111",
    "userId": "user_example_001",
    "name": "Whole Milk",
    "description": null,
    "imageUrl": null,
    "price": "45",
    "stock": 20,
    "status": "PENDING",
    "revisionCount": 0,
    "version": 0,
    "productId": null,
    "expiresAt": null,
    "createdAt": "2026-12-26T09:15:00.000Z",
    "updatedAt": "2026-12-26T09:15:00.000Z"
  }
}
```

Response — 403 Forbidden (onboarding incomplete):

```json
{
  "success": false,
  "message": "Complete business onboarding first",
  "error": {
    "code": "FORBIDDEN"
  }
}
```

## Health

### GET /api/v1/health

Request: no body.

Response — 200 OK:

```json
{
  "success": true,
  "message": "Server is healthy",
  "data": {
    "status": "healthy",
    "uptime": 120,
    "timestamp": "2026-12-26T09:15:00.000Z"
  }
}
```

## Common application-route error responses

Response — 400 Bad Request (example: empty transcript):

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "path": "body.transcript",
        "code": "too_small",
        "message": "Too small: expected string to have >=1 characters"
      }
    ]
  }
}
```

Response — 401 Unauthorized:

```json
{
  "success": false,
  "message": "Unauthorized"
}
```

Response — 500 Internal Server Error:

```json
{
  "success": false,
  "message": "Internal server error",
  "error": {
    "code": "INTERNAL_SERVER_ERROR"
  }
}
```

