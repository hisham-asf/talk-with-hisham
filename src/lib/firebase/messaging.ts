'use client';

/**
 * Firebase Cloud Messaging (FCM) helpers.
 *
 * Push notifications are an ADD-ON: Supabase Realtime still powers the
 * in-app notifications. FCM adds delivery when the tab/site is closed.
 *
 * Token storage: the token is POSTed to /api/push/register (to be wired
 * to a `push_tokens` table in Supabase — see docs/firebase-addons.md).
 * Until that endpoint exists the token is kept in localStorage so the
 * flow can be tested from the Firebase Console.
 */

import { getFirebaseApp } from './client';

const TOKEN_STORAGE_KEY = 'twh_fcm_token';

export async function getMessagingIfSupported() {
  const app = getFirebaseApp();
  if (!app) return null;
  try {
    const { getMessaging, isSupported } = await import('firebase/messaging');
    if (!(await isSupported())) return null;
    return getMessaging(app);
  } catch {
    return null;
  }
}

/**
 * Ask for notification permission (call ONLY from a user gesture,
 * e.g. the EnablePushButton) and return the FCM token, if granted.
 */
export async function requestFcmToken(): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window)) return null;
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
  if (!vapidKey) return null;

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return null;

  const messaging = await getMessagingIfSupported();
  if (!messaging) return null;

  try {
    const { getToken } = await import('firebase/messaging');
    // Use the dedicated FCM service worker so it never clashes with the
    // PWA worker (/sw.js, scope '/'). FCM registers its worker under
    // the /firebase-cloud-messaging-push-scope scope.
    const registration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js'
    );
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) return null;

    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {
      /* private mode etc. */
    }

    // Register the token server-side (stored in Supabase, keyed to the
    // signed-in user). Best-effort: if the user is not signed in, the
    // token stays in localStorage and registration is skipped.
    try {
      const { getSupabaseClient } = await import('@/lib/supabase/client');
      const {
        data: { session },
      } = await getSupabaseClient().auth.getSession();
      if (session?.access_token) {
        await fetch('/api/push/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ token }),
        });
      }
    } catch {
      /* registration is best-effort */
    }

    return token;
  } catch {
    return null;
  }
}

/** Subscribe to foreground push messages. Returns an unsubscribe fn. */
export async function onForegroundPush(
  handler: (payload: { title?: string; body?: string; data?: Record<string, string> }) => void
): Promise<() => void> {
  const messaging = await getMessagingIfSupported();
  if (!messaging) return () => {};
  const { onMessage } = await import('firebase/messaging');
  return onMessage(messaging, (payload) => {
    handler({
      title: payload.notification?.title,
      body: payload.notification?.body,
      data: payload.data as Record<string, string> | undefined,
    });
  });
}
