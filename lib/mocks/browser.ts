'use client';

import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

const localDemoEnabled = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEMO_MSW === 'true';

export const worker = localDemoEnabled ? setupWorker(...handlers) : null;

export async function startDemoMockWorker() {
  if (!worker) return;
  await worker.start({ onUnhandledRequest: 'bypass' });
}
