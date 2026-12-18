import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { QUESTION_BANK } from '../data/questions';
import { APTITUDE_TOPICS, TOPIC_MAP } from '../data/topics';
import type {
  AptitudeQuestion,
  QuestionAttempt,
  TopicId,
  TopicPerformanceStat,
} from '../types/aptitude';

interface TopicExplorerProps {
  initialTopicId?: TopicId | null;
  topicStats: TopicPerformanceStat[];
  onRecordAttempt: (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => void;
  onInvestigateMistake: (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => void;
  onAskAiAboutQuestion: (questionText: string) => void;
}

type TopicTab = 'concepts' | 'examples' | 'practice';

export const TopicExplorer: React.FC<TopicExplorerProps> = ({
  initialTopicId,
  topicStats,
  onRecordAttempt,
  onInvestigateMistake,
  onAskAiAboutQuestion,
}) => {
  const [selectedTopicId, setSelectedTopicId] = useState<TopicId | null>(initialTopicId ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<TopicTab>('concepts');

  // Module 5: Q&A session state (non-repeating queue)
  const [sessionQuestions, setSessionQuestions] = useState<AptitudeQuestion[]>([]);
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

  useEffect(() => {
    if (initialTopicId) {
      setSelectedTopicId(initialTopicId);
      setActiveTab('practice');
    }
  }, [initialTopicId]);

  const startPracticeSession = (topicId: TopicId) => {
    const pool = QUESTION_BANK.filter((q) => q.topicId === topicId);
    // Shuffle once so questions do not repeat within the session
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    setSessionQuestions(shuffled);
    setCurrentIdx(0);
    setSelectedOption(null);
    setSubmitted(false);
    setSessionResults({ correct: 0, total: 0 });
    setSessionFinished(false);
    setLastAttemptRecord(null);
    questionStartRef.current = Date.now();
  };

  useEffect(() => {
    if (selectedTopicId) {
      startPracticeSession(selectedTopicId);
    }
  }, [selectedTopicId]);

  const statsById = useMemo(
    () => Object.fromEntries(topicStats.map((s) => [s.topicId, s])),
    [topicStats]
  );

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return APTITUDE_TOPICS;
    return APTITUDE_TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  if (!selectedTopicId) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Aptitude Topics &amp; Concept Library
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Select any of the 12 core placement topics to review concepts, formulas, examples, and practice questions.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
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

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTopics.map((topic, index) => {
            const stat = statsById[topic.id];
            const qCount = QUESTION_BANK.filter((q) => q.topicId === topic.id).length;

            return (
              <div
                key={topic.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span className="font-mono tabular-nums">
                      {String(index + 1).padStart(2, '0')}. {topic.placementWeight} Weight
                    </span>
                    <span className="tabular-nums">
                      {stat && stat.attempted > 0
                        ? `${stat.accuracy}% accuracy · ${stat.attempted} solved`
                        : `${qCount} practice Qs`}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-semibold text-slate-900 mb-1.5">
                    {topic.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    {topic.summary}
                  </p>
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
                    <span>Practice Qs</span>
                    <ArrowRight className="w-3.5 h-3.5" />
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
            <span>All 12 Topics</span>
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900">{topic.title}</h1>
          <p className="text-sm text-slate-600">{topic.summary}</p>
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
            Practice Questions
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
                onClick={() => onAskAiAboutQuestion(`Explain the key formulas and shortcuts for ${topic.title} in simple English.`)}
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

      {/* TAB 3: MODULE 5 QUESTION AND ANSWER SYSTEM */}
      {activeTab === 'practice' && (
        <div className="max-w-3xl mx-auto">
          {sessionFinished ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  {topic.title} Practice Complete
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  You answered {sessionResults.correct} out of {sessionResults.total} questions correctly (
                  {sessionResults.total > 0
                    ? Math.round((sessionResults.correct / sessionResults.total) * 100)
                    : 0}
                  %). No questions were repeated.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => startPracticeSession(topic.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Practice Again</span>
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
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 tabular-nums">
                    Question {currentIdx + 1} of {sessionQuestions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.difficulty} Level</span>
                </div>
                <span className="font-mono tabular-nums">
                  Session Score: {sessionResults.correct}/{sessionResults.total}
                </span>
              </div>

              {/* Question Prompt */}
              <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                {currentQuestion.question}
              </h2>

              {/* 4 Multiple-Choice Options */}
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

              {/* Submit / Next Action */}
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
                  {/* Feedback Banner */}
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

                  {/* Formula, Solution, Shortcut */}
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
                          ? 'Finish Topic Practice'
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
