import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarCheck,
  Camera,
  ClipboardCheck,
  Compass,
  LayoutDashboard,
  Menu,
  Mic,
  SearchCheck,
  Timer,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { AdaptivePractice } from './components/AdaptivePractice';
import { AiChatbotView, ImageSolverView, VoiceAssistantView } from './components/AiTutorSuite';
import { Dashboard } from './components/Dashboard';
import { DiagnosticTest } from './components/DiagnosticTest';
import { MockTest } from './components/MockTest';
import {
  AchievementsView,
  ProfileHistoryView,
  ReadinessReportView,
  StudyPlannerView,
} from './components/StudyPlannerAndProgress';
import { TopicExplorer } from './components/TopicExplorer';
import { MistakeDetectiveView, WeaknessDetectorView } from './components/WeaknessAndMistakes';
import { WelcomePage } from './components/WelcomePage';
import type {
  AppSection,
  QuestionAttempt,
  StudentProfile,
  StudentStore,
  TestResult,
  TopicId,
} from './types/aptitude';
import {
  computeAnalytics,
  generateStudyPlan,
  getTodayDateStr,
  loadStore,
  saveStore,
  updateStreakAndBadges,
} from './utils/storage';

interface NavGroup {
  label: string;
  items: { id: AppSection; title: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Learn & Practice',
    items: [
      { id: 'dashboard', title: 'Dashboard', icon: LayoutDashboard },
      { id: 'topics', title: '12 Aptitude Topics', icon: BookOpen },
      { id: 'diagnostic', title: 'Diagnostic Test', icon: ClipboardCheck },
      { id: 'adaptive', title: 'Adaptive Practice', icon: TrendingUp },
      { id: 'mock-test', title: 'Timed Mock Test', icon: Timer },
    ],
  },
  {
    label: 'AI Assistants',
    items: [
      { id: 'ai-chatbot', title: 'AI Learning Chatbot', icon: Bot },
      { id: 'voice-assistant', title: 'Voice AI Assistant', icon: Mic },
      { id: 'image-solver', title: 'Image Question Solver', icon: Camera },
    ],
  },
  {
    label: 'Diagnosis & Plan',
    items: [
      { id: 'weakness-detector', title: 'Weakness Detector', icon: Compass },
      { id: 'mistake-detective', title: 'Mistake Detective', icon: SearchCheck },
      { id: 'study-planner', title: '7-Day Study Planner', icon: CalendarCheck },
    ],
  },
  {
    label: 'Progress & Profile',
    items: [
      { id: 'achievements', title: 'Achievements', icon: Award },
      { id: 'readiness-report', title: 'Readiness Report', icon: BarChart3 },
      { id: 'profile-history', title: 'Profile & History', icon: User },
    ],
  },
];

export default function App() {
  const [store, setStore] = useState<StudentStore>(() => loadStore());
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [selectedTopicId, setSelectedTopicId] = useState<TopicId | null>(null);
  const [mistakeTarget, setMistakeTarget] = useState<Omit<
    QuestionAttempt,
    'id' | 'timestamp'
  > | null>(null);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const analytics = useMemo(
    () => computeAnalytics(store.attempts, store.testResults),
    [store.attempts, store.testResults]
  );

  const incorrectAttempts = useMemo(
    () => store.attempts.filter((a) => !a.isCorrect),
    [store.attempts]
  );

  const handleStartLearning = (firstName: string, targetCompany: string) => {
    const newProfile: StudentProfile = {
      firstName,
      targetCompany,
      createdAt: new Date().toISOString(),
      points: 10,
      streakDays: 1,
      lastActiveDate: getTodayDateStr(),
      unlockedBadges: [],
      diagnosticCompleted: false,
      aiInteractionsCount: 0,
    };
    const nextStore: StudentStore = {
      profile: newProfile,
      attempts: [],
      testResults: [],
      studyPlan: generateStudyPlan([]),
    };
    setStore(nextStore);
    setActiveSection('dashboard');
  };

  const handleNavigate = (section: AppSection, topicId?: string) => {
    setActiveSection(section);
    setSelectedTopicId(topicId ? (topicId as TopicId) : null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRecordAttempt = (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => {
    const fullAttempt: QuestionAttempt = {
      ...attempt,
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };

    setStore((prev) => {
      if (!prev.profile) return prev;
      const pointsGain = attempt.isCorrect ? 10 : 3;
      const updated = updateStreakAndBadges({
        ...prev,
        profile: {
          ...prev.profile,
          points: prev.profile.points + pointsGain,
        },
        attempts: [fullAttempt, ...prev.attempts],
      });
      return updated;
    });
  };

  const handleCompleteTest = (
    result: Omit<TestResult, 'id' | 'timestamp'>,
    attempts: Omit<QuestionAttempt, 'id' | 'timestamp'>[]
  ) => {
    const now = new Date().toISOString();
    const fullResult: TestResult = {
      ...result,
      id: `test-${Date.now()}`,
      timestamp: now,
    };
    const fullAttempts: QuestionAttempt[] = attempts.map((a, idx) => ({
      ...a,
      id: `tatt-${Date.now()}-${idx}`,
      timestamp: now,
    }));

    setStore((prev) => {
      if (!prev.profile) return prev;
      const isDiagnostic = result.type === 'diagnostic';
      const pointsGain = result.score * 10 + 25;

      const updatedWeakTopics = result.weakTopics;
      const nextStudyPlan =
        isDiagnostic || prev.studyPlan.length === 0
          ? generateStudyPlan(updatedWeakTopics)
          : prev.studyPlan;

      return updateStreakAndBadges({
        ...prev,
        profile: {
          ...prev.profile,
          points: prev.profile.points + pointsGain,
          diagnosticCompleted: prev.profile.diagnosticCompleted || isDiagnostic,
        },
        attempts: [...fullAttempts, ...prev.attempts],
        testResults: [fullResult, ...prev.testResults],
        studyPlan: nextStudyPlan,
      });
    });
  };

  const handleTrackAiUsage = () => {
    setStore((prev) => {
      if (!prev.profile) return prev;
      return updateStreakAndBadges({
        ...prev,
        profile: {
          ...prev.profile,
          aiInteractionsCount: (prev.profile.aiInteractionsCount ?? 0) + 1,
          points: prev.profile.points + 5,
        },
      });
    });
  };

  const handleInvestigateMistake = (attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>) => {
    setMistakeTarget(attempt);
    setActiveSection('mistake-detective');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskAiAboutQuestion = (questionText: string) => {
    setAiInitialPrompt(questionText);
    setActiveSection('ai-chatbot');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStudyTask = (taskId: string) => {
    setStore((prev) => ({
      ...prev,
      studyPlan: prev.studyPlan.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const handleRegenerateStudyPlan = () => {
    const weakIds = analytics.weakTopics.map((w) => w.topicId);
    setStore((prev) => ({
      ...prev,
      studyPlan: generateStudyPlan(weakIds),
    }));
  };

  const handleUpdateProfile = (firstName: string, targetCompany: string) => {
    setStore((prev) => {
      if (!prev.profile) return prev;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          firstName,
          targetCompany,
        },
      };
    });
  };

  const handleResetAllData = () => {
    const empty: StudentStore = {
      profile: null,
      attempts: [],
      testResults: [],
      studyPlan: [],
    };
    setStore(empty);
    setSelectedTopicId(null);
    setMistakeTarget(null);
    setAiInitialPrompt('');
    setActiveSection('dashboard');
  };

  // Module 1 Gate: Student Welcome Page
  if (!store.profile) {
    return <WelcomePage onStartLearning={handleStartLearning} />;
  }

  const profile = store.profile;
  const latestDiagnostic = store.testResults.find((t) => t.type === 'diagnostic');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white font-display font-bold text-sm flex items-center justify-center">
                AP
              </span>
              <span className="font-display font-bold text-lg tracking-tight text-slate-900">
                AptitudePrep AI
              </span>
            </button>
          </div>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
                activeSection === 'dashboard' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('topics')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
                activeSection === 'topics' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Topics
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('mock-test')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
                activeSection === 'mock-test' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Mock Test
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('study-planner')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
                activeSection === 'study-planner' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Study Plan
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('readiness-report')}
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 cursor-pointer ${
                activeSection === 'readiness-report' ? 'text-blue-600 font-semibold' : ''
              }`}
            >
              Readiness
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('ai-chatbot')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>AI Tutor</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace: Sidebar + Content Viewport */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 p-5 space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <p className="text-xs text-slate-500">Student</p>
            <p className="font-display text-base font-bold text-slate-900 truncate">
              {profile.firstName}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {profile.streakDays}d streak · {profile.points} pts
            </p>
          </div>

          <nav aria-label="Module Navigation" className="space-y-6">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1.5">
                <p className="px-3 text-xs font-semibold text-slate-400">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </aside>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full overflow-y-auto p-5 space-y-6 shadow-xl z-10">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                  <p className="font-display font-bold text-base text-slate-900">
                    {profile.firstName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {profile.streakDays}d streak · {profile.points} pts
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-5">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label} className="space-y-1">
                    <p className="px-2 text-xs font-semibold text-slate-400">
                      {group.label}
                    </p>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                            isActive
                              ? 'bg-blue-50 text-blue-700 font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.title}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {activeSection === 'dashboard' && (
            <Dashboard
              profile={profile}
              analytics={analytics}
              recentTests={store.testResults}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'topics' && (
            <TopicExplorer
              initialTopicId={selectedTopicId}
              topicStats={analytics.topicStats}
              onRecordAttempt={handleRecordAttempt}
              onInvestigateMistake={handleInvestigateMistake}
              onAskAiAboutQuestion={handleAskAiAboutQuestion}
            />
          )}

          {activeSection === 'diagnostic' && (
            <DiagnosticTest
              onCompleteDiagnostic={handleCompleteTest}
              onNavigate={handleNavigate}
              previousDiagnostic={latestDiagnostic}
            />
          )}

          {activeSection === 'adaptive' && (
            <AdaptivePractice
              onRecordAttempt={handleRecordAttempt}
              onInvestigateMistake={handleInvestigateMistake}
            />
          )}

          {activeSection === 'mock-test' && (
            <MockTest onCompleteMockTest={handleCompleteTest} />
          )}

          {activeSection === 'ai-chatbot' && (
            <AiChatbotView
              studentName={profile.firstName}
              weakTopics={analytics.weakTopics.map((w) => w.title)}
              initialPrompt={aiInitialPrompt}
              onConsumeInitialPrompt={() => setAiInitialPrompt('')}
              onTrackAiUsage={handleTrackAiUsage}
            />
          )}

          {activeSection === 'voice-assistant' && (
            <VoiceAssistantView
              studentName={profile.firstName}
              weakTopics={analytics.weakTopics.map((w) => w.title)}
              onTrackAiUsage={handleTrackAiUsage}
            />
          )}

          {activeSection === 'image-solver' && (
            <ImageSolverView onTrackAiUsage={handleTrackAiUsage} />
          )}

          {activeSection === 'weakness-detector' && (
            <WeaknessDetectorView
              analytics={analytics}
              incorrectAttempts={incorrectAttempts}
              onNavigate={handleNavigate}
              onInvestigateAttempt={(att) => handleInvestigateMistake(att)}
            />
          )}

          {activeSection === 'mistake-detective' && (
            <MistakeDetectiveView
              incorrectAttempts={incorrectAttempts}
              initialAttempt={mistakeTarget}
              onTrackAiUsage={handleTrackAiUsage}
            />
          )}

          {activeSection === 'study-planner' && (
            <StudyPlannerView
              studyPlan={store.studyPlan}
              weakTopics={analytics.weakTopics.map((w) => w.topicId)}
              onToggleTask={handleToggleStudyTask}
              onRegeneratePlan={handleRegenerateStudyPlan}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'achievements' && (
            <AchievementsView profile={profile} analytics={analytics} />
          )}

          {activeSection === 'readiness-report' && (
            <ReadinessReportView
              profile={profile}
              analytics={analytics}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'profile-history' && (
            <ProfileHistoryView
              profile={profile}
              analytics={analytics}
              testResults={store.testResults}
              attempts={store.attempts}
              onUpdateProfile={handleUpdateProfile}
              onResetAllData={handleResetAllData}
              onNavigate={handleNavigate}
            />
          )}
        </main>
      </div>
    </div>
  );
}
