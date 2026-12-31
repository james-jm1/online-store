import { requireSupabase } from './supabase'

export async function signUpWithEmail(email: string, password: string) {
  return requireSupabase().auth.signUp({ email, password })
}

export async function signInWithEmail(email: string, password: string) {
  return requireSupabase().auth.signInWithPassword({ email, password })
}

export async function signInWithGoogle() {
  return requireSupabase().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  })
}

export async function signOut() {
  return requireSupabase().auth.signOut()
}
