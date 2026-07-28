import { describe, expect, it } from 'vitest';
import { canExportResource, classifyResource, isHighlyRestrictedRecord } from '@/lib/privacy/data-classification';

describe('data classification helpers', () => {
  it('classifies grade and risk resources as highly restricted', () => {
    expect(classifyResource('grades').classification).toBe('highly_restricted_record');
    expect(classifyResource('riskScores').classification).toBe('highly_restricted_record');
    expect(isHighlyRestrictedRecord('mtssInterventions')).toBe(true);
  });

  it('defaults unknown resources to audited internal records', () => {
    const rule = classifyResource('customResource');
    expect(rule.classification).toBe('internal');
    expect(rule.auditRequired).toBe(true);
    expect(rule.retention).toBe('tenant_policy');
  });

  it('restricts credential-secret exports to platform admins', () => {
    expect(canExportResource('integrations', ['school_admin'])).toBe(false);
    expect(canExportResource('integrations', ['super_admin'])).toBe(true);
  });

  it('allows family-facing exports for ordinary academic records but not risk summaries', () => {
    expect(canExportResource('grades', ['parent'])).toBe(true);
    expect(canExportResource('riskScores', ['parent'])).toBe(false);
  });
});
