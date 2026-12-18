import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  SearchCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { TOPIC_MAP } from '../data/topics';
import type {
  AppSection,
  QuestionAttempt,
  StudentAnalytics,
  TopicId,
} from '../types/aptitude';
import { analyzeMistakeWithAi, type MistakeDetectiveResponse } from '../utils/api';

/* =========================================================
   MODULE 7: SMART WEAKNESS DETECTOR
   ========================================================= */

interface WeaknessDetectorViewProps {
  analytics: StudentAnalytics;
  incorrectAttempts: QuestionAttempt[];
  onNavigate: (section: AppSection, topicId?: TopicId) => void;
  onInvestigateAttempt: (attempt: QuestionAttempt) => void;
}

const COMMON_MISTAKE_GUIDE: Partial<Record<TopicId, string>> = {
  percentage: 'Dividing by the new value instead of the original base value, or adding successive % changes directly.',
  'profit-loss': 'Calculating profit % on Selling Price instead of Cost Price, or applying discount on Cost Price.',
  probability: 'Forgetting overlapping outcomes in "OR" events (e.g., King of Hearts counted twice).',
  'simple-interest': 'Forgetting to convert months into years (÷12) before plugging into PRT/100.',
  'compound-interest': 'Using annual rate instead of half-yearly rate (R/2) and doubled periods (2T).',
  'problems-on-ages': 'Adding years to only one person instead of both people in a ratio equation.',
  'time-and-work': 'Adding total days directly instead of adding 1-day work rates (reciprocals).',
  'time-speed-distance': 'Mixing km/h with metres/seconds, or taking simple average of two speeds over equal distance.',
  'ratio-proportion': 'Combining A:B and B:C without making the common term B equal first.',
  average: 'Forgetting to multiply the average by the new headcount when a person joins or leaves.',
  'number-system': 'Using 1 as a prime number, or forgetting remainder cyclicity rules for powers.',
  'mixtures-allegations': 'Placing the mean value outside the cheaper-dearer range in the alligation cross.',
};

export const WeaknessDetectorView: React.FC<WeaknessDetectorViewProps> = ({
  analytics,
  incorrectAttempts,
  onNavigate,
  onInvestigateAttempt,
}) => {
  const attemptedTopics = analytics.topicStats.filter((t) => t.attempted > 0);
  const recommendedTopics = useMemo(() => {
    const weak = analytics.weakTopics;
    const developing = analytics.developingTopics;
    const notStarted = analytics.topicStats.filter((t) => t.status === 'Not Started');
    return [...weak, ...developing, ...notStarted].slice(0, 4);
  }, [analytics]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Smart Weakness Detector
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Topic-by-topic accuracy chart, common error diagnosis, and targeted practice recommendations.
          </p>
        </div>
        <button
          onClick={() => onNavigate('mistake-detective')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg cursor-pointer shrink-0"
        >
          <SearchCheck className="w-4 h-4" />
          <span>Open Mistake Detective</span>
        </button>
      </div>

      {/* Summary Triad */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            <span>Strong Topics</span>
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {analytics.strongTopics.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">75%+ accuracy achieved</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <AlertCircle className="w-4 h-4" />
            <span>Developing Topics</span>
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {analytics.developingTopics.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">55%–74% accuracy range</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-600">
            <AlertTriangle className="w-4 h-4" />
            <span>Weak Topics</span>
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {analytics.weakTopics.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Below 55% accuracy — focus first</p>
        </div>
      </div>

      {/* Topic-wise Performance Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Topic-Wise Performance Chart
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {attemptedTopics.length} of {analytics.topicStats.length} topics attempted
          </span>
        </div>

        <div className="space-y-3.5">
          {analytics.topicStats.map((stat) => {
            const barColor =
              stat.status === 'Strong'
                ? 'bg-emerald-600'
                : stat.status === 'Developing'
                  ? 'bg-amber-500'
                  : stat.status === 'Weak'
                    ? 'bg-red-500'
                    : 'bg-slate-200';

            return (
              <div key={stat.topicId} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900">{stat.title}</span>
                    <span className="text-xs text-slate-500">
                      · {stat.status}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-slate-600 tabular-nums flex items-center gap-3">
                    <span>
                      {stat.correct}/{stat.attempted} correct
                    </span>
                    <span className="font-bold text-slate-900 w-10 text-right">
                      {stat.attempted > 0 ? `${stat.accuracy}%` : '—'}
                    </span>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${stat.attempted > 0 ? Math.max(4, stat.accuracy) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Common Mistakes & Recommended Practice Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Recommended Topics to Practice
          </h2>
          <div className="space-y-3">
            {recommendedTopics.map((topic) => (
              <div
                key={topic.topicId}
                className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{topic.title}</h3>
                  <button
                    onClick={() => onNavigate('topics', topic.topicId)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    <span>Practice Topic</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Common mistake to watch:</strong>{' '}
                  {COMMON_MISTAKE_GUIDE[topic.topicId] ??
                    'Carefully check units, base values, and all given constraints before picking an option.'}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Incorrect Attempts */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Recent Incorrect Answers ({incorrectAttempts.length})
          </h2>
          {incorrectAttempts.length === 0 ? (
            <div className="p-6 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50">
              <p className="text-sm font-medium text-slate-700">
                No incorrect attempts logged yet
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Whenever you miss a question in practice or tests, it appears here for instant root-cause analysis.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {incorrectAttempts.slice(0, 8).map((att) => (
                <div
                  key={att.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-red-600">
                      {TOPIC_MAP[att.topicId]?.shortTitle}
                    </span>
                    <button
                      onClick={() => onInvestigateAttempt(att)}
                      className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
                    >
                      Inspect Mistake
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-slate-800 line-clamp-2">
                    {att.questionText}
                  </p>
                  <p className="text-xs text-slate-500">
                    Picked: <span className="text-red-600 font-medium">{att.options[att.selectedIndex]}</span> ·
                    Correct: <span className="text-emerald-700 font-medium">{att.options[att.correctIndex]}</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

/* =========================================================
   MODULE 9: MISTAKE DETECTIVE
   ========================================================= */

interface MistakeDetectiveViewProps {
  incorrectAttempts: QuestionAttempt[];
  initialAttempt: Omit<QuestionAttempt, 'id' | 'timestamp'> | null;
  onTrackAiUsage: () => void;
}

const SAMPLE_MISTAKE: Omit<QuestionAttempt, 'id' | 'timestamp'> = {
  questionId: 'sample-pl-trap',
  topicId: 'profit-loss',
  difficulty: 'Intermediate',
  questionText:
    'A shopkeeper sells two speakers for ₹1,200 each. On one he gains 20% and on the other he loses 20%. What is his overall percentage result?',
  options: ['No profit no loss', '4% profit', '4% loss', '2% loss'],
  selectedIndex: 0,
  correctIndex: 2,
  isCorrect: false,
  timeTakenSec: 32,
  mode: 'topic',
  formula: 'Overall Loss % = (Common Gain or Loss %)^2 / 100',
  solution:
    'CP1 = 1200/1.2 = 1000. CP2 = 1200/0.8 = 1500. Total CP = 2500, Total SP = 2400. Overall loss = 100/2500 = 4%.',
};

export const MistakeDetectiveView: React.FC<MistakeDetectiveViewProps> = ({
  incorrectAttempts,
  initialAttempt,
  onTrackAiUsage,
}) => {
  const [activeAttempt, setActiveAttempt] = useState<Omit<QuestionAttempt, 'id' | 'timestamp'>>(
    initialAttempt ?? incorrectAttempts[0] ?? SAMPLE_MISTAKE
  );
  const [analysis, setAnalysis] = useState<MistakeDetectiveResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [similarSelected, setSimilarSelected] = useState<number | null>(null);
  const [similarSubmitted, setSimilarSubmitted] = useState(false);

  const runAnalysis = async (target: Omit<QuestionAttempt, 'id' | 'timestamp'>) => {
    setActiveAttempt(target);
    setAnalysis(null);
    setError('');
    setSimilarSelected(null);
    setSimilarSubmitted(false);
    setLoading(true);

    try {
      const res = await analyzeMistakeWithAi({
        question: target.questionText,
        options: target.options,
        selectedIndex: target.selectedIndex,
        correctIndex: target.correctIndex,
        topic: TOPIC_MAP[target.topicId]?.title ?? target.topicId,
        standardSolution: target.solution,
      });
      setAnalysis(res);
      onTrackAiUsage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze mistake right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialAttempt) {
      void runAnalysis(initialAttempt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAttempt]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Mistake Detective
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Select any incorrect answer to pinpoint the exact calculation trap, review the right steps, and solve a fresh practice problem immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Incorrect Attempts Picker */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Select Mistake to Inspect
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {incorrectAttempts.length} logged
            </span>
          </div>

          {incorrectAttempts.length === 0 ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                You have no wrong answers logged yet. Try analyzing our classic placement trap question below!
              </p>
              <button
                type="button"
                onClick={() => runAnalysis(SAMPLE_MISTAKE)}
                className="w-full text-left p-3 rounded-lg border border-violet-300 bg-violet-50/60 hover:bg-violet-50 cursor-pointer space-y-1"
              >
                <span className="text-xs font-semibold text-violet-700">Sample Case · Profit &amp; Loss</span>
                <p className="text-xs text-slate-800 line-clamp-2">{SAMPLE_MISTAKE.questionText}</p>
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {incorrectAttempts.slice(0, 12).map((att) => {
                const isActive =
                  activeAttempt.questionText === att.questionText &&
                  activeAttempt.selectedIndex === att.selectedIndex;
                return (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => runAnalysis(att)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                      isActive
                        ? 'border-blue-600 bg-blue-50/60'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-red-600">
                        {TOPIC_MAP[att.topicId]?.shortTitle}
                      </span>
                      <span className="text-slate-400">{att.difficulty}</span>
                    </div>
                    <p className="text-xs text-slate-800 line-clamp-2">{att.questionText}</p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Active Case & AI Diagnosis */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-blue-700">
                {TOPIC_MAP[activeAttempt.topicId]?.title} · Case Breakdown
              </span>
              <button
                type="button"
                disabled={loading}
                onClick={() => runAnalysis(activeAttempt)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Diagnosing Mistake...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Analyze Mistake with Gemini AI</span>
                  </>
                )}
              </button>
            </div>

            <p className="font-display text-base sm:text-lg font-semibold text-slate-900">
              {activeAttempt.questionText}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900">
                <span className="font-semibold">Selected (Wrong):</span>{' '}
                {activeAttempt.options[activeAttempt.selectedIndex]}
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                <span className="font-semibold">Correct Answer:</span>{' '}
                {activeAttempt.options[activeAttempt.correctIndex]}
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {analysis && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Diagnosis: {analysis.mistakeType}
                  </h2>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="p-4 rounded-lg bg-red-50/60 border border-red-200">
                    <p className="text-xs font-semibold text-red-800 mb-1">
                      Why Your Answer Was Wrong
                    </p>
                    <p className="text-slate-800 leading-relaxed">{analysis.whyWrong}</p>
                  </div>

                  <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-200">
                    <p className="text-xs font-semibold text-emerald-800 mb-1">
                      Verified Correct Calculation
                    </p>
                    <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {analysis.correctCalculation}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-blue-50/60 border border-blue-200 text-xs sm:text-sm text-blue-950">
                    <strong>How to avoid this next time:</strong> {analysis.preventionTip}
                  </div>
                </div>
              </div>

              {/* Interactive Similar Practice Problem */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-violet-700">
                    Practice Similar Problem
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 mt-1">
                    {analysis.similarProblem.question}
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {analysis.similarProblem.options.map((opt, idx) => {
                    const isSelected = similarSelected === idx;
                    const isRight = analysis.similarProblem.correctIndex === idx;
                    let cls = 'border-slate-200 bg-white hover:border-blue-400 text-slate-800';
                    if (!similarSubmitted && isSelected) {
                      cls = 'border-blue-600 bg-blue-50 ring-1 ring-blue-600';
                    } else if (similarSubmitted && isRight) {
                      cls = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                    } else if (similarSubmitted && isSelected && !isRight) {
                      cls = 'border-red-500 bg-red-50 text-red-900';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={similarSubmitted}
                        onClick={() => setSimilarSelected(idx)}
                        className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between gap-2 ${cls} ${
                          similarSubmitted ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span>
                          <strong className="font-mono mr-2">
                            {String.fromCharCode(65 + idx)}.
                          </strong>
                          {opt}
                        </span>
                        {similarSubmitted && isRight && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {similarSubmitted && isSelected && !isRight && (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {!similarSubmitted ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={similarSelected === null}
                      onClick={() => setSimilarSubmitted(true)}
                      className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-lg cursor-pointer"
                    >
                      Check Similar Answer
                    </button>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-1.5">
                    <p className="font-mono font-semibold text-blue-800">
                      Formula: {analysis.similarProblem.formula}
                    </p>
                    <p className="text-slate-700">{analysis.similarProblem.solution}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
