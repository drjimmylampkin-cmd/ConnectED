import { NextResponse } from 'next/server';

export class DemoRouteUnavailableError extends Error {
  readonly statusCode = 404;

  constructor(message = 'Demo route is unavailable') {
    super(message);
    this.name = 'DemoRouteUnavailableError';
  }
}

type DemoEnv = {
  NEXT_PUBLIC_DEMO_MODE?: string;
  CONNECTED_DEMO_MODE?: string;
  NODE_ENV?: string;
  DEMO_MODE_BREAK_GLASS?: string;
};

export function isDemoModeEnabled(env: DemoEnv = process.env): boolean {
  return env.NEXT_PUBLIC_DEMO_MODE === 'true' || env.CONNECTED_DEMO_MODE === 'true';
}

export function isProductionRuntime(env: DemoEnv = process.env): boolean {
  return env.NODE_ENV === 'production';
}

export function assertDemoRouteAllowed(env: DemoEnv = process.env): void {
  if (!isDemoModeEnabled(env)) {
    throw new DemoRouteUnavailableError('Demo route is unavailable unless demo mode is explicitly enabled.');
  }

  if (isProductionRuntime(env) && env.DEMO_MODE_BREAK_GLASS !== 'true') {
    throw new DemoRouteUnavailableError('Demo route is disabled in production.');
  }
}

export function guardDemoOnlyRoute(env: DemoEnv = process.env): NextResponse | null {
  try {
    assertDemoRouteAllowed(env);
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Demo route is unavailable';
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
