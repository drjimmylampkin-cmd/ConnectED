'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { RefreshCw, Plus, AlertCircle } from 'lucide-react';
import { useSession } from '@/components/auth/SessionProvider';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { JsonFormDialog } from '@/components/ui/JsonFormDialog';
import { DemoBanner } from '@/components/dashboard/DemoBanner';

type ApiEnvelope = { ok: true; data: unknown } | { ok: false; error: string; details?: unknown };

type ApiResourcePageProps = {
  titleKey: string;
  descriptionKey: string;
  endpoint: string;
  collectionPath?: string;
  createResource?: string;
  createExample?: Record<string, unknown>;
  mutateRoles?: string[];
};

const jsonObjectSchema = z.record(z.unknown());

function extractRows(data: unknown, collectionPath?: string): Array<Record<string, unknown>> {
  const root = data as Record<string, unknown> | null;
  if (!root) return [];
  if (collectionPath) {
    const value = collectionPath.split('.').reduce<unknown>((acc, key) => (acc as Record<string, unknown> | undefined)?.[key], root);
    return Array.isArray(value) ? value.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object' && !Array.isArray(row)) : [];
  }
  if (Array.isArray(data)) return data.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object' && !Array.isArray(row));
  for (const key of ['items', 'courses', 'assignments', 'threads', 'messages', 'notifications', 'resources', 'users', 'submissions']) {
    const value = root[key];
    if (Array.isArray(value)) return value.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object' && !Array.isArray(row));
  }
  return [root];
}

function metricEntries(data: unknown): Array<[string, string]> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  return Object.entries(data as Record<string, unknown>)
    .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value) || value === null)
    .slice(0, 6)
    .map(([key, value]) => [key, value === null ? '—' : String(value)]);
}

export function ApiResourcePage({
  titleKey,
  descriptionKey,
  endpoint,
  collectionPath,
  createResource,
  createExample = {},
  mutateRoles = ['teacher', 'school_admin', 'super_admin'],
}: ApiResourcePageProps) {
  const t = useTranslations('frontend');
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const canMutate = Boolean(createResource && user && mutateRoles.some((role) => user.roles.includes(role as never)));

  async function load(signal?: AbortSignal) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { credentials: 'same-origin', signal });
      setStatus(res.status);
      const payload = await res.json().catch(() => ({ ok: false, error: res.statusText })) as ApiEnvelope;
      if (!res.ok || !payload.ok) {
        setError(payload.ok ? res.statusText : payload.error);
        setData(null);
        return;
      }
      setData(payload.data);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError(err instanceof Error ? err.message : t('states.error'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [endpoint]);

  const rows = useMemo(() => extractRows(data, collectionPath), [data, collectionPath]);
  const metrics = useMemo(() => metricEntries(data), [data]);
  const isDemo = useMemo(() => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    return (data as { _demo?: boolean })._demo === true;
  }, [data]);

  async function createFromJson(value: unknown) {
    const parsed = jsonObjectSchema.parse(value);
    const res = await fetch(`/api/domain/${createResource}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(parsed),
    });
    const payload = await res.json().catch(() => ({ ok: false, error: res.statusText })) as ApiEnvelope;
    if (!res.ok || !payload.ok) throw new Error(payload.ok ? res.statusText : payload.error);
    await load();
  }

  if (sessionLoading || loading) {
    return <PageFrame title={t(titleKey)} description={t(descriptionKey)}><EmptyState title={t('states.loading')} description={t('states.loadingDescription')} /></PageFrame>;
  }

  if (status === 401 || status === 403 || !user) {
    return <PageFrame title={t(titleKey)} description={t(descriptionKey)}><EmptyState title={t('states.unauthorized')} description={t('states.unauthorizedDescription')} icon="lock" /></PageFrame>;
  }

  return (
    <PageFrame title={t(titleKey)} description={t(descriptionKey)}>
      <DemoBanner isDemo={isDemo} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {metrics.map(([key, value]) => <Badge key={key} variant="info">{key}: {value}</Badge>)}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => startTransition(() => void load())} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--t-border)', color: 'var(--t-text)' }}>
            <RefreshCw className={isPending ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden />{t('actions.refresh')}
          </button>
          {canMutate && (
            <button type="button" onClick={() => setDialogOpen(true)} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white" style={{ background: 'var(--accent)' }}>
              <Plus className="h-4 w-4" aria-hidden />{t('actions.create')}
            </button>
          )}
        </div>
      </div>

      {error ? (
        <EmptyState title={t('states.error')} description={error} icon="alert" />
      ) : rows.length === 0 ? (
        <EmptyState title={t('states.empty')} description={t('states.emptyDescription')} />
      ) : (
        <DataTable rows={rows} />
      )}

      <JsonFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={t('actions.create')}
        description={t('forms.jsonDescription')}
        initialValue={createExample}
        onSubmit={createFromJson}
      />
    </PageFrame>
  );
}

function PageFrame({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="page-title">
      <div className="space-y-1">
        <h1 id="page-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{title}</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{description}</p>
      </div>
      <Card>
        <CardContent>
          <div className="space-y-4">{children}</div>
        </CardContent>
      </Card>
    </section>
  );
}
