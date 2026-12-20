import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env'

let supabaseInstance: SupabaseClient | null = null

/**
 * Returns a singleton Supabase client configured with public anon credentials.
 * Returns null if environment variables are not yet configured.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!env.isSupabaseConfigured) {
    return null
  }

  if (!supabaseInstance) {
    supabaseInstance = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }

  return supabaseInstance
}

export const supabase = getSupabaseClient()
