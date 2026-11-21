import { describe, expect, it } from 'vitest';
import { assertDemoRouteAllowed, DemoRouteUnavailableError, isDemoModeEnabled } from '@/lib/demo/guard';

describe('demo route guard', () => {
  it('treats either demo toggle as an explicit opt-in', () => {
    expect(isDemoModeEnabled({ NEXT_PUBLIC_DEMO_MODE: 'false', CONNECTED_DEMO_MODE: 'false' })).toBe(false);
    expect(isDemoModeEnabled({ NEXT_PUBLIC_DEMO_MODE: 'true', CONNECTED_DEMO_MODE: 'false' })).toBe(true);
    expect(isDemoModeEnabled({ NEXT_PUBLIC_DEMO_MODE: 'false', CONNECTED_DEMO_MODE: 'true' })).toBe(true);
  });

  it('rejects demo routes unless explicitly enabled', () => {
    expect(() => assertDemoRouteAllowed({ NODE_ENV: 'development', NEXT_PUBLIC_DEMO_MODE: 'false' }))
      .toThrow(DemoRouteUnavailableError);
  });

  it('allows demos in development when explicitly enabled', () => {
    expect(() => assertDemoRouteAllowed({ NODE_ENV: 'development', CONNECTED_DEMO_MODE: 'true' }))
      .not.toThrow();
  });

  it('fails closed in production without the break-glass flag', () => {
    expect(() => assertDemoRouteAllowed({ NODE_ENV: 'production', CONNECTED_DEMO_MODE: 'true' }))
      .toThrow(DemoRouteUnavailableError);
  });

  it('allows a production demo only with both explicit flags', () => {
    expect(() => assertDemoRouteAllowed({
      NODE_ENV: 'production', CONNECTED_DEMO_MODE: 'true', DEMO_MODE_BREAK_GLASS: 'true',
    })).not.toThrow();
  });

  it('does not treat break-glass alone as permission to enable demo endpoints', () => {
    expect(() => assertDemoRouteAllowed({
      NODE_ENV: 'production', NEXT_PUBLIC_DEMO_MODE: 'false',
      CONNECTED_DEMO_MODE: 'false', DEMO_MODE_BREAK_GLASS: 'true',
    })).toThrow(DemoRouteUnavailableError);
  });
});
