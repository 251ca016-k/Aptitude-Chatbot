export type TopicId =
  | 'percentage'
  | 'profit-loss'
  | 'probability'
  | 'simple-interest'
  | 'compound-interest'
  | 'problems-on-ages'
  | 'time-and-work'
  | 'time-speed-distance'
  | 'ratio-proportion'
  | 'average'
  | 'number-system'
  | 'mixtures-allegations';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface WorkedExample {
  problem: string;
  solution: string;
  shortcut: string;
  answer: string;
}

export interface AptitudeTopic {
  id: TopicId;
  title: string;
  shortTitle: string;
  summary: string;
  concepts: string[];
  formulas: { label: string; expression: string }[];
  examples: WorkedExample[];
  placementWeight: 'High' | 'Medium';
}

export interface AptitudeQuestion {
  id: string;
  topicId: TopicId;
  difficulty: DifficultyLevel;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  formula: string;
  solution: string;
  shortcut: string;
}

export interface QuestionAttempt {
  id: string;
  questionId: string;
  topicId: TopicId;
  difficulty: DifficultyLevel;
  questionText: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  timeTakenSec: number;
  mode: 'topic' | 'diagnostic' | 'adaptive' | 'mock';
  timestamp: string;
  formula: string;
  solution: string;
}

export interface TestReviewItem {
  questionId: string;
  topicId: TopicId;
  question: string;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  formula: string;
  solution: string;
  shortcut: string;
}

export interface TopicBreakdownItem {
  topicId: TopicId;
  topicName: string;
  attempted: number;
  correct: number;
  accuracy: number;
}

export interface TestResult {
  id: string;
  type: 'diagnostic' | 'mock';
  title: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  durationSec: number;
  timestamp: string;
  topicBreakdown: TopicBreakdownItem[];
  weakTopics: TopicId[];
  strongTopics: TopicId[];
  review: TestReviewItem[];
}

export interface StudyTask {
  id: string;
  day: number; // 1 to 7
  dayLabel: string;
  title: string;
  topicId?: TopicId;
  taskType: 'practice' | 'revision' | 'mock' | 'ai-review';
  targetCount?: number;
  completed: boolean;
}

export interface StudentProfile {
  firstName: string;
  targetCompany: string;
  createdAt: string;
  points: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  unlockedBadges: string[];
  diagnosticCompleted: boolean;
  aiInteractionsCount: number;
}

export interface StudentStore {
  profile: StudentProfile | null;
  attempts: QuestionAttempt[];
  testResults: TestResult[];
  studyPlan: StudyTask[];
}

export interface TopicPerformanceStat {
  topicId: TopicId;
  title: string;
  shortTitle: string;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  avgTimeSec: number;
  status: 'Strong' | 'Developing' | 'Weak' | 'Not Started';
}

export interface StudentAnalytics {
  totalAttempted: number;
  totalCorrect: number;
  totalIncorrect: number;
  overallAccuracy: number;
  averageTestScore: number;
  avgTimePerQuestion: number;
  learningProgressPct: number;
  placementReadinessScore: number;
  topicStats: TopicPerformanceStat[];
  strongTopics: TopicPerformanceStat[];
  weakTopics: TopicPerformanceStat[];
  developingTopics: TopicPerformanceStat[];
}

export type AppSection =
  | 'dashboard'
  | 'topics'
  | 'diagnostic'
  | 'adaptive'
  | 'mock-test'
  | 'ai-chatbot'
  | 'voice-assistant'
  | 'image-solver'
  | 'weakness-detector'
  | 'mistake-detective'
  | 'study-planner'
  | 'achievements'
  | 'readiness-report'
  | 'profile-history';
