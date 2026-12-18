import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  RotateCcw,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { DEPARTMENT_MAP } from '../../shared/departments';
import { selectRandomQuestions } from '../data/questions';
import { APTITUDE_TOPICS, TOPIC_MAP } from '../data/topics';
import type {
  BankQuestion,
  DepartmentId,
  DifficultyLevel,
  QuestionAttempt,
  TopicId,
} from '../types/aptitude';

interface AdaptivePracticeProps {
  approvedBank: BankQuestion[];
  recentAttemptedIds: Set<string>;
  departmentId: DepartmentId;
  onRecordAttempt: (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => void;
  onInvestigateMistake: (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => void;
}

const LEVELS: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function pickAdaptiveQuestion(params: {
  bank: BankQuestion[];
  targetLevel: DifficultyLevel;
  seenIds: Set<string>;
  preferredTopicId: TopicId | 'all';
  departmentTopicIds: TopicId[];
}): BankQuestion {
  const { bank, targetLevel, seenIds, preferredTopicId, departmentTopicIds } = params;
  const scopedTopics =
    preferredTopicId === 'all' ? departmentTopicIds : [preferredTopicId];

  const exactRes = selectRandomQuestions({
    bank,
    topicIds: scopedTopics,
    difficulty: targetLevel,
    count: 1,
    recentAttemptedIds: seenIds,
    allowFallbackToSeen: false,
  });
  if (exactRes.questions[0]) return exactRes.questions[0];

  const fallbackRes = selectRandomQuestions({
    bank,
    topicIds: scopedTopics,
    difficulty: targetLevel,
    count: 1,
    recentAttemptedIds: seenIds,
    allowFallbackToSeen: true,
  });
  if (fallbackRes.questions[0]) return fallbackRes.questions[0];

  const anyRes = selectRandomQuestions({
    bank,
    difficulty: 'All',
    count: 1,
    recentAttemptedIds: seenIds,
    allowFallbackToSeen: true,
  });
  return anyRes.questions[0];
}

export const AdaptivePractice: React.FC<AdaptivePracticeProps> = ({
  approvedBank,
  recentAttemptedIds,
  departmentId,
  onRecordAttempt,
  onInvestigateMistake,
}) => {
  const department = DEPARTMENT_MAP[departmentId] ?? DEPARTMENT_MAP['cs-it'];
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<TopicId | 'all'>('all');
  const [currentLevel, setCurrentLevel] = useState<DifficultyLevel>('Beginner');
  const [sessionSeenIds, setSessionSeenIds] = useState<Set<string>>(() => new Set());

  const combinedSeen = useMemo(() => {
    const merged = new Set(recentAttemptedIds);
    sessionSeenIds.forEach((id) => merged.add(id));
    return merged;
  }, [recentAttemptedIds, sessionSeenIds]);

  const [currentQuestion, setCurrentQuestion] = useState<BankQuestion>(() =>
    pickAdaptiveQuestion({
      bank: approvedBank,
      targetLevel: 'Beginner',
      seenIds: recentAttemptedIds,
      preferredTopicId: 'all',
      departmentTopicIds: department.topicIds,
    })
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [elapsedLiveSec, setElapsedLiveSec] = useState(0);
  const [adaptationNote, setAdaptationNote] = useState<string>(
    'Starting at Beginner level with unseen shuffled questions. Answer correctly to step up!'
  );
  const [stats, setStats] = useState({ attempted: 0, correct: 0, totalTimeSec: 0 });
  const [lastAttemptRecord, setLastAttemptRecord] = useState<Omit<
    QuestionAttempt,
    'id' | 'timestamp'
  > | null>(null);

  const qStartRef = useRef<number>(Date.now());

  useEffect(() => {
    if (submitted) return;
    const timer = setInterval(() => {
      setElapsedLiveSec(Math.round((Date.now() - qStartRef.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [submitted, currentQuestion?.id]);

  const resetSession = (
    newTopicFilter: TopicId | 'all',
    startLevel: DifficultyLevel = 'Beginner'
  ) => {
    const emptySession = new Set<string>();
    const firstQ = pickAdaptiveQuestion({
      bank: approvedBank,
      targetLevel: startLevel,
      seenIds: recentAttemptedIds,
      preferredTopicId: newTopicFilter,
      departmentTopicIds: department.topicIds,
    });
    setSelectedTopicFilter(newTopicFilter);
    setCurrentLevel(startLevel);
    setSessionSeenIds(emptySession);
    setCurrentQuestion(firstQ);
    setSelectedOption(null);
    setSubmitted(false);
    setElapsedLiveSec(0);
    setStats({ attempted: 0, correct: 0, totalTimeSec: 0 });
    setLastAttemptRecord(null);
    setAdaptationNote(
      `Adaptive session reset at ${startLevel} level${
        newTopicFilter === 'all'
          ? ` for ${department.name}`
          : ` for ${TOPIC_MAP[newTopicFilter]?.title}`
      }.`
    );
    qStartRef.current = Date.now();
  };

  const handleSubmit = () => {
    if (selectedOption === null || submitted || !currentQuestion) return;
    const timeTaken = Math.max(1, Math.round((Date.now() - qStartRef.current) / 1000));
    const isCorrect = selectedOption === currentQuestion.correctIndex;

    const record: Omit<QuestionAttempt, 'id' | 'timestamp'> = {
      questionId: currentQuestion.id,
      topicId: currentQuestion.topicId,
      difficulty: currentQuestion.difficulty,
      questionText: currentQuestion.question,
      options: currentQuestion.options,
      selectedIndex: selectedOption,
      correctIndex: currentQuestion.correctIndex,
      isCorrect,
      timeTakenSec: timeTaken,
      mode: 'adaptive',
      formula: currentQuestion.formula,
      solution: currentQuestion.solution,
    };

    setSubmitted(true);
    setLastAttemptRecord(record);
    setSessionSeenIds((prev) => new Set(prev).add(currentQuestion.id));
    setStats((prev) => ({
      attempted: prev.attempted + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      totalTimeSec: prev.totalTimeSec + timeTaken,
    }));
    onRecordAttempt(record);
  };

  const handleNext = () => {
    if (!lastAttemptRecord || !currentQuestion) return;
    const wasCorrect = lastAttemptRecord.isCorrect;

    let nextLevel = currentLevel;
    let preferredTopic: TopicId | 'all' = selectedTopicFilter;
    let note = '';

    if (wasCorrect) {
      if (currentLevel === 'Beginner') {
        nextLevel = 'Intermediate';
        note = 'Great job! Stepping up difficulty to Intermediate level.';
      } else if (currentLevel === 'Intermediate') {
        nextLevel = 'Advanced';
        note = 'Strong accuracy! Advancing to placement-grade Advanced level.';
      } else {
        nextLevel = 'Advanced';
        note = 'Maintaining Advanced level challenge — keep up the speed!';
      }
    } else {
      preferredTopic =
        selectedTopicFilter === 'all' ? currentQuestion.topicId : selectedTopicFilter;
      if (currentLevel === 'Advanced') {
        nextLevel = 'Intermediate';
        note = `Serving an Intermediate ${TOPIC_MAP[preferredTopic]?.shortTitle} question to reinforce the concept.`;
      } else {
        nextLevel = 'Beginner';
        note = `Serving a Beginner question in ${TOPIC_MAP[preferredTopic]?.shortTitle} to build confidence.`;
      }
    }

    const updatedSeen = new Set(combinedSeen);
    updatedSeen.add(currentQuestion.id);

    const nextQ = pickAdaptiveQuestion({
      bank: approvedBank,
      targetLevel: nextLevel,
      seenIds: updatedSeen,
      preferredTopicId: preferredTopic,
      departmentTopicIds: department.topicIds,
    });
    setCurrentLevel(nextLevel);
    setCurrentQuestion(nextQ);
    setSelectedOption(null);
    setSubmitted(false);
    setLastAttemptRecord(null);
    setElapsedLiveSec(0);
    setAdaptationNote(note);
    qStartRef.current = Date.now();
  };

  const accuracy =
    stats.attempted > 0 ? Math.round((stats.correct / stats.attempted) * 100) : 0;
  const avgSpeed =
    stats.attempted > 0 ? Math.round(stats.totalTimeSec / stats.attempted) : 0;

  if (!currentQuestion) return null;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Adaptive Practice Engine
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Random non-repeating questions dynamically scale difficulty up or down based on your answers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter adaptive practice by topic"
            value={selectedTopicFilter}
            onChange={(e) => resetSession(e.target.value as TopicId | 'all', currentLevel)}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">{department.name} Topics (Mixed)</option>
            {APTITUDE_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => resetSession(selectedTopicFilter, lvl)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  currentLevel === lvl
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Current Difficulty</p>
          <p className="font-display text-lg font-bold text-violet-700 mt-1">
            {currentLevel}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Session Accuracy</p>
          <p className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-1">
            {accuracy}% ({stats.correct}/{stats.attempted})
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Avg Solving Speed</p>
          <p className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-1">
            {avgSpeed}s / Q
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Current Timer</p>
          <p className="font-mono text-lg font-bold text-blue-700 tabular-nums mt-1 inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            {elapsedLiveSec}s
          </p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm text-blue-900">
          <TrendingUp className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{adaptationNote}</span>
        </div>
        <button
          type="button"
          onClick={() => resetSession('all', 'Beginner')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between text-xs text-slate-500 pb-3 border-b border-slate-100">
          <span className="font-semibold text-blue-700">
            {TOPIC_MAP[currentQuestion.topicId]?.title ?? currentQuestion.topicName} · {currentQuestion.difficulty}
          </span>
          <span className="font-mono tabular-nums">
            Question #{stats.attempted + 1} · {currentQuestion.id}
          </span>
        </div>

        <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
          {currentQuestion.question}
        </h2>

        <div className="space-y-3">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectOpt = currentQuestion.correctIndex === idx;

            let classes = 'border-slate-200 bg-white hover:border-blue-400 text-slate-800';
            if (!submitted && isSelected) {
              classes = 'border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600';
            } else if (submitted && isCorrectOpt) {
              classes = 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600';
            } else if (submitted && isSelected && !isCorrectOpt) {
              classes = 'border-red-500 bg-red-50 text-red-950 ring-1 ring-red-500';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={submitted}
                onClick={() => setSelectedOption(idx)}
                className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${classes} ${
                  submitted ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold w-6 h-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="text-sm sm:text-base font-medium">{opt}</span>
                </div>
                {submitted && isCorrectOpt && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                )}
                {submitted && isSelected && !isCorrectOpt && (
                  <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {!submitted ? (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={selectedOption === null}
              onClick={handleSubmit}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg cursor-pointer"
            >
              Submit Answer
            </button>
          </div>
        ) : (
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div
              className={`p-4 rounded-lg border flex items-start gap-3 ${
                selectedOption === currentQuestion.correctIndex
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {selectedOption === currentQuestion.correctIndex ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-bold">
                  {selectedOption === currentQuestion.correctIndex
                    ? 'Correct! Advancing your challenge level.'
                    : `Incorrect — Correct Answer: ${currentQuestion.options[currentQuestion.correctIndex]}`}
                </p>
                <p className="text-xs mt-1">
                  {selectedOption === currentQuestion.correctIndex
                    ? 'Keep solving accurately to stay at peak difficulty.'
                    : 'We will give you an easier question on this concept next so you can master it.'}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm space-y-2">
              <p className="font-mono text-xs font-semibold text-blue-800">
                Formula: {currentQuestion.formula}
              </p>
              <p className="text-slate-800">{currentQuestion.solution}</p>
              <p className="text-violet-800 text-xs inline-flex items-center gap-1.5 font-medium pt-1">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Shortcut: {currentQuestion.shortcut}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {selectedOption !== currentQuestion.correctIndex && lastAttemptRecord ? (
                <button
                  type="button"
                  onClick={() => onInvestigateMistake(lastAttemptRecord)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Analyze Mistake with AI Detective</span>
                </button>
              ) : (
                <span className="text-xs text-slate-500">Speed &amp; accuracy tracked</span>
              )}

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                <span>Next Adaptive Question</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
