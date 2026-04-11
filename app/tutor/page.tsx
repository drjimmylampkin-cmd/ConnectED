'use client';

import { useState } from 'react';
import {
  Brain, BookOpen, Target, Zap, CheckCircle, XCircle,
  ArrowRight, Clock, Star, TrendingUp,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData } from '@/lib/data/generators';

const aiStudyPlan = [
  { id: 'ai-1', subject: 'Mathematics', topic: 'Quadratic Equations', minutes: 45, priority: 'high' as const, mastery: 35, reason: 'Quiz score 78% — gaps in factoring' },
  { id: 'ai-2', subject: 'Science', topic: 'Cell Division - Meiosis', minutes: 35, priority: 'high' as const, mastery: 45, reason: 'Upcoming lab requires meiosis understanding' },
  { id: 'ai-3', subject: 'Spanish', topic: 'Preterite vs Imperfect', minutes: 25, priority: 'medium' as const, mastery: 55, reason: 'Missing vocab assignment — build foundation' },
  { id: 'ai-4', subject: 'English', topic: 'Essay Structure', minutes: 30, priority: 'medium' as const, mastery: 60, reason: 'Strengthen analytical writing skills' },
];

const drillQuestions = [
  { q: 'Solve: x² + 5x + 6 = 0', options: ['x = -2, -3', 'x = 2, 3', 'x = -1, -6', 'x = 1, 6'], answer: 0 },
  { q: 'What is the discriminant of 2x² - 4x + 1?', options: ['8', '12', '16', '4'], answer: 0 },
  { q: '"The wind whispered" is an example of:', options: ['Personification', 'Metaphor', 'Simile', 'Alliteration'], answer: 0 },
];

export default function TutorPage() {
  const [drillIndex, setDrillIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [drillStarted, setDrillStarted] = useState(false);

  const currentQ = drillQuestions[drillIndex];

  function submitAnswer() {
    if (selectedAnswer === null) return;
    setShowResult(true);
    if (selectedAnswer === currentQ.answer) setScore(s => s + 1);
  }

  function nextQuestion() {
    if (drillIndex < drillQuestions.length - 1) {
      setDrillIndex(i => i + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    }
  }

  function resetDrill() {
    setDrillIndex(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);
    setDrillStarted(false);
  }

  const priorityColors = { high: 'danger', medium: 'warning', low: 'default' } as const;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <section aria-labelledby="tutor-heading">
        <h1 id="tutor-heading" className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Brain className="w-6 h-6 text-cps-blue" aria-hidden="true" />
          AI Tutor
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Personalized study plans and practice drills</p>
      </section>

      <Tabs.Root defaultValue="study-plan" className="space-y-4">
        <Tabs.List className="flex gap-1 bg-gray-100 rounded-lg p-1" aria-label="Tutor tabs">
          <Tabs.Trigger value="study-plan" className="flex-1 px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all">
            Study Plan
          </Tabs.Trigger>
          <Tabs.Trigger value="drills" className="flex-1 px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all">
            Practice Drills
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="study-plan">
          <div className="bg-gradient-to-r from-cps-blue to-[#0047bd] rounded-xl p-5 text-white mb-4">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-5 h-5 text-cps-gold" aria-hidden="true" />
              <span className="text-sm font-semibold">AI-Recommended Study Plan</span>
            </div>
            <p className="text-blue-200 text-xs">Based on your recent performance and upcoming deadlines</p>
          </div>

          <div className="space-y-3" role="list" aria-label="Study plan items">
            {aiStudyPlan.map(item => (
              <Card key={item.id} className="overflow-hidden" role="listitem">
                <div className="flex items-stretch">
                  <div className={`w-1 shrink-0 ${item.priority === 'high' ? 'bg-red-400' : item.priority === 'medium' ? 'bg-yellow-400' : 'bg-gray-300'}`} />
                  <CardContent className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-semibold text-gray-900">{item.topic}</h3>
                          <Badge variant={priorityColors[item.priority]}>{item.priority}</Badge>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">{item.subject} · {item.minutes} min · {item.reason}</p>
                        <ProgressBar value={item.mastery} label="Mastery" color={item.mastery < 50 ? '#dc2626' : item.mastery < 70 ? '#eab308' : '#16a34a'} />
                      </div>
                      <button className="shrink-0 px-3 py-1.5 bg-cps-blue text-white text-xs rounded-lg hover:bg-cps-blue-dark transition-colors flex items-center gap-1" onClick={() => setDrillStarted(true)}>
                        Start <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        </Tabs.Content>

        <Tabs.Content value="drills">
          {!drillStarted ? (
            <Card>
              <CardContent className="text-center py-12">
                <Target className="w-12 h-12 mx-auto text-cps-blue mb-4" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Practice Drills</h2>
                <p className="text-sm text-gray-500 mb-6">Test your knowledge with AI-generated questions</p>
                <button
                  onClick={() => setDrillStarted(true)}
                  className="px-6 py-2.5 bg-cps-blue text-white rounded-lg hover:bg-cps-blue-dark transition-colors font-medium"
                >
                  Start Drill ({drillQuestions.length} questions)
                </button>
              </CardContent>
            </Card>
          ) : drillIndex >= drillQuestions.length - 1 && showResult ? (
            <Card>
              <CardContent className="text-center py-12">
                <Star className="w-12 h-12 mx-auto text-cps-gold mb-4" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Drill Complete!</h2>
                <div className="text-3xl font-bold text-cps-blue mb-1">{score}/{drillQuestions.length}</div>
                <p className="text-sm text-gray-500 mb-6">{Math.round((score / drillQuestions.length) * 100)}% correct</p>
                <button onClick={resetDrill} className="px-6 py-2.5 bg-cps-blue text-white rounded-lg hover:bg-cps-blue-dark transition-colors font-medium">
                  Try Again
                </button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Question {drillIndex + 1} of {drillQuestions.length}</span>
                  <Badge variant="primary">Score: {score}</Badge>
                </div>
                <ProgressBar value={drillIndex + 1} max={drillQuestions.length} color="#003087" className="mt-2" />
              </CardHeader>
              <CardContent>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">{currentQ.q}</h2>
                <div className="space-y-2 mb-6" role="radiogroup" aria-label="Answer options">
                  {currentQ.options.map((opt, i) => {
                    let style = 'border-gray-200 hover:border-gray-300';
                    if (showResult) {
                      if (i === currentQ.answer) style = 'border-green-500 bg-green-50';
                      else if (i === selectedAnswer) style = 'border-red-500 bg-red-50';
                    } else if (i === selectedAnswer) {
                      style = 'border-cps-blue bg-cps-blue/5';
                    }
                    return (
                      <button
                        key={i}
                        onClick={() => !showResult && setSelectedAnswer(i)}
                        role="radio"
                        aria-checked={selectedAnswer === i}
                        disabled={showResult}
                        className={`w-full text-left p-3 rounded-lg border-2 text-sm transition-all flex items-center gap-3 ${style}`}
                      >
                        <span className="w-6 h-6 rounded-full border-2 border-current flex items-center justify-center text-xs font-bold shrink-0">
                          {String.fromCharCode(65 + i)}
                        </span>
                        {opt}
                        {showResult && i === currentQ.answer && <CheckCircle className="w-4 h-4 text-green-500 ml-auto" aria-label="Correct answer" />}
                        {showResult && i === selectedAnswer && i !== currentQ.answer && <XCircle className="w-4 h-4 text-red-500 ml-auto" aria-label="Incorrect" />}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-end gap-2">
                  {!showResult ? (
                    <button onClick={submitAnswer} disabled={selectedAnswer === null} className="px-4 py-2 bg-cps-blue text-white rounded-lg hover:bg-cps-blue-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm">
                      Submit Answer
                    </button>
                  ) : (
                    <button onClick={nextQuestion} className="px-4 py-2 bg-cps-blue text-white rounded-lg hover:bg-cps-blue-dark transition-colors text-sm flex items-center gap-1">
                      Next <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
