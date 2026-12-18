import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  Loader2,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DEPARTMENTS } from '../../shared/departments';
import { APTITUDE_TOPICS, TOPIC_MAP } from '../data/topics';
import type {
  BankQuestion,
  DepartmentId,
  DifficultyLevel,
  TopicId,
} from '../types/aptitude';
import { generateAiQuestionApi } from '../utils/api';

interface AiQuestionGeneratorProps {
  defaultDepartmentId: DepartmentId;
  initialTopicId?: TopicId | null;
  onTrackAiUsage: () => void;
}

export const AiQuestionGenerator: React.FC<AiQuestionGeneratorProps> = ({
  defaultDepartmentId,
  initialTopicId,
  onTrackAiUsage,
}) => {
  const [topicId, setTopicId] = useState<TopicId>(initialTopicId ?? 'percentage');
  const [departmentId, setDepartmentId] = useState<DepartmentId>(defaultDepartmentId);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [drafts, setDrafts] = useState<BankQuestion[]>([]);
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const topicName = TOPIC_MAP[topicId]?.title ?? topicId;
      const res = await generateAiQuestionApi({
        topicId,
        topicName,
        difficulty,
        departmentId,
      });
      setDrafts((prev) => [res.question, ...prev]);
      setNotice(res.message);
      onTrackAiUsage();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate question draft right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-violet-700">
          <Sparkles className="w-4 h-4" />
          <span>Gemini AI Question Studio</span>
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          AI Question Generator &amp; Verification Queue
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Generate brand-new placement questions for any topic and difficulty level. Every AI draft is checked for duplicates and stored as <strong>Pending Review</strong> — unverified drafts never appear in official tests until approved by an Administrator.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label htmlFor="ai-gen-topic" className="block text-xs font-medium text-slate-700 mb-1">
            Aptitude / Domain Topic
          </label>
          <select
            id="ai-gen-topic"
            value={topicId}
            onChange={(e) => setTopicId(e.target.value as TopicId)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {APTITUDE_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ai-gen-dept" className="block text-xs font-medium text-slate-700 mb-1">
            Department Context
          </label>
          <select
            id="ai-gen-dept"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value as DepartmentId)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ai-gen-diff" className="block text-xs font-medium text-slate-700 mb-1">
            Difficulty Level
          </label>
          <select
            id="ai-gen-diff"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-60 rounded-lg cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Question</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {drafts.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Generated Drafts (Pending Admin Approval)
          </h2>
          {drafts.map((q) => {
            const selected = selectedChoices[q.id];
            const revealed = Boolean(revealedIds[q.id]);

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-blue-700">
                    {q.topicName} · {q.difficulty}
                  </span>
                  <span className="font-mono text-amber-700 font-semibold">
                    Status: Pending Admin Verification · {q.id}
                  </span>
                </div>

                <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                  {q.question}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, idx) => {
                    const isSelected = selected === idx;
                    const isCorrect = q.correctIndex === idx;
                    let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                    if (revealed && isCorrect) {
                      cls = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                    } else if (revealed && isSelected && !isCorrect) {
                      cls = 'border-red-500 bg-red-50 text-red-950';
                    } else if (!revealed && isSelected) {
                      cls = 'border-blue-600 bg-blue-50 text-blue-950';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={revealed}
                        onClick={() =>
                          setSelectedChoices((prev) => ({ ...prev, [q.id]: idx }))
                        }
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 cursor-pointer ${cls}`}
                      >
                        <span>
                          <strong className="font-mono mr-2">{String.fromCharCode(65 + idx)}.</strong>
                          {opt}
                        </span>
                        {revealed && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {revealed && isSelected && !isCorrect && (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {!revealed ? (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((prev) => ({ ...prev, [q.id]: true }))
                    }
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Preview Verified Solution
                  </button>
                ) : (
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2">
                    <p className="font-mono text-blue-800 font-semibold">
                      Formula: {q.formula}
                    </p>
                    <p className="text-slate-800">{q.solution}</p>
                    <p className="text-violet-800 inline-flex items-center gap-1.5 font-medium">
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>Shortcut: {q.shortcut}</span>
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
