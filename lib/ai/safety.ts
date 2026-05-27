/**
 * LLM safety guardrails shared across AI routes and engines.
 *
 * - `assertNoProductionDemoAI` fails closed if demo AI is somehow enabled in
 *   production (unless an explicit break-glass flag is set).
 * - `redactStudentSensitiveText` strips obvious PII before text reaches a
 *   third-party model.
 * - `requireProviderProvenance` enforces that every persisted AI result records
 *   which provider/model produced it.
 */

export function assertNoProductionDemoAI(): void {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PUBLIC_DEMO_MODE === 'true' &&
    process.env.DEMO_MODE_BREAK_GLASS !== 'true'
  ) {
    throw new Error('Demo AI mode is not allowed in production.');
  }
}

export function redactStudentSensitiveText(input: string): string {
  return input
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]');
}

export function requireProviderProvenance(input: { provider?: string; model?: string }): void {
  if (!input.provider || !input.model) {
    throw new Error('AI response missing provider/model provenance.');
  }
}
