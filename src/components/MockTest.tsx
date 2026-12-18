import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  RotateCcw,
  Timer,
  XCircle,
} from 'lucide-react';
import { DEPARTMENT_MAP, DOMAIN_TOPIC_MAPPING } from '../../shared/departments';
import { selectRandomQuestions } from '../data/questions';
import { TOPIC_MAP } from '../data/topics';
import type {
  BankQuestion,
  DepartmentId,
  DifficultyLevel,
  QuestionAttempt,
  TestResult,
  TestReviewItem,
  TopicBreakdownItem,
  TopicId,
} from '../types/aptitude';

interface MockTestProps {
  approvedBank: BankQuestion[];
  recentAttemptedIds: Set<string>;
  departmentId: DepartmentId;
  preferredDomain: string;
  onCompleteMockTest: (
    result: Omit<TestResult, 'id' | 'timestamp'>,
    attempts: Omit<QuestionAttempt, 'id' | 'timestamp'>[]
  ) => void;
}

interface MockPreset {
  id: string;
  title: string;
  questionCount: number;
  durationMinutes: number;
  description: string;
  scope: 'domain' | 'department' | 'all';
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MockTest: React.FC<MockTestProps> = ({
  approvedBank,
  recentAttemptedIds,
  departmentId,
  preferredDomain,
  onCompleteMockTest,
}) => {
  const department = DEPARTMENT_MAP[departmentId] ?? DEPARTMENT_MAP['cs-it'];
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'All'>('All');
  const [activePreset, setActivePreset] = useState<MockPreset | null>(null);
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submittedResult, setSubmittedResult] = useState<Omit<TestResult, 'id' | 'timestamp'> | null>(
    null
  );

  const presets: MockPreset[] = [
    {
      id: 'domain-sprint',
      title: `${preferredDomain} Quick Sprint`,
      questionCount: 10,
      durationMinutes: 10,
      scope: 'domain',
      description: `10 unseen randomised questions focused on ${preferredDomain} in 10 minutes.`,
    },
    {
      id: 'department-full',
      title: `${department.name} Placement Mock`,
      questionCount: 20,
      durationMinutes: 20,
      scope: 'department',
      description: `20 unseen non-repeating questions across ${department.name} syllabus in 20 minutes.`,
    },
    {
      id: 'comprehensive',
      title: 'Comprehensive All-Topic Mock Exam',
      questionCount: 30,
      durationMinutes: 30,
      scope: 'all',
      description: '30 mixed placement questions across all quantitative & reasoning categories.',
    },
  ];

  const finalizeTest = useCallback(() => {
    if (!activePreset || submittedResult) return;

    const totalSec = activePreset.durationMinutes * 60;
    const spentSec = Math.max(1, totalSec - secondsLeft);
    const avgSecPerQ = Math.max(1, Math.round(spentSec / Math.max(1, questions.length)));

    const review: TestReviewItem[] = [];
    const attempts: Omit<QuestionAttempt, 'id' | 'timestamp'>[] = [];
    const breakdownMap = new Map<TopicId, { attempted: number; correct: number }>();

    let score = 0;

    for (const q of questions) {
      const selected = answers[q.id] ?? null;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) score += 1;

      const cur = breakdownMap.get(q.topicId) ?? { attempted: 0, correct: 0 };
      breakdownMap.set(q.topicId, {
        attempted: cur.attempted + 1,
        correct: cur.correct + (isCorrect ? 1 : 0),
      });

      review.push({
        questionId: q.id,
        topicId: q.topicId,
        question: q.question,
        options: q.options,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        formula: q.formula,
        solution: q.solution,
        shortcut: q.shortcut,
      });

      if (selected !== null) {
        attempts.push({
          questionId: q.id,
          topicId: q.topicId,
          difficulty: q.difficulty,
          questionText: q.question,
          options: q.options,
          selectedIndex: selected,
          correctIndex: q.correctIndex,
          isCorrect,
          timeTakenSec: avgSecPerQ,
          mode: 'mock',
          formula: q.formula,
          solution: q.solution,
        });
      }
    }

    const topicBreakdown: TopicBreakdownItem[] = Array.from(breakdownMap.entries()).map(
      ([topicId, stats]) => ({
        topicId,
        topicName: TOPIC_MAP[topicId]?.title ?? topicId,
        attempted: stats.attempted,
        correct: stats.correct,
        accuracy: Math.round((stats.correct / stats.attempted) * 100),
      })
    );

    const strongTopics = topicBreakdown.filter((t) => t.accuracy >= 75).map((t) => t.topicId);
    const weakTopics = topicBreakdown.filter((t) => t.accuracy < 60).map((t) => t.topicId);
    const percentage = Math.round((score / Math.max(1, questions.length)) * 100);

    const result: Omit<TestResult, 'id' | 'timestamp'> = {
      type: 'mock',
      title: activePreset.title,
      score,
      totalQuestions: questions.length,
      percentage,
      durationSec: spentSec,
      topicBreakdown,
      weakTopics,
      strongTopics,
      review,
    };

    setSubmittedResult(result);
    onCompleteMockTest(result, attempts);
  }, [activePreset, answers, onCompleteMockTest, questions, secondsLeft, submittedResult]);

  useEffect(() => {
    if (!activePreset || submittedResult) return;
    if (secondsLeft <= 0) {
      finalizeTest();
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(id);
  }, [activePreset, secondsLeft, submittedResult, finalizeTest]);

  const startMockTest = (preset: MockPreset) => {
    const topicIds =
      preset.scope === 'domain'
        ? DOMAIN_TOPIC_MAPPING[preferredDomain] ?? department.topicIds
        : preset.scope === 'department'
          ? department.topicIds
          : undefined;

    const picked = selectRandomQuestions({
      bank: approvedBank,
      topicIds,
      difficulty,
      count: preset.questionCount,
      recentAttemptedIds,
      allowFallbackToSeen: true,
    });

    setActivePreset(preset);
    setQuestions(picked.questions);
    setCurrentIdx(0);
    setAnswers({});
    setSecondsLeft(preset.durationMinutes * 60);
    setSubmittedResult(null);
  };

  if (!activePreset) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-violet-700 mb-1">
              {department.name} · {preferredDomain}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Timed Placement Mock Tests
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Every student receives a unique randomised question combination with shuffled options, avoiding previously attempted questions.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  difficulty === lvl
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl === 'All' ? 'Mixed Levels' : lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-violet-700 font-semibold mb-2">
                  <Timer className="w-4 h-4" />
                  <span>
                    {preset.questionCount} Questions · {preset.durationMinutes} Mins
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
                  {preset.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">{preset.description}</p>
              </div>

              <button
                onClick={() => startMockTest(preset)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-lg cursor-pointer"
              >
                <span>Start Random Mock Test</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (submittedResult) {
    const answeredCount = submittedResult.review.filter((r) => r.selectedIndex !== null).length;
    const wrongCount = answeredCount - submittedResult.score;
    const skippedCount = submittedResult.totalQuestions - answeredCount;

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-violet-700 mb-1">Mock Test Performance Report</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {submittedResult.title}: {submittedResult.score} / {submittedResult.totalQuestions} (
              {submittedResult.percentage}%)
            </h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {submittedResult.score} Correct · {wrongCount} Incorrect · {skippedCount} Skipped · Time used: {formatTimer(submittedResult.durationSec)}
            </p>
          </div>
          <button
            onClick={() => setActivePreset(null)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Take Another Mock Test</span>
          </button>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
            Topic-Wise Score Breakdown
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {submittedResult.topicBreakdown.map((tb) => (
              <div
                key={tb.topicId}
                className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{tb.topicName}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {tb.correct}/{tb.attempted} correct
                  </p>
                </div>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    tb.accuracy >= 70
                      ? 'text-emerald-700'
                      : tb.accuracy >= 50
                        ? 'text-amber-600'
                        : 'text-red-600'
                  }`}
                >
                  {tb.accuracy}%
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Complete Answers &amp; Explanations
          </h2>
          <div className="divide-y divide-slate-200">
            {submittedResult.review.map((item, idx) => (
              <div key={item.questionId} className="py-5 first:pt-0 last:pb-0 space-y-2.5">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm sm:text-base font-semibold text-slate-900">
                    {idx + 1}. {item.question}
                  </p>
                  {item.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 shrink-0">
                      <XCircle className="w-4 h-4" />
                      {item.selectedIndex === null ? 'Skipped' : 'Incorrect'}
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-600 flex flex-wrap gap-4">
                  <span>
                    Your choice:{' '}
                    <strong className="text-slate-900">
                      {item.selectedIndex !== null ? item.options[item.selectedIndex] : 'Not Answered'}
                    </strong>
                  </span>
                  <span>
                    Correct answer:{' '}
                    <strong className="text-emerald-700">{item.options[item.correctIndex]}</strong>
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs sm:text-sm space-y-1.5">
                  <p className="font-mono text-blue-800 font-semibold">Formula: {item.formula}</p>
                  <p className="text-slate-700">{item.solution}</p>
                  <p className="text-violet-800 inline-flex items-center gap-1 font-medium">
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Shortcut: {item.shortcut}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];
  if (!currentQuestion) return null;

  const answeredCount = Object.keys(answers).length;
  const lowTime = secondsLeft <= 60;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-blue-700">
              {TOPIC_MAP[currentQuestion.topicId]?.title ?? currentQuestion.topicName} · {currentQuestion.difficulty}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Question {currentIdx + 1} of {questions.length}
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border font-mono text-sm font-bold tabular-nums ${
              lowTime
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>
        </div>

        <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
          {currentQuestion.question}
        </h2>

        <div className="space-y-3">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = answers[currentQuestion.id] === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))
                }
                className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-center gap-3 cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white hover:border-blue-400 text-slate-800'
                }`}
              >
                <span className="font-mono text-xs font-bold w-6 h-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="text-sm sm:text-base font-medium">{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() =>
                setAnswers((prev) => {
                  const next = { ...prev };
                  delete next[currentQuestion.id];
                  return next;
                })
              }
              className="px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Clear Choice
            </button>
          </div>

          {currentIdx + 1 < questions.length ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => i + 1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <span>Next Question</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finalizeTest}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg cursor-pointer"
            >
              Submit Mock Test
            </button>
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Question Navigation
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {answeredCount} of {questions.length} answered
          </p>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {questions.map((q, idx) => {
            const isAnswered = answers[q.id] !== undefined;
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-10 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                  isCurrent
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : isAnswered
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span>Answered</span>
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
              {answeredCount}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Unanswered</span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums">
              {questions.length - answeredCount}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={finalizeTest}
          className="w-full py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-lg cursor-pointer"
        >
          Finish &amp; Grade Test
        </button>
      </aside>
    </div>
  );
};
