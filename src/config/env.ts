import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(3012),
    DATABASE_URL: z.string().url(),
    JWT_PUBLIC_KEY: z.string().min(1),
  })
export type Env = z.infer<typeof envSchema>;