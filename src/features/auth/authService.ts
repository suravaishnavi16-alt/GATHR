import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export interface SignUpResult {
  user: User | null
  session: Session | null
  requiresEmailConfirmation: boolean
}

export async function signUpWithEmail(email: string, password: string): Promise<SignUpResult> {
  const client = requireSupabase()

  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/onboarding`,
    },
  })

  if (error) {
    throw new Error(error.message)
  }

  return {
    user: data.user,
    session: data.session,
    requiresEmailConfirmation: Boolean(data.user && !data.session),
  }
}

export async function signInWithEmail(email: string, password: string): Promise<Session> {
  const client = requireSupabase()

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(error.message)
  }

  if (!data.session) {
    throw new Error('Authentication succeeded, but no active session was returned.')
  }

  return data.session
}

export async function signOutUser(): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.auth.signOut()
  if (error) {
    throw new Error(error.message)
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })

  if (error) {
    throw new Error(error.message)
  }
}

export async function updateUserPassword(newPassword: string): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.auth.updateUser({
    password: newPassword,
  })

  if (error) {
    throw new Error(error.message)
  }
}
