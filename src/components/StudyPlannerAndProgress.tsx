import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Loader2,
  LogOut,
  RefreshCw,
  Sparkles,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import { DEPARTMENTS, DEPARTMENT_MAP } from '../../shared/departments';
import { TOPIC_MAP } from '../data/topics';
import type {
  AppSection,
  DepartmentId,
  QuestionAttempt,
  StudentAnalytics,
  StudentProfile,
  StudyTask,
  TestResult,
  TopicId,
} from '../types/aptitude';
import { fetchAiStudyTips, type StudyTipsResponse } from '../utils/api';
import { BADGE_DEFINITIONS } from '../utils/storage';

/* =========================================================
   MODULE 13: PERSONAL 7-DAY STUDY PLANNER
   ========================================================= */

interface StudyPlannerViewProps {
  studyPlan: StudyTask[];
  weakTopics: TopicId[];
  onToggleTask: (taskId: string) => void;
  onRegeneratePlan: () => void;
  onNavigate: (section: AppSection, topicId?: TopicId) => void;
}

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  studyPlan,
  weakTopics,
  onToggleTask,
  onRegeneratePlan,
  onNavigate,
}) => {
  const completedCount = studyPlan.filter((t) => t.completed).length;
  const pendingCount = studyPlan.length - completedCount;
  const progressPct =
    studyPlan.length > 0 ? Math.round((completedCount / studyPlan.length) * 100) : 0;

  const days = [1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Personal 7-Day Study Planner
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tailored around your weak topics ({weakTopics.length > 0 ? weakTopics.map((id) => TOPIC_MAP[id]?.shortTitle).join(', ') : 'Core Foundation'}), combining daily practice, revision, and mock tests.
          </p>
        </div>

        <button
          type="button"
          onClick={onRegeneratePlan}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Plan from Weak Topics</span>
        </button>
      </div>

      {/* Progress Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Completed Activities</p>
          <p className="font-display text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {completedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Pending Activities</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span>Weekly Completion</span>
            <span className="font-mono font-bold text-blue-700 tabular-nums">{progressPct}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-violet-600 rounded-full transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 7-Day Task Grid */}
      <div className="space-y-4">
        {days.map((dayNum) => {
          const dayTasks = studyPlan.filter((t) => t.day === dayNum);
          if (dayTasks.length === 0) return null;

          return (
            <section
              key={dayNum}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2 className="font-display text-base font-semibold text-slate-900 inline-flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-blue-600" />
                  <span>{dayTasks[0].dayLabel}</span>
                </h2>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {dayTasks.filter((t) => t.completed).length}/{dayTasks.length} done
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {dayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <label className="flex items-start gap-3 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => onToggleTask(task.id)}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer"
                      />
                      <span
                        className={`text-sm ${
                          task.completed ? 'line-through text-slate-400' : 'text-slate-800 font-medium'
                        }`}
                      >
                        {task.title}
                      </span>
                    </label>

                    <div className="flex items-center gap-3 pl-7 sm:pl-0 shrink-0">
                      <span className="text-xs text-slate-500 capitalize">
                        {task.taskType === 'ai-review' ? 'AI Review' : task.taskType}
                      </span>
                      {task.topicId && (
                        <button
                          type="button"
                          onClick={() => onNavigate('topics', task.topicId)}
                          className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          Practice
                        </button>
                      )}
                      {task.taskType === 'mock' && (
                        <button
                          type="button"
                          onClick={() => onNavigate('mock-test')}
                          className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
                        >
                          Open Mock
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================
   MODULE 14: ACHIEVEMENTS AND REWARDS
   ========================================================= */

interface AchievementsViewProps {
  profile: StudentProfile;
  analytics: StudentAnalytics;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({ profile, analytics }) => {
  const [trophyFailed, setTrophyFailed] = useState(false);
  const unlockedSet = new Set(profile.unlockedBadges);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs font-semibold text-violet-700">Milestones &amp; Consistency</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Achievements &amp; Rewards
          </h1>
          <p className="text-sm text-slate-600 max-w-xl">
            Earn points for every question solved, maintain your daily practice streak, and unlock placement milestones as you progress.
          </p>

          <div className="flex flex-wrap gap-6 pt-2">
            <div>
              <p className="text-xs text-slate-500">Total Points</p>
              <p className="font-display text-2xl font-bold text-blue-700 tabular-nums">
                {profile.points} pts
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Daily Streak</p>
              <p className="font-display text-2xl font-bold text-amber-600 tabular-nums inline-flex items-center gap-1.5">
                <Flame className="w-5 h-5" />
                {profile.streakDays} {profile.streakDays === 1 ? 'day' : 'days'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Badges Earned</p>
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {profile.unlockedBadges.length} / {BADGE_DEFINITIONS.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Overall Progress</p>
              <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {analytics.learningProgressPct}%
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex justify-center">
          {!trophyFailed ? (
            <img
              src="/src/assets/images/empty_state_trophy_1797569125727.jpg"
              alt="Aptitude achievement trophy and compass"
              referrerPolicy="no-referrer"
              onError={() => setTrophyFailed(true)}
              className="w-full max-w-[240px] rounded-xl object-cover border border-slate-200"
            />
          ) : (
            <div className="w-48 h-36 rounded-xl bg-gradient-to-br from-blue-50 to-violet-50 border border-slate-200 flex items-center justify-center">
              <Trophy className="w-12 h-12 text-blue-600" />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {BADGE_DEFINITIONS.map((badge) => {
          const unlocked = unlockedSet.has(badge.id);
          return (
            <div
              key={badge.id}
              className={`rounded-xl border p-5 flex flex-col justify-between space-y-4 ${
                unlocked
                  ? 'bg-white border-blue-200'
                  : 'bg-slate-50 border-slate-200 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      unlocked
                        ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      unlocked ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    +{badge.pointsReward} pts
                  </span>
                </div>

                <h2 className="font-display text-base font-semibold text-slate-900">
                  {badge.title}
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {badge.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">{badge.milestone}</span>
                <span className={`font-semibold ${unlocked ? 'text-emerald-700' : 'text-slate-400'}`}>
                  {unlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* =========================================================
   MODULE 15: PLACEMENT READINESS REPORT
   ========================================================= */

interface ReadinessReportViewProps {
  profile: StudentProfile;
  analytics: StudentAnalytics;
  onNavigate: (section: AppSection, topicId?: TopicId) => void;
}

export const ReadinessReportView: React.FC<ReadinessReportViewProps> = ({
  profile,
  analytics,
  onNavigate,
}) => {
  const [aiCoaching, setAiCoaching] = useState<StudyTipsResponse | null>(null);
  const [loadingTips, setLoadingTips] = useState(false);
  const [tipsError, setTipsError] = useState('');

  const speedStatus =
    analytics.totalAttempted === 0
      ? 'No speed data yet'
      : analytics.avgTimePerQuestion <= 45
        ? 'Placement Benchmark Met (<= 45s/Q)'
        : 'Work on shortcut methods to stay under 45s/Q';

  const handleGenerateCoaching = async () => {
    setLoadingTips(true);
    setTipsError('');
    try {
      const tips = await fetchAiStudyTips({
        studentName: profile.firstName,
        weakTopics: analytics.weakTopics.map((t) => t.title),
        strongTopics: analytics.strongTopics.map((t) => t.title),
        accuracy: analytics.overallAccuracy,
        readinessScore: analytics.placementReadinessScore,
      });
      setAiCoaching(tips);
    } catch (err) {
      setTipsError(err instanceof Error ? err.message : 'Unable to generate AI coaching right now.');
    } finally {
      setLoadingTips(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Readiness Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-violet-700">
            Placement Readiness Assessment · {DEPARTMENT_MAP[profile.departmentId]?.name} · {profile.preferredDomain}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Readiness Score: {analytics.placementReadinessScore} / 100
          </h1>
          <p className="text-sm text-slate-600">
            Calculated from your overall test accuracy (45%), department syllabus coverage (25%), solving speed (15%), and mock test performance (15%).
          </p>
        </div>

        <button
          type="button"
          disabled={loadingTips}
          onClick={handleGenerateCoaching}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 rounded-lg cursor-pointer shrink-0"
        >
          {loadingTips ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating Advice...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Get AI Placement Tips</span>
            </>
          )}
        </button>
      </section>

      {tipsError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{tipsError}</span>
        </div>
      )}

      {aiCoaching && (
        <section className="bg-blue-50/50 border border-blue-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-blue-950">
            Personalised Gemini Placement Coaching
          </h2>
          <p className="text-sm text-slate-800">{aiCoaching.summary}</p>
          <ul className="space-y-2 pt-1">
            {aiCoaching.tips.map((tip, i) => (
              <li key={i} className="text-sm text-slate-800 flex items-start gap-2.5">
                <span className="font-mono text-xs font-bold text-blue-700 mt-0.5">0{i + 1}.</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Accuracy & Speed Analytics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Test &amp; Practice Accuracy</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {analytics.overallAccuracy}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {analytics.totalCorrect} correct out of {analytics.totalAttempted} attempts
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Average Solving Speed</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums inline-flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            {analytics.avgTimePerQuestion}s / Q
          </p>
          <p className="text-xs text-slate-500 mt-1">{speedStatus}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Topic Coverage</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {analytics.topicStats.filter((t) => t.attempted > 0).length} / {analytics.topicStats.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Aim for strong coverage across your department tracks
          </p>
        </div>
      </div>

      {/* Topic-wise Progress Chart & Improvement Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Topic-Wise Mastery Chart
          </h2>
          <div className="space-y-3">
            {analytics.topicStats.map((t) => (
              <div key={t.topicId} className="grid grid-cols-12 items-center gap-3 text-xs">
                <span className="col-span-4 sm:col-span-4 font-medium text-slate-800 truncate">
                  {t.shortTitle}
                </span>
                <div className="col-span-6 sm:col-span-6 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      t.accuracy >= 75
                        ? 'bg-emerald-600'
                        : t.accuracy >= 55
                          ? 'bg-amber-500'
                          : t.attempted > 0
                            ? 'bg-red-500'
                            : 'bg-slate-200'
                    }`}
                    style={{ width: `${t.attempted > 0 ? Math.max(4, t.accuracy) : 0}%` }}
                  />
                </div>
                <span className="col-span-2 font-mono font-semibold text-right text-slate-700 tabular-nums">
                  {t.attempted > 0 ? `${t.accuracy}%` : '0%'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Placement Preparation Action List
          </h2>
          <ul className="space-y-3 text-sm text-slate-700">
            <li className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <span>
                {analytics.weakTopics.length > 0
                  ? `Focus first on ${analytics.weakTopics.map((w) => w.shortTitle).slice(0, 2).join(' & ')}`
                  : 'Complete any unattempted topics to reach 12/12 coverage'}
              </span>
              <button
                onClick={() =>
                  onNavigate('topics', analytics.weakTopics[0]?.topicId)
                }
                className="text-xs font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer"
              >
                Practice
              </button>
            </li>
            <li className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <span>Take timed mock tests to keep speed under 45 seconds per question</span>
              <button
                onClick={() => onNavigate('mock-test')}
                className="text-xs font-semibold text-blue-600 hover:underline shrink-0 cursor-pointer"
              >
                Mock Test
              </button>
            </li>
            <li className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <span>Review wrong answers with AI Mistake Detective</span>
              <button
                onClick={() => onNavigate('mistake-detective')}
                className="text-xs font-semibold text-violet-700 hover:underline shrink-0 cursor-pointer"
              >
                Investigate
              </button>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};

/* =========================================================
   MODULE 16: STUDENT PROFILE AND HISTORY
   ========================================================= */

interface ProfileHistoryViewProps {
  profile: StudentProfile;
  analytics: StudentAnalytics;
  testResults: TestResult[];
  attempts: QuestionAttempt[];
  onUpdateProfile: (
    firstName: string,
    departmentId: DepartmentId,
    preferredDomain: string,
    targetCompany: string
  ) => void;
  onResetAllData: () => void;
  onSignOut: () => void;
  onNavigate: (section: AppSection) => void;
}

export const ProfileHistoryView: React.FC<ProfileHistoryViewProps> = ({
  profile,
  analytics,
  testResults,
  attempts,
  onUpdateProfile,
  onResetAllData,
  onSignOut,
  onNavigate,
}) => {
  const [nameInput, setNameInput] = useState(profile.firstName);
  const [deptInput, setDeptInput] = useState<DepartmentId>(profile.departmentId);
  const [domainInput, setDomainInput] = useState(profile.preferredDomain);
  const [companyInput, setCompanyInput] = useState(profile.targetCompany);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [expandedTestId, setExpandedTestId] = useState<string | null>(null);

  const selectedDeptObj = DEPARTMENT_MAP[deptInput] ?? DEPARTMENT_MAP['cs-it'];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdateProfile(nameInput.trim(), deptInput, domainInput, companyInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Profile Settings */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center font-display font-bold text-lg">
              {profile.firstName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {profile.firstName}&apos;s Profile &amp; Test History
              </h1>
              <p className="text-xs text-slate-500">
                {profile.email} · {DEPARTMENT_MAP[profile.departmentId]?.name} · {profile.points} pts ·{' '}
                {analytics.totalAttempted} questions solved
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('topics')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <span>Continue Learning</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-600 mb-1">
              First Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label htmlFor="profile-dept" className="block text-xs font-medium text-slate-600 mb-1">
              College Department
            </label>
            <select
              id="profile-dept"
              value={deptInput}
              onChange={(e) => {
                const nextId = e.target.value as DepartmentId;
                setDeptInput(nextId);
                setDomainInput(DEPARTMENT_MAP[nextId].domains[0]);
              }}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="profile-domain" className="block text-xs font-medium text-slate-600 mb-1">
              Preferred Domain
            </label>
            <select
              id="profile-domain"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {selectedDeptObj.domains.map((dom) => (
                <option key={dom} value={dom}>
                  {dom}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="profile-company" className="block text-xs font-medium text-slate-600 mb-1">
              Target Placement Track
            </label>
            <select
              id="profile-company"
              value={companyInput}
              onChange={(e) => setCompanyInput(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="Campus Placement General">Campus Placement General</option>
              <option value="TCS / Infosys / Wipro">TCS / Infosys / Wipro</option>
              <option value="Accenture / Cognizant / Capgemini">Accenture / Cognizant / Capgemini</option>
              <option value="Product & Cloud Companies">Product &amp; Cloud Companies</option>
              <option value="Banking / Finance / Analytics">Banking / Finance / Analytics</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Save Profile &amp; Department
            </button>
            {savedNotice && (
              <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Previous Test History */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-blue-600" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Previous Diagnostic &amp; Mock Test History ({testResults.length})
          </h2>
        </div>

        {testResults.length === 0 ? (
          <div className="p-6 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50">
            <p className="text-sm font-medium text-slate-700">No tests completed yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Take a Diagnostic Test or Timed Placement Mock Test to view your score history here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {testResults.map((test) => {
              const isExpanded = expandedTestId === test.id;
              return (
                <div key={test.id} className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{test.title}</p>
                      <p className="text-xs text-slate-500">
                        {test.type === 'diagnostic' ? 'Diagnostic' : 'Mock Test'} ·{' '}
                        {new Date(test.timestamp).toLocaleString()} · {Math.round(test.durationSec)}s
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                        {test.score}/{test.totalQuestions} ({test.percentage}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedTestId(isExpanded ? null : test.id)}
                        className="text-xs font-semibold text-slate-700 hover:text-blue-600 cursor-pointer"
                      >
                        {isExpanded ? 'Hide Details' : 'View Breakdown'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {test.topicBreakdown.map((tb) => (
                        <div
                          key={tb.topicId}
                          className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                        >
                          <span className="text-slate-700 font-medium">{tb.topicName}</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {tb.correct}/{tb.attempted} ({tb.accuracy}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Practice Log + Reset Option */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900 inline-flex items-center gap-2">
            <User className="w-4 h-4 text-violet-600" />
            <span>Recent Practice Attempts ({attempts.length})</span>
          </h2>
        </div>

        {attempts.length === 0 ? (
          <p className="text-xs text-slate-500">No individual practice questions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Topic</th>
                  <th className="py-2 pr-4 font-medium">Difficulty</th>
                  <th className="py-2 pr-4 font-medium">Mode</th>
                  <th className="py-2 pr-4 font-medium">Result</th>
                  <th className="py-2 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.slice(0, 12).map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-medium text-slate-800">
                      {TOPIC_MAP[att.topicId]?.shortTitle}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{att.difficulty}</td>
                    <td className="py-2.5 pr-4 capitalize text-slate-600">{att.mode}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`font-semibold ${
                          att.isCorrect ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {att.isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono text-right text-slate-600 tabular-nums">
                      {att.timeTakenSec}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Need a fresh start? You can clear your local profile and practice history anytime.
          </p>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Student Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onResetAllData}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
