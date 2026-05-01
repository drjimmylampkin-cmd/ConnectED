export const runtime = 'nodejs';

/**
 * POST /api/rubrics/:id/ai-suggest
 *
 * Delegates to the RubricAIProvider abstraction layer.
 * action = "suggest_criteria"    → returns CriteriaSuggestion[]
 * action = "generate_descriptors" → returns DescriptorSuggestion[] for one criterion
 * action = "detect_issues"        → returns IssueReport[] for all filled descriptors
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, handleError, badRequest } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { getRubricAIProvider } from '@/lib/ai/rubric';

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action:            z.literal('suggest_criteria'),
    assignmentTitle:   z.string().min(1),
    assignmentDescription: z.string().default(''),
    educationLevel:    z.string().default('High School'),
    rubricType:        z.string().default('analytic'),
    numCriteria:       z.number().int().min(2).max(10).default(5),
  }),
  z.object({
    action:               z.literal('generate_descriptors'),
    criterionTitle:       z.string().min(1),
    criterionDescription: z.string().default(''),
    levels:               z.array(z.object({ id: z.string(), label: z.string(), points: z.number() })),
    educationLevel:       z.string().default('High School'),
  }),
  z.object({
    action:      z.literal('detect_issues'),
    descriptors: z.array(z.object({ key: z.string(), text: z.string() })),
  }),
]);

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    void params; // rubricId available if needed for DB context lookups

    const body = await parseBody(request, bodySchema);
    const ai   = await getRubricAIProvider();

    switch (body.action) {
      case 'suggest_criteria': {
        const suggestions = await ai.suggestCriteria({
          assignmentTitle:       body.assignmentTitle,
          assignmentDescription: body.assignmentDescription,
          educationLevel:        body.educationLevel,
          rubricType:            body.rubricType,
          numCriteria:           body.numCriteria,
        });
        return ok({ suggestions });
      }
      case 'generate_descriptors': {
        const descriptors = await ai.generateDescriptors({
          criterionTitle:       body.criterionTitle,
          criterionDescription: body.criterionDescription,
          levels:               body.levels,
          educationLevel:       body.educationLevel,
        });
        return ok({ descriptors });
      }
      case 'detect_issues': {
        const issues = await ai.detectIssues({ descriptors: body.descriptors });
        return ok({ issues });
      }
      default:
        return badRequest('Unknown action');
    }
  });
}
