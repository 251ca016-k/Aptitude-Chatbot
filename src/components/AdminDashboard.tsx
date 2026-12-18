import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Edit3,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DEPARTMENTS } from '../../shared/departments';
import { QUESTION_BANK } from '../data/questions';
import { APTITUDE_TOPICS, TOPIC_MAP } from '../data/topics';
import type {
  BankQuestion,
  DepartmentId,
  DifficultyLevel,
  TopicId,
} from '../types/aptitude';
import {
  claimAdminPasscode,
  createAdminQuestion,
  deleteAdminQuestion,
  fetchAdminQuestions,
  fetchAdminStatus,
  generateAiQuestionApi,
  loginAdmin,
  updateAdminQuestion,
  type AdminOverviewResponse,
} from '../utils/api';

interface AdminDashboardProps {
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onBankChanged: () => void;
  onBackToApp?: () => void;
}

type AdminTab = 'pending' | 'browse' | 'add' | 'coverage';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminToken,
  onSetAdminToken,
  onBankChanged,
  onBackToApp,
}) => {
  const [passcode, setPasscode] = useState('');
  const [adminStatus, setAdminStatus] = useState<{
    envConfigured: boolean;
    hasClaimedPasscode: boolean;
  } | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('pending');

  // Browse filters
  const [filterTopic, setFilterTopic] = useState<TopicId | 'all'>('all');
  const [filterDiff, setFilterDiff] = useState<DifficultyLevel | 'All'>('All');
  const [filterSource, setFilterSource] = useState<'all' | 'custom' | 'builtin'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // Add New Question Form
  const [newTopicId, setNewTopicId] = useState<TopicId>('percentage');
  const [newDifficulty, setNewDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [newQuestion, setNewQuestion] = useState('');
  const [newOpts, setNewOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [newCorrectIdx, setNewCorrectIdx] = useState<0 | 1 | 2 | 3>(0);
  const [newFormula, setNewFormula] = useState('');
  const [newSolution, setNewSolution] = useState('');
  const [newShortcut, setNewShortcut] = useState('');
  const [newDeptIds, setNewDeptIds] = useState<DepartmentId[]>([]);
  const [submittingNew, setSubmittingNew] = useState(false);

  // Edit Question State
  const [editingQuestion, setEditingQuestion] = useState<BankQuestion | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Quick AI Generate in Admin
  const [aiGenTopic, setAiGenTopic] = useState<TopicId>('percentage');
  const [aiGenDiff, setAiGenDiff] = useState<DifficultyLevel>('Intermediate');
  const [aiGenerating, setAiGenerating] = useState(false);

  useEffect(() => {
    if (!adminToken) {
      fetchAdminStatus()
        .then(setAdminStatus)
        .catch(() => {});
    }
  }, [adminToken]);

  const loadOverview = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    setActionError('');
    try {
      const data = await fetchAdminQuestions(adminToken);
      setOverview(data);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load admin question bank.');
    } finally {
      setLoadingData(false);
    }
  }, [adminToken]);

  useEffect(() => {
    if (adminToken) {
      void loadOverview();
    }
  }, [adminToken, loadOverview]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim().length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    setAuthError('');
    setAuthLoading(true);
    try {
      const needsClaim =
        Boolean(adminStatus && !adminStatus.envConfigured && !adminStatus.hasClaimedPasscode);
      const res = needsClaim
        ? await claimAdminPasscode(passcode.trim())
        : await loginAdmin(passcode.trim());
      setPasscode('');
      onSetAdminToken(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid administrator passcode.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Merge custom + active builtin for browsing
  const allCombinedQuestions = useMemo(() => {
    if (!overview) return [];
    const customMap = new Map(overview.customQuestions.map((q) => [q.id, q]));
    const deletedSet = new Set(overview.deletedBuiltinIds);
    const activeBuiltins = QUESTION_BANK.filter(
      (q) => !deletedSet.has(q.id) && !customMap.has(q.id)
    );
    return [...overview.customQuestions, ...activeBuiltins];
  }, [overview]);

  const pendingQuestions = useMemo(
    () => (overview ? overview.customQuestions.filter((q) => q.status === 'pending') : []),
    [overview]
  );

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return allCombinedQuestions.filter((item) => {
      if (filterTopic !== 'all' && item.topicId !== filterTopic) return false;
      if (filterDiff !== 'All' && item.difficulty !== filterDiff) return false;
      if (filterSource === 'custom' && item.source === 'builtin') return false;
      if (filterSource === 'builtin' && item.source !== 'builtin') return false;
      if (qLower) {
        return (
          item.question.toLowerCase().includes(qLower) ||
          item.id.toLowerCase().includes(qLower) ||
          item.topicName.toLowerCase().includes(qLower)
        );
      }
      return true;
    });
  }, [allCombinedQuestions, filterTopic, filterDiff, filterSource, searchQuery]);

  const pageSize = 25;
  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));
  const pagedQuestions = filteredQuestions.slice((page - 1) * pageSize, page * pageSize);

  const handleApproveQuestion = async (id: string) => {
    if (!adminToken) return;
    setActionError('');
    try {
      await updateAdminQuestion(adminToken, id, { status: 'approved' });
      setActionNotice(`Question ${id} verified and published to official student tests.`);
      await loadOverview();
      onBankChanged();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to approve question.');
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!adminToken) return;
    setActionError('');
    try {
      await deleteAdminQuestion(adminToken, id);
      setActionNotice(`Question ${id} removed from question bank.`);
      await loadOverview();
      onBankChanged();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete question.');
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setActionError('');
    setActionNotice('');
    setSubmittingNew(true);
    try {
      const topicName = TOPIC_MAP[newTopicId]?.title ?? newTopicId;
      await createAdminQuestion(adminToken, {
        topicId: newTopicId,
        topicName,
        difficulty: newDifficulty,
        question: newQuestion,
        options: newOpts,
        correctIndex: newCorrectIdx,
        formula: newFormula,
        solution: newSolution,
        shortcut: newShortcut,
        departmentIds: newDeptIds.length > 0 ? newDeptIds : undefined,
      });
      setNewQuestion('');
      setNewOpts(['', '', '', '']);
      setNewFormula('');
      setNewSolution('');
      setNewShortcut('');
      setNewDeptIds([]);
      setActionNotice('New verified question added to the official bank.');
      await loadOverview();
      onBankChanged();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not add question.');
    } finally {
      setSubmittingNew(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingQuestion) return;
    setSavingEdit(true);
    setActionError('');
    try {
      await updateAdminQuestion(adminToken, editingQuestion.id, {
        topicId: editingQuestion.topicId,
        topicName: TOPIC_MAP[editingQuestion.topicId]?.title ?? editingQuestion.topicName,
        difficulty: editingQuestion.difficulty,
        question: editingQuestion.question,
        options: editingQuestion.options,
        correctIndex: editingQuestion.correctIndex,
        formula: editingQuestion.formula,
        solution: editingQuestion.solution,
        shortcut: editingQuestion.shortcut,
        status: editingQuestion.status,
      });
      setActionNotice(`Question ${editingQuestion.id} updated.`);
      setEditingQuestion(null);
      await loadOverview();
      onBankChanged();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAdminAiGenerate = async () => {
    setAiGenerating(true);
    setActionError('');
    setActionNotice('');
    try {
      const topicName = TOPIC_MAP[aiGenTopic]?.title ?? aiGenTopic;
      const res = await generateAiQuestionApi({
        topicId: aiGenTopic,
        topicName,
        difficulty: aiGenDiff,
      });
      setActionNotice(`Generated draft ${res.question.id}. Review & click Verify & Publish below.`);
      await loadOverview();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'AI question generation failed.');
    } finally {
      setAiGenerating(false);
    }
  };

  if (!adminToken) {
    const needsClaim = Boolean(
      adminStatus && !adminStatus.envConfigured && !adminStatus.hasClaimedPasscode
    );

    return (
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 space-y-5 my-6">
        <div className="w-12 h-12 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Admin Question Bank Access
          </h1>
          <p className="text-sm text-slate-600">
            {needsClaim
              ? 'No administrator passcode is configured yet. Create a secure passcode (min 6 chars) to claim Admin management rights.'
              : 'This portal is restricted to authorized administrators. Sign in to add, edit, delete, or verify AI-generated questions.'}
          </p>
        </div>

        {authError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {authError}
          </div>
        )}

        <form onSubmit={handleAdminAuth} className="space-y-4">
          <div>
            <label htmlFor="adm-pass" className="block text-xs font-medium text-slate-700 mb-1">
              {needsClaim ? 'Set Administrator Passcode' : 'Administrator Passcode'}
            </label>
            <input
              id="adm-pass"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode (min 6 chars)"
              className="w-full px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={authLoading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{needsClaim ? 'Claim & Open Admin' : 'Unlock Admin Portal'}</span>
                </>
              )}
            </button>
            {onBackToApp && (
              <button
                type="button"
                onClick={onBackToApp}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg cursor-pointer"
              >
                Back
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Protected Administrator Question Bank</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Question Bank Management &amp; Verification
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Add, edit, delete, scan duplicates, and verify Gemini AI drafts before students see them in tests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onBackToApp && (
            <button
              type="button"
              onClick={onBackToApp}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Student Portal
            </button>
          )}
          <button
            type="button"
            onClick={() => onSetAdminToken(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Admin</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Approved Questions</p>
            <p className="font-display text-2xl font-bold text-blue-700 mt-1 tabular-nums">
              {overview.totalApprovedCount.toLocaleString()}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Pending AI Verification</p>
            <p className="font-display text-2xl font-bold text-amber-600 mt-1 tabular-nums">
              {overview.totalPendingCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Registered Students</p>
            <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {overview.registeredStudentsCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">Duplicate Alerts</p>
            <p
              className={`font-display text-2xl font-bold mt-1 tabular-nums ${
                overview.duplicateGroups.length > 0 ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {overview.duplicateGroups.length}
            </p>
          </div>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
            activeTab === 'pending'
              ? 'bg-white text-violet-700 shadow-xs'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          Pending AI Review ({pendingQuestions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('browse')}
          className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
            activeTab === 'browse'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          Manage Questions ({allCombinedQuestions.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('add')}
          className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
            activeTab === 'add'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          Add New Question
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('coverage')}
          className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
            activeTab === 'coverage'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          Topic Counts &amp; Duplicates
        </button>
      </div>

      {loadingData && !overview ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading question bank...</span>
        </div>
      ) : null}

      {/* TAB 1: PENDING AI REVIEW */}
      {activeTab === 'pending' && overview && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end gap-3 justify-between">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Topic for New AI Draft
                </label>
                <select
                  value={aiGenTopic}
                  onChange={(e) => setAiGenTopic(e.target.value as TopicId)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  {APTITUDE_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Difficulty
                </label>
                <select
                  value={aiGenDiff}
                  onChange={(e) => setAiGenDiff(e.target.value as DifficultyLevel)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <button
                type="button"
                disabled={aiGenerating}
                onClick={handleAdminAiGenerate}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {aiGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Generate AI Draft</span>
              </button>
            </div>
          </div>

          {pendingQuestions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              No pending AI-generated questions awaiting review. Generate a draft above or check the Manage Questions tab.
            </div>
          ) : (
            pendingQuestions.map((q) => (
              <div key={q.id} className="bg-white border border-amber-200 rounded-xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-blue-700">
                    {q.topicName} · {q.difficulty} · {q.id}
                  </span>
                  <span className="font-semibold text-amber-700">Pending Verification</span>
                </div>
                <p className="font-display text-base font-semibold text-slate-900">{q.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg border ${
                        idx === q.correctIndex
                          ? 'bg-emerald-50 border-emerald-300 font-semibold text-emerald-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </div>
                  ))}
                </div>
                <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                  <p className="font-mono text-blue-800 font-semibold">Formula: {q.formula}</p>
                  <p>{q.solution}</p>
                  <p className="text-violet-700">Shortcut: {q.shortcut}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleApproveQuestion(q.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verify &amp; Publish</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(q)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reject / Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: BROWSE, EDIT & DELETE QUESTIONS */}
      {activeTab === 'browse' && overview && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search question text or ID..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <select
              value={filterTopic}
              onChange={(e) => {
                setFilterTopic(e.target.value as TopicId | 'all');
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="all">All Topics</option>
              {APTITUDE_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>

            <select
              value={filterDiff}
              onChange={(e) => {
                setFilterDiff(e.target.value as DifficultyLevel | 'All');
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="All">All Difficulties</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              value={filterSource}
              onChange={(e) => {
                setFilterSource(e.target.value as 'all' | 'custom' | 'builtin');
                setPage(1);
              }}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="all">All Sources</option>
              <option value="custom">Admin &amp; AI Custom</option>
              <option value="builtin">Built-In Bank</option>
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {pagedQuestions.map((q) => (
              <div key={q.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-slate-600">{q.id}</span>
                    <span>·</span>
                    <span className="font-semibold text-blue-700">{q.topicName}</span>
                    <span>·</span>
                    <span>{q.difficulty}</span>
                    <span>·</span>
                    <span className={q.status === 'approved' ? 'text-emerald-700 font-medium' : 'text-amber-600 font-medium'}>
                      {q.status === 'approved' ? 'Approved' : 'Pending'} ({q.source})
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{q.question}</p>
                  <p className="text-xs text-emerald-700">
                    Answer: {String.fromCharCode(65 + q.correctIndex)}) {q.options[q.correctIndex]}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {q.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleApproveQuestion(q.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(q)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="tabular-nums">
              Showing {pagedQuestions.length} of {filteredQuestions.length} matching questions
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-mono tabular-nums">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ADD NEW QUESTION */}
      {activeTab === 'add' && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-3xl"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Add New Verified Question
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Topic</label>
              <select
                value={newTopicId}
                onChange={(e) => setNewTopicId(e.target.value as TopicId)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {APTITUDE_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty</label>
              <select
                value={newDifficulty}
                onChange={(e) => setNewDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Question Text</label>
            <textarea
              rows={3}
              required
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Enter complete aptitude question..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx}>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Option {String.fromCharCode(65 + idx)}
                </label>
                <input
                  type="text"
                  required
                  value={newOpts[idx]}
                  onChange={(e) => {
                    const next = [...newOpts] as [string, string, string, string];
                    next[idx] = e.target.value;
                    setNewOpts(next);
                  }}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Correct Option
              </label>
              <select
                value={newCorrectIdx}
                onChange={(e) => setNewCorrectIdx(Number(e.target.value) as 0 | 1 | 2 | 3)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Required Formula
              </label>
              <input
                type="text"
                value={newFormula}
                onChange={(e) => setNewFormula(e.target.value)}
                placeholder="e.g., S.I. = (P × R × T) / 100"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Step-by-Step Explanation
            </label>
            <textarea
              rows={2}
              value={newSolution}
              onChange={(e) => setNewSolution(e.target.value)}
              placeholder="Explain every step clearly..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Shortcut Method
            </label>
            <input
              type="text"
              value={newShortcut}
              onChange={(e) => setNewShortcut(e.target.value)}
              placeholder="Quick placement exam tip..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 mb-1.5">
              Optional Department Tags (leave unchecked for all relevant departments)
            </p>
            <div className="flex flex-wrap gap-3">
              {DEPARTMENTS.map((dept) => {
                const checked = newDeptIds.includes(dept.id);
                return (
                  <label key={dept.id} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setNewDeptIds((prev) =>
                          checked ? prev.filter((id) => id !== dept.id) : [...prev, dept.id]
                        )
                      }
                    />
                    <span>{dept.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{submittingNew ? 'Saving...' : 'Save & Publish Question'}</span>
          </button>
        </form>
      )}

      {/* TAB 4: TOPIC COUNTS & DUPLICATE AUDIT */}
      {activeTab === 'coverage' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Approved Question Count per Topic
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {APTITUDE_TOPICS.map((topic) => {
                const count = overview.countsByTopic[topic.id] ?? 0;
                return (
                  <div
                    key={topic.id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <span className="text-slate-800 font-medium">{topic.title}</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        count >= 100 ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                    >
                      {count} questions
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Duplicate Question Scanner
            </h2>
            {overview.duplicateGroups.length === 0 ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Zero duplicate questions detected across the entire bank.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {overview.duplicateGroups.map((grp, i) => (
                  <div key={i} className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-2">
                    <p className="text-xs font-semibold text-red-800">
                      Duplicate wording ({grp.items.length} copies):
                    </p>
                    {grp.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-xs gap-2">
                        <span className="font-mono text-slate-700">{item.id}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(item.id)}
                          className="text-red-700 font-semibold hover:underline cursor-pointer"
                        >
                          Delete Copy
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* INLINE EDIT MODAL */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Edit Question ({editingQuestion.id})
              </h2>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={editingQuestion.topicId}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, topicId: e.target.value as TopicId })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                {APTITUDE_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <select
                value={editingQuestion.difficulty}
                onChange={(e) =>
                  setEditingQuestion({
                    ...editingQuestion,
                    difficulty: e.target.value as DifficultyLevel,
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <select
                value={editingQuestion.status}
                onChange={(e) =>
                  setEditingQuestion({
                    ...editingQuestion,
                    status: e.target.value as 'approved' | 'pending',
                  })
                }
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending Review</option>
              </select>
            </div>

            <textarea
              rows={3}
              value={editingQuestion.question}
              onChange={(e) =>
                setEditingQuestion({ ...editingQuestion, question: e.target.value })
              }
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((idx) => (
                <input
                  key={idx}
                  type="text"
                  value={editingQuestion.options[idx]}
                  onChange={(e) => {
                    const opts = [...editingQuestion.options] as [
                      string,
                      string,
                      string,
                      string,
                    ];
                    opts[idx] = e.target.value;
                    setEditingQuestion({ ...editingQuestion, options: opts });
                  }}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={editingQuestion.correctIndex}
                onChange={(e) =>
                  setEditingQuestion({
                    ...editingQuestion,
                    correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
                  })
                }
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
              <input
                type="text"
                value={editingQuestion.formula}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, formula: e.target.value })
                }
                placeholder="Formula"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <textarea
              rows={2}
              value={editingQuestion.solution}
              onChange={(e) =>
                setEditingQuestion({ ...editingQuestion, solution: e.target.value })
              }
              placeholder="Solution"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={editingQuestion.shortcut}
              onChange={(e) =>
                setEditingQuestion({ ...editingQuestion, shortcut: e.target.value })
              }
              placeholder="Shortcut"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
