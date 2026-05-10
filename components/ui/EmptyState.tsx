'use client';

import { AlertCircle, Lock, Inbox } from 'lucide-react';

export function EmptyState({ title, description, icon = 'empty' }: { title: string; description: string; icon?: 'empty' | 'alert' | 'lock' }) {
  const Icon = icon === 'alert' ? AlertCircle : icon === 'lock' ? Lock : Inbox;
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border p-8 text-center" style={{ borderColor: 'var(--t-border)', background: 'var(--t-surface)' }} role={icon === 'alert' ? 'alert' : 'status'}>
      <Icon className="mb-3 h-8 w-8" style={{ color: 'var(--t-text-muted)' }} aria-hidden />
      <h2 className="text-base font-semibold" style={{ color: 'var(--t-text)' }}>{title}</h2>
      <p className="mt-1 max-w-md text-sm" style={{ color: 'var(--t-text-secondary)' }}>{description}</p>
    </div>
  );
}
