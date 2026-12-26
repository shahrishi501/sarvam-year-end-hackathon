// import { betterAuth } from "better-auth";
// import { prismaAdapter } from "better-auth/adapters/prisma";
// import { env } from "./env.config.js";
// import { prisma } from "./prisma.config.js";
// import { logger } from "../utils/logger.js";

// export const auth = betterAuth({
//   database: prismaAdapter(prisma, { provider: "postgresql" }),
//   secret: env.BETTER_AUTH_SECRET,
//   baseURL: env.BETTER_AUTH_URL,
//   trustedOrigins: env.CLIENT_URL,
//   emailAndPassword: { enabled: true },
//   advanced: { useSecureCookies: env.NODE_ENV === "production" || env.BETTER_AUTH_URL.startsWith("https://") },
//   logger: {
//     level: env.LOG_LEVEL,
//     // Auth library messages or arguments may contain sensitive values.
//     log: (level) => logger.log(level, "Better Auth diagnostic"),
//   },
// });


import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "./env.config.js";
import { prisma } from "./prisma.config.js";

export const auth = betterAuth({
  appName: "sarvam",

  baseURL: env.BETTER_AUTH_URL,
  basePath: "/api/auth",
  secret: env.BETTER_AUTH_SECRET,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  trustedOrigins: [env.CLIENT_URL],

  emailAndPassword: {
    enabled: true,
  },

  socialProviders: {
    google: {
      // it stricly enforce the user to select an account every time they log in, even if they are already logged in with Google
      // accessType: "offline" is for my google drive integration, so I can get a refresh token to access the user's google drive even when they are not logged in  
      accessType: "offline",
      prompt: "select_account",
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },

  account: {
    encryptOAuthTokens: true,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,

    cookieCache: {
      enabled: false,
      maxAge: 5 * 60,
    },
  },

  advanced: {
    useSecureCookies: env.NODE_ENV === "production",

    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    },
  },

  //   user: {
  //     additionalFields: {

  //     },
  //   },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
  },
});

export type AuthSession = typeof auth.$Infer.Session;