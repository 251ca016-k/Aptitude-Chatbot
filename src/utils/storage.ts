import { APTITUDE_TOPICS, TOPIC_MAP } from '../data/topics';
import type {
  QuestionAttempt,
  StudentAnalytics,
  StudentProfile,
  StudentStore,
  StudyTask,
  TestResult,
  TopicId,
  TopicPerformanceStat,
} from '../types/aptitude';

const STORAGE_KEY = 'aptitudeprep_ai_store_v1';

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  milestone: string;
  pointsReward: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-step',
    title: 'First Step',
    description: 'Submitted your very first aptitude practice question.',
    milestone: '1 Question Attempted',
    pointsReward: 20,
  },
  {
    id: 'diagnostic-done',
    title: 'Baseline Calibrated',
    description: 'Completed the initial multi-topic Diagnostic Test.',
    milestone: 'Complete Diagnostic Test',
    pointsReward: 50,
  },
  {
    id: 'streak-3',
    title: 'Steady Learner',
    description: 'Maintained a 3-day consecutive practice streak.',
    milestone: '3-Day Streak',
    pointsReward: 40,
  },
  {
    id: 'accuracy-ace',
    title: 'Precision Solver',
    description: 'Achieved 80% or higher overall accuracy with at least 10 attempts.',
    milestone: '80%+ Accuracy (10+ Qs)',
    pointsReward: 60,
  },
  {
    id: 'mock-warrior',
    title: 'Placement Contender',
    description: 'Completed a timed IT placement mock test.',
    milestone: '1 Mock Test Completed',
    pointsReward: 50,
  },
  {
    id: 'ai-explorer',
    title: 'Curious Mind',
    description: 'Used the Gemini AI Learning Assistant to clarify doubts.',
    milestone: '3 AI Tutor Interactions',
    pointsReward: 30,
  },
  {
    id: 'topic-explorer',
    title: 'All-Rounder',
    description: 'Practiced questions across at least 6 different aptitude topics.',
    milestone: '6+ Topics Covered',
    pointsReward: 50,
  },
  {
    id: 'century-points',
    title: 'Century Achiever',
    description: 'Earned 200 or more aptitude mastery points.',
    milestone: '200+ Points',
    pointsReward: 50,
  },
];

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateOffsetStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateStudyPlan(weakTopics: TopicId[]): StudyTask[] {
  const prioritized: TopicId[] =
    weakTopics.length > 0
      ? [...weakTopics]
      : ['percentage', 'profit-loss', 'time-and-work', 'time-speed-distance', 'ratio-proportion', 'probability'];

  const pick = (idx: number): TopicId => prioritized[idx % prioritized.length];
  const topicTitle = (id: TopicId) => TOPIC_MAP[id]?.title ?? id;

  return [
    {
      id: 'day1-t1',
      day: 1,
      dayLabel: 'Day 1 · Foundation Reset',
      title: `Practice 5 Beginner & Intermediate questions in ${topicTitle(pick(0))}`,
      topicId: pick(0),
      taskType: 'practice',
      targetCount: 5,
      completed: false,
    },
    {
      id: 'day1-t2',
      day: 1,
      dayLabel: 'Day 1 · Foundation Reset',
      title: `Review core formulas for ${topicTitle(pick(0))} and ask AI Tutor for 1 shortcut`,
      topicId: pick(0),
      taskType: 'ai-review',
      completed: false,
    },
    {
      id: 'day2-t1',
      day: 2,
      dayLabel: 'Day 2 · Core Speed',
      title: `Solve 5 adaptive questions in ${topicTitle(pick(1))}`,
      topicId: pick(1),
      taskType: 'practice',
      targetCount: 5,
      completed: false,
    },
    {
      id: 'day2-t2',
      day: 2,
      dayLabel: 'Day 2 · Core Speed',
      title: `Analyze wrong attempts with Mistake Detective`,
      taskType: 'ai-review',
      completed: false,
    },
    {
      id: 'day3-t1',
      day: 3,
      dayLabel: 'Day 3 · Applied Quant',
      title: `Practice ${topicTitle(pick(2))} concepts and worked examples`,
      topicId: pick(2),
      taskType: 'practice',
      targetCount: 5,
      completed: false,
    },
    {
      id: 'day3-t2',
      day: 3,
      dayLabel: 'Day 3 · Applied Quant',
      title: `Revise formulas for ${topicTitle(pick(0))} & ${topicTitle(pick(1))}`,
      taskType: 'revision',
      completed: false,
    },
    {
      id: 'day4-t1',
      day: 4,
      dayLabel: 'Day 4 · Mid-Week Checkpoint',
      title: `Practice ${topicTitle(pick(3))} and aim for < 45s per question`,
      topicId: pick(3),
      taskType: 'practice',
      targetCount: 5,
      completed: false,
    },
    {
      id: 'day4-t2',
      day: 4,
      dayLabel: 'Day 4 · Mid-Week Checkpoint',
      title: `Take a 10-question Timed Placement Mock Test`,
      taskType: 'mock',
      completed: false,
    },
    {
      id: 'day5-t1',
      day: 5,
      dayLabel: 'Day 5 · High-Weight Topics',
      title: `Master ${topicTitle(pick(4))} ratios and shortcuts`,
      topicId: pick(4),
      taskType: 'practice',
      targetCount: 5,
      completed: false,
    },
    {
      id: 'day6-t1',
      day: 6,
      dayLabel: 'Day 6 · Full Revision',
      title: `Practice ${topicTitle(pick(5))} and revisit weak areas`,
      topicId: pick(5),
      taskType: 'revision',
      completed: false,
    },
    {
      id: 'day7-t1',
      day: 7,
      dayLabel: 'Day 7 · Placement Simulation',
      title: `Complete a Full Timed Placement Mock Test & review Readiness Report`,
      taskType: 'mock',
      completed: false,
    },
  ];
}

export function loadStore(): StudentStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { profile: null, attempts: [], testResults: [], studyPlan: [] };
    }
    const parsed = JSON.parse(raw) as Partial<StudentStore>;
    return {
      profile: parsed.profile ?? null,
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      testResults: Array.isArray(parsed.testResults) ? parsed.testResults : [],
      studyPlan: Array.isArray(parsed.studyPlan) ? parsed.studyPlan : [],
    };
  } catch {
    return { profile: null, attempts: [], testResults: [], studyPlan: [] };
  }
}

export function saveStore(store: StudentStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function updateStreakAndBadges(store: StudentStore): StudentStore {
  if (!store.profile) return store;

  const today = getTodayDateStr();
  const yesterday = getDateOffsetStr(1);
  let streakDays = store.profile.streakDays || 1;
  if (store.profile.lastActiveDate !== today) {
    streakDays = store.profile.lastActiveDate === yesterday ? streakDays + 1 : 1;
  }

  const analytics = computeAnalytics(store.attempts, store.testResults);
  const topicsCovered = analytics.topicStats.filter((t) => t.attempted > 0).length;
  const mockCount = store.testResults.filter((t) => t.type === 'mock').length;

  const currentBadges = new Set(store.profile.unlockedBadges ?? []);
  let bonusPoints = 0;

  const unlock = (id: string, condition: boolean) => {
    if (condition && !currentBadges.has(id)) {
      currentBadges.add(id);
      const def = BADGE_DEFINITIONS.find((b) => b.id === id);
      if (def) bonusPoints += def.pointsReward;
    }
  };

  unlock('first-step', store.attempts.length >= 1);
  unlock('diagnostic-done', store.profile.diagnosticCompleted);
  unlock('streak-3', streakDays >= 3);
  unlock('accuracy-ace', store.attempts.length >= 10 && analytics.overallAccuracy >= 80);
  unlock('mock-warrior', mockCount >= 1);
  unlock('ai-explorer', (store.profile.aiInteractionsCount ?? 0) >= 3);
  unlock('topic-explorer', topicsCovered >= 6);
  unlock('century-points', store.profile.points + bonusPoints >= 200);

  const updatedProfile: StudentProfile = {
    ...store.profile,
    streakDays,
    lastActiveDate: today,
    points: store.profile.points + bonusPoints,
    unlockedBadges: Array.from(currentBadges),
  };

  return {
    ...store,
    profile: updatedProfile,
  };
}

export function computeAnalytics(
  attempts: QuestionAttempt[],
  testResults: TestResult[]
): StudentAnalytics {
  const totalAttempted = attempts.length;
  const totalCorrect = attempts.filter((a) => a.isCorrect).length;
  const totalIncorrect = totalAttempted - totalCorrect;
  const overallAccuracy =
    totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

  const averageTestScore =
    testResults.length > 0
      ? Math.round(
          testResults.reduce((sum, t) => sum + t.percentage, 0) / testResults.length
        )
      : 0;

  const avgTimePerQuestion =
    totalAttempted > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + Math.min(a.timeTakenSec, 300), 0) / totalAttempted
        )
      : 0;

  const topicStats: TopicPerformanceStat[] = APTITUDE_TOPICS.map((topic) => {
    const topicAttempts = attempts.filter((a) => a.topicId === topic.id);
    const attempted = topicAttempts.length;
    const correct = topicAttempts.filter((a) => a.isCorrect).length;
    const incorrect = attempted - correct;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const avgTimeSec =
      attempted > 0
        ? Math.round(
            topicAttempts.reduce((sum, a) => sum + Math.min(a.timeTakenSec, 300), 0) / attempted
          )
        : 0;

    let status: TopicPerformanceStat['status'] = 'Not Started';
    if (attempted > 0) {
      if (accuracy >= 75) status = 'Strong';
      else if (accuracy >= 55) status = 'Developing';
      else status = 'Weak';
    }

    return {
      topicId: topic.id,
      title: topic.title,
      shortTitle: topic.shortTitle,
      attempted,
      correct,
      incorrect,
      accuracy,
      avgTimeSec,
      status,
    };
  });

  const strongTopics = topicStats.filter((t) => t.status === 'Strong');
  const weakTopics = topicStats.filter((t) => t.status === 'Weak');
  const developingTopics = topicStats.filter((t) => t.status === 'Developing');

  const coveredCount = topicStats.filter((t) => t.attempted > 0).length;
  const learningProgressPct = Math.min(
    100,
    Math.round((coveredCount / APTITUDE_TOPICS.length) * 60 + Math.min(totalAttempted, 40))
  );

  // Placement Readiness Score (0-100)
  // Weighted: 45% accuracy + 25% topic coverage + 15% speed score + 15% test consistency
  const coverageScore = (coveredCount / APTITUDE_TOPICS.length) * 100;
  const speedScore =
    totalAttempted === 0
      ? 0
      : avgTimePerQuestion <= 35
        ? 100
        : avgTimePerQuestion <= 60
          ? 80
          : avgTimePerQuestion <= 90
            ? 60
            : 40;
  const testScoreComponent = testResults.length > 0 ? averageTestScore : overallAccuracy;

  const placementReadinessScore =
    totalAttempted === 0
      ? 0
      : Math.min(
          100,
          Math.round(
            overallAccuracy * 0.45 +
              coverageScore * 0.25 +
              speedScore * 0.15 +
              testScoreComponent * 0.15
          )
        );

  return {
    totalAttempted,
    totalCorrect,
    totalIncorrect,
    overallAccuracy,
    averageTestScore,
    avgTimePerQuestion,
    learningProgressPct,
    placementReadinessScore,
    topicStats,
    strongTopics,
    weakTopics,
    developingTopics,
  };
}
