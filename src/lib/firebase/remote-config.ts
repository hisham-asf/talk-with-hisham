'use client';

/**
 * Firebase Remote Config — change site behaviour without a redeploy.
 * Managed from the Firebase Console (project: talk-with-hisham).
 *
 * Example parameters (see remoteconfig.template.json):
 *  - announcement_enabled / announcement_text  → site-wide banner
 *  - feed_enabled, chat_enabled               → feature kill-switches
 *  - daily_wisdom_enabled                     → toggle the wisdom widget
 */

import { getFirebaseApp } from './client';

export const REMOTE_CONFIG_DEFAULTS = {
  announcement_enabled: false,
  announcement_text: '',
  feed_enabled: true,
  chat_enabled: true,
  daily_wisdom_enabled: true,
} as const;

export type RemoteConfigKey = keyof typeof REMOTE_CONFIG_DEFAULTS;

let activated = false;

export async function initRemoteConfig() {
  const app = getFirebaseApp();
  if (!app || activated) return null;
  try {
    const { getRemoteConfig, fetchAndActivate } = await import('firebase/remote-config');
    const rc = getRemoteConfig(app);
    // 1 hour in production; near-instant while developing.
    rc.settings.minimumFetchIntervalMillis =
      process.env.NODE_ENV === 'development' ? 10_000 : 3_600_000;
    rc.defaultConfig = { ...REMOTE_CONFIG_DEFAULTS };
    await fetchAndActivate(rc);
    activated = true;
    return rc;
  } catch {
    return null;
  }
}

export async function getRemoteFlag(key: RemoteConfigKey): Promise<boolean> {
  const rc = await initRemoteConfig();
  if (!rc) return Boolean(REMOTE_CONFIG_DEFAULTS[key]);
  const { getBoolean } = await import('firebase/remote-config');
  return getBoolean(rc, key);
}

export async function getRemoteText(key: 'announcement_text'): Promise<string> {
  const rc = await initRemoteConfig();
  if (!rc) return String(REMOTE_CONFIG_DEFAULTS[key]);
  const { getString } = await import('firebase/remote-config');
  return getString(rc, key);
}
