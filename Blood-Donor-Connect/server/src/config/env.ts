import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const DEV_FALLBACK_JWT_SECRET = 'dev-blood-donor-connect-local-secret-key-2026';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),
    JWT_SECRET: z
      .string()
      .min(16, 'JWT_SECRET must be at least 16 characters long')
      .default(DEV_FALLBACK_JWT_SECRET),
    DB_MODE: z.enum(['auto', 'postgres', 'memory']).default('auto'),
    DATABASE_URL: z
      .string()
      .default('postgresql://postgres:postgres@localhost:5432/blood_donor_connect'),
    DONOR_ELIGIBILITY_DAYS: z.coerce.number().int().min(56).max(180).default(90),
    SMTP_HOST: z.string().optional().default(''),
    SMTP_PORT: z.coerce.number().int().positive().optional().default(587),
    SMTP_USER: z.string().optional().default(''),
    SMTP_PASS: z.string().optional().default(''),
    SMS_PROVIDER_KEY: z.string().optional().default(''),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV === 'production' && val.JWT_SECRET === DEV_FALLBACK_JWT_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'Production mode requires an explicit JWT_SECRET environment variable',
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export function isOtpDeliveryConfigured(): boolean {
  return Boolean(
    (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) || env.SMS_PROVIDER_KEY
  );
}
