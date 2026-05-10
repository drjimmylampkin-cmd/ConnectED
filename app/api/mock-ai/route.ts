import { NextRequest, NextResponse } from 'next/server';
import { requireSession, AuthError } from '@/lib/auth/session';
import { err } from '@/lib/api/response';

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

function rejectInProd(): NextResponse | null {
  if (!isDemoMode) {
    return NextResponse.json({ error: 'Demo AI route is unavailable unless NEXT_PUBLIC_DEMO_MODE=true' }, { status: 404 });
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    await requireSession();
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    return NextResponse.json(err('Unauthorized'), { status: 401 });
  }
  const guard = rejectInProd();
  if (guard) return guard;

  const type = request.nextUrl.searchParams.get('type') || 'study-plan';

  const responses: Record<string, object> = {
    'study-plan': {
      plan: [
        {
          id: 'ai-sp-1',
          subject: 'Mathematics',
          topic: 'Quadratic Equations',
          estimatedMinutes: 45,
          reason: 'Recent quiz score of 78% indicates gaps in factoring techniques.',
          activities: ['Review discriminant formula', 'Practice 10 factoring problems', 'Watch video: Completing the square'],
          priority: 'high',
          masteryTarget: 85,
        },
        {
          id: 'ai-sp-2',
          subject: 'Science',
          topic: 'Cell Division - Meiosis',
          estimatedMinutes: 35,
          reason: 'Upcoming lab requires understanding of meiosis stages.',
          activities: ['Read textbook section 4.3', 'Label meiosis diagram', 'Complete practice worksheet'],
          priority: 'high',
          masteryTarget: 80,
        },
        {
          id: 'ai-sp-3',
          subject: 'Spanish',
          topic: 'Preterite vs Imperfect',
          estimatedMinutes: 25,
          reason: 'Missing vocabulary assignment — catching up builds foundation.',
          activities: ['Flashcard drill (20 min)', 'Write 5 sentences using each tense'],
          priority: 'medium',
          masteryTarget: 75,
        },
      ],
      generatedAt: '2026-04-11T08:00:00Z',
      model: 'connected-ai-tutor-v1',
    },

    'drills': {
      drills: [
        {
          id: 'ai-drill-1',
          subject: 'Mathematics',
          topic: 'Quadratic Equations',
          questions: [
            { q: 'Solve: x² + 5x + 6 = 0', options: ['x = -2, -3', 'x = 2, 3', 'x = -1, -6', 'x = 1, 6'], answer: 0, hint: 'Factor: (x+2)(x+3) = 0' },
            { q: 'What is the discriminant of 2x² - 4x + 1 = 0?', options: ['8', '12', '16', '4'], answer: 0, hint: 'b² - 4ac = 16 - 8 = 8' },
            { q: 'Solve using quadratic formula: x² - 6x + 5 = 0', options: ['x = 1, 5', 'x = -1, -5', 'x = 2, 3', 'x = -2, 3'], answer: 0, hint: 'x = (6 ± √16) / 2' },
          ],
          difficulty: 'medium',
          estimatedMinutes: 15,
        },
        {
          id: 'ai-drill-2',
          subject: 'English',
          topic: 'Literary Devices',
          questions: [
            { q: '"The wind whispered through the trees" is an example of:', options: ['Personification', 'Metaphor', 'Simile', 'Alliteration'], answer: 0, hint: 'Giving human qualities to non-human things' },
            { q: 'Which device compares using "like" or "as"?', options: ['Simile', 'Metaphor', 'Hyperbole', 'Irony'], answer: 0, hint: 'Direct comparison with connector words' },
          ],
          difficulty: 'easy',
          estimatedMinutes: 10,
        },
      ],
      generatedAt: '2026-04-11T08:00:00Z',
      model: 'connected-ai-tutor-v1',
    },

    'translate': {
      translations: [
        { original: 'Complete problems 1-20 from Chapter 5.', translated: 'Completa los problemas 1-20 del Capítulo 5.', fromLocale: 'en', toLocale: 'es', confidence: 0.97 },
        { original: 'The midterm exam covers chapters 1 through 5.', translated: 'El examen parcial cubre los capítulos 1 al 5.', fromLocale: 'en', toLocale: 'es', confidence: 0.98 },
      ],
      model: 'connected-translate-v1',
    },

    'transcript': {
      transcript: {
        sessionId: 'session-1',
        segments: [
          { start: 0, end: 15, speaker: 'Ms. Rodriguez', text: 'Good morning class. Today we will review quadratic equations.' },
          { start: 16, end: 30, speaker: 'Ms. Rodriguez', text: 'Remember, the standard form is ax squared plus bx plus c equals zero.' },
          { start: 31, end: 45, speaker: 'Student', text: 'Can you explain when to use factoring versus the quadratic formula?' },
          { start: 46, end: 75, speaker: 'Ms. Rodriguez', text: 'Great question. Use factoring when the equation factors neatly. Use the formula when factoring is difficult or when you need exact answers.' },
        ],
        language: 'en',
        duration: 75,
        generatedAt: '2026-04-11T09:30:00Z',
      },
      model: 'connected-asr-v1',
    },

    'asl': {
      asl: {
        videoUrl: 'https://example.com/asl/mock-placeholder.mp4',
        thumbnailUrl: 'https://example.com/asl/mock-thumb.jpg',
        text: 'Welcome to today\'s mathematics class on quadratic equations.',
        confidence: 0.85,
        duration: 12,
        signCount: 8,
        model: 'connected-asl-v1',
        note: 'This is a placeholder. In production, this would link to pre-recorded ASL interpretation videos.',
      },
    },
  };

  const data = responses[type];
  if (!data) {
    return NextResponse.json(
      { error: 'Unknown type. Valid values: study-plan, drills, translate, transcript, asl' },
      { status: 400 }
    );
  }
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const guard = rejectInProd();
  if (guard) return guard;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const type = (typeof body?.type === 'string' ? body.type : 'study-plan');

  if (type === 'translate') {
    const text = typeof body.text === 'string' ? body.text : 'Hello, student!';
    const targetLocale = typeof body.targetLocale === 'string' ? body.targetLocale : 'es';
    const fromLocale = typeof body.fromLocale === 'string' ? body.fromLocale : 'en';
    const translations: Record<string, string> = {
      es: '¡Hola, estudiante!',
      ar: 'مرحبا أيها الطالب!',
    };
    return NextResponse.json({
      original: text,
      translated: translations[targetLocale] ?? text,
      fromLocale,
      toLocale: targetLocale,
      confidence: 0.95,
      model: 'connected-translate-v1',
    });
  }

  return NextResponse.json({
    message: 'Mock AI endpoint',
    received: body,
    model: 'connected-ai-tutor-v1',
    generatedAt: new Date().toISOString(),
  });
}
