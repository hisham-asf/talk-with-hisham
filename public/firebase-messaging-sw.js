/* Firebase Cloud Messaging service worker (background push).
 *
 * IMPORTANT: fill in the firebaseConfig values below from
 * Firebase Console → Project settings → Your apps → Web app.
 * These are the same public values as the NEXT_PUBLIC_FIREBASE_* env
 * vars — they are not secrets. Until they are filled in, background
 * push simply stays inactive; the PWA worker (/sw.js) is separate
 * and completely unaffected.
 *
 * This worker is registered with its own scope
 * (/firebase-cloud-messaging-push-scope) by src/lib/firebase/messaging.ts,
 * so it never conflicts with the PWA service worker.
 */
/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: 'REPLACE_WITH_NEXT_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'REPLACE_WITH_NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  projectId: 'REPLACE_WITH_NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  storageBucket: 'REPLACE_WITH_NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'REPLACE_WITH_NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'REPLACE_WITH_NEXT_PUBLIC_FIREBASE_APP_ID',
};

if (!firebaseConfig.apiKey.startsWith('REPLACE_')) {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || 'Talk with Hisham';
    const options = {
      body: payload.notification?.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: payload.data || {},
    };
    self.registration.showNotification(title, options);
  });

  self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = (event.notification.data && event.notification.data.url) || '/inbox';
    event.waitUntil(clients.openWindow(url));
  });
}
