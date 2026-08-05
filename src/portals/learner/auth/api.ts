import { getSupabaseBrowserClient } from '#/integrations/supabase/client'

export async function signOutLearner() {
  const { error } = await getSupabaseBrowserClient().auth.signOut()
  if (error) throw error
}
