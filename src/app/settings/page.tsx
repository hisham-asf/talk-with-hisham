import type { Metadata } from 'next';
import { Suspense } from 'react';
import ProfileSettings from '@/components/profile/ProfileSettings';
import SettingsFallback from '@/components/profile/SettingsFallback';
import EnablePushButton from '@/components/firebase/EnablePushButton';

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Manage your profile settings on Talk with Hisham.',
};

export default function SettingsPage() {
  return (
    <div className="px-4 md:px-8 max-w-7xl mx-auto mesh-bg min-h-screen pb-12">
      <Suspense fallback={<SettingsFallback />}>
        <ProfileSettings />
      </Suspense>

      <section className="mt-10 max-w-2xl">
        <h2 className="text-lg font-semibold mb-2">Notifications</h2>
        <p className="text-sm text-muted-foreground mb-3">
          Get a push notification on this device when Hisham replies to
          your message — even when the site is closed.
        </p>
        <EnablePushButton />
      </section>
    </div>
  );
}
