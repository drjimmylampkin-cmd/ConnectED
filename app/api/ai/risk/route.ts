/**
 * POST /api/ai/risk
 *
 * Computes an AI-driven academic risk score for a student.
 * Returns structured JSON: { score, tier, factors, recommendations }
 *
 * Access: teacher, counselor, school_admin, super_admin only.
 */

export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { getAnthropicClient, buildSystemPrompt, AI_MODEL, MAX_TOKENS, isAIEnabled } from '@/lib/ai/client';
import { ok, handleError } from '@/lib/api/response';
import { track } from '@/lib/analytics/track';
import { rateLimit } from '@/lib/rate-limit';

const bodySchema = z.object({
  studentId:        z.string().uuid(),
  attendancePct:    z.number().min(0).max(100).default(90),
  avgGrade:         z.number().min(0).max(100).default(80),
  missedAssignments: z.number().int().min(0).default(0),
  lateSubmissions:  z.number().int().min(0).default(0),
  loginDaysLast14:  z.number().int().min(0).max(14).default(10),
});

const DEMO_RISK = {
  score: 0.32,
  tier: 'low',
  factors: { attendance: 0.20, grades: 0.35, submissions: 0.25, engagement: 0.20 },
  recommendations: [
    'Schedule a weekly check-in to review upcoming assignments',
    'Share the AI Tutor for targeted practice on weak topics',
    'Connect student with peer study group for collaborative learning',
  ],
};

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'analytics', 'read', 'school');
    const schoolId = requireSessionSchoolId(session);

    const rl = await rateLimit('ai.risk', session.sub, { limit: 10, windowSec: 3600 });
    if (!rl.allowed) throw Object.assign(new Error('Too many requests'), { statusCode: 429 });

    const body = bodySchema.parse(await request.json());

    track('ai.risk_computed', session.sub, schoolId, { studentId: body.studentId });

    if (!isAIEnabled()) return ok({ ...DEMO_RISK, _demo: true });

    const anthropic    = await getAnthropicClient();
    const systemPrompt = buildSystemPrompt('risk');

    const userMessage = `
Student academic data:
- Attendance: ${body.attendancePct}%
- Average grade: ${body.avgGrade}%
- Missed assignments this term: ${body.missedAssignments}
- Late submissions this term: ${body.lateSubmissions}
- Days logged in (last 14 days): ${body.loginDaysLast14}/14

Compute the academic risk score and return JSON only.`.trim();

    const response = await anthropic.messages.create({
      model: AI_MODEL, max_tokens: MAX_TOKENS.risk,
      system: [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } } as never],
      messages: [{ role: 'user', content: userMessage }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '{}';
    const parsed = JSON.parse(raw) as typeof DEMO_RISK;

    return ok(parsed);
  });
}
