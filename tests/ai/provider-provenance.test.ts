import { describe, expect, it } from 'vitest';
import { requireProviderProvenance } from '@/lib/ai/safety';

describe('AI provider provenance', () => {
  it('requires provider and model', () => {
    expect(() => requireProviderProvenance({ provider: 'anthropic', model: 'claude' })).not.toThrow();
    expect(() => requireProviderProvenance({ provider: 'anthropic' })).toThrow();
    expect(() => requireProviderProvenance({ model: 'gpt-4o-mini' })).toThrow();
    expect(() => requireProviderProvenance({})).toThrow();
  });
});
