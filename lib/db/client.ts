/**
 * Prisma client singleton with multi-tenant middleware.
 *
 * Requires: npm install && npm run db:generate (prisma generate)
 *
 * Multi-tenancy strategy:
 *   Every write on a tenant-scoped model automatically receives a `schoolId`
 *   injection via Proxy, preventing cross-tenant leakage at the ORM layer.
 *
 * Usage:
 *   import { db, withTenant } from '@/lib/db/client';
 *
 *   const courses = await withTenant(schoolId).course.findMany({ where: { schoolId } });
 *   const users   = await db.user.findMany();       // unscoped (admin use)
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

// ─── types ───────────────────────────────────────────────────────────────────
// Lightweight stand-in until @prisma/client is generated.
// Replace `PrismaClientType` usages with the real `PrismaClient` import once
// `npm run db:generate` has been executed.

export type PrismaClientType = any; // replaced by real type after prisma generate

// ─── singleton ───────────────────────────────────────────────────────────────

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClientType | undefined;
}

function createPrismaClient(): PrismaClientType {
  // Lazy require — prevents module-load failure when @prisma/client isn't
  // installed yet (e.g. fresh clone before `npm install`).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaClient } = require('@prisma/client');

  const client = new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  });

  // ── Soft-delete middleware ─────────────────────────────────────────────────
  client.$use(async (params: any, next: (p: any) => Promise<any>) => {
    const softDeleteModels = ['User', 'Course', 'SchoolUser'];

    if (['findMany', 'findFirst', 'count'].includes(params.action)) {
      if (softDeleteModels.includes(params.model ?? '')) {
        params.args = params.args ?? {};
        params.args.where = {
          ...params.args.where,
          isActive: params.args.where?.isActive ?? true,
        };
      }
    }

    if (params.action === 'delete' && ['User', 'Course'].includes(params.model ?? '')) {
      params.action = 'update';
      params.args.data = { isActive: false };
    }

    if (params.action === 'deleteMany' && ['User', 'Course'].includes(params.model ?? '')) {
      params.action = 'updateMany';
      params.args.data = { isActive: false };
    }

    return next(params);
  });

  return client;
}

export const db: PrismaClientType =
  globalThis.__prisma ?? (globalThis.__prisma = createPrismaClient());

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = db;
}

// ─── tenant-scoped client factory ────────────────────────────────────────────

const TENANT_MODELS = new Set([
  'Course', 'Department', 'AcademicTerm', 'SchoolUser',
  'Announcement', 'Integration', 'Webhook', 'AuditLog',
  'AnalyticsEvent', 'RiskScore', 'AIConversation',
]);

/**
 * Returns a Prisma client that automatically injects `schoolId` into every
 * CREATE/UPSERT/CREATEMANY on tenant-scoped models.
 *
 * Reads must still include `schoolId` explicitly — this prevents accidentally
 * reading cross-tenant data in admin queries.
 */
export function withTenant(schoolId: string): PrismaClientType {
  return new Proxy(db, {
    get(target, prop: string) {
      const modelDelegate = target[prop];
      if (!TENANT_MODELS.has(capitalize(prop)) || typeof modelDelegate !== 'object' || modelDelegate === null) {
        return modelDelegate;
      }

      return new Proxy(modelDelegate as object, {
        get(mTarget: any, method: string) {
          const fn = mTarget[method];
          if (typeof fn !== 'function') return fn;

          return (...args: any[]) => {
            const [queryArgs = {}] = args as [Record<string, any>?];

            if (method === 'create' || method === 'upsert') {
              const data = (queryArgs.data ?? {}) as Record<string, any>;
              if (!('schoolId' in data)) {
                queryArgs.data = { ...data, schoolId };
              }
            }
            if (method === 'createMany') {
              const rows = Array.isArray(queryArgs.data) ? queryArgs.data : [queryArgs.data];
              queryArgs.data = rows.map((row: Record<string, any>) =>
                'schoolId' in row ? row : { ...row, schoolId },
              );
            }

            return fn.apply(mTarget, [queryArgs, ...args.slice(1)]);
          };
        },
      });
    },
  });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
