import "dotenv/config";

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env var: ${key}`);
  return value;
}

/** Returns the env var value or undefined if absent (non-breaking optional). */
function optional(key: string): string | undefined {
  return process.env[key] || undefined;
}

export const env = {
  port: process.env.PORT ?? "4000",
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, "").replace(/\/$/, ""))
        .filter(Boolean)
    : ["http://localhost:3000"],
  nodeEnv: process.env.NODE_ENV ?? "development",
  uploadsBaseUrl:
    process.env.UPLOADS_BASE_URL ?? "http://localhost:4000/uploads",
  cloudinary: {
    cloudName: required("CLOUDINARY_CLOUD_NAME"),
    apiKey: required("CLOUDINARY_API_KEY"),
    apiSecret: required("CLOUDINARY_API_SECRET"),
  },
  appUrl: (process.env.APP_URL || (process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",")[0].trim().replace(/^["']|["']$/g, "").replace(/\/$/, "") : "http://localhost:3000")).replace(/\/$/, ""),
  authUrl: (process.env.AUTH_URL || process.env.APP_URL || (process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",")[0].trim().replace(/^["']|["']$/g, "").replace(/\/$/, "") : "http://localhost:3000")).replace(/\/$/, ""),
  apiUrl: (process.env.API_URL || "http://localhost:4000").replace(/\/$/, ""),
  talentWebUrl: (process.env.TALENT_WEB_URL || process.env.APP_URL || (process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",")[0].trim().replace(/^["']|["']$/g, "").replace(/\/$/, "") : "http://localhost:3000")).replace(/\/$/, ""),
  skillsWebUrl: (process.env.SKILLS_WEB_URL || process.env.APP_URL || (process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",")[0].trim().replace(/^["']|["']$/g, "").replace(/\/$/, "") : "http://localhost:3000")).replace(/\/$/, ""),
  chapa: {
    secretKey: process.env.CHAPA_SECRET_KEY || "mock-secret-key",
    apiUrl: process.env.CHAPA_API_URL || "https://api.chapa.co/v1",
    // Note: Chapa uses the same secretKey for HMAC webhook signature verification.
  },

  google: {
    clientId: optional("GOOGLE_CLIENT_ID"),
    clientSecret: optional("GOOGLE_CLIENT_SECRET"),
    /**
     * The redirect URI registered in Google Cloud Console.
     * Defaults to localhost for development.
     * Override with GOOGLE_CALLBACK_URL in production.
     */
    callbackUrl:
      process.env.GOOGLE_CALLBACK_URL ??
      "http://localhost:4000/api/v1/auth/google/callback",
  },
  resend: {
    apiKey: optional("RESEND_API_KEY"),
    emailFrom: process.env.EMAIL_FROM ?? "Blih <onboarding@resend.dev>",
  },
  /** Redis connection URL. Optional — if absent, auth cache uses in-process LRU. */
  redisUrl: optional("REDIS_URL"),
  /** Shared parent domain used by the API to issue first-party session cookies. */
  cookieDomain: optional("COOKIE_DOMAIN"),
  /**
   * When set to "true" in development, newly registered users are automatically
   * marked as email-verified (skips email confirmation flow).
   * Never active in production regardless of this flag.
   */
  skipEmailVerification: process.env.SKIP_EMAIL_VERIFICATION === "true",
};
