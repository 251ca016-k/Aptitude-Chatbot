import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Mic,
  Sparkles,
  Timer,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { DEPARTMENT_MAP, DOMAIN_TOPIC_MAPPING } from '../../shared/departments';
import { TOPIC_MAP } from '../data/topics';
import type {
  AppSection,
  StudentAnalytics,
  StudentProfile,
  TestResult,
} from '../types/aptitude';

interface DashboardProps {
  profile: StudentProfile;
  analytics: StudentAnalytics;
  recentTests: TestResult[];
  approvedBankCount: number;
  onNavigate: (section: AppSection, topicId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  analytics,
  recentTests,
  approvedBankCount,
  onNavigate,
}) => {
  const department = DEPARTMENT_MAP[profile.departmentId] ?? DEPARTMENT_MAP['cs-it'];
  const domainTopics =
    DOMAIN_TOPIC_MAPPING[profile.preferredDomain] ?? department.topicIds;

  const readinessLabel =
    analytics.totalAttempted === 0
      ? 'Start Diagnostic'
      : analytics.placementReadinessScore >= 75
        ? 'Placement Ready'
        : analytics.placementReadinessScore >= 50
          ? 'Building Momentum'
          : 'Needs Focused Practice';

  return (
    <div className="space-y-8">
      {/* Personalised Welcome Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-violet-700">
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span>
              Welcome back, {profile.firstName} · {department.name} · Domain: {profile.preferredDomain}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
            Your placement aptitude command center
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            {analytics.totalAttempted === 0
              ? `Explore ${approvedBankCount.toLocaleString()} verified questions tailored for ${department.name} or take a Diagnostic Test to map your strengths.`
              : `You have solved ${analytics.totalAttempted} questions with ${analytics.overallAccuracy}% accuracy (${profile.targetCompany}). Keep your daily streak active!`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!profile.diagnosticCompleted && (
            <button
              onClick={() => onNavigate('diagnostic')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Start Diagnostic Test</span>
            </button>
          )}
          <button
            onClick={() => onNavigate('adaptive')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Adaptive Practice</span>
          </button>
          <button
            onClick={() => onNavigate('mock-test')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Timer className="w-4 h-4" />
            <span>Timed Mock Test</span>
          </button>
        </div>
      </section>

      {/* Primary KPI Grid (Module 2 metrics) */}
      <section aria-label="Key Performance Metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Placement Readiness</span>
              <Award className="w-4 h-4 text-violet-600" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.placementReadinessScore}
              </span>
              <span className="text-sm text-slate-500 tabular-nums">/ 100</span>
            </div>
            <div className="mt-3">
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-violet-600 rounded-full transition-all"
                  style={{ width: `${analytics.placementReadinessScore}%` }}
                />
              </div>
              <p className="mt-2 text-xs font-medium text-violet-700">{readinessLabel}</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Questions Attempted</span>
              <BookOpen className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.totalAttempted}
              </span>
              <span className="text-sm text-slate-500 tabular-nums">
                ({analytics.overallAccuracy}% accuracy)
              </span>
            </div>
            <div className="mt-3 flex items-center gap-4 text-xs font-medium">
              <span className="inline-flex items-center gap-1 text-emerald-700 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {analytics.totalCorrect} Correct
              </span>
              <span className="inline-flex items-center gap-1 text-red-600 tabular-nums">
                <XCircle className="w-3.5 h-3.5" />
                {analytics.totalIncorrect} Wrong
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Average Test Score</span>
              <ClipboardCheck className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.averageTestScore}%
              </span>
              <span className="text-sm text-slate-500 tabular-nums">
                across {recentTests.length} {recentTests.length === 1 ? 'test' : 'tests'}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                <span>Learning Progress</span>
                <span className="font-mono tabular-nums font-medium">
                  {analytics.learningProgressPct}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all"
                  style={{ width: `${analytics.learningProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Daily Practice Streak</span>
              <Flame className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {profile.streakDays}
              </span>
              <span className="text-sm text-slate-500">
                {profile.streakDays === 1 ? 'day' : 'days'} active
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
              <span className="tabular-nums font-medium">{profile.points} pts earned</span>
              <button
                onClick={() => onNavigate('achievements')}
                className="text-blue-600 hover:underline font-medium cursor-pointer"
              >
                {profile.unlockedBadges.length} badges
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Relevant Categories for Student's Selected Department & Domain */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Recommended Categories for {department.name} ({profile.preferredDomain})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Curated learning modules based on your department and preferred placement domain. Change anytime in Profile.
            </p>
          </div>
          <button
            onClick={() => onNavigate('topics')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Open Question Bank</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {domainTopics.slice(0, 8).map((topicId) => {
            const topic = TOPIC_MAP[topicId];
            if (!topic) return null;
            const stat = analytics.topicStats.find((s) => s.topicId === topicId);
            return (
              <button
                key={topicId}
                type="button"
                onClick={() => onNavigate('topics', topicId)}
                className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 transition-colors cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {topic.shortTitle}
                  </span>
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                    {stat && stat.attempted > 0 ? `${stat.accuracy}%` : 'Start'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 line-clamp-1">{topic.category}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Strong vs Weak Topics + AI Tools Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Strong &amp; Weak Topic Insights
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically updated from your private topic practice, diagnostic, and mock tests.
              </p>
            </div>
            <button
              onClick={() => onNavigate('weakness-detector')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Full Analysis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {analytics.totalAttempted === 0 ? (
            <div className="py-8 text-center space-y-3 border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
              <p className="text-sm font-medium text-slate-700">
                No topic performance data recorded yet
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Complete the Diagnostic Test or practice any topic to reveal your strongest areas and priority gaps.
              </p>
              <button
                onClick={() => onNavigate('topics')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                <span>Browse Department Topics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-3">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Strong Topics ({analytics.strongTopics.length})</span>
                </div>
                {analytics.strongTopics.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Score 75%+ in a topic to mark it as Strong.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 border border-slate-100 rounded-lg">
                    {analytics.strongTopics.slice(0, 5).map((t) => (
                      <li
                        key={t.topicId}
                        className="px-3.5 py-2.5 flex items-center justify-between text-sm"
                      >
                        <span className="text-slate-800 font-medium truncate">{t.shortTitle}</span>
                        <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                          {t.accuracy}%
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-red-600 mb-3">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Needs Improvement ({analytics.weakTopics.length})</span>
                </div>
                {analytics.weakTopics.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Great work! No topics are below 55% accuracy right now.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 border border-slate-100 rounded-lg">
                    {analytics.weakTopics.slice(0, 5).map((t) => (
                      <li
                        key={t.topicId}
                        className="px-3.5 py-2.5 flex items-center justify-between text-sm gap-2"
                      >
                        <button
                          onClick={() => onNavigate('topics', t.topicId)}
                          className="text-slate-800 hover:text-blue-600 font-medium truncate text-left cursor-pointer"
                        >
                          {t.shortTitle}
                        </button>
                        <span className="font-mono text-xs font-semibold text-red-600 tabular-nums shrink-0">
                          {t.accuracy}%
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>

        {/* AI Learning Shortcuts */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              AI Study Companions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              Powered by Gemini AI for step-by-step clarity, voice doubts, photo solving, and new questions.
            </p>

            <div className="space-y-3">
              <button
                onClick={() => onNavigate('ai-chatbot')}
                className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bot className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">AI Learning Chatbot</p>
                    <p className="text-xs text-slate-500">
                      Easy, Formula &amp; Shortcut explanations
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                onClick={() => onNavigate('ai-question-gen')}
                className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:border-violet-300 hover:bg-violet-50/40 transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-violet-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">AI Question Generator</p>
                    <p className="text-xs text-slate-500">
                      Generate fresh topic drafts for Admin verification
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                onClick={() => onNavigate('voice-assistant')}
                className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:border-violet-300 hover:bg-violet-50/40 transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Mic className="w-5 h-5 text-violet-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Voice AI Assistant</p>
                    <p className="text-xs text-slate-500">
                      Speak your doubt &amp; listen to answers
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              <button
                onClick={() => onNavigate('image-solver')}
                className="w-full text-left p-3.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Camera className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Image Question Solver</p>
                    <p className="text-xs text-slate-500">
                      Upload a screenshot or textbook photo
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
