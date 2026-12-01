'use client';

/**
 * "Enable notifications" button — place this in Settings (or anywhere
 * a user gesture is natural). Browsers only allow the permission
 * prompt from a user gesture, so FCM is never auto-requested on load.
 */

import { useState } from 'react';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';
import { requestFcmToken } from '@/lib/firebase/messaging';

export default function EnablePushButton() {
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(
    () =>
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
  );

  async function handleClick() {
    setBusy(true);
    try {
      const token = await requestFcmToken();
      if (token) {
        setEnabled(true);
        toast.success('Push notifications enabled');
      } else {
        toast.error('Notifications could not be enabled. Check browser settings.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (enabled) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Bell className="h-4 w-4" /> Push notifications are on for this device.
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition hover:bg-accent disabled:opacity-50"
    >
      <Bell className="h-4 w-4" />
      {busy ? 'Enabling…' : 'Enable push notifications'}
    </button>
  );
}
