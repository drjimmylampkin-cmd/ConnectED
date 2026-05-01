/**
 * In-memory discussion store — prompts, posts, replies.
 * Tied to the existing COURSES and COURSE_UNITS from lib/data/courses.ts.
 * Swap with Prisma calls after db:migrate.
 */

export type DiscussionType = 'discussion' | 'reflection' | 'debate' | 'q_and_a';
export type PostStatus     = 'draft' | 'submitted' | 'graded' | 'flagged';

export interface RubricCriterion {
  name: string;
  points: number;
  description: string;
}

export interface DiscussionPrompt {
  id: string;
  courseId: string;
  unitId: string | null;
  assignmentId: string | null;  // linked gradebook assignment (optional)
  title: string;
  body: string;              // Rich prompt text
  type: DiscussionType;
  minWords: number;          // Minimum word count for initial post
  peerRepliesRequired: number;
  dueAt: string | null;
  pointsPossible: number;
  rubric: RubricCriterion[];
  isPublished: boolean;
  isPinned: boolean;
  createdBy: string;         // teacherId
  createdAt: string;
  updatedAt: string;
}

export interface DiscussionPost {
  id: string;
  promptId: string;
  courseId: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  body: string;
  wordCount: number;
  isExampleHigh: boolean;    // Pinned as high-quality exemplar
  isExampleLow: boolean;     // Pinned as low-quality example (teacher view only)
  score: number | null;
  feedback: string | null;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DiscussionReply {
  id: string;
  postId: string;
  promptId: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  body: string;
  createdAt: string;
  updatedAt: string;
}

// ─── In-memory stores ─────────────────────────────────────────────────────────

export const DISCUSSION_PROMPTS: DiscussionPrompt[] = [];
export const DISCUSSION_POSTS:   DiscussionPost[]   = [];
export const DISCUSSION_REPLIES: DiscussionReply[]  = [];

// ─── Shared rubric (used across all prompts by default) ───────────────────────

const STANDARD_RUBRIC: RubricCriterion[] = [
  {
    name: 'Critical Thinking',
    points: 4,
    description: 'Response demonstrates deep analysis, original insight, and goes beyond surface-level summary.',
  },
  {
    name: 'Evidence & Support',
    points: 3,
    description: 'Claims are backed by specific examples from readings, data, or prior knowledge.',
  },
  {
    name: 'Clarity & Writing',
    points: 2,
    description: 'Ideas are expressed clearly, concisely, and with appropriate academic language.',
  },
  {
    name: 'Peer Engagement',
    points: 1,
    description: 'Replies to peers are substantive, respectful, and advance the conversation.',
  },
];

// ─── Seed data ────────────────────────────────────────────────────────────────

const ago = (d: number, h = 0) =>
  new Date(Date.now() - d * 86_400_000 - h * 3_600_000).toISOString();
const future = (d: number) =>
  new Date(Date.now() + d * 86_400_000).toISOString();

const MATH_COURSE  = '00000000-0000-0000-0000-000000000031';
const ELA_COURSE   = '00000000-0000-0000-0000-000000000032';
const BIO_COURSE   = '00000000-0000-0000-0000-000000000033';
const MATH_UNIT1   = '00000000-0000-0000-0000-000000000041';
const MATH_UNIT2   = '00000000-0000-0000-0000-000000000042';
const ELA_UNIT1    = '00000000-0000-0000-0000-000000000043';
const TEACHER_ID   = '00000000-0000-0000-0000-000000000002';
const STUDENT_1    = '00000000-0000-0000-0000-000000000001'; // Jordan Williams
const STUDENT_2    = '00000000-0000-0000-0000-000000000005'; // Marcus Johnson
const STUDENT_3    = '00000000-0000-0000-0000-000000000006'; // Aaliyah Davis

// ── Algebra II: 2 prompts ─────────────────────────────────────────────────────

DISCUSSION_PROMPTS.push(
  {
    id: 'dp-math-01',
    courseId: MATH_COURSE, unitId: MATH_UNIT1, assignmentId: null,
    title: 'Real-World Quadratics: Where Do You See Them?',
    body: `Quadratic functions appear throughout the real world — from the arc of a basketball to the profit curves of businesses.

**Your task:** Identify a specific real-world situation that is modeled by a quadratic function. Explain:
1. What is the independent variable (x) and what does it represent?
2. What is the dependent variable (y) and what does it represent?
3. Why is this relationship quadratic rather than linear? (Hint: think about when the rate of change itself is changing.)
4. What is the practical meaning of the vertex in your context?

**Minimum:** 150 words. Include a specific numeric example if possible.`,
    type: 'discussion', minWords: 150, peerRepliesRequired: 2,
    dueAt: future(4), pointsPossible: 10,
    rubric: STANDARD_RUBRIC,
    isPublished: true, isPinned: false, createdBy: TEACHER_ID,
    createdAt: ago(7), updatedAt: ago(7),
  },
  {
    id: 'dp-math-02',
    courseId: MATH_COURSE, unitId: MATH_UNIT2, assignmentId: null,
    title: 'Reflection: The Remainder Theorem — What Does It Really Mean?',
    body: `You have now studied the Remainder Theorem, which states: when a polynomial P(x) is divided by (x − a), the remainder equals P(a).

**Reflect on the following:**
- Before this unit, how did you think about polynomial division? What was confusing?
- In your own words, explain why the Remainder Theorem is "shortcut" for evaluating polynomials.
- Give one example where this shortcut saves significant work compared to long division.
- What is still unclear to you about polynomial functions? What question would you want answered?

This is a reflection, not a test — honesty about confusion is valued and graded.`,
    type: 'reflection', minWords: 120, peerRepliesRequired: 1,
    dueAt: future(6), pointsPossible: 8,
    rubric: STANDARD_RUBRIC,
    isPublished: true, isPinned: false, createdBy: TEACHER_ID,
    createdAt: ago(3), updatedAt: ago(3),
  },
);

// ── AP English: 3 prompts ─────────────────────────────────────────────────────

DISCUSSION_PROMPTS.push(
  {
    id: 'dp-ela-01',
    courseId: ELA_COURSE, unitId: ELA_UNIT1, assignmentId: null,
    title: 'Rhetorical Analysis: Does Ethos Trump Logos?',
    body: `In *Letter from Birmingham Jail*, Martin Luther King Jr. addresses eight clergymen who criticized his direct-action campaign as "unwise and untimely."

**Discussion prompt:**
King employs ethos, pathos, and logos simultaneously. Some scholars argue that his ethical credibility (ethos) is what makes his logical arguments (logos) persuasive — that the audience would not trust the reasoning without first trusting the man.

**Respond to:** Do you agree that ethos is the foundation upon which the other appeals rest? Or can a speaker with weak credibility still make a compelling logical argument? Use specific passages from the Letter to defend your position.

**Debate format:** After posting, you must reply to at least one peer who holds the *opposite* view from yours.`,
    type: 'debate', minWords: 200, peerRepliesRequired: 2,
    dueAt: future(5), pointsPossible: 15,
    rubric: [
      { name: 'Argument & Thesis',    points: 5, description: 'Clear, defensible position with a specific claim.' },
      { name: 'Textual Evidence',     points: 4, description: 'Quotes are integrated and analyzed, not just dropped in.' },
      { name: 'Rhetorical Awareness', points: 3, description: 'Response demonstrates understanding of the three appeals.' },
      { name: 'Peer Debate Quality',  points: 3, description: 'Reply substantively challenges or extends a peer\'s argument.' },
    ],
    isPublished: true, isPinned: true, createdBy: TEACHER_ID,
    createdAt: ago(10), updatedAt: ago(10),
  },
  {
    id: 'dp-ela-02',
    courseId: ELA_COURSE, unitId: ELA_UNIT1, assignmentId: null,
    title: 'Quick Question: What Is the Difference Between Tone and Mood?',
    body: `Many students use tone and mood interchangeably. This Q&A prompt is your chance to work through the distinction.

**Post your answer to:** In one concise paragraph, define "tone" and "mood" as rhetorical terms. Then give a single sentence from any text we have read this semester that shifts mood without shifting tone (or vice versa), and explain how.

Keep it tight — this one is graded on precision, not length. Aim for 80–120 words.`,
    type: 'q_and_a', minWords: 80, peerRepliesRequired: 1,
    dueAt: future(2), pointsPossible: 5,
    rubric: [
      { name: 'Accuracy of Definitions', points: 2, description: 'Both terms correctly and precisely defined.' },
      { name: 'Example Quality',         points: 2, description: 'Chosen sentence clearly illustrates the distinction.' },
      { name: 'Conciseness',             points: 1, description: 'Response stays within the word limit without sacrificing clarity.' },
    ],
    isPublished: true, isPinned: false, createdBy: TEACHER_ID,
    createdAt: ago(4), updatedAt: ago(4),
  },
  {
    id: 'dp-ela-03',
    courseId: ELA_COURSE, unitId: null, assignmentId: null,
    title: 'Synthesis: Can Rhetoric Be Unethical?',
    body: `You have now studied several classic examples of persuasive rhetoric. As we move into the synthesis unit, consider the ethics of persuasion itself.

**Prompt:** Is there such a thing as "too persuasive"? Can the same rhetorical techniques that make King's *Letter* powerful be used for harmful ends? Using at least two examples — one from our course readings and one from contemporary life — argue whether rhetoric is inherently neutral or can be morally good or bad based on intent and effect.

This should be your most developed post of the semester. Aim for 250+ words.`,
    type: 'discussion', minWords: 250, peerRepliesRequired: 2,
    dueAt: future(10), pointsPossible: 20,
    rubric: STANDARD_RUBRIC,
    isPublished: false, isPinned: false, createdBy: TEACHER_ID,
    createdAt: ago(1), updatedAt: ago(1),
  },
);

// ── AP Biology: 2 prompts ─────────────────────────────────────────────────────

DISCUSSION_PROMPTS.push(
  {
    id: 'dp-bio-01',
    courseId: BIO_COURSE, unitId: null, assignmentId: null,
    title: 'Natural Selection vs. Genetic Drift — When Does Chance Outrun Fitness?',
    body: `Natural selection acts on variation in fitness — traits that aid survival and reproduction become more common. But evolution doesn't always follow this script.

**Discuss:** Describe a scenario in which genetic drift could cause a *less fit* allele to become fixed in a population. What conditions (population size, isolation, chance events) would have to be present?

Then respond to a peer's scenario by analyzing whether natural selection would eventually reverse the drift, or whether the drift effect could be permanent. Use specific biological vocabulary (bottleneck, founder effect, allele frequency, fixation).

Minimum: 180 words for your initial post.`,
    type: 'debate', minWords: 180, peerRepliesRequired: 2,
    dueAt: future(5), pointsPossible: 12,
    rubric: STANDARD_RUBRIC,
    isPublished: true, isPinned: false, createdBy: TEACHER_ID,
    createdAt: ago(8), updatedAt: ago(8),
  },
  {
    id: 'dp-bio-02',
    courseId: BIO_COURSE, unitId: null, assignmentId: null,
    title: 'Lab Reflection: Osmosis & Tonicity',
    body: `After completing the osmosis lab, reflect on the results:

1. Did your potato/dialysis tube results match the predictions you made before the lab? If not, where did your predictions fail and why?
2. The concept of water potential (Ψ = Ψs + Ψp) governs osmosis direction. In plain language, explain why water moves from high potential to low potential — without just restating the definition.
3. If you were to redesign one part of the lab procedure to reduce error, what would you change and why?

Your reflection should show that you engaged critically with the data, not just the procedure.`,
    type: 'reflection', minWords: 150, peerRepliesRequired: 1,
    dueAt: future(3), pointsPossible: 10,
    rubric: STANDARD_RUBRIC,
    isPublished: true, isPinned: false, createdBy: TEACHER_ID,
    createdAt: ago(2), updatedAt: ago(2),
  },
);

// ─── Seed posts (exemplars) ───────────────────────────────────────────────────

DISCUSSION_POSTS.push(
  // MATH-01: High-quality post ✓
  {
    id: 'post-m1-high',
    promptId: 'dp-math-01', courseId: MATH_COURSE,
    authorId: STUDENT_1, authorName: 'Jordan Williams', authorRole: 'student',
    body: `I found a great example in the context of e-commerce pricing. Suppose an online store sells custom notebooks. If they price each notebook at x dollars, market research shows they can sell (200 − 4x) notebooks per week. Total revenue R is therefore:

R(x) = x · (200 − 4x) = 200x − 4x²

This is quadratic because revenue increases as price rises (more income per unit) but simultaneously decreases as higher prices drive away buyers — these two competing forces create the parabolic shape.

The vertex gives the price that maximizes revenue. Using x = −b/2a = −200/(2·−4) = $25. So $25 is the optimal price, generating R(25) = 200(25) − 4(625) = $2,500 per week.

What makes this quadratic rather than linear is the demand elasticity term: as x increases by $1, quantity sold drops by 4 units, so revenue changes at a non-constant rate. A linear model would assume revenue just keeps rising, which is unrealistic.`,
    wordCount: 168, isExampleHigh: true, isExampleLow: false,
    score: 10, feedback: 'Excellent — specific equation, vertex calculation, and clear explanation of why the relationship is quadratic rather than linear. This is exactly the depth we\'re looking for.',
    status: 'graded', createdAt: ago(6), updatedAt: ago(5),
  },
  // MATH-01: Low-quality post ✗
  {
    id: 'post-m1-low',
    promptId: 'dp-math-01', courseId: MATH_COURSE,
    authorId: STUDENT_2, authorName: 'Marcus Johnson', authorRole: 'student',
    body: `Quadratics appear in sports when you throw a ball. The ball goes up then comes down. That's a parabola. The vertex is the highest point. I think this is quadratic because of gravity. Real world examples include basketball and soccer.`,
    wordCount: 43, isExampleHigh: false, isExampleLow: true,
    score: 3, feedback: 'Below minimum word count (43 vs. 150 required). While you correctly identified projectile motion, there is no independent/dependent variable defined, no numeric example, and the explanation of *why* this is quadratic (rather than linear) is missing. Please revise.',
    status: 'graded', createdAt: ago(6), updatedAt: ago(5),
  },
  // ELA-01: High-quality debate post ✓
  {
    id: 'post-e1-high',
    promptId: 'dp-ela-01', courseId: ELA_COURSE,
    authorId: STUDENT_1, authorName: 'Jordan Williams', authorRole: 'student',
    body: `I strongly agree that ethos is foundational — without it, King's logos collapses. King establishes his credibility immediately by situating himself as "a fellow clergyman and a Christian brother," acknowledging his audience's authority before challenging it. This calculated ethos move is what allows the logical argument that follows (the four-step direct action process) to be heard rather than dismissed.

Consider the passage where King lists the injustices endured: "when you have seen vicious mobs lynch your mothers and fathers at will and drown your sisters and brothers at whim." This is pathos, but it only lands because ethos has already made the audience trust that King is not exaggerating. A speaker with damaged credibility making the same claim would be accused of melodrama.

That said, I think ethos *enables* logos rather than replacing it. The Letter works because all three appeals reinforce each other. Ethos opens the door; logos walks through it. A speaker with strong ethos but weak reasoning (or vice versa) would still fail — as we saw in our analysis of the segregationist rebuttals, which had institutional credibility but circular logic.`,
    wordCount: 212, isExampleHigh: true, isExampleLow: false,
    score: 14, feedback: null,
    status: 'submitted', createdAt: ago(9), updatedAt: ago(9),
  },
  // BIO-01: High-quality post ✓
  {
    id: 'post-b1-high',
    promptId: 'dp-bio-01', courseId: BIO_COURSE,
    authorId: STUDENT_3, authorName: 'Aaliyah Davis', authorRole: 'student',
    body: `A classic scenario where genetic drift overpowers natural selection is the founder effect in island populations. Imagine a population of beetles where 95% carry a green allele (advantageous for camouflage) and 5% carry a brown allele. If a storm randomly carries 8 beetles to a new island — and by chance, 5 of those 8 are brown — the founding population is now 62.5% brown even though brown is *less fit*.

In this small founding population (N = 8), the effective population size is so low that the sampling error of genetic drift vastly exceeds the selection pressure. Selection acts probabilistically over generations; drift can produce fixation in just a few generations when N is tiny.

Over time, if the island's environment actually favors green (as the mainland does), natural selection would theoretically increase green frequency — but if drift fixes brown before the green can recover (fixation occurs when p = 1.0 for one allele), the fix is permanent unless mutation re-introduces the green allele or migration brings it in from outside.

So drift can absolutely produce permanent outcomes that selection alone would never predict. This is why conservation biology prioritizes population size — below a minimum viable population, genetic drift overwhelms fitness-based evolution entirely.`,
    wordCount: 224, isExampleHigh: true, isExampleLow: false,
    score: null, feedback: null,
    status: 'submitted', createdAt: ago(7), updatedAt: ago(7),
  },
);

// ─── Seed replies ─────────────────────────────────────────────────────────────

DISCUSSION_REPLIES.push(
  {
    id: 'reply-001',
    postId: 'post-m1-high', promptId: 'dp-math-01',
    authorId: STUDENT_3, authorName: 'Aaliyah Davis', authorRole: 'student',
    body: 'Really clear example Jordan! I used projectile motion but I like how yours shows the business angle. Did you consider that the demand curve might not actually be perfectly linear? Real demand is often more complex than (200 - 4x), which would make the model nonlinear even at higher levels.',
    createdAt: ago(5), updatedAt: ago(5),
  },
  {
    id: 'reply-002',
    postId: 'post-m1-high', promptId: 'dp-math-01',
    authorId: TEACHER_ID, authorName: 'Ms. Rodriguez', authorRole: 'teacher',
    body: 'Aaliyah raises an excellent point — this is called the "linear demand assumption" in economics and it\'s a simplification. Jordan, for your next step: what would the revenue function look like if demand were quadratic itself (e.g., Q = 200 − x²)? What degree polynomial would R(x) become?',
    createdAt: ago(4), updatedAt: ago(4),
  },
  {
    id: 'reply-003',
    postId: 'post-e1-high', promptId: 'dp-ela-01',
    authorId: STUDENT_2, authorName: 'Marcus Johnson', authorRole: 'student',
    body: 'I actually disagree Jordan — I think logos can stand alone. Consider legal briefs: lawyers can write purely logical arguments that are persuasive regardless of the lawyer\'s personal ethos. The structure of the argument carries the weight. Maybe King\'s context (civil rights, clergy audience) makes ethos especially important, but that doesn\'t mean it\'s universally foundational.',
    createdAt: ago(8), updatedAt: ago(8),
  },
  {
    id: 'reply-004',
    postId: 'post-b1-high', promptId: 'dp-bio-01',
    authorId: TEACHER_ID, authorName: 'Mr. Thompson', authorRole: 'teacher',
    body: 'Excellent application of the founder effect, Aaliyah. One clarification: you mention fixation "if drift fixes brown before the green can recover" — can you explain what specific condition would allow green to re-enter after fixation? Think about what sources of allele frequency change we\'ve discussed.',
    createdAt: ago(6), updatedAt: ago(6),
  },
);

// ─── Query helpers ────────────────────────────────────────────────────────────

export function getPromptsByCourse(courseId: string): DiscussionPrompt[] {
  return DISCUSSION_PROMPTS
    .filter(p => p.courseId === courseId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getPostsByPrompt(promptId: string): DiscussionPost[] {
  return DISCUSSION_POSTS
    .filter(p => p.promptId === promptId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export function getRepliesByPost(postId: string): DiscussionReply[] {
  return DISCUSSION_REPLIES
    .filter(r => r.postId === postId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export function getPromptById(id: string): DiscussionPrompt | undefined {
  return DISCUSSION_PROMPTS.find(p => p.id === id);
}

export function getPostById(id: string): DiscussionPost | undefined {
  return DISCUSSION_POSTS.find(p => p.id === id);
}

export function getParticipationStats(promptId: string) {
  const posts    = getPostsByPrompt(promptId);
  const replies  = DISCUSSION_REPLIES.filter(r => r.promptId === promptId);
  const students = [...new Set(
    [...posts, ...replies].filter(x => x.authorRole === 'student').map(x => x.authorId)
  )];
  return {
    postCount:    posts.length,
    replyCount:   replies.length,
    studentCount: students.length,
    avgWordCount: posts.length > 0
      ? Math.round(posts.reduce((s, p) => s + p.wordCount, 0) / posts.length)
      : 0,
  };
}
