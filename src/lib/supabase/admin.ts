import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase ADMIN client — service-role key, bypasses RLS.
 *
 * SERVER ONLY. Never import this from a Client Component, and never
 * expose SUPABASE_SERVICE_ROLE_KEY with a NEXT_PUBLIC_ prefix.
 *
 * Use sparingly, only where a route must act across users, e.g.:
 *  - the FCM send route reading a recipient's rows in `push_tokens`
 *  - admin moderation endpoints (after verifying the caller is an
 *    admin with the regular server client first)
 *
 * Throws when the key is not configured, so a route that needs it
 * fails loudly in development instead of silently falling back to
 * the anon key.
 */
export function createAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error('createAdminClient must only be called on the server');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error(
      'Supabase admin client requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (server env only)'
    );
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
