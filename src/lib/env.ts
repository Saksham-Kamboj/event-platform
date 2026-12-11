import { z } from "zod";

const optionalString = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.string().trim().min(1).optional(),
);

const optionalUrl = optionalString.pipe(z.url().optional());
const optionalSecret = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.string().min(32).optional(),
);

const emailSender = optionalString.refine(
  (value) =>
    value === undefined ||
    z.email().safeParse(value).success ||
    /^[^<>]+\s<[^<>\s@]+@[^<>\s@]+>$/u.test(value),
  "Enter a valid email sender address",
);

const optionalSmtpPort = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : Number(value)),
  z.number().int().min(1).max(65_535).optional(),
);
const optionalBoolean = z.preprocess((value) => {
  if (value === "" || value === undefined) return undefined;
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
}, z.boolean().optional());
const cacheTtlSeconds = z.preprocess(
  (value) => (value === "" || value === undefined ? 1_800 : Number(value)),
  z.number().int().min(1).max(86_400).default(1_800),
);

export const serverEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    MONGODB_URI: z
      .string()
      .trim()
      .min(1)
      .refine((value) => /^mongodb(?:\+srv)?:\/\//u.test(value), {
        message: "Must be a MongoDB connection URI",
      }),
    AUTH_SECRET: optionalSecret,
    AUTH_URL: optionalUrl,
    CACHE_TTL_SECONDS: cacheTtlSeconds,
    CLOUDINARY_CLOUD_NAME: optionalString,
    CLOUDINARY_API_KEY: optionalString,
    CLOUDINARY_API_SECRET: optionalString,
    SMTP_HOST: optionalString,
    SMTP_PORT: optionalSmtpPort,
    SMTP_SECURE: optionalBoolean,
    SMTP_USER: optionalString,
    SMTP_PASSWORD: optionalString,
    EMAIL_FROM: emailSender,
    ADMIN_NAME: optionalString,
    ADMIN_EMAIL: z.preprocess(
      (value) => (value === "" || value === undefined ? undefined : value),
      z.email().optional(),
    ),
    ADMIN_PHONE: optionalString,
    ADMIN_PASSWORD: z.preprocess(
      (value) => (value === "" || value === undefined ? undefined : value),
      z.string().min(8).max(72).optional(),
    ),
    DEMO_ORG_NAME: optionalString,
    DEMO_ORG_EMAIL: z.preprocess(
      (value) => (value === "" || value === undefined ? undefined : value),
      z.email().optional(),
    ),
    DEMO_ORG_PHONE: optionalString,
    DEMO_ORG_PASSWORD: z.preprocess(
      (value) => (value === "" || value === undefined ? undefined : value),
      z.string().min(8).max(72).optional(),
    ),
  })
  .superRefine((environment, context) => {
    if (environment.SMTP_HOST && !environment.EMAIL_FROM) {
      context.addIssue({
        code: "custom",
        path: ["EMAIL_FROM"],
        message: "Required when SMTP_HOST is configured",
      });
    }
    if (Boolean(environment.SMTP_USER) !== Boolean(environment.SMTP_PASSWORD)) {
      context.addIssue({
        code: "custom",
        path: ["SMTP_PASSWORD"],
        message: "Configure both SMTP_USER and SMTP_PASSWORD, or neither",
      });
    }
  });

export const cloudinaryEnvSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
});

export const adminSeedEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(100),
  ADMIN_EMAIL: z.email().transform((email) => email.toLowerCase()),
  ADMIN_PHONE: z.string().trim().min(7).max(20),
  ADMIN_PASSWORD: z.string().min(8).max(72),
});

export const demoOrganizationEnvSchema = z.object({
  DEMO_ORG_NAME: z.string().trim().min(2).max(100),
  DEMO_ORG_EMAIL: z.email().transform((email) => email.toLowerCase()),
  DEMO_ORG_PHONE: z.string().trim().min(7).max(20),
  DEMO_ORG_PASSWORD: z.string().min(8).max(72),
});

/** Returns the demo login accounts value or record to its caller. */
export function getDemoLoginAccounts() {
  const environment = getServerEnv();

  const accounts: { label: string; email: string; password: string }[] = [];
  if (environment.ADMIN_EMAIL && environment.ADMIN_PASSWORD) {
    accounts.push({
      label: "Platform admin",
      email: environment.ADMIN_EMAIL,
      password: environment.ADMIN_PASSWORD,
    });
  }
  if (environment.DEMO_ORG_EMAIL && environment.DEMO_ORG_PASSWORD) {
    accounts.push({
      label: "Organization",
      email: environment.DEMO_ORG_EMAIL,
      password: environment.DEMO_ORG_PASSWORD,
    });
  }
  return accounts;
}

/** Returns the env-configured cacheLife profile (defaults to 5 minutes). */
export function getCacheLifeConfig() {
  const { CACHE_TTL_SECONDS: ttl } = getServerEnv();
  return {
    stale: ttl,
    revalidate: ttl,
    expire: Math.max(ttl * 2, ttl + 60),
  };
}

/** Returns the server env value or record to its caller. */
export function getServerEnv() {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }
  return parsed.data;
}
