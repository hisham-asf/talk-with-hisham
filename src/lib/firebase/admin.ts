import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

/**
 * Firebase Admin (server only) — used to SEND FCM pushes.
 *
 * Configuration (Vercel server env, never in the repo):
 *   FIREBASE_ADMIN_PROJECT_ID
 *   FIREBASE_ADMIN_CLIENT_EMAIL
 *   FIREBASE_ADMIN_PRIVATE_KEY   (with \n escapes, as exported by GCP)
 *
 * Returns null when not configured, so routes can answer 501 and
 * the rest of the site keeps working — Firebase stays an add-on.
 */
export function getFirebaseAdminApp(): App | null {
  if (typeof window !== 'undefined') return null;

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) return null;

  if (getApps().length) return getApps()[0];
  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

export function getAdminMessaging() {
  const app = getFirebaseAdminApp();
  if (!app) return null;
  return getMessaging(app);
}
