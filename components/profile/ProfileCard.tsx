'use client';

import { useState } from 'react';
import { Pencil, Check, X, Mail, Phone, MapPin } from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import type { ActiveSession } from '@/types/auth';

interface ProfileCardProps {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string | null;
    avatarUrl?: string | null;
    locale: string;
    timezone: string;
  };
  role?: string;
  schoolName?: string;
  editable?: boolean;
  onSave?: (updates: Record<string, string>) => Promise<void>;
}

export function ProfileCard({
  user, role, schoolName, editable = false, onSave,
}: ProfileCardProps) {
  const [editing, setEditing]     = useState(false);
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName]   = useState(user.lastName);
  const [phone, setPhone]         = useState(user.phone ?? '');
  const [saving, setSaving]       = useState(false);

  async function handleSave() {
    if (!onSave) return;
    setSaving(true);
    try {
      await onSave({ firstName, lastName, phone: phone || '' });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setPhone(user.phone ?? '');
    setEditing(false);
  }

  const displayName = editing ? `${firstName} ${lastName}` : `${user.firstName} ${user.lastName}`;
  const roleLabel   = role ? role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : '';

  return (
    <div
      className="rounded-2xl p-6 space-y-4"
      style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
    >
      <div className="flex items-start gap-4">
        <UserAvatar
          firstName={editing ? firstName : user.firstName}
          lastName={editing ? lastName : user.lastName}
          avatarUrl={user.avatarUrl}
          size="xl"
        />
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="flex gap-2 mb-1">
              <input
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                className="flex-1 px-2 py-1 rounded-lg text-sm border outline-none"
                style={{ borderColor: 'var(--accent)', background: 'var(--t-bg)', color: 'var(--t-text)' }}
                placeholder="First name"
                aria-label="First name"
              />
              <input
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                className="flex-1 px-2 py-1 rounded-lg text-sm border outline-none"
                style={{ borderColor: 'var(--accent)', background: 'var(--t-bg)', color: 'var(--t-text)' }}
                placeholder="Last name"
                aria-label="Last name"
              />
            </div>
          ) : (
            <h2 className="text-xl font-bold" style={{ color: 'var(--t-text)' }}>
              {displayName}
            </h2>
          )}
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {roleLabel && (
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
              >
                {roleLabel}
              </span>
            )}
            {schoolName && (
              <span className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                <MapPin className="w-3 h-3 inline mr-0.5" aria-hidden="true" />
                {schoolName}
              </span>
            )}
          </div>
        </div>
        {editable && !editing && (
          <button
            onClick={() => setEditing(true)}
            className="p-2 rounded-lg transition-colors shrink-0"
            style={{ color: 'var(--t-text-secondary)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-sidebar-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = '')}
            aria-label="Edit profile"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        {editing && (
          <div className="flex gap-1 shrink-0">
            <button
              onClick={handleSave}
              disabled={saving}
              className="p-2 rounded-lg transition-colors"
              style={{ background: 'var(--sem-success-bg)', color: 'var(--sem-success-text)' }}
              aria-label="Save changes"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              onClick={handleCancel}
              className="p-2 rounded-lg transition-colors"
              style={{ background: 'var(--sem-danger-bg)', color: 'var(--sem-danger-text)' }}
              aria-label="Cancel editing"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--t-border)' }}>
        <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--t-text-secondary)' }}>
          <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
          <a href={`mailto:${user.email}`} style={{ color: 'var(--accent)' }}>{user.email}</a>
        </div>
        {(editing || phone) && (
          <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--t-text-secondary)' }}>
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            {editing ? (
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="flex-1 px-2 py-1 rounded-lg text-sm border outline-none"
                style={{ borderColor: 'var(--t-border)', background: 'var(--t-bg)', color: 'var(--t-text)' }}
                placeholder="Phone number"
                aria-label="Phone number"
              />
            ) : (
              <span style={{ color: 'var(--t-text)' }}>{phone}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
