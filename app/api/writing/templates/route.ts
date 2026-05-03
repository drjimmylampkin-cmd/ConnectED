import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

// Platform-wide system templates (always available)
const SYSTEM_TEMPLATES = [
  {
    id: 'sys-essay', name: '5-Paragraph Essay', type: 'ESSAY', isSystem: true,
    description: 'Classic 5-paragraph essay structure with introduction, three body paragraphs, and conclusion.',
    citationStyle: null,
    structure: [
      { section: 'Introduction', description: 'Hook, background, thesis statement', wordCount: 150 },
      { section: 'Body Paragraph 1', description: 'Topic sentence, evidence, analysis', wordCount: 200 },
      { section: 'Body Paragraph 2', description: 'Topic sentence, evidence, analysis', wordCount: 200 },
      { section: 'Body Paragraph 3', description: 'Topic sentence, evidence, analysis', wordCount: 200 },
      { section: 'Conclusion', description: 'Restate thesis, summarize points, closing thought', wordCount: 150 },
    ],
  },
  {
    id: 'sys-research', name: 'Research Paper (APA)', type: 'RESEARCH_PAPER', isSystem: true,
    description: 'Full research paper in APA 7th edition format.',
    citationStyle: 'apa',
    structure: [
      { section: 'Abstract', description: 'Summary of research (150-250 words)', wordCount: 200 },
      { section: 'Introduction', description: 'Background, research question, significance', wordCount: 500 },
      { section: 'Literature Review', description: 'Review of relevant existing research', wordCount: 800 },
      { section: 'Methodology', description: 'Research design, data collection methods', wordCount: 400 },
      { section: 'Results', description: 'Findings and data analysis', wordCount: 600 },
      { section: 'Discussion', description: 'Interpretation, implications, limitations', wordCount: 500 },
      { section: 'Conclusion', description: 'Summary, future directions', wordCount: 300 },
      { section: 'References', description: 'APA-formatted references', wordCount: 0 },
    ],
  },
  {
    id: 'sys-lab', name: 'Lab Report', type: 'LAB_REPORT', isSystem: true,
    description: 'Standard science lab report format.',
    citationStyle: null,
    structure: [
      { section: 'Title & Date', description: 'Experiment title, date, partner names', wordCount: 50 },
      { section: 'Hypothesis', description: 'Prediction and scientific reasoning', wordCount: 100 },
      { section: 'Materials', description: 'List of materials used', wordCount: 100 },
      { section: 'Procedure', description: 'Step-by-step method', wordCount: 200 },
      { section: 'Results', description: 'Data tables, observations, measurements', wordCount: 300 },
      { section: 'Analysis & Discussion', description: 'Interpret results, address hypothesis', wordCount: 400 },
      { section: 'Conclusion', description: 'What was learned, sources of error', wordCount: 150 },
    ],
  },
  {
    id: 'sys-case', name: 'Case Study', type: 'CASE_STUDY', isSystem: true,
    description: 'Business/social science case study analysis format.',
    citationStyle: 'apa',
    structure: [
      { section: 'Executive Summary', description: 'Brief overview of case and findings', wordCount: 200 },
      { section: 'Problem Statement', description: 'Define the central issue', wordCount: 200 },
      { section: 'Background', description: 'Context, history, key stakeholders', wordCount: 400 },
      { section: 'Analysis', description: 'Apply frameworks, analyze data', wordCount: 600 },
      { section: 'Alternatives', description: 'Possible solutions with pros/cons', wordCount: 400 },
      { section: 'Recommendation', description: 'Best solution with justification', wordCount: 300 },
      { section: 'Implementation Plan', description: 'How to execute the recommendation', wordCount: 300 },
      { section: 'References', description: 'Cited sources', wordCount: 0 },
    ],
  },
  {
    id: 'sys-dissertation', name: 'Dissertation Chapter', type: 'DISSERTATION', isSystem: true,
    description: 'Academic dissertation chapter template.',
    citationStyle: 'chicago',
    structure: [
      { section: 'Chapter Introduction', description: 'Chapter overview and objectives', wordCount: 300 },
      { section: 'Theoretical Framework', description: 'Applicable theories and models', wordCount: 800 },
      { section: 'Research Approach', description: 'Methodological justification', wordCount: 500 },
      { section: 'Data Presentation', description: 'Primary research findings', wordCount: 1000 },
      { section: 'Critical Analysis', description: 'In-depth analysis against literature', wordCount: 1200 },
      { section: 'Chapter Summary', description: 'Key findings and link to next chapter', wordCount: 300 },
    ],
  },
];

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'writing', 'use', 'own');

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');

    const filtered = type
      ? SYSTEM_TEMPLATES.filter(t => t.type === type)
      : SYSTEM_TEMPLATES;

    // In production, also fetch school-specific templates from DB
    let schoolTemplates: typeof SYSTEM_TEMPLATES = [];
    try {
      const { db } = await import('@/lib/db');
      const dbTemplates = await db.writingTemplate.findMany({
        where: {
          OR: [{ schoolId: session.schoolId }, { isSystem: true }],
          isActive: true,
          ...(type ? { type: type as Parameters<typeof db.writingTemplate.findMany>[0]['where'] extends { type?: infer T } ? T : never } : {}),
        },
        orderBy: { useCount: 'desc' },
      });
      schoolTemplates = dbTemplates.map(t => ({
        ...t,
        id: t.id,
        structure: t.structure as typeof SYSTEM_TEMPLATES[0]['structure'],
        citationStyle: t.citationStyle ?? null,
      }));
    } catch {
      // Fall back to system templates only
    }

    const allTemplates = [...filtered, ...schoolTemplates];
    return ok(allTemplates);
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
