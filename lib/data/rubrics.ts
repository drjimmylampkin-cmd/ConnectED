/**
 * In-memory rubric store — rubrics, criteria, performance levels, descriptors.
 * Mirrors the Prisma schema shape; swap with db.* calls after db:migrate.
 */

export type RubricType    = 'analytic' | 'holistic' | 'single_point';
export type ScoringType   = 'weighted' | 'equal';

export interface Criterion {
  id: string;
  rubricId: string;
  title: string;
  description: string | null;
  weight: number;   // 1–10 multiplier (equal mode: all 1)
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceLevel {
  id: string;
  rubricId: string;
  label: string;    // e.g. "Excellent"
  points: number;   // e.g. 4
  order: number;    // 0 = highest
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Descriptor {
  id: string;
  rubricId: string;
  criterionId: string;
  levelId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface Rubric {
  id: string;
  schoolId: string;
  createdBy: string;         // userId
  title: string;
  description: string | null;
  type: RubricType;
  educationLevel: string;    // "9th Grade", "AP", "College", etc.
  scoringType: ScoringType;
  maxScore: number;          // computed + stored for quick display
  isTemplate: boolean;
  isPublished: boolean;
  assignmentId: string | null;  // optional LMS attachment
  version: number;
  createdAt: string;
  updatedAt: string;
}

// Full rubric with nested relations (API response shape)
export interface RubricFull extends Rubric {
  criteria:   Criterion[];
  levels:     PerformanceLevel[];
  descriptors: Descriptor[];
}

// ─── In-memory stores ─────────────────────────────────────────────────────────

export const RUBRICS:     Rubric[]          = [];
export const CRITERIA:    Criterion[]       = [];
export const LEVELS:      PerformanceLevel[]= [];
export const DESCRIPTORS: Descriptor[]      = [];

// ─── Seed data ────────────────────────────────────────────────────────────────

const agoDays = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const DEMO_RUBRIC_ID   = '00000000-0000-0000-0000-000000aab001';
const DEMO_SCHOOL_ID   = '00000000-0000-0000-0000-000000000099';
const DEMO_TEACHER_ID  = '00000000-0000-0000-0000-000000000002';

const demoCriteria: Criterion[] = [
  { id: 'rc-1', rubricId: DEMO_RUBRIC_ID, title: 'Thesis & Argument',      description: 'Clarity and strength of central claim',        weight: 3, order: 0, createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rc-2', rubricId: DEMO_RUBRIC_ID, title: 'Evidence & Support',      description: 'Use of textual evidence and analysis',          weight: 3, order: 1, createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rc-3', rubricId: DEMO_RUBRIC_ID, title: 'Organization & Flow',     description: 'Logical structure and paragraph transitions',   weight: 2, order: 2, createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rc-4', rubricId: DEMO_RUBRIC_ID, title: 'Style & Voice',           description: 'Word choice, sentence variety, and tone',       weight: 1, order: 3, createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rc-5', rubricId: DEMO_RUBRIC_ID, title: 'Conventions & Mechanics', description: 'Grammar, spelling, punctuation, and formatting', weight: 1, order: 4, createdAt: agoDays(5), updatedAt: agoDays(5) },
];

const demoLevels: PerformanceLevel[] = [
  { id: 'rl-1', rubricId: DEMO_RUBRIC_ID, label: 'Exemplary',    points: 4, order: 0, description: null, createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rl-2', rubricId: DEMO_RUBRIC_ID, label: 'Proficient',   points: 3, order: 1, description: null, createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rl-3', rubricId: DEMO_RUBRIC_ID, label: 'Developing',   points: 2, order: 2, description: null, createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rl-4', rubricId: DEMO_RUBRIC_ID, label: 'Beginning',    points: 1, order: 3, description: null, createdAt: agoDays(5), updatedAt: agoDays(5) },
];

const demoDescriptors: Descriptor[] = [
  // Thesis & Argument
  { id: 'rd-1',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-1', levelId: 'rl-1', text: 'Presents a sophisticated, specific thesis that is consistently supported throughout. Argument is nuanced and anticipates counterarguments.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-2',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-1', levelId: 'rl-2', text: 'Presents a clear, arguable thesis. Argument is logical and mostly consistent, though may lack full development in places.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-3',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-1', levelId: 'rl-3', text: 'Thesis is present but may be obvious, vague, or partially supported. Argument shows some inconsistency.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-4',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-1', levelId: 'rl-4', text: 'Thesis is missing, unclear, or purely descriptive. Little to no sustained argument is present.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  // Evidence & Support
  { id: 'rd-5',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-2', levelId: 'rl-1', text: 'Integrates varied, well-chosen evidence smoothly. Analysis clearly explains how evidence supports the argument.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-6',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-2', levelId: 'rl-2', text: 'Uses relevant evidence and provides adequate analysis. Some quotes may be dropped in without full integration.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-7',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-2', levelId: 'rl-3', text: 'Evidence is present but may be insufficient, general, or insufficiently analyzed. Summary replaces analysis at times.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-8',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-2', levelId: 'rl-4', text: 'Little or no relevant evidence. Claims are largely unsupported or rely on personal opinion without textual basis.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  // Organization
  { id: 'rd-9',  rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-3', levelId: 'rl-1', text: 'Logical structure enhances the argument. Transitions are varied and smooth. Introduction and conclusion are purposeful.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-10', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-3', levelId: 'rl-2', text: 'Clear structure with adequate transitions. Introduction and conclusion are present. Minor organizational lapses.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-11', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-3', levelId: 'rl-3', text: 'Some organizational structure is evident but inconsistent. Transitions are formulaic or missing in places.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-12', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-3', levelId: 'rl-4', text: 'Little discernible organization. Ideas appear random or disconnected. Transitions are absent.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  // Style
  { id: 'rd-13', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-4', levelId: 'rl-1', text: 'Precise, sophisticated word choice. Varied sentence structure enhances readability. Consistent, appropriate academic voice.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-14', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-4', levelId: 'rl-2', text: 'Generally appropriate word choice and sentence variety. Voice is mostly consistent with occasional informal lapses.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-15', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-4', levelId: 'rl-3', text: 'Word choice is basic or imprecise at times. Limited sentence variety. Voice shifts or is inconsistent.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-16', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-4', levelId: 'rl-4', text: 'Frequent imprecise or inappropriate word choice. Monotonous sentence structure. No distinct academic voice.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  // Conventions
  { id: 'rd-17', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-5', levelId: 'rl-1', text: 'Virtually error-free. Formatting follows all assignment guidelines. Any deviations are intentional stylistic choices.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-18', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-5', levelId: 'rl-2', text: 'Minor errors that do not impede understanding. Formatting mostly follows guidelines.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-19', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-5', levelId: 'rl-3', text: 'Several errors that occasionally interrupt the reading. Formatting partially follows guidelines.', createdAt: agoDays(5), updatedAt: agoDays(5) },
  { id: 'rd-20', rubricId: DEMO_RUBRIC_ID, criterionId: 'rc-5', levelId: 'rl-4', text: 'Frequent, distracting errors throughout. Formatting does not follow assignment guidelines.', createdAt: agoDays(5), updatedAt: agoDays(5) },
];

RUBRICS.push({
  id: DEMO_RUBRIC_ID, schoolId: DEMO_SCHOOL_ID, createdBy: DEMO_TEACHER_ID,
  title: 'AP English Persuasive Essay Rubric',
  description: 'Analytic rubric for evaluating persuasive essays in AP English Literature.',
  type: 'analytic', educationLevel: 'AP / 11th–12th Grade',
  scoringType: 'weighted', maxScore: 40,
  isTemplate: true, isPublished: true,
  assignmentId: null, version: 1,
  createdAt: agoDays(5), updatedAt: agoDays(1),
});

CRITERIA.push(...demoCriteria);
LEVELS.push(...demoLevels);
DESCRIPTORS.push(...demoDescriptors);

// ─── Query helpers ────────────────────────────────────────────────────────────

export function getRubricsBySchool(schoolId: string): Rubric[] {
  return RUBRICS.filter(r => r.schoolId === schoolId);
}

export function getRubricsByTeacher(teacherId: string): Rubric[] {
  return RUBRICS.filter(r => r.createdBy === teacherId);
}

export function getRubricById(id: string): RubricFull | undefined {
  const rubric = RUBRICS.find(r => r.id === id);
  if (!rubric) return undefined;
  return {
    ...rubric,
    criteria:    CRITERIA.filter(c => c.rubricId === id).sort((a, b) => a.order - b.order),
    levels:      LEVELS.filter(l => l.rubricId === id).sort((a, b) => a.order - b.order),
    descriptors: DESCRIPTORS.filter(d => d.rubricId === id),
  };
}

export function computeMaxScore(criteria: Criterion[], levels: PerformanceLevel[], scoringType: ScoringType): number {
  const maxPts = levels.length > 0 ? Math.max(...levels.map(l => l.points)) : 4;
  if (scoringType === 'equal') {
    return maxPts * criteria.length;
  }
  return criteria.reduce((sum, c) => sum + maxPts * c.weight, 0);
}
