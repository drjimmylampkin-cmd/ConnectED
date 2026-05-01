/**
 * AI abstraction layer for rubric generation.
 *
 * The RubricAIProvider interface decouples the rubric feature from any specific
 * AI vendor. Swap `getProvider()` to route to Claude, OpenAI, Gemini, etc.
 * The mock implementation is used in dev/demo mode and as a safe fallback.
 */

// ─── Public interfaces ────────────────────────────────────────────────────────

export interface CriteriaSuggestion {
  title: string;
  description: string;
  weight: number; // 1–5 multiplier suggestion
}

export interface DescriptorSuggestion {
  levelId: string;
  text: string;
}

export interface IssueReport {
  key: string;   // `${criterionId}:${levelId}`
  issue: 'vague' | 'duplicate' | 'too_short' | 'inconsistent_scale';
  suggestion: string;
}

export interface RubricAIProvider {
  /** Suggest criteria for a rubric given assignment context. */
  suggestCriteria(params: {
    assignmentTitle: string;
    assignmentDescription: string;
    educationLevel: string;
    rubricType: string;
    numCriteria: number;
  }): Promise<CriteriaSuggestion[]>;

  /** Generate all level descriptors for one criterion. */
  generateDescriptors(params: {
    criterionTitle: string;
    criterionDescription: string;
    levels: Array<{ id: string; label: string; points: number }>;
    educationLevel: string;
  }): Promise<DescriptorSuggestion[]>;

  /** Scan descriptor texts and report quality issues. */
  detectIssues(params: {
    descriptors: Array<{ key: string; text: string }>;
  }): Promise<IssueReport[]>;
}

// ─── Mock provider (dev / demo) ───────────────────────────────────────────────

const MOCK_CRITERIA_BY_TYPE: Record<string, CriteriaSuggestion[]> = {
  essay: [
    { title: 'Thesis & Argument',      description: 'Clarity and persuasiveness of the central claim', weight: 3 },
    { title: 'Evidence & Analysis',    description: 'Quality and integration of supporting evidence',   weight: 3 },
    { title: 'Organization & Flow',    description: 'Logical structure and transitions',                weight: 2 },
    { title: 'Style & Voice',          description: 'Word choice, sentence variety, and tone',          weight: 1 },
    { title: 'Conventions',            description: 'Grammar, spelling, and formatting accuracy',       weight: 1 },
  ],
  project: [
    { title: 'Research & Sources',     description: 'Depth of research and quality of sources',        weight: 2 },
    { title: 'Content & Accuracy',     description: 'Factual correctness and depth of subject matter', weight: 3 },
    { title: 'Presentation & Design',  description: 'Visual clarity and professional presentation',    weight: 2 },
    { title: 'Creativity & Originality', description: 'Novel approaches and original thinking',        weight: 2 },
    { title: 'Conventions & Citations', description: 'Proper citations and formatting standards',      weight: 1 },
  ],
  discussion: [
    { title: 'Relevance & Depth',      description: 'On-topic contributions that extend the discussion', weight: 3 },
    { title: 'Critical Thinking',      description: 'Analysis, synthesis, and evaluation of ideas',      weight: 3 },
    { title: 'Responsiveness',         description: 'Engagement with peers\' contributions',             weight: 2 },
    { title: 'Communication Clarity',  description: 'Clear, concise, and respectful expression',         weight: 2 },
  ],
};

const DESCRIPTOR_TEMPLATES: Record<string, string[]> = {
  Exemplary:  [
    'Demonstrates exceptional mastery. Work consistently exceeds expectations in every respect.',
    'All required elements are present and executed with sophistication. Evidence of deep understanding.',
  ],
  Proficient: [
    'Demonstrates solid understanding. Work meets all major expectations with minor gaps.',
    'Most required elements are present and executed competently. Some areas could be strengthened.',
  ],
  Developing: [
    'Demonstrates partial understanding. Work meets some expectations but has notable gaps.',
    'Some required elements are present but inconsistently applied. Significant revision needed.',
  ],
  Beginning:  [
    'Demonstrates limited understanding. Work does not yet meet basic expectations.',
    'Few required elements are present. Fundamental revision or reteaching is needed.',
  ],
};

export const mockRubricAI: RubricAIProvider = {
  async suggestCriteria({ assignmentTitle, numCriteria }) {
    await delay(600);
    const lower = assignmentTitle.toLowerCase();
    const key = lower.includes('project') ? 'project'
              : lower.includes('discussion') ? 'discussion'
              : 'essay';
    return (MOCK_CRITERIA_BY_TYPE[key] ?? MOCK_CRITERIA_BY_TYPE.essay).slice(0, numCriteria);
  },

  async generateDescriptors({ criterionTitle, levels }) {
    await delay(800);
    return levels.map(level => {
      const pool = DESCRIPTOR_TEMPLATES[level.label] ?? DESCRIPTOR_TEMPLATES.Proficient;
      const base = pool[Math.floor(Math.random() * pool.length)];
      return {
        levelId: level.id,
        text: `[${criterionTitle}] ${base}`,
      };
    });
  },

  async detectIssues({ descriptors }) {
    await delay(500);
    const issues: IssueReport[] = [];
    const seen = new Map<string, string>();

    for (const { key, text } of descriptors) {
      if (text.trim().length < 20) {
        issues.push({ key, issue: 'too_short', suggestion: 'Add at least one complete sentence describing expected student performance.' });
        continue;
      }
      if (/\b(good|bad|nice|ok|okay)\b/i.test(text)) {
        issues.push({ key, issue: 'vague', suggestion: 'Replace vague adjectives (good, bad, nice) with observable, measurable behaviors.' });
      }
      const normalized = text.trim().toLowerCase().slice(0, 60);
      const dupeKey = [...seen.entries()].find(([, v]) => v === normalized)?.[0];
      if (dupeKey) {
        issues.push({ key, issue: 'duplicate', suggestion: `This descriptor is very similar to another cell. Differentiate performance levels more clearly.` });
      }
      seen.set(key, normalized);
    }
    return issues;
  },
};

// ─── Production provider (Claude) ────────────────────────────────────────────

async function claudeRubricAI(): Promise<RubricAIProvider> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic();

  return {
    async suggestCriteria({ assignmentTitle, assignmentDescription, educationLevel, rubricType, numCriteria }) {
      const msg = await client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: `You are an expert educator creating a ${rubricType} rubric for a ${educationLevel} assignment.

Assignment: "${assignmentTitle}"
Description: "${assignmentDescription}"

Suggest exactly ${numCriteria} rubric criteria. Return a JSON array:
[{ "title": string, "description": string, "weight": number (1–5) }]

Only return the JSON array, no other text.`,
        }],
      });
      const text = msg.content[0].type === 'text' ? msg.content[0].text : '[]';
      return JSON.parse(text) as CriteriaSuggestion[];
    },

    async generateDescriptors({ criterionTitle, criterionDescription, levels, educationLevel }) {
      const levelList = levels.map(l => `${l.label} (${l.points} pts)`).join(', ');
      const msg = await client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: `You are an expert educator writing rubric descriptors for a ${educationLevel} assignment.

Criterion: "${criterionTitle}"
Description: "${criterionDescription}"
Performance levels (high to low): ${levelList}

Write one descriptor per level describing observable student performance.
Return a JSON array in the same order as the levels:
[{ "levelId": "${levels.map(l => l.id).join('" | "')}", "text": string }]

Only return the JSON array, no other text.`,
        }],
      });
      const text = msg.content[0].type === 'text' ? msg.content[0].text : '[]';
      return JSON.parse(text) as DescriptorSuggestion[];
    },

    async detectIssues({ descriptors }) {
      return mockRubricAI.detectIssues({ descriptors });
    },
  };
}

// ─── Provider factory ─────────────────────────────────────────────────────────

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export async function getRubricAIProvider(): Promise<RubricAIProvider> {
  if (isDev() || !process.env.ANTHROPIC_API_KEY) return mockRubricAI;
  try {
    return await claudeRubricAI();
  } catch {
    console.warn('[rubric-ai] Failed to initialize Claude provider, using mock.');
    return mockRubricAI;
  }
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
