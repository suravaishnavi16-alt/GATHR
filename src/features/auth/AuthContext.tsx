import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { env } from '../../lib/env'
import { supabase } from '../../lib/supabase'
import type { UserProfile } from '../profile/profileSchema'
import { fetchUserProfile } from '../profile/profileService'
import { signOutUser } from './authService'

export interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  isOnboarded: boolean
  isSupabaseReady: boolean
  refreshProfile: () => Promise<UserProfile | null>
  setProfileState: (profile: UserProfile | null) => void
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(env.isSupabaseConfigured)

  const loadProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      const userProfile = await fetchUserProfile(userId)
      setProfile(userProfile)
      return userProfile
    } catch (error) {
      console.error('Failed to load user profile:', error)
      setProfile(null)
      return null
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) {
      return
    }

    let isMounted = true

    const initAuth = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await client.auth.getSession()

        if (!isMounted) return
        setSession(initialSession)

        if (initialSession?.user) {
          await loadProfile(initialSession.user.id)
        } else {
          setProfile(null)
        }
      } catch (error) {
        console.error('Error initializing auth session:', error)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void initAuth()

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)

      if (nextSession?.user) {
        void loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return null
    return loadProfile(session.user.id)
  }, [loadProfile, session])

  const logout = useCallback(async () => {
    await signOutUser()
    setSession(null)
    setProfile(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      profile,
      isLoading,
      isAuthenticated: Boolean(session?.user),
      isOnboarded: Boolean(profile?.onboarding_completed),
      isSupabaseReady: env.isSupabaseConfigured,
      refreshProfile,
      setProfileState: setProfile,
      logout,
    }),
    [session, profile, isLoading, refreshProfile, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
