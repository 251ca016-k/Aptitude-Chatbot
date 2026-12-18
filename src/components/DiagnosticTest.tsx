import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { DEPARTMENT_MAP } from '../../shared/departments';
import { selectRandomQuestions } from '../data/questions';
import { TOPIC_MAP } from '../data/topics';
import type {
  AppSection,
  BankQuestion,
  DepartmentId,
  QuestionAttempt,
  TestResult,
  TestReviewItem,
  TopicBreakdownItem,
  TopicId,
} from '../types/aptitude';

interface DiagnosticTestProps {
  approvedBank: BankQuestion[];
  recentAttemptedIds: Set<string>;
  departmentId: DepartmentId;
  onCompleteDiagnostic: (
    result: Omit<TestResult, 'id' | 'timestamp'>,
    attempts: Omit<QuestionAttempt, 'id' | 'timestamp'>[]
  ) => void;
  onNavigate: (section: AppSection, topicId?: TopicId) => void;
  previousDiagnostic?: TestResult;
}

function buildDiagnosticQuestions(
  bank: BankQuestion[],
  recentAttemptedIds: Set<string>,
  departmentId: DepartmentId
): BankQuestion[] {
  const deptTopics = (DEPARTMENT_MAP[departmentId]?.topicIds ?? []).slice(0, 12);
  const pickedList: BankQuestion[] = [];
  const usedIds = new Set(recentAttemptedIds);

  for (const topicId of deptTopics) {
    const res = selectRandomQuestions({
      bank,
      topicIds: [topicId],
      difficulty: 'All',
      count: 1,
      recentAttemptedIds: usedIds,
      allowFallbackToSeen: true,
    });
    if (res.questions[0]) {
      pickedList.push(res.questions[0]);
      usedIds.add(res.questions[0].id);
    }
  }
  return pickedList;
}

export const DiagnosticTest: React.FC<DiagnosticTestProps> = ({
  approvedBank,
  recentAttemptedIds,
  departmentId,
  onCompleteDiagnostic,
  onNavigate,
  previousDiagnostic,
}) => {
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState<BankQuestion[]>(() =>
    buildDiagnosticQuestions(approvedBank, recentAttemptedIds, departmentId)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timings, setTimings] = useState<Record<string, number>>({});
  const [finishedResult, setFinishedResult] = useState<Omit<TestResult, 'id' | 'timestamp'> | null>(
    null
  );
  const qStartRef = useRef<number>(Date.now());

  const department = DEPARTMENT_MAP[departmentId] ?? DEPARTMENT_MAP['cs-it'];
  const currentQuestion = questions[currentIdx];

  const startTest = () => {
    const fresh = buildDiagnosticQuestions(approvedBank, recentAttemptedIds, departmentId);
    setQuestions(fresh);
    setCurrentIdx(0);
    setAnswers({});
    setTimings({});
    setFinishedResult(null);
    setStarted(true);
    qStartRef.current = Date.now();
  };

  const selectOption = (optIdx: number) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }));
  };

  const goNext = () => {
    if (!currentQuestion) return;
    const elapsed = Math.max(1, Math.round((Date.now() - qStartRef.current) / 1000));
    const nextTimings = { ...timings, [currentQuestion.id]: elapsed };
    setTimings(nextTimings);

    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      qStartRef.current = Date.now();
      return;
    }

    const review: TestReviewItem[] = [];
    const attempts: Omit<QuestionAttempt, 'id' | 'timestamp'>[] = [];
    const breakdownMap = new Map<TopicId, { attempted: number; correct: number }>();

    let score = 0;
    let totalDuration = 0;

    for (const q of questions) {
      const selected = answers[q.id] ?? null;
      const isCorrect = selected === q.correctIndex;
      const tSec = nextTimings[q.id] ?? 20;
      totalDuration += tSec;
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
          timeTakenSec: tSec,
          mode: 'diagnostic',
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

    const strongTopics = topicBreakdown.filter((t) => t.accuracy === 100).map((t) => t.topicId);
    const weakTopics = topicBreakdown.filter((t) => t.accuracy < 100).map((t) => t.topicId);
    const percentage = Math.round((score / Math.max(1, questions.length)) * 100);

    const result: Omit<TestResult, 'id' | 'timestamp'> = {
      type: 'diagnostic',
      title: `${department.name} Diagnostic Assessment`,
      score,
      totalQuestions: questions.length,
      percentage,
      durationSec: totalDuration,
      topicBreakdown,
      weakTopics,
      strongTopics,
      review,
    };

    setFinishedResult(result);
    onCompleteDiagnostic(result, attempts);
  };

  const displayResult = useMemo(
    () => finishedResult ?? (!started ? previousDiagnostic ?? null : null),
    [finishedResult, started, previousDiagnostic]
  );

  if (displayResult && (finishedResult || !started)) {
    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-violet-700 mb-1">Diagnostic Report</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Your Score: {displayResult.score} / {displayResult.totalQuestions} ({displayResult.percentage}%)
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              We identified {displayResult.strongTopics.length} strong topics and{' '}
              {displayResult.weakTopics.length} recommended improvement topics, and updated your 7-day study plan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={startTest}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retake New Random Set</span>
            </button>
            <button
              onClick={() => onNavigate('study-planner')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <span>View 7-Day Study Plan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 mb-4">
              <CheckCircle2 className="w-4 h-4" />
              <span>Strong Topics ({displayResult.strongTopics.length})</span>
            </div>
            {displayResult.strongTopics.length === 0 ? (
              <p className="text-sm text-slate-500">
                Practice the recommended topics below to build your strong foundation.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {displayResult.strongTopics.map((id) => (
                  <button
                    key={id}
                    onClick={() => onNavigate('topics', id)}
                    className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
                  >
                    {TOPIC_MAP[id]?.title ?? id}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-red-600 mb-4">
              <AlertTriangle className="w-4 h-4" />
              <span>Recommended Topics to Improve ({displayResult.weakTopics.length})</span>
            </div>
            {displayResult.weakTopics.length === 0 ? (
              <p className="text-sm text-emerald-700 font-medium">
                Outstanding! You answered every topic correctly. Try Timed Mock Tests next.
              </p>
            ) : (
              <div className="space-y-2.5">
                {displayResult.weakTopics.map((id) => (
                  <div
                    key={id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <span className="text-sm font-medium text-slate-800">
                      {TOPIC_MAP[id]?.title ?? id}
                    </span>
                    <button
                      onClick={() => onNavigate('topics', id)}
                      className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      Practice Now
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Detailed Question Review
          </h2>
          <div className="divide-y divide-slate-200">
            {displayResult.review.map((item, i) => (
              <div key={item.questionId} className="py-4 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {i + 1}. [{TOPIC_MAP[item.topicId]?.shortTitle ?? item.topicId}] {item.question}
                  </p>
                  {item.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 shrink-0">
                      <XCircle className="w-4 h-4" />
                      Incorrect
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  Your answer:{' '}
                  <span className="font-medium text-slate-900">
                    {item.selectedIndex !== null ? item.options[item.selectedIndex] : 'Skipped'}
                  </span>{' '}
                  · Correct answer:{' '}
                  <span className="font-semibold text-emerald-700">
                    {item.options[item.correctIndex]}
                  </span>
                </p>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <strong className="font-semibold">Solution:</strong> {item.solution}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
          <ClipboardCheck className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-violet-700">{department.name} Track</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Initial Placement Diagnostic Test
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            This randomised assessment picks 1 unseen question with shuffled answer options from each core topic in your department so we can map your strengths and recommend where to focus.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {questions.length} Qs
            </p>
            <p className="text-xs text-slate-600 mt-0.5">Random unseen per topic</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="font-mono text-lg font-bold text-slate-900">Shuffled</p>
            <p className="text-xs text-slate-600 mt-0.5">Unique per student attempt</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="font-mono text-lg font-bold text-slate-900">+50 Pts</p>
            <p className="text-xs text-slate-600 mt-0.5">Unlocks Diagnostic badge</p>
          </div>
        </div>

        <button
          onClick={startTest}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-lg cursor-pointer"
        >
          <span>Begin Diagnostic Test</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (!currentQuestion) return null;
  const currentAnswer = answers[currentQuestion.id];

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold text-blue-700">
            {TOPIC_MAP[currentQuestion.topicId]?.title ?? currentQuestion.topicName}
          </span>
          <span className="font-mono tabular-nums">
            Question {currentIdx + 1} of {questions.length}
          </span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all"
            style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
        {currentQuestion.question}
      </h2>

      <div className="space-y-3">
        {currentQuestion.options.map((opt, idx) => {
          const isSelected = currentAnswer === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => selectOption(idx)}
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

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => {
            setCurrentIdx((i) => Math.max(0, i - 1));
            qStartRef.current = Date.now();
          }}
          className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
        >
          Previous
        </button>

        <button
          type="button"
          disabled={currentAnswer === undefined}
          onClick={goNext}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg cursor-pointer"
        >
          <span>
            {currentIdx + 1 >= questions.length ? 'Submit Diagnostic Test' : 'Save & Next'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
