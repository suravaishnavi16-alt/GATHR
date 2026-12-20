import { z } from 'zod'

const envSchema = z.object({
  VITE_SUPABASE_URL: z.string().url().optional().or(z.literal('')),
  VITE_SUPABASE_ANON_KEY: z.string().optional().or(z.literal('')),
  VITE_APP_NAME: z.string().default('GATHR'),
  VITE_APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
})

const parsed = envSchema.safeParse({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_APP_NAME: import.meta.env.VITE_APP_NAME,
  VITE_APP_ENV: import.meta.env.VITE_APP_ENV,
})

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
}

export const env = {
  supabaseUrl: parsed.success ? (parsed.data.VITE_SUPABASE_URL ?? '') : '',
  supabaseAnonKey: parsed.success ? (parsed.data.VITE_SUPABASE_ANON_KEY ?? '') : '',
  appName: parsed.success ? parsed.data.VITE_APP_NAME : 'GATHR',
  appEnv: parsed.success ? parsed.data.VITE_APP_ENV : 'development',
  isSupabaseConfigured: Boolean(
    parsed.success && parsed.data.VITE_SUPABASE_URL && parsed.data.VITE_SUPABASE_ANON_KEY,
  ),
} as const
