import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Supabase client for Server Components, Route Handlers and
 * Server Actions.
 *
 * Until now the app only had a browser client (./client.ts), so API
 * routes could not securely read or write Supabase data as the
 * signed-in user, and the server could not verify a session at all.
 * This client reads the session from cookies (the browser client
 * from @supabase/ssr stores it there), so RLS still applies exactly
 * as it does in the browser — it is NOT an admin client.
 *
 * Usage:
 *   const supabase = await createClient();
 *   const { data: { user } } = await supabase.auth.getUser();
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component, where cookies are
            // read-only. Safe to ignore: the middleware
            // (./middleware.ts → src/middleware.ts) refreshes the
            // session on every request instead.
          }
        },
      },
    }
  );
}
