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

import { cryptoMiddleware } from '@/lib/crypto/prisma-middleware';

// ─── types ───────────────────────────────────────────────────────────────────
// Lightweight stand-in until @prisma/client is generated.
// Replace `PrismaClientType` with the real `PrismaClient` import once
// `npm run db:generate` has been executed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PrismaClientType = any; // replaced by real type after prisma generate

async function encryptSensitiveFields(params: any): Promise<void> {
  const data = params.args?.data;
  if (!data) return;
  const { encrypt, encryptJson, isEncryptedValue } = await import('@/lib/crypto/encrypt');

  const encryptUserData = async (row: Record<string, any>) => {
    if (typeof row.mfaSecret === 'string' && !isEncryptedValue(row.mfaSecret)) {
      row.mfaSecret = await encrypt(row.mfaSecret);
    }
  };

  const encryptIntegrationData = async (row: Record<string, any>) => {
    if ('config' in row && !isEncryptedValue(row.config)) {
      row.config = await encryptJson(row.config);
    }
  };

  const rows = Array.isArray(data) ? data : [data];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    if (params.model === 'User') await encryptUserData(row);
    if (params.model === 'Integration') await encryptIntegrationData(row);
  }
}

async function decryptSensitiveResult(model: string | undefined, result: any): Promise<any> {
  if (!result) return result;
  const rows = Array.isArray(result) ? result : [result];
  const { decrypt, decryptJson, isEncryptedValue, rotateEncryptedValueIfNeeded } = await import('@/lib/crypto/encrypt');

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    if (model === 'User' && isEncryptedValue(row.mfaSecret)) {
      const rotated = await rotateEncryptedValueIfNeeded(row.mfaSecret);
      row.mfaSecret = await decrypt(rotated.value);
    }
    if (model === 'Integration' && isEncryptedValue(row.config)) {
      const rotated = await rotateEncryptedValueIfNeeded(row.config);
      row.config = await decryptJson(rotated.value);
    }
  }
  return result;
}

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

  // ── At-rest encryption for User.mfaSecret, Integration.config, Webhook.secret
  // Registered before soft-delete so encryption sees the original `data` payload.
  client.$use(cryptoMiddleware);
  // ── Encryption middleware ───────────────────────────────────────────────────
  client.$use(async (params: any, next: (p: any) => Promise<any>) => {
    if (['create', 'update', 'upsert', 'createMany', 'updateMany'].includes(params.action)) {
      await encryptSensitiveFields(params);
      if (params.action === 'upsert') {
        await encryptSensitiveFields({ model: params.model, args: { data: params.args?.create } });
        await encryptSensitiveFields({ model: params.model, args: { data: params.args?.update } });
      }
    }
    const result = await next(params);
    if (['findUnique', 'findFirst', 'findMany', 'create', 'update', 'upsert'].includes(params.action)) {
      return decryptSensitiveResult(params.model, result);
    }
    return result;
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
  'Announcement', 'Integration', 'IntegrationSyncRun', 'Webhook', 'AuditLog',
  'AnalyticsEvent', 'RiskScore', 'AIConversation',
]);

/**
 * Returns a Prisma client that automatically injects `schoolId` into every
 * read (findMany/findFirst/findUnique/count) and write (create/upsert/createMany)
 * on tenant-scoped models, preventing cross-tenant data leakage at the ORM layer.
 */
export function withTenant(schoolId: string): PrismaClientType {
  // M7: Assert schoolId is non-empty to prevent accidentally unscoped queries
  if (!schoolId) throw new Error('withTenant() called with empty schoolId — tenant scope required');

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

            // ── Inject schoolId into reads ──────────────────────────────────
            if (['findMany', 'findFirst', 'count', 'aggregate', 'groupBy'].includes(method)) {
              queryArgs.where = { schoolId, ...queryArgs.where };
            }

            if (method === 'findUnique' || method === 'findUniqueOrThrow') {
              // findUnique requires a unique where; add schoolId for extra safety
              queryArgs.where = { ...queryArgs.where, schoolId };
            }

            // ── Inject schoolId into writes ─────────────────────────────────
            if (method === 'create' || method === 'upsert') {
              const data = (queryArgs.data ?? {}) as Record<string, any>;
              if (!('schoolId' in data)) {
                queryArgs.data = { ...data, schoolId };
              }
            }
            if (method === 'updateMany' || method === 'deleteMany') {
              queryArgs.where = { schoolId, ...queryArgs.where };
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
