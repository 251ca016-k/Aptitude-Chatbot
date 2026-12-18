import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DEPARTMENT_MAP, DOMAIN_TOPIC_MAPPING } from '../../shared/departments';
import { selectRandomQuestions } from '../data/questions';
import { APTITUDE_TOPICS, TOPIC_MAP } from '../data/topics';
import type {
  AppSection,
  BankQuestion,
  DepartmentId,
  DifficultyLevel,
  QuestionAttempt,
  TopicId,
  TopicPerformanceStat,
} from '../types/aptitude';

interface TopicExplorerProps {
  initialTopicId?: TopicId | null;
  topicStats: TopicPerformanceStat[];
  approvedBank: BankQuestion[];
  recentAttemptedIds: Set<string>;
  departmentId: DepartmentId;
  preferredDomain: string;
  onRecordAttempt: (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => void;
  onInvestigateMistake: (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => void;
  onAskAiAboutQuestion: (questionText: string) => void;
  onNavigate: (section: AppSection, topicId?: TopicId) => void;
}

type TopicTab = 'concepts' | 'examples' | 'practice';
type TopicScope = 'domain' | 'department' | 'all';

export const TopicExplorer: React.FC<TopicExplorerProps> = ({
  initialTopicId,
  topicStats,
  approvedBank,
  recentAttemptedIds,
  departmentId,
  preferredDomain,
  onRecordAttempt,
  onInvestigateMistake,
  onAskAiAboutQuestion,
  onNavigate,
}) => {
  const [selectedTopicId, setSelectedTopicId] = useState<TopicId | null>(initialTopicId ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const [topicScope, setTopicScope] = useState<TopicScope>('department');
  const [activeTab, setActiveTab] = useState<TopicTab>('concepts');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'All'>('All');

  // Module 5: Random non-repeating Q&A session state
  const [sessionQuestions, setSessionQuestions] = useState<BankQuestion[]>([]);
  const [exhaustedUnseen, setExhaustedUnseen] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [sessionResults, setSessionResults] = useState<{ correct: number; total: number }>({
    correct: 0,
    total: 0,
  });
  const [sessionFinished, setSessionFinished] = useState(false);
  const [lastAttemptRecord, setLastAttemptRecord] = useState<Omit<
    QuestionAttempt,
    'id' | 'timestamp'
  > | null>(null);

  const questionStartRef = useRef<number>(Date.now());
  const department = DEPARTMENT_MAP[departmentId] ?? DEPARTMENT_MAP['cs-it'];
  const domainTopicSet = useMemo(
    () => new Set(DOMAIN_TOPIC_MAPPING[preferredDomain] ?? department.topicIds),
    [preferredDomain, department.topicIds]
  );
  const deptTopicSet = useMemo(() => new Set(department.topicIds), [department.topicIds]);

  useEffect(() => {
    if (initialTopicId) {
      setSelectedTopicId(initialTopicId);
      setActiveTab('practice');
    }
  }, [initialTopicId]);

  const startPracticeSession = useCallback(
    (
      topicId: TopicId,
      difficulty: DifficultyLevel | 'All' = difficultyFilter,
      allowFallbackToSeen = false
    ) => {
      const picked = selectRandomQuestions({
        bank: approvedBank,
        topicIds: [topicId],
        difficulty,
        count: 15,
        recentAttemptedIds,
        allowFallbackToSeen,
      });

      setSessionQuestions(picked.questions);
      setExhaustedUnseen(picked.exhaustedUnseen && !allowFallbackToSeen);
      setCurrentIdx(0);
      setSelectedOption(null);
      setSubmitted(false);
      setSessionResults({ correct: 0, total: 0 });
      setSessionFinished(false);
      setLastAttemptRecord(null);
      questionStartRef.current = Date.now();
    },
    [approvedBank, difficultyFilter, recentAttemptedIds]
  );

  useEffect(() => {
    if (selectedTopicId) {
      startPracticeSession(selectedTopicId, difficultyFilter, false);
    }
    // Only restart automatically when topic or difficulty changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTopicId, difficultyFilter]);

  const statsById = useMemo(
    () => Object.fromEntries(topicStats.map((s) => [s.topicId, s])),
    [topicStats]
  );

  const visibleTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return APTITUDE_TOPICS.filter((t) => {
      if (topicScope === 'domain' && !domainTopicSet.has(t.id)) return false;
      if (topicScope === 'department' && !deptTopicSet.has(t.id)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, topicScope, domainTopicSet, deptTopicSet]);

  if (!selectedTopicId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-violet-700 mb-1">
              {department.name} · {preferredDomain}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Aptitude Topics &amp; Question Bank
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Explore concepts, formulas, worked examples, and randomised non-repeating practice sets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTopicScope('domain')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  topicScope === 'domain'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Domain
              </button>
              <button
                type="button"
                onClick={() => setTopicScope('department')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  topicScope === 'department'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Department
              </button>
              <button
                type="button"
                onClick={() => setTopicScope('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  topicScope === 'all'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All {APTITUDE_TOPICS.length} Topics
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleTopics.map((topic, index) => {
            const stat = statsById[topic.id];
            const topicQs = approvedBank.filter((q) => q.topicId === topic.id);
            const unseenCount = topicQs.filter((q) => !recentAttemptedIds.has(q.id)).length;

            return (
              <div
                key={topic.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span className="font-mono tabular-nums">
                      {String(index + 1).padStart(2, '0')}. {topic.category}
                    </span>
                    <span className="tabular-nums font-medium text-blue-700">
                      {unseenCount}/{topicQs.length} unseen
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-semibold text-slate-900 mb-1.5">
                    {topic.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed mb-3">
                    {topic.summary}
                  </p>
                  {stat && stat.attempted > 0 && (
                    <p className="text-xs font-medium text-slate-600 mb-3 tabular-nums">
                      Your score: <strong className="text-slate-900">{stat.accuracy}%</strong> ({stat.correct}/{stat.attempted} solved)
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      setActiveTab('concepts');
                    }}
                    className="text-sm font-medium text-slate-700 hover:text-blue-600 cursor-pointer whitespace-nowrap"
                  >
                    Study Formulas
                  </button>
                  <button
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      setActiveTab('practice');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Random Practice</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const topic = TOPIC_MAP[selectedTopicId];
  const currentQuestion = sessionQuestions[currentIdx];

  const handleAnswerSubmit = () => {
    if (selectedOption === null || !currentQuestion || submitted) return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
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
      timeTakenSec: elapsedSec,
      mode: 'topic',
      formula: currentQuestion.formula,
      solution: currentQuestion.solution,
    };

    setSubmitted(true);
    setLastAttemptRecord(record);
    setSessionResults((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    onRecordAttempt(record);
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 >= sessionQuestions.length) {
      setSessionFinished(true);
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSelectedOption(null);
    setSubmitted(false);
    setLastAttemptRecord(null);
    questionStartRef.current = Date.now();
  };

  const totalTopicQuestions = approvedBank.filter((q) => q.topicId === selectedTopicId).length;
  const unseenTopicQuestions = approvedBank.filter(
    (q) => q.topicId === selectedTopicId && !recentAttemptedIds.has(q.id)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Back */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div className="space-y-1">
          <button
            onClick={() => setSelectedTopicId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Topics</span>
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900">{topic.title}</h1>
          <p className="text-sm text-slate-600">
            {topic.summary} ({unseenTopicQuestions} unseen of {totalTopicQuestions} verified questions)
          </p>
        </div>

        {/* Segmented Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-center shrink-0">
          <button
            onClick={() => setActiveTab('concepts')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'concepts'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Concepts &amp; Formulas
          </button>
          <button
            onClick={() => setActiveTab('examples')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'examples'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Worked Examples
          </button>
          <button
            onClick={() => setActiveTab('practice')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'practice'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Random Practice
          </button>
        </div>
      </div>

      {/* TAB 1: CONCEPTS & FORMULAS */}
      {activeTab === 'concepts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
              Core Concepts
            </h2>
            <ul className="space-y-3">
              {topic.concepts.map((concept, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                  <span className="font-mono text-xs font-semibold text-blue-600 mt-0.5 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{concept}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
              Essential Formulas
            </h2>
            <div className="space-y-3">
              {topic.formulas.map((f, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <p className="text-xs font-medium text-slate-500 mb-1">{f.label}</p>
                  <p className="font-mono text-sm font-semibold text-violet-800 break-words">
                    {f.expression}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() =>
                  onAskAiAboutQuestion(
                    `Explain the key formulas and shortcuts for ${topic.title} in simple English.`
                  )
                }
                className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
              >
                Ask AI Tutor about {topic.shortTitle} formulas
              </button>
              <button
                onClick={() => setActiveTab('practice')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                <span>Start Practice</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: WORKED EXAMPLES */}
      {activeTab === 'examples' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {topic.examples.map((ex, idx) => (
            <article key={idx} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-blue-700">Example {idx + 1}</span>
                <span className="font-mono font-semibold text-emerald-700">Answer: {ex.answer}</span>
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                {ex.problem}
              </h3>
              <div className="space-y-2 text-sm text-slate-700">
                <p className="font-medium text-slate-900">Step-by-Step Method:</p>
                <p className="leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  {ex.solution}
                </p>
              </div>
              <div className="space-y-1.5 text-sm">
                <p className="font-medium text-violet-800 inline-flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" />
                  <span>Placement Shortcut</span>
                </p>
                <p className="text-slate-700 bg-violet-50/60 p-3.5 rounded-lg border border-violet-200">
                  {ex.shortcut}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: RANDOM NON-REPEATING QUESTION AND ANSWER SYSTEM */}
      {activeTab === 'practice' && (
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Difficulty & Randomizer Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyFilter(lvl)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    difficultyFilter === lvl
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => startPracticeSession(topic.id, difficultyFilter, false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Fresh Random Set</span>
            </button>
          </div>

          {exhaustedUnseen || sessionQuestions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
              <CheckCircle2 className="w-11 h-11 text-blue-600 mx-auto" />
              <h2 className="font-display text-xl font-bold text-slate-900">
                {totalTopicQuestions === 0
                  ? `No questions available for ${topic.title} yet`
                  : `You have practiced all unseen ${difficultyFilter === 'All' ? '' : difficultyFilter + ' '}questions in ${topic.title}!`}
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                To prevent repeat questions, completed items are skipped automatically. You can reshuffle previously seen questions with randomized options, try another difficulty level, or generate a fresh AI draft.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {totalTopicQuestions > 0 && (
                  <button
                    type="button"
                    onClick={() => startPracticeSession(topic.id, difficultyFilter, true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Practice Seen Questions (Shuffled)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('ai-question-gen', topic.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-violet-700 bg-violet-50 border border-violet-200 hover:bg-violet-100 rounded-lg cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Open AI Question Generator</span>
                </button>
              </div>
            </div>
          ) : sessionFinished ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  {topic.title} Practice Set Complete
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  You answered {sessionResults.correct} out of {sessionResults.total} questions correctly (
                  {sessionResults.total > 0
                    ? Math.round((sessionResults.correct / sessionResults.total) * 100)
                    : 0}
                  %). Every question and option order was randomized without duplicates.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => startPracticeSession(topic.id, difficultyFilter, false)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Generate Next New Set</span>
                </button>
                <button
                  onClick={() => setSelectedTopicId(null)}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  Choose Another Topic
                </button>
              </div>
            </div>
          ) : currentQuestion ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 tabular-nums">
                    Question {currentIdx + 1} of {sessionQuestions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.difficulty} Level</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400">{currentQuestion.id}</span>
                </div>
                <span className="font-mono tabular-nums">
                  Session Score: {sessionResults.correct}/{sessionResults.total}
                </span>
              </div>

              <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                {currentQuestion.question}
              </h2>

              <div className="space-y-3" role="radiogroup" aria-label="Answer options">
                {currentQuestion.options.map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isSelected = selectedOption === idx;
                  const isCorrectOption = currentQuestion.correctIndex === idx;

                  let styleClass =
                    'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30 text-slate-800';
                  if (!submitted && isSelected) {
                    styleClass = 'border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600';
                  } else if (submitted && isCorrectOption) {
                    styleClass =
                      'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600';
                  } else if (submitted && isSelected && !isCorrectOption) {
                    styleClass = 'border-red-500 bg-red-50 text-red-950 ring-1 ring-red-500';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${styleClass} ${
                        submitted ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold w-6 h-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                          {letter}
                        </span>
                        <span className="text-sm sm:text-base font-medium">{opt}</span>
                      </div>
                      {submitted && isCorrectOption && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      )}
                      {submitted && isSelected && !isCorrectOption && (
                        <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {!submitted ? (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => onAskAiAboutQuestion(currentQuestion.question)}
                    className="text-xs font-medium text-violet-700 hover:underline cursor-pointer"
                  >
                    Need a hint from AI Tutor?
                  </button>
                  <button
                    type="button"
                    disabled={selectedOption === null}
                    onClick={handleAnswerSubmit}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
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
                          ? 'Correct Answer!'
                          : `Incorrect — Correct Answer is ${String.fromCharCode(
                              65 + currentQuestion.correctIndex
                            )}) ${currentQuestion.options[currentQuestion.correctIndex]}`}
                      </p>
                      <p className="text-xs mt-0.5 opacity-90">
                        Review the formula, step-by-step calculation, and placement shortcut below.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-sm">
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-xs font-semibold text-slate-500 mb-1">Formula Used</p>
                      <p className="font-mono text-xs sm:text-sm font-semibold text-blue-800">
                        {currentQuestion.formula}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-xs font-semibold text-slate-500 mb-1">
                        Step-by-Step Solution
                      </p>
                      <p className="text-slate-800 leading-relaxed">{currentQuestion.solution}</p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-violet-50/70 border border-violet-200">
                      <p className="text-xs font-semibold text-violet-800 mb-1 inline-flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>Shortcut Method</span>
                      </p>
                      <p className="text-slate-800 leading-relaxed">{currentQuestion.shortcut}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    {selectedOption !== currentQuestion.correctIndex && lastAttemptRecord ? (
                      <button
                        type="button"
                        onClick={() => onInvestigateMistake(lastAttemptRecord)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Open in Mistake Detective</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>+10 pts earned</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                    >
                      <span>
                        {currentIdx + 1 >= sessionQuestions.length
                          ? 'Finish Practice Set'
                          : 'Next Question'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
