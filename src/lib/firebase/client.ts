'use client';

/**
 * Firebase (add-on) client — runs ALONGSIDE Supabase, which remains the
 * primary backend (auth, database, realtime, storage) for now.
 *
 * Firebase is used only for:
 *  - Analytics (usage insight)
 *  - Remote Config (feature flags / announcements without a redeploy)
 *  - Cloud Messaging / FCM (push notifications)
 *
 * Everything here is fully optional: if the NEXT_PUBLIC_FIREBASE_* env
 * vars are not set, every helper quietly returns null and the site
 * behaves exactly as before. Nothing in this file touches Supabase.
 */

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (typeof window === 'undefined') return null;
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

/** Initialise Firebase Analytics when supported (browser only). */
export async function initFirebaseAnalytics() {
  const app = getFirebaseApp();
  if (!app || !firebaseConfig.measurementId) return null;
  try {
    const { getAnalytics, isSupported } = await import('firebase/analytics');
    if (!(await isSupported())) return null;
    return getAnalytics(app);
  } catch {
    return null;
  }
}

/** Log a custom Analytics event, e.g. logFirebaseEvent('post_created'). */
export async function logFirebaseEvent(name: string, params?: Record<string, unknown>) {
  const analytics = await initFirebaseAnalytics();
  if (!analytics) return;
  try {
    const { logEvent } = await import('firebase/analytics');
    logEvent(analytics, name, params);
  } catch {
    /* analytics must never break the app */
  }
}
