export const runtime = 'nodejs';

/**
 * POST /api/ai/translate-content
 *
 * Translates course content (text, HTML snippets) into a target language using Claude.
 * Preserves HTML structure when translating HTML input.
 *
 * Body:
 *   {
 *     content:    string              — plain text or HTML to translate
 *     targetLang: string              — BCP-47 language tag (e.g. "es", "zh-CN", "ar")
 *     contentType: "text" | "html"   — defaults to "text"
 *     context:    string?             — optional subject/course context for better accuracy
 *   }
 *
 * Response:
 *   { translated: string, targetLang: string, model: string, charCount: number }
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, badRequest, handleError } from '@/lib/api/response';
import { getAnthropicClient, isAIEnabled, AI_MODEL } from '@/lib/ai/client';
import { aiLimiter, rateLimitResponse } from '@/lib/security/rateLimit';
import { track } from '@/lib/analytics/track';

const SUPPORTED_LANGS: Record<string, string> = {
  es:    'Spanish',
  fr:    'French',
  de:    'German',
  zh:    'Chinese (Simplified)',
  'zh-CN': 'Chinese (Simplified)',
  'zh-TW': 'Chinese (Traditional)',
  ar:    'Arabic',
  pt:    'Portuguese',
  ru:    'Russian',
  ja:    'Japanese',
  ko:    'Korean',
  hi:    'Hindi',
  vi:    'Vietnamese',
  tl:    'Tagalog',
  pl:    'Polish',
  uk:    'Ukrainian',
  so:    'Somali',
  am:    'Amharic',
};

const bodySchema = z.object({
  content:     z.string().min(1).max(10_000),
  targetLang:  z.string().min(2).max(10),
  contentType: z.enum(['text', 'html']).default('text'),
  context:     z.string().max(200).optional(),
});

// Simple demo translations for the most common languages (no API key required)
const DEMO_PREFIX: Record<string, string> = {
  es: '[ES] ',
  fr: '[FR] ',
  de: '[DE] ',
  ar: '[AR] ',
  zh: '[ZH] ',
};

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();

    const rl = await aiLimiter.check(session.sub);
    if (!rl.ok) return rateLimitResponse(rl);

    let rawBody: unknown;
    try { rawBody = await request.json(); } catch { return badRequest('Invalid JSON'); }

    const parsed = bodySchema.safeParse(rawBody);
    if (!parsed.success) return badRequest(parsed.error.issues[0].message);

    const { content, targetLang, contentType, context } = parsed.data;

    const langName = SUPPORTED_LANGS[targetLang] ?? targetLang;

    track('ai.translate_content', session.sub, session.schoolId ?? '', { targetLang, charCount: content.length });

    if (!isAIEnabled()) {
      const prefix = DEMO_PREFIX[targetLang] ?? `[${targetLang.toUpperCase()}] `;
      return ok({
        translated:  prefix + content,
        targetLang,
        model:       'demo',
        charCount:   content.length,
      });
    }

    const anthropic = await getAnthropicClient();

    const systemPrompt = contentType === 'html'
      ? `You are a professional educational content translator. Translate the provided HTML into ${langName}. Preserve all HTML tags, attributes, and structure exactly. Only translate the visible text content between tags. Return only the translated HTML, no explanations.`
      : `You are a professional educational content translator. Translate the provided text into ${langName}. Preserve paragraph breaks and formatting. Return only the translated text, no explanations.`;

    const userPrompt = context
      ? `Context: ${context}\n\nTranslate the following into ${langName}:\n\n${content}`
      : `Translate the following into ${langName}:\n\n${content}`;

    const response = await anthropic.messages.create({
      model:      AI_MODEL,
      max_tokens: Math.max(1024, Math.ceil(content.length * 1.5)),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      system:     [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } } as any],
      messages:   [{ role: 'user', content: userPrompt }],
    });

    const translated = response.content[0].type === 'text' ? response.content[0].text.trim() : content;

    return ok({
      translated,
      targetLang,
      model:     AI_MODEL,
      charCount: content.length,
    });
  });
}
