import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * POST /api/push/register — store a device's FCM token in Supabase.
 *
 * Firebase is only the delivery channel here; the token registry
 * lives in Supabase (table `push_tokens`, see push_tokens_setup.sql),
 * because Supabase remains the primary backend.
 *
 * Auth: the caller sends their Supabase access token as a Bearer
 * header (see src/lib/firebase/messaging.ts). The insert runs with
 * that user's JWT, so RLS guarantees a user can only register
 * tokens for themselves.
 */
export async function POST(request: Request) {
  try {
    const { token } = await request.json();
    if (!token || typeof token !== 'string' || token.length < 20) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 400 });
    }

    const authHeader = request.headers.get('authorization') || '';
    const accessToken = authHeader.replace(/^Bearer\s+/i, '');
    if (!accessToken) {
      return NextResponse.json({ error: 'Missing auth token' }, { status: 401 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
    }

    const supabase = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(accessToken);
    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const userAgent = request.headers.get('user-agent')?.slice(0, 255) ?? null;

    const { error } = await supabase.from('push_tokens').upsert(
      {
        user_id: user.id,
        token,
        user_agent: userAgent,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'token' }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
