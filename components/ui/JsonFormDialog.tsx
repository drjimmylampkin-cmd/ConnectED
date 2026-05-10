'use client';

import { useState, useTransition } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { z } from 'zod';

const jsonSchema = z.record(z.unknown());

export function JsonFormDialog({ open, onOpenChange, title, description, initialValue, onSubmit }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  initialValue: Record<string, unknown>;
  onSubmit: (value: unknown) => Promise<void>;
}) {
  const [text, setText] = useState(JSON.stringify(initialValue, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        const parsed = jsonSchema.parse(JSON.parse(text));
        await onSubmit(parsed);
        onOpenChange(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,42rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border p-5 shadow-xl" style={{ background: 'var(--t-surface)', borderColor: 'var(--t-border)' }}>
          <Dialog.Title className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm" style={{ color: 'var(--t-text-secondary)' }}>{description}</Dialog.Description>
          <label className="mt-4 block text-sm font-medium" style={{ color: 'var(--t-text)' }}>
            JSON
            <textarea value={text} onChange={(event) => setText(event.target.value)} rows={12} className="mt-2 w-full rounded-lg border p-3 font-mono text-sm" style={{ background: 'var(--t-input-bg)', borderColor: 'var(--t-input-border)', color: 'var(--t-text)' }} />
          </label>
          {error && <p className="mt-2 text-sm" style={{ color: 'var(--sem-danger-text)' }} role="alert">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <Dialog.Close className="rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--t-border)', color: 'var(--t-text)' }}>Cancel</Dialog.Close>
            <button type="button" disabled={isPending} onClick={submit} className="rounded-lg px-3 py-2 text-sm text-white disabled:opacity-60" style={{ background: 'var(--accent)' }}>{isPending ? 'Saving…' : 'Save'}</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
