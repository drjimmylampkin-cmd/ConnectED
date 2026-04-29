'use client';

import { useSession } from '@/components/auth/SessionProvider';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { Loader2 } from 'lucide-react';

export default function ProfilePage() {
  const { user, isLoading } = useSession();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6">
        <p style={{ color: 'var(--sem-danger-text)' }}>Please sign in to view your profile.</p>
      </div>
    );
  }

  async function handleSave(updates: Record<string, string>) {
    const res = await fetch(`/api/users/${user!.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to save profile');
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold" style={{ color: 'var(--t-text)' }}>My Profile</h1>
      <ProfileCard
        user={{
          id: user.userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          locale: 'en',
          timezone: 'America/Chicago',
        }}
        role={user.roles[0]}
        schoolName="Abraham Lincoln High School"
        editable
        onSave={handleSave}
      />
    </div>
  );
}
