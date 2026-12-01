import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminMessaging } from '@/lib/firebase/admin';

/**
 * POST /api/push/send — send an FCM push to one user's devices.
 *
 * Body: { userId: string, title: string, body: string, url?: string }
 *
 * Security:
 *  - Caller must be signed in (verified server-side via Supabase).
 *  - Caller must be the admin: their email must match ADMIN_EMAIL
 *    (server env). If ADMIN_EMAIL is not set, the route refuses —
 *    there is no implicit admin.
 *  - Recipient tokens are read from `push_tokens` with the
 *    service-role client; dead tokens are deleted automatically.
 *
 * Answers 501 until Firebase Admin env is configured, so merging
 * this route changes nothing in production by itself.
 */
export async function POST(request: Request) {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!adminEmail) {
      return NextResponse.json(
        { error: 'ADMIN_EMAIL is not configured on the server' },
        { status: 500 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
    }
    if (user.email !== adminEmail) {
      return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    }

    const messaging = getAdminMessaging();
    if (!messaging) {
      return NextResponse.json(
        { error: 'Firebase Admin is not configured yet' },
        { status: 501 }
      );
    }

    const { userId, title, body, url } = await request.json();
    if (!userId || !title || !body) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, title, body' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: rows, error: tokenError } = await admin
      .from('push_tokens')
      .select('token')
      .eq('user_id', userId);
    if (tokenError) {
      return NextResponse.json({ error: tokenError.message }, { status: 500 });
    }

    const tokens = (rows ?? []).map((r) => r.token as string);
    if (tokens.length === 0) {
      return NextResponse.json({ success: true, sent: 0, reason: 'no devices registered' });
    }

    const result = await messaging.sendEachForMulticast({
      tokens,
      notification: { title: String(title).slice(0, 100), body: String(body).slice(0, 300) },
      data: { url: typeof url === 'string' ? url : '/inbox' },
      webpush: { fcmOptions: { link: typeof url === 'string' ? url : '/inbox' } },
    });

    // Clean up tokens that FCM says are no longer valid.
    const dead: string[] = [];
    result.responses.forEach((res, i) => {
      const code = res.error?.code || '';
      if (
        !res.success &&
        (code.includes('registration-token-not-registered') ||
          code.includes('invalid-registration-token'))
      ) {
        dead.push(tokens[i]);
      }
    });
    if (dead.length) {
      await admin.from('push_tokens').delete().in('token', dead);
    }

    return NextResponse.json({
      success: true,
      sent: result.successCount,
      failed: result.failureCount,
      cleanedUp: dead.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
