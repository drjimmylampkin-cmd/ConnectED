'use client';

import { useState } from 'react';
import {
  PenTool, FileText, BookOpen, Quote, Sparkles,
  CheckCircle, Copy, ChevronDown, ChevronRight,
  Loader2, RotateCcw,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Badge } from '@/components/ui/Badge';

const TEMPLATES = [
  { id: 'sys-essay', name: '5-Paragraph Essay', type: 'ESSAY', icon: FileText, description: 'Classic 5-paragraph structure', citationStyle: null,
    structure: [
      { section: 'Introduction', description: 'Hook, background context, and clear thesis statement', wordCount: 150 },
      { section: 'Body Paragraph 1', description: 'Topic sentence, supporting evidence, analysis', wordCount: 200 },
      { section: 'Body Paragraph 2', description: 'Topic sentence, supporting evidence, analysis', wordCount: 200 },
      { section: 'Body Paragraph 3', description: 'Topic sentence, supporting evidence, analysis', wordCount: 200 },
      { section: 'Conclusion', description: 'Restate thesis, synthesize key points, closing thought', wordCount: 150 },
    ],
  },
  { id: 'sys-research', name: 'Research Paper (APA)', type: 'RESEARCH_PAPER', icon: BookOpen, description: 'Full APA 7th edition research paper', citationStyle: 'APA',
    structure: [
      { section: 'Abstract', description: '150-250 word summary of research', wordCount: 200 },
      { section: 'Introduction', description: 'Background, research question, significance', wordCount: 500 },
      { section: 'Literature Review', description: 'Synthesis of relevant existing research', wordCount: 800 },
      { section: 'Methodology', description: 'Research design and data collection methods', wordCount: 400 },
      { section: 'Results', description: 'Findings and data analysis', wordCount: 600 },
      { section: 'Discussion', description: 'Interpretation, implications, limitations', wordCount: 500 },
      { section: 'Conclusion', description: 'Summary and future directions', wordCount: 300 },
      { section: 'References', description: 'APA-formatted reference list', wordCount: 0 },
    ],
  },
  { id: 'sys-lab', name: 'Lab Report', type: 'LAB_REPORT', icon: FileText, description: 'Standard science lab format', citationStyle: null,
    structure: [
      { section: 'Title & Date', description: 'Experiment name, date, partners', wordCount: 50 },
      { section: 'Hypothesis', description: 'Prediction with scientific reasoning', wordCount: 100 },
      { section: 'Materials', description: 'Complete materials list', wordCount: 100 },
      { section: 'Procedure', description: 'Step-by-step method', wordCount: 200 },
      { section: 'Results', description: 'Data, tables, and observations', wordCount: 300 },
      { section: 'Analysis & Discussion', description: 'Interpret results, address hypothesis', wordCount: 400 },
      { section: 'Conclusion', description: 'Learning outcomes and sources of error', wordCount: 150 },
    ],
  },
];

const CITATION_EXAMPLES: Record<string, { book: string; journal: string; website: string }> = {
  APA: {
    book: 'Strunk, W., Jr., & White, E. B. (1999). The elements of style (4th ed.). Longman.',
    journal: 'Author, A. A., & Author, B. B. (Year). Title of article. Title of Periodical, volume(issue), pages. https://doi.org/xxxxx',
    website: 'Author, A. A. (Year, Month Day). Title of work: Capital letter also for subtitle. Site Name. https://URL',
  },
  MLA: {
    book: 'Strunk, William, Jr., and E. B. White. The Elements of Style. 4th ed., Longman, 1999.',
    journal: 'Author(s). "Title of Article." Title of Periodical, vol. #, no. #, Year, pp. #–#.',
    website: 'Author(s). "Title of Webpage." Name of Site, Publisher, date published, URL.',
  },
  Chicago: {
    book: 'Strunk, William, Jr., and E. B. White. The Elements of Style. 4th ed. New York: Longman, 1999.',
    journal: 'Last, First, and First Last. "Title of Article." Journal Title Vol, no. # (Year): pages.',
    website: 'Last, First. "Title of Webpage." Name of Site. Month Day, Year. URL.',
  },
};

const GRAMMAR_TIPS = [
  { issue: 'Run-on sentences', tip: 'Break long sentences at natural pause points. Use a period, semicolon, or conjunction.' },
  { issue: 'Passive voice overuse', tip: 'Change "The experiment was conducted by researchers" to "Researchers conducted the experiment."' },
  { issue: 'Weak thesis statements', tip: 'A strong thesis is specific, arguable, and previews your main points.' },
  { issue: 'Transition words', tip: 'Connect ideas with: Furthermore, In contrast, Consequently, For instance, Nevertheless.' },
  { issue: 'Unclear pronoun reference', tip: 'Ensure every pronoun (it, they, this, which) clearly refers to a specific noun.' },
];

function TemplateCard({ template, selected, onSelect }: { template: typeof TEMPLATES[0]; selected: boolean; onSelect: () => void }) {
  const Icon = template.icon;
  const totalWords = template.structure.reduce((s, sec) => s + sec.wordCount, 0);

  return (
    <button
      onClick={onSelect}
      className="w-full text-left rounded-xl p-4 transition-all"
      style={{
        background: selected ? 'var(--accent-light)' : 'var(--t-surface)',
        border: `2px solid ${selected ? 'var(--accent)' : 'var(--t-border)'}`,
      }}
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: selected ? 'var(--accent)' : 'var(--t-surface-alt)' }}>
          <Icon className="w-4 h-4" style={{ color: selected ? '#fff' : 'var(--t-text-secondary)' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{template.name}</div>
          <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{template.description}</div>
        </div>
        {template.citationStyle && <Badge variant="default">{template.citationStyle}</Badge>}
      </div>
      <div className="flex gap-3 mt-3 text-xs" style={{ color: 'var(--t-text-muted)' }}>
        <span>{template.structure.length} sections</span>
        {totalWords > 0 && <span>~{totalWords.toLocaleString()} words</span>}
      </div>
    </button>
  );
}

function TemplateStructure({ template }: { template: typeof TEMPLATES[0] }) {
  const [openSection, setOpenSection] = useState<number | null>(0);

  return (
    <div className="space-y-2" role="list" aria-label={`${template.name} structure`}>
      {template.structure.map((section, i) => (
        <div key={i} className="rounded-lg overflow-hidden" style={{ border: '1px solid var(--t-border)' }} role="listitem">
          <button
            className="w-full flex items-center justify-between px-4 py-3 text-left"
            style={{ background: openSection === i ? 'var(--t-surface-alt)' : 'var(--t-surface)' }}
            onClick={() => setOpenSection(openSection === i ? null : i)}
            aria-expanded={openSection === i}
          >
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                {i + 1}
              </span>
              <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{section.section}</span>
            </div>
            <div className="flex items-center gap-3">
              {section.wordCount > 0 && (
                <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>~{section.wordCount} words</span>
              )}
              {openSection === i ? <ChevronDown className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} /> : <ChevronRight className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} />}
            </div>
          </button>
          {openSection === i && (
            <div className="px-4 py-3 text-sm border-t" style={{ borderColor: 'var(--t-border)', background: 'var(--t-surface)', color: 'var(--t-text-secondary)' }}>
              {section.description}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function CitationGenerator() {
  const [style, setStyle] = useState<'APA' | 'MLA' | 'Chicago'>('APA');
  const [sourceType, setSourceType] = useState<'book' | 'journal' | 'website'>('book');
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ title: '', authors: '', year: '', publisher: '', journal: '', url: '' });
  const [generated, setGenerated] = useState('');

  const generate = () => {
    // Simple rule-based generator for demo; production uses AI API
    const authorsArr = form.authors ? form.authors.split(',').map(a => a.trim()) : [];
    const year = form.year || 'n.d.';
    let citation = '';

    if (style === 'APA') {
      const authorStr = authorsArr.length > 0
        ? authorsArr.map(a => { const parts = a.split(' '); return parts.length > 1 ? `${parts[parts.length - 1]}, ${parts[0].charAt(0)}.` : a; }).join(', & ')
        : 'Unknown Author';
      if (sourceType === 'book') citation = `${authorStr} (${year}). ${form.title}. ${form.publisher || 'Publisher'}.`;
      if (sourceType === 'journal') citation = `${authorStr} (${year}). ${form.title}. ${form.journal || 'Journal'}.`;
      if (sourceType === 'website') citation = `${authorStr} (${year}). ${form.title}. ${form.url || 'URL'}.`;
    } else if (style === 'MLA') {
      const authorStr = authorsArr.length > 0 ? authorsArr[0] : 'Unknown';
      if (sourceType === 'book') citation = `${authorStr}. "${form.title}." ${form.publisher || 'Publisher'}, ${year}.`;
      if (sourceType === 'journal') citation = `${authorStr}. "${form.title}." ${form.journal || 'Journal'}, ${year}.`;
      if (sourceType === 'website') citation = `${authorStr}. "${form.title}." ${form.url || 'URL'}, ${year}.`;
    } else {
      const authorStr = authorsArr.length > 0 ? authorsArr[0] : 'Unknown';
      if (sourceType === 'book') citation = `${authorStr}. ${form.title}. ${form.publisher || 'Publisher'}, ${year}.`;
      if (sourceType === 'journal') citation = `${authorStr}. "${form.title}." ${form.journal || 'Journal'}, ${year}.`;
      if (sourceType === 'website') citation = `${authorStr}. "${form.title}." ${form.url || 'URL'}, ${year}.`;
    }
    setGenerated(citation);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generated);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {(['APA', 'MLA', 'Chicago'] as const).map(s => (
          <button key={s} onClick={() => setStyle(s)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{ background: style === s ? 'var(--accent)' : 'var(--t-surface)', color: style === s ? '#fff' : 'var(--t-text-secondary)', border: `1px solid ${style === s ? 'var(--accent)' : 'var(--t-border)'}` }}>
            {s}
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          {(['book', 'journal', 'website'] as const).map(t => (
            <button key={t} onClick={() => setSourceType(t)}
              className="px-3 py-2 rounded-lg text-xs font-medium capitalize transition-colors"
              style={{ background: sourceType === t ? 'var(--t-surface-alt)' : 'var(--t-surface)', color: sourceType === t ? 'var(--t-text)' : 'var(--t-text-muted)', border: '1px solid var(--t-border)' }}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {[
          { label: 'Title', key: 'title', placeholder: 'Source title...' },
          { label: 'Author(s)', key: 'authors', placeholder: 'Last, First; Last, First...' },
          { label: 'Year', key: 'year', placeholder: '2024' },
          { label: sourceType === 'journal' ? 'Journal Name' : sourceType === 'website' ? 'Website URL' : 'Publisher', key: sourceType === 'journal' ? 'journal' : sourceType === 'website' ? 'url' : 'publisher', placeholder: '...' },
        ].map(({ label, key, placeholder }) => (
          <div key={key}>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>{label}</label>
            <input
              value={(form as Record<string, string>)[key]}
              onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
              placeholder={placeholder}
              className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
              style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
            />
          </div>
        ))}
      </div>

      <button onClick={generate}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white"
        style={{ background: 'var(--accent)' }}>
        <Quote className="w-4 h-4" />
        Generate Citation
      </button>

      {generated && (
        <div className="rounded-lg p-4 space-y-2" style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>{style} CITATION</span>
            <button onClick={copyToClipboard} className="flex items-center gap-1 text-xs" style={{ color: copied ? 'var(--sem-success-text)' : 'var(--accent)' }}>
              {copied ? <><CheckCircle className="w-3 h-3" />Copied!</> : <><Copy className="w-3 h-3" />Copy</>}
            </button>
          </div>
          <p className="text-sm font-mono leading-relaxed" style={{ color: 'var(--t-text)' }}>{generated}</p>
        </div>
      )}

      {/* Example format */}
      <div className="rounded-lg p-4 space-y-2" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
        <p className="text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>{style} FORMAT EXAMPLE ({sourceType})</p>
        <p className="text-xs font-mono" style={{ color: 'var(--t-text-muted)' }}>{CITATION_EXAMPLES[style][sourceType]}</p>
      </div>
    </div>
  );
}

export default function WritingCenterPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<typeof TEMPLATES[0] | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const runAIAssist = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    // Simulate AI response for demo
    await new Promise(r => setTimeout(r, 1200));
    setAiResult(`Here are suggestions for "${aiPrompt.slice(0, 50)}...":\n\n1. Consider strengthening your thesis by making it more specific and arguable.\n2. Your body paragraphs would benefit from more specific textual evidence.\n3. The transitions between paragraphs could be smoother — try using transitional phrases like "Building on this idea..." or "In contrast...".\n4. Your conclusion is solid but could end with a broader implication or call to action.`);
    setAiLoading(false);
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <section aria-labelledby="writing-heading">
        <h1 id="writing-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <PenTool className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          Writing Center
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
          Templates, citation generator, grammar tips, and AI writing assistance
        </p>
      </section>

      <Tabs.Root defaultValue="templates">
        <Tabs.List className="flex gap-1 rounded-lg p-1 mb-5 overflow-x-auto" style={{ background: 'var(--t-tab-bg)' }} aria-label="Writing center tools">
          {[
            { value: 'templates', label: 'Templates', icon: FileText },
            { value: 'citations', label: 'Citations', icon: Quote },
            { value: 'grammar', label: 'Grammar Tips', icon: CheckCircle },
            { value: 'ai-assist', label: 'AI Assistant', icon: Sparkles },
          ].map(({ value, label, icon: Icon }) => (
            <Tabs.Trigger key={value} value={value}
              className="flex items-center gap-1.5 flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:font-semibold whitespace-nowrap"
              style={{ color: 'var(--t-text-muted)' }}>
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* Templates */}
        <Tabs.Content value="templates">
          <div className={`grid gap-5 ${selectedTemplate ? 'lg:grid-cols-[1fr_1.5fr]' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            <div className="space-y-3">
              {TEMPLATES.map(t => (
                <TemplateCard key={t.id} template={t} selected={selectedTemplate?.id === t.id} onSelect={() => setSelectedTemplate(selectedTemplate?.id === t.id ? null : t)} />
              ))}
            </div>
            {selectedTemplate && (
              <div className="space-y-4" aria-live="polite">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold" style={{ color: 'var(--t-text)' }}>{selectedTemplate.name} — Structure</h2>
                  <button onClick={() => setSelectedTemplate(null)} className="text-xs" style={{ color: 'var(--accent)' }}>Close</button>
                </div>
                <TemplateStructure template={selectedTemplate} />
                <button
                  className="w-full py-2.5 rounded-lg text-sm font-medium text-white"
                  style={{ background: 'var(--accent)' }}
                >
                  Start Writing with this Template
                </button>
              </div>
            )}
          </div>
        </Tabs.Content>

        {/* Citations */}
        <Tabs.Content value="citations">
          <div className="rounded-xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
              <Quote className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Citation Generator
            </h2>
            <CitationGenerator />
          </div>
        </Tabs.Content>

        {/* Grammar Tips */}
        <Tabs.Content value="grammar">
          <div className="space-y-3">
            {GRAMMAR_TIPS.map((tip, i) => (
              <div key={i} className="rounded-xl p-4" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
                <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--t-text)' }}>{tip.issue}</h3>
                <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{tip.tip}</p>
              </div>
            ))}
          </div>
        </Tabs.Content>

        {/* AI Assistant */}
        <Tabs.Content value="ai-assist">
          <div className="rounded-xl p-5 space-y-4" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-light)' }}>
                <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>AI Writing Assistant</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                  Get feedback and suggestions. The AI will coach you — not write for you.
                </p>
              </div>
            </div>

            <textarea
              value={aiPrompt}
              onChange={e => setAiPrompt(e.target.value)}
              placeholder="Paste a paragraph from your essay and ask a question, e.g., 'How can I strengthen this paragraph?' or 'Does my thesis statement need improvement?'"
              rows={6}
              className="w-full text-sm px-3 py-2 rounded-lg resize-none focus:outline-none"
              style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
            />

            <div className="flex justify-between items-center gap-3">
              <button onClick={() => { setAiPrompt(''); setAiResult(''); }} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--t-text-muted)' }}>
                <RotateCcw className="w-3 h-3" />
                Clear
              </button>
              <button
                onClick={runAIAssist}
                disabled={!aiPrompt.trim() || aiLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white disabled:opacity-40"
                style={{ background: 'var(--accent)' }}
              >
                {aiLoading ? <><Loader2 className="w-4 h-4 animate-spin" />Thinking...</> : <><Sparkles className="w-4 h-4" />Get Feedback</>}
              </button>
            </div>

            {aiResult && (
              <div className="rounded-lg p-4 space-y-2" style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}>
                <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>AI FEEDBACK</p>
                <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--t-text)' }}>{aiResult}</p>
              </div>
            )}
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
