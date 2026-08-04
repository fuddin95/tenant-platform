import { z } from 'zod';

const GOOGLE_KEYS = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI'] as const;

const BaseSchema = z.object({
  PORT: z.string().default('3001'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  AWS_REGION: z.string().default('ca-central-1'),
  AWS_S3_BUCKET: z.string().min(1),
  AWS_KMS_KEY_ID: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  // Google sign-in is opt-out: a deployment that has not registered its
  // redirect URI with Google runs credentials-only auth instead of
  // crash-looping on config it cannot satisfy yet.
  OAUTH_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  GOOGLE_REDIRECT_URI: z.string().url().optional(),
});

// The Google credentials are required only while the provider is switched on,
// so OAUTH_ENABLED=false must not be satisfiable by half-configured secrets.
const EnvSchema = BaseSchema.superRefine((env, ctx) => {
  if (!env.OAUTH_ENABLED) return;

  for (const key of GOOGLE_KEYS) {
    if (!env[key]) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [key],
        message: 'Required when OAUTH_ENABLED is true',
      });
    }
  }
});

export type Env = z.infer<typeof EnvSchema>;

export const env = EnvSchema.parse(process.env);
