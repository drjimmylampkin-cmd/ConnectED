import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { getAnthropicClient, AI_MODEL } from '@/lib/ai/client';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const BodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('outline'),
    topic: z.string().min(3).max(500),
    templateType: z.string(),
    citationStyle: z.string().optional(),
    wordCount: z.number().int().min(100).max(10000).optional(),
  }),
  z.object({
    action: z.literal('grammar_check'),
    text: z.string().min(10).max(20000),
  }),
  z.object({
    action: z.literal('citation'),
    sourceType: z.enum(['book', 'journal', 'website', 'news']),
    style: z.enum(['apa', 'mla', 'chicago', 'harvard']),
    source: z.object({
      title: z.string(),
      authors: z.array(z.string()),
      year: z.number().int().optional(),
      url: z.string().optional(),
      publisher: z.string().optional(),
      journal: z.string().optional(),
      volume: z.string().optional(),
      pages: z.string().optional(),
    }),
  }),
  z.object({
    action: z.literal('improve_section'),
    text: z.string().min(10).max(5000),
    instruction: z.string().max(500),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'writing', 'use', 'own');

    const rl = await rateLimit('writing.generate', session.userId, { limit: 20, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status: 429, headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = BodySchema.parse(await req.json());
    const client = await getAnthropicClient();

    let prompt = '';
    let maxTokens = 1024;

    switch (body.action) {
      case 'outline':
        prompt = `Create a detailed outline for a ${body.templateType} on the topic: "${body.topic}".
${body.wordCount ? `Target word count: ${body.wordCount} words.` : ''}
${body.citationStyle ? `Citation style: ${body.citationStyle.toUpperCase()}.` : ''}
Provide a structured outline with section headings, key points for each section, and estimated word counts.
Format as JSON: { "sections": [{ "title": "...", "points": ["..."], "estimatedWords": 0 }] }`;
        maxTokens = 1024;
        break;

      case 'grammar_check':
        prompt = `Review the following text for grammar, spelling, punctuation, and style issues.
Provide specific, actionable corrections.
Format as JSON: { "issues": [{ "type": "grammar|spelling|punctuation|style", "original": "...", "suggestion": "...", "explanation": "..." }], "overallScore": 0-100, "summary": "..." }

Text:
"""
${body.text}
"""`;
        maxTokens = 1500;
        break;

      case 'citation':
        const { source, style, sourceType } = body;
        prompt = `Generate a properly formatted ${style.toUpperCase()} citation for this ${sourceType}:
Title: ${source.title}
Authors: ${source.authors.join(', ')}
Year: ${source.year ?? 'n.d.'}
${source.publisher ? `Publisher: ${source.publisher}` : ''}
${source.journal ? `Journal: ${source.journal}` : ''}
${source.volume ? `Volume: ${source.volume}` : ''}
${source.pages ? `Pages: ${source.pages}` : ''}
${source.url ? `URL: ${source.url}` : ''}

Return JSON: { "citation": "...", "inTextCitation": "..." }`;
        maxTokens = 256;
        break;

      case 'improve_section':
        prompt = `You are an academic writing coach. A student has asked for help improving this section of their writing.
Student instruction: "${body.instruction}"

Original text:
"""
${body.text}
"""

Provide:
1. A list of specific improvements (don't rewrite — guide the student)
2. One example revision of the weakest sentence

Format as JSON: { "improvements": ["..."], "exampleRevision": { "original": "...", "revised": "...", "explanation": "..." } }`;
        maxTokens = 800;
        break;
    }

    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: maxTokens,
      system: [
        {
          type: 'text',
          text: `You are an academic writing assistant for students at Lincoln Park High School. You help students improve their writing, create outlines, check grammar, and format citations. You are supportive and educational. You respond with properly formatted JSON as instructed.`,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];
    if (content.type !== 'text') return NextResponse.json(err('Unexpected AI response'), { status: 500 });

    let parsed: unknown;
    try {
      parsed = JSON.parse(content.text.trim());
    } catch {
      parsed = { raw: content.text };
    }

    return ok({ action: body.action, result: parsed });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
