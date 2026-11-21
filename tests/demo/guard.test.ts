import { afterEach, describe, expect, it } from 'vitest';
import { assertDemoRouteAllowed, DemoRouteUnavailableError, isDemoModeEnabled } from '@/lib/demo/guard';

afterEach(() => {
  delete process.env.NODE_ENV;
  delete process.env.NEXT_PUBLIC_DEMO_MODE;
  delete process.env.CONNECTED_DEMO_MODE;
  delete process.env.DEMO_MODE_BREAK_GLASS;
});

describe('demo route guard', () => {
  it('treats either demo toggle as an explicit opt-in outside production', () => {
    expect(isDemoModeEnabled({ NEXT_PUBLIC_DEMO_MODE: 'false', CONNECTED_DEMO_MODE: 'false' })).toBe(false);
    expect(isDemoModeEnabled({ NEXT_PUBLIC_DEMO_MODE: 'true', CONNECTED_DEMO_MODE: 'false' })).toBe(true);
    expect(isDemoModeEnabled({ NEXT_PUBLIC_DEMO_MODE: 'false', CONNECTED_DEMO_MODE: 'true' })).toBe(true);
  });

  it('rejects demo routes unless demo mode is enabled', () => {
    process.env.NODE_ENV = 'development';
    process.env.NEXT_PUBLIC_DEMO_MODE = 'false';
    expect(() => assertDemoRouteAllowed()).toThrow(DemoRouteUnavailableError);
  });

  it('allows demos in development when explicitly enabled', () => {
    process.env.NODE_ENV = 'development';
    process.env.CONNECTED_DEMO_MODE = 'true';
    expect(() => assertDemoRouteAllowed()).not.toThrow();
  });

  it('fails closed in production without the break-glass flag', () => {
    process.env.NODE_ENV = 'production';
    process.env.CONNECTED_DEMO_MODE = 'true';
    expect(() => assertDemoRouteAllowed()).toThrow(DemoRouteUnavailableError);
  });

  it('allows a production demo only with explicit break-glass', () => {
    process.env.NODE_ENV = 'production';
    process.env.CONNECTED_DEMO_MODE = 'true';
    process.env.DEMO_MODE_BREAK_GLASS = 'true';
    expect(() => assertDemoRouteAllowed()).not.toThrow();
  });
  it('does not treat break-glass alone as permission to enable demo endpoints', () => {
    process.env.NODE_ENV = 'production';
    process.env.NEXT_PUBLIC_DEMO_MODE = 'false';
    process.env.CONNECTED_DEMO_MODE = 'false';
    process.env.DEMO_MODE_BREAK_GLASS = 'true';
    expect(() => assertDemoRouteAllowed()).toThrow(DemoRouteUnavailableError);
  });

});
