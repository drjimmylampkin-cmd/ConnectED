/**
 * UI action registry — declarative catalog of every button/CTA action
 * the UI binds to. Used by <TrackedActionButton actionKey={...}/> to
 * resolve label, target, method, RBAC requirement, and confirmation
 * behavior at click time, and by tests to assert every production
 * action points at a real route or API.
 */

export type ActionMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'CLIENT_NAV';

export type ActionCategory =
  | 'navigation'
  | 'dashboard'
  | 'course'
  | 'assignment'
  | 'grading'
  | 'attendance'
  | 'message'
  | 'notification'
  | 'ai'
  | 'agent'
  | 'integrity'
  | 'upload'
  | 'integration'
  | 'admin'
  | 'accessibility';

export interface UiActionContract {
  key: string;
  label: string;
  category: ActionCategory;
  description: string;
  /** Client-side navigation target (CLIENT_NAV only). May include :param placeholders. */
  route?: string;
  /** Server API target (any non-CLIENT_NAV method). May include :param placeholders. */
  api?: string;
  method: ActionMethod;
  requiredPermission?: {
    resource: string;
    action: string;
    scope: 'own' | 'school' | 'global';
  };
  requiresConfirmation?: boolean;
  tracksAnalytics: boolean;
  productionReady: boolean;
  /** Surfaced via title/aria-disabled when the button is disabled. */
  disabledReason?: string;
}

export const UI_ACTIONS: UiActionContract[] = [
  // ── Navigation ────────────────────────────────────────────────
  {
    key: 'nav.student',
    label: 'Student Dashboard',
    category: 'navigation',
    description: 'Navigate to the student dashboard.',
    route: '/student',
    method: 'CLIENT_NAV',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'own' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'nav.teacher',
    label: 'Teacher Dashboard',
    category: 'navigation',
    description: 'Navigate to the teacher dashboard.',
    route: '/teacher',
    method: 'CLIENT_NAV',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'nav.parent',
    label: 'Parent Dashboard',
    category: 'navigation',
    description: 'Navigate to the parent dashboard.',
    route: '/parent',
    method: 'CLIENT_NAV',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'own' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'nav.counselor',
    label: 'Counselor Dashboard',
    category: 'navigation',
    description: 'Navigate to the counselor dashboard.',
    route: '/counselor',
    method: 'CLIENT_NAV',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'nav.integrity',
    label: 'Integrity Center',
    category: 'navigation',
    description: 'Navigate to the integrity center.',
    route: '/integrity',
    method: 'CLIENT_NAV',
    requiredPermission: { resource: 'integrity', action: 'read', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'nav.tutor',
    label: 'AI Tutor',
    category: 'navigation',
    description: 'Navigate to the AI tutor.',
    route: '/tutor',
    method: 'CLIENT_NAV',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'own' },
    tracksAnalytics: true,
    productionReady: true,
  },

  // ── Assignment ────────────────────────────────────────────────
  {
    key: 'assignment.start',
    label: 'Start Assignment',
    category: 'assignment',
    description: 'Open an assignment attempt.',
    route: '/courses/:courseId/assignments/:id',
    method: 'CLIENT_NAV',
    requiredPermission: { resource: 'assignment', action: 'read', scope: 'own' },
    tracksAnalytics: true,
    productionReady: false,
    disabledReason: 'Assignment detail page is still being wired; use the course page for now.',
  },

  // ── Grading ───────────────────────────────────────────────────
  {
    key: 'grading.save',
    label: 'Save Grade',
    category: 'grading',
    description: 'Persist a teacher grade/feedback/rubric update.',
    api: '/api/grading/submissions/:submissionId',
    method: 'PATCH',
    requiredPermission: { resource: 'grade', action: 'write', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'grading.return',
    label: 'Return Submission',
    category: 'grading',
    description: 'Return graded submission to the student and notify them.',
    api: '/api/grading/submissions/:submissionId/return',
    method: 'POST',
    requiredPermission: { resource: 'submission', action: 'grade', scope: 'school' },
    requiresConfirmation: true,
    tracksAnalytics: true,
    productionReady: true,
  },

  // ── AI ────────────────────────────────────────────────────────
  {
    key: 'ai.tutor.submit',
    label: 'Ask Tutor',
    category: 'ai',
    description: 'Submit a tutor question to the context-grounded AI tutor.',
    api: '/api/ai/tutor',
    method: 'POST',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'own' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'ai.agent.run',
    label: 'Run Agent',
    category: 'agent',
    description: 'Run an approved AI agent workflow.',
    api: '/api/ai/agents/run',
    method: 'POST',
    requiredPermission: { resource: 'ai', action: 'use', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },

  // ── Integrity ─────────────────────────────────────────────────
  {
    key: 'integrity.review',
    label: 'Review Integrity Report',
    category: 'integrity',
    description: 'Submit a teacher/admin review for an AI or plagiarism report.',
    api: '/api/integrity/reviews',
    method: 'POST',
    requiredPermission: { resource: 'integrity', action: 'override', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },

  // ── Upload ────────────────────────────────────────────────────
  {
    key: 'upload.create',
    label: 'Upload File',
    category: 'upload',
    description: 'Upload a file and persist UploadedFile metadata.',
    api: '/api/uploads',
    method: 'POST',
    requiredPermission: { resource: 'upload', action: 'write', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },

  // ── Integration ───────────────────────────────────────────────
  {
    key: 'integration.status',
    label: 'Check Integrations',
    category: 'integration',
    description: 'View safe integration status without exposing secrets.',
    api: '/api/integrations/status',
    method: 'GET',
    requiredPermission: { resource: 'integration', action: 'read', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },

  // ── Intelligence ──────────────────────────────────────────────
  {
    key: 'intelligence.business.run',
    label: 'Run Business Intelligence',
    category: 'admin',
    description: 'Run the business intelligence engine for this school.',
    api: '/api/intelligence/business',
    method: 'GET',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },
  {
    key: 'intelligence.recommendations',
    label: 'Get Recommendations',
    category: 'admin',
    description: 'Fetch ranked recommendations across the latest intelligence snapshots.',
    api: '/api/intelligence/recommendations',
    method: 'GET',
    requiredPermission: { resource: 'analytics', action: 'read', scope: 'school' },
    tracksAnalytics: true,
    productionReady: true,
  },
];
