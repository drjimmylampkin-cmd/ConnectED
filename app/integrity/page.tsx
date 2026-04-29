'use client';

import { useState } from 'react';
import {
  ShieldAlert, Bot, AlertTriangle, CheckCircle, Info,
  FileText, Search, ChevronDown, ChevronUp,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

// Mock integrity reports for demo
const MOCK_AI_REPORTS = [
  {
    id: 'r1', studentName: 'Jordan M.', courseTitle: 'AP English Literature', assignmentTitle: 'The Great Gatsby Analysis',
    aiProbability: 78.3, riskLevel: 'high', confidenceLevel: 'medium',
    status: 'pending', createdAt: new Date(Date.now() - 3600000).toISOString(),
    explanation: 'This submission shows several patterns commonly associated with AI-generated text, particularly unusually consistent sentence length variance and high vocabulary predictability. These are probabilistic signals and should be verified.',
    signals: { perplexityScore: 0.81, burstinessScore: 0.72, stylometricScore: 0.68, vocabularyRichnessScore: 0.75, sentenceLengthVariance: 0.79, writingHistoryDeviation: 0.62 },
    flaggedExcerpts: [
      { text: 'The green light at the end of Daisy\'s dock represents Gatsby\'s unattainable dreams and the broader American Dream itself.', score: 0.84, reason: 'Unusually predictable word choice' },
    ],
    recommendations: ['Review the student\'s previous submissions for style comparison', 'Ask the student to discuss specific passages in a brief conversation', 'Consider an oral defense for this type of assignment'],
  },
  {
    id: 'r2', studentName: 'Casey L.', courseTitle: 'Creative Writing', assignmentTitle: 'Short Story: Identity',
    aiProbability: 62.1, riskLevel: 'medium', confidenceLevel: 'medium',
    status: 'reviewed', createdAt: new Date(Date.now() - 86400000).toISOString(),
    explanation: 'Moderate AI-like patterns detected. Vocabulary richness is unusually high and sentence length is more uniform than this student\'s baseline.',
    signals: { perplexityScore: 0.65, burstinessScore: 0.58, stylometricScore: 0.71, vocabularyRichnessScore: 0.80, sentenceLengthVariance: 0.55, writingHistoryDeviation: 0.44 },
    flaggedExcerpts: [],
    recommendations: ['Compare with in-class writing samples', 'Check submission timestamp relative to assignment open time'],
  },
];

const MOCK_PLAGIARISM_REPORTS = [
  {
    id: 'p1', studentName: 'Taylor R.', courseTitle: 'English II', assignmentTitle: 'Persuasive Essay',
    similarityScore: 32.1, riskLevel: 'high', status: 'pending', createdAt: new Date(Date.now() - 7200000).toISOString(),
    summary: '32% similarity detected across 2 sources. Multiple passages show substantial overlap with another student submission.',
    matchedSources: [
      { sourceType: 'student_submission', title: 'Student submission (ID: 8f3a1b...)', matchPct: 28 },
      { sourceType: 'web', title: 'SparkNotes: Persuasion Techniques', matchPct: 12 },
    ],
  },
];

const RISK_VARIANT: Record<string, 'danger' | 'warning' | 'default' | 'success'> = {
  critical: 'danger', high: 'danger', medium: 'warning', low: 'success',
};

function AIReportCard({ report }: { report: typeof MOCK_AI_REPORTS[0] }) {
  const [expanded, setExpanded] = useState(false);
  const [overrideValue, setOverrideValue] = useState<string>('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(report.status === 'reviewed');

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
      <button
        className="w-full flex items-start gap-3 p-4 text-left transition-colors"
        style={{ background: 'var(--t-surface)' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'var(--t-surface)')}
        onClick={() => setExpanded(v => !v)}
        aria-expanded={expanded}
      >
        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'var(--accent-light)' }}>
          <Bot className="w-4 h-4" style={{ color: 'var(--accent)' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{report.studentName}</span>
            <Badge variant={RISK_VARIANT[report.riskLevel]}>{report.riskLevel} risk</Badge>
            {submitted && <Badge variant="success">Reviewed</Badge>}
          </div>
          <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            {report.assignmentTitle} · {report.courseTitle}
          </div>
          <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
            AI probability: <span className="font-semibold">{report.aiProbability.toFixed(1)}%</span>
            {' '}(confidence: {report.confidenceLevel})
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
            {new Date(report.createdAt).toLocaleDateString()}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} /> : <ChevronDown className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} />}
        </div>
      </button>

      {expanded && (
        <div className="border-t px-4 py-4 space-y-4" style={{ borderColor: 'var(--t-border)', background: 'var(--t-surface-alt)' }}>
          {/* Disclaimer */}
          <div className="flex items-start gap-2 p-3 rounded-lg" style={{ background: 'var(--accent-light)', border: '1px solid var(--accent)' }}>
            <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
            <p className="text-xs" style={{ color: 'var(--t-text)' }}>
              <strong>Important:</strong> This analysis is probabilistic, not definitive. Scores reflect statistical patterns and should be considered alongside your direct knowledge of the student. Do not take disciplinary action based solely on these scores.
            </p>
          </div>

          {/* Signal breakdown */}
          <div>
            <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--t-text-secondary)' }}>SIGNAL BREAKDOWN</h4>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(report.signals).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--t-text-secondary)' }}>
                    {key.replace(/([A-Z])/g, ' $1').replace(/Score$/, '').trim()}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--t-border)' }}>
                      <div className="h-full rounded-full" style={{
                        width: `${value * 100}%`,
                        background: value > 0.7 ? 'var(--sem-danger-text)' : value > 0.5 ? 'var(--sem-warning-text)' : 'var(--sem-success-text)',
                      }} />
                    </div>
                    <span className="font-medium w-10 text-right" style={{ color: 'var(--t-text)' }}>
                      {(value * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Explanation */}
          <div>
            <h4 className="text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>ANALYSIS EXPLANATION</h4>
            <p className="text-sm" style={{ color: 'var(--t-text)' }}>{report.explanation}</p>
          </div>

          {/* Flagged excerpts */}
          {report.flaggedExcerpts.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--t-text-secondary)' }}>FLAGGED EXCERPTS</h4>
              {report.flaggedExcerpts.map((ex, i) => (
                <div key={i} className="p-3 rounded-lg border-l-4 text-sm" style={{ background: 'var(--t-surface)', borderColor: 'var(--sem-warning-text)' }}>
                  <p className="italic" style={{ color: 'var(--t-text)' }}>"{ex.text}"</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--t-text-muted)' }}>Reason: {ex.reason}</p>
                </div>
              ))}
            </div>
          )}

          {/* Recommendations */}
          <div>
            <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--t-text-secondary)' }}>RECOMMENDED NEXT STEPS</h4>
            <ul className="space-y-1">
              {report.recommendations.map((r, i) => (
                <li key={i} className="text-sm flex items-start gap-2" style={{ color: 'var(--t-text)' }}>
                  <span className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }}>•</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>

          {/* Teacher review */}
          {!submitted && (
            <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--t-border)' }}>
              <h4 className="text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>TEACHER REVIEW</h4>
              <div className="flex gap-2 flex-wrap">
                {['human', 'ai', 'uncertain'].map(val => (
                  <button
                    key={val}
                    onClick={() => setOverrideValue(val)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                    style={{
                      background: overrideValue === val ? 'var(--accent)' : 'var(--t-surface)',
                      color: overrideValue === val ? '#fff' : 'var(--t-text-secondary)',
                      border: `1px solid ${overrideValue === val ? 'var(--accent)' : 'var(--t-border)'}`,
                    }}
                  >
                    {val === 'human' ? 'Confirm Human' : val === 'ai' ? 'Confirm AI' : 'Mark Uncertain'}
                  </button>
                ))}
              </div>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Add a note (optional)..."
                rows={2}
                className="w-full text-sm px-3 py-2 rounded-lg resize-none focus:outline-none"
                style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
              />
              <button
                onClick={() => { if (overrideValue) setSubmitted(true); }}
                disabled={!overrideValue}
                className="px-4 py-2 rounded-lg text-sm text-white disabled:opacity-40"
                style={{ background: 'var(--accent)' }}
              >
                Submit Review
              </button>
            </div>
          )}
          {submitted && (
            <div className="flex items-center gap-2 text-sm py-2" style={{ color: 'var(--sem-success-text)' }}>
              <CheckCircle className="w-4 h-4" />
              Review submitted. This report has been marked as reviewed.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PlagiarismReportCard({ report }: { report: typeof MOCK_PLAGIARISM_REPORTS[0] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
      <button
        className="w-full flex items-start gap-3 p-4 text-left transition-colors"
        style={{ background: 'var(--t-surface)' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'var(--t-surface)')}
        onClick={() => setExpanded(v => !v)}
        aria-expanded={expanded}
      >
        <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: '#fef3c7' }}>
          <AlertTriangle className="w-4 h-4" style={{ color: 'var(--sem-warning-text)' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{report.studentName}</span>
            <Badge variant={RISK_VARIANT[report.riskLevel]}>{report.riskLevel} risk</Badge>
          </div>
          <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            {report.assignmentTitle} · {report.courseTitle}
          </div>
          <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
            Similarity: <span className="font-semibold">{report.similarityScore.toFixed(1)}%</span>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 shrink-0 mt-1" style={{ color: 'var(--t-text-muted)' }} /> : <ChevronDown className="w-4 h-4 shrink-0 mt-1" style={{ color: 'var(--t-text-muted)' }} />}
      </button>

      {expanded && (
        <div className="border-t px-4 py-4 space-y-4" style={{ borderColor: 'var(--t-border)', background: 'var(--t-surface-alt)' }}>
          <p className="text-sm" style={{ color: 'var(--t-text)' }}>{report.summary}</p>
          <div>
            <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--t-text-secondary)' }}>MATCHED SOURCES</h4>
            {report.matchedSources.map((src, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b last:border-0 text-sm" style={{ borderColor: 'var(--t-border)' }}>
                <span style={{ color: 'var(--t-text)' }}>{src.title}</span>
                <Badge variant={src.matchPct >= 20 ? 'danger' : src.matchPct >= 10 ? 'warning' : 'default'}>
                  {src.matchPct}% match
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function IntegrityPage() {
  const [search, setSearch] = useState('');

  const filteredAI = MOCK_AI_REPORTS.filter(r =>
    r.studentName.toLowerCase().includes(search.toLowerCase()) ||
    r.assignmentTitle.toLowerCase().includes(search.toLowerCase()),
  );

  const filteredPlagiarism = MOCK_PLAGIARISM_REPORTS.filter(r =>
    r.studentName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      <section aria-labelledby="integrity-heading">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 id="integrity-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
              <ShieldAlert className="w-6 h-6" style={{ color: 'var(--sem-warning-text)' }} aria-hidden="true" />
              Academic Integrity Center
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
              Review AI detection and plagiarism flags. All scores are probabilistic estimates.
            </p>
          </div>
        </div>
      </section>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'AI Flags (Pending)', value: MOCK_AI_REPORTS.filter(r => r.status === 'pending').length, icon: Bot, color: 'var(--accent)' },
          { label: 'Plagiarism (Pending)', value: MOCK_PLAGIARISM_REPORTS.filter(r => r.status === 'pending').length, icon: AlertTriangle, color: 'var(--sem-warning-text)' },
          { label: 'High/Critical', value: [...MOCK_AI_REPORTS, ...MOCK_PLAGIARISM_REPORTS].filter(r => r.riskLevel === 'high' || r.riskLevel === 'critical').length, icon: ShieldAlert, color: 'var(--sem-danger-text)' },
          { label: 'Reviewed', value: MOCK_AI_REPORTS.filter(r => r.status === 'reviewed').length, icon: CheckCircle, color: 'var(--sem-success-text)' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-xl p-4 flex flex-col items-center gap-1" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
            <Icon className="w-5 h-5" style={{ color }} aria-hidden="true" />
            <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{value}</div>
            <div className="text-xs text-center" style={{ color: 'var(--t-text-secondary)' }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by student name or assignment..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm focus:outline-none"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
          aria-label="Search integrity flags"
        />
      </div>

      <Tabs.Root defaultValue="ai">
        <Tabs.List className="flex gap-1 rounded-lg p-1 mb-4" style={{ background: 'var(--t-tab-bg)' }} aria-label="Integrity report types">
          <Tabs.Trigger value="ai" className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:font-semibold" style={{ color: 'var(--t-text-muted)' }}>
            <Bot className="w-4 h-4" aria-hidden="true" />
            AI Detection ({MOCK_AI_REPORTS.length})
          </Tabs.Trigger>
          <Tabs.Trigger value="plagiarism" className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:font-semibold" style={{ color: 'var(--t-text-muted)' }}>
            <FileText className="w-4 h-4" aria-hidden="true" />
            Plagiarism ({MOCK_PLAGIARISM_REPORTS.length})
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="ai" className="space-y-3">
          {filteredAI.length === 0 ? (
            <div className="text-center py-8 text-sm" style={{ color: 'var(--t-text-muted)' }}>No AI detection flags match your search.</div>
          ) : (
            filteredAI.map(r => <AIReportCard key={r.id} report={r} />)
          )}
        </Tabs.Content>

        <Tabs.Content value="plagiarism" className="space-y-3">
          {filteredPlagiarism.length === 0 ? (
            <div className="text-center py-8 text-sm" style={{ color: 'var(--t-text-muted)' }}>No plagiarism flags match your search.</div>
          ) : (
            filteredPlagiarism.map(r => <PlagiarismReportCard key={r.id} report={r} />)
          )}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
