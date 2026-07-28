import { NextResponse } from 'next/server';

export class DemoRouteUnavailableError extends Error {
  readonly statusCode = 404;

  constructor(message = 'Demo route is unavailable') {
    super(message);
    this.name = 'DemoRouteUnavailableError';
  }
}

type EnvLike = Record<string, string | undefined>;

export function isDemoModeEnabled(env: EnvLike = process.env as EnvLike): boolean {
  return env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

export function isProductionRuntime(env: EnvLike = process.env as EnvLike): boolean {
  return env.NODE_ENV === 'production';
}

export function assertDemoRouteAllowed(env: EnvLike = process.env as EnvLike): void {
export function isDemoModeEnabled(env: Pick<NodeJS.ProcessEnv, 'NEXT_PUBLIC_DEMO_MODE' | 'CONNECTED_DEMO_MODE'> = process.env): boolean {
  return env.NEXT_PUBLIC_DEMO_MODE === 'true' || env.CONNECTED_DEMO_MODE === 'true';
}

export function isProductionRuntime(env: Pick<NodeJS.ProcessEnv, 'NODE_ENV'> = process.env): boolean {
  return env.NODE_ENV === 'production';
}

export function assertDemoRouteAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (!isDemoModeEnabled(env)) {
    throw new DemoRouteUnavailableError('Demo route is unavailable unless demo mode is explicitly enabled.');
  }

  if (isProductionRuntime(env) && env.DEMO_MODE_BREAK_GLASS !== 'true') {
    throw new DemoRouteUnavailableError('Demo route is disabled in production.');
  }
}

export function guardDemoOnlyRoute(env: EnvLike = process.env as EnvLike): NextResponse | null {
export function guardDemoOnlyRoute(env: NodeJS.ProcessEnv = process.env): NextResponse | null {
  try {
    assertDemoRouteAllowed(env);
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Demo route is unavailable';
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
