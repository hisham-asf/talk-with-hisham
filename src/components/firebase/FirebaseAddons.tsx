'use client';

/**
 * Mounts the Firebase add-ons that are safe to start automatically:
 * Analytics + Remote Config, plus a foreground-push listener that
 * surfaces incoming FCM messages as in-app toasts (only active after
 * the user has already granted notification permission elsewhere).
 *
 * Renders nothing. Safe when Firebase is not configured — it no-ops.
 * Supabase behaviour is completely unaffected.
 */

import { useEffect } from 'react';
import { toast } from 'sonner';
import { initFirebaseAnalytics } from '@/lib/firebase/client';
import { initRemoteConfig } from '@/lib/firebase/remote-config';
import { onForegroundPush } from '@/lib/firebase/messaging';

export default function FirebaseAddons() {
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    (async () => {
      await initFirebaseAnalytics();
      await initRemoteConfig();

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        unsubscribe = await onForegroundPush(({ title, body }) => {
          toast(title || 'New notification', {
            description: body,
          });
        });
      }
    })();

    return () => {
      unsubscribe?.();
    };
  }, []);

  return null;
}
