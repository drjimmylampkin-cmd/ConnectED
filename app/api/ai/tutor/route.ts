/**
 * POST /api/ai/tutor
 *
 * Streaming AI tutor endpoint using the Anthropic SDK.
 * Returns a Server-Sent Events (SSE) stream so the client can display
 * tokens as they arrive.
 *
 * Falls back to a canned response when ANTHROPIC_API_KEY is not set
 * so the UI works in demo / development mode.
 */

export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getAnthropicClient, buildSystemPrompt, AI_MODEL, MAX_TOKENS, isAIEnabled } from '@/lib/ai/client';
import { track } from '@/lib/analytics/track';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

interface ChatMessage { role: 'user' | 'assistant'; content: string }

const bodySchema = z.object({
  message:  z.string().min(1).max(4000),
  subject:  z.string().optional(),
  history:  z.array(z.object({
    role:    z.enum(['user', 'assistant']),
    content: z.string().max(8000),
  })).max(20).default([]),
  context: z.object({
    courseId:    z.string().optional(),
    assignmentId: z.string().optional(),
    gradeLevel:  z.number().optional(),
  }).optional(),
});

// ─── demo responses when API key is absent ─────────────────────────��──────────

const DEMO_RESPONSES: Record<string, string> = {
  default:
    "Great question! Let me break this down for you.\n\nFirst, let's identify the core concept. The key idea here is to approach this step-by-step:\n\n1. **Understand the problem** — read it carefully and identify what's being asked\n2. **Identify relevant concepts** — what formulas or principles apply?\n3. **Work through it systematically** — one step at a time\n\nCan you tell me which specific part is giving you trouble? That will help me give you a more targeted explanation! 📚",
  quadratic:
    "Excellent — quadratic equations are a foundational topic! 🎯\n\nA quadratic equation has the form **ax² + bx + c = 0**. To solve it, you have three main methods:\n\n**1. Factoring** (fastest when it works)\n   x² + 5x + 6 = 0  →  (x + 2)(x + 3) = 0  →  x = -2 or x = -3\n\n**2. Quadratic Formula** (always works)\n   x = (-b ± √(b²-4ac)) / 2a\n\n**3. Completing the Square** (builds deep understanding)\n\nWhich method would you like to practice? Try solving **x² - 7x + 10 = 0** using factoring — what do you get?",
};

function getDemoResponse(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('quadratic') || lower.includes('equation') || lower.includes('factor')) {
    return DEMO_RESPONSES.quadratic;
  }
  return DEMO_RESPONSES.default;
}

// ─── SSE helpers ────────────────────────────���───────────────────────���─────────

function sseMessage(data: Record<string, unknown>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

// ─── handler ──────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<Response> {
  let session;
  try {
    session = await requireSession();
  } catch {
    return new Response('Unauthorized', { status: 401 });
  }

  const rl = await rateLimit('ai.tutor', session.sub, { limit: 30, windowSec: 3600 });
  if (!rl.allowed) {
    return new Response('Too many requests', { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  }

  let body;
  try {
    const raw = await request.json() as unknown;
    body = bodySchema.parse(raw);
  } catch {
    return new Response('Bad Request', { status: 400 });
  }

  if (session.schoolId) {
    track('ai.tutor_message', session.sub, session.schoolId, {
      subject: body.subject, historyLen: body.history.length,
    });
  }

  // ── Demo mode (no API key) ───────────────────────���─────────────────────────
  if (!isAIEnabled()) {
    const demoText = getDemoResponse(body.message);
    const encoder  = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue(encoder.encode(sseMessage({ type: 'meta', _demo: true })));
        const words = demoText.split(' ');
        for (const word of words) {
          controller.enqueue(encoder.encode(sseMessage({ type: 'delta', text: word + ' ' })));
          await new Promise(r => setTimeout(r, 30));
        }
        controller.enqueue(encoder.encode(sseMessage({ type: 'done', text: '' })));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type':  'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection':    'keep-alive',
        'X-Data-Source': 'demo',
      },
    });
  }

  // ── Real Anthropic streaming ─────────────────────────────────��─────────────
  const anthropic    = await getAnthropicClient();
  const systemPrompt = buildSystemPrompt('tutor', {
    subject:     body.subject,
    gradeLevel:  body.context?.gradeLevel,
  });

  const messages: ChatMessage[] = [
    ...body.history,
    { role: 'user', content: body.message },
  ];

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const anthropicStream = await anthropic.messages.stream({
          model:      AI_MODEL,
          max_tokens: MAX_TOKENS.tutor,
          system: [
            // cache_control is a prompt-caching preview field not yet in the SDK types
            { type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } } as { type: 'text'; text: string },
          ],
          messages,
        });

        for await (const chunk of anthropicStream) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(sseMessage({ type: 'delta', text: chunk.delta.text })));
          }
        }

        controller.enqueue(encoder.encode(sseMessage({ type: 'done', text: '' })));
      } catch (err) {
        logger.error('AI tutor stream failed', { error: err instanceof Error ? err.message : String(err) });
        controller.enqueue(encoder.encode(sseMessage({ type: 'error', text: 'Tutor service temporarily unavailable. Please try again.' })));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection':    'keep-alive',
    },
  });
}
