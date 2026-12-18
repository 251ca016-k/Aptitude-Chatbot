import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DEPARTMENT_MAP, type DepartmentId, type TopicId } from "../shared/departments";
import { BUILTIN_QUESTION_BANK, type BankQuestion } from "../shared/questionBank";

export interface StoredProfile {
  id: string;
  firstName: string;
  email: string;
  passwordHash: string;
  role: "student" | "admin";
  departmentId: DepartmentId;
  preferredDomain: string;
  targetCompany: string;
  createdAt: string;
  points: number;
  streakDays: number;
  lastActiveDate: string;
  unlockedBadges: string[];
  diagnosticCompleted: boolean;
  aiInteractionsCount: number;
}

export interface StoredAttempt {
  id: string;
  questionId: string;
  topicId: TopicId;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  questionText: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  timeTakenSec: number;
  mode: "topic" | "diagnostic" | "adaptive" | "mock";
  timestamp: string;
  formula: string;
  solution: string;
}

export interface StoredTestResult {
  id: string;
  type: "diagnostic" | "mock";
  title: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  durationSec: number;
  timestamp: string;
  topicBreakdown: {
    topicId: TopicId;
    topicName: string;
    attempted: number;
    correct: number;
    accuracy: number;
  }[];
  weakTopics: TopicId[];
  strongTopics: TopicId[];
  review: {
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
  }[];
}

export interface StoredStudyTask {
  id: string;
  day: number;
  dayLabel: string;
  title: string;
  topicId?: TopicId;
  taskType: "practice" | "revision" | "mock" | "ai-review";
  targetCount?: number;
  completed: boolean;
}

interface DatabaseSchema {
  users: Record<string, StoredProfile>;
  emailToUserId: Record<string, string>;
  attempts: Record<string, StoredAttempt[]>;
  testResults: Record<string, StoredTestResult[]>;
  studyPlans: Record<string, StoredStudyTask[]>;
  customQuestions: BankQuestion[];
  deletedBuiltinIds: string[];
  adminPasscodeHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "aptitude-db.json");
const TOKEN_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");

function ensureEmptyDb(): DatabaseSchema {
  return {
    users: {},
    emailToUserId: {},
    attempts: {},
    testResults: {},
    studyPlans: {},
    customQuestions: [],
    deletedBuiltinIds: [],
    adminPasscodeHash: null,
  };
}

let dbCache: DatabaseSchema | null = null;

export function loadDb(): DatabaseSchema {
  if (dbCache) return dbCache;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const fresh = ensureEmptyDb();
      fs.writeFileSync(DB_PATH, JSON.stringify(fresh, null, 2), "utf8");
      dbCache = fresh;
      return fresh;
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    dbCache = {
      users: parsed.users ?? {},
      emailToUserId: parsed.emailToUserId ?? {},
      attempts: parsed.attempts ?? {},
      testResults: parsed.testResults ?? {},
      studyPlans: parsed.studyPlans ?? {},
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      deletedBuiltinIds: Array.isArray(parsed.deletedBuiltinIds) ? parsed.deletedBuiltinIds : [],
      adminPasscodeHash: parsed.adminPasscodeHash ?? null,
    };
    return dbCache;
  } catch {
    dbCache = ensureEmptyDb();
    return dbCache;
  }
}

export function saveDb(db: DatabaseSchema): void {
  dbCache = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export interface AuthTokenPayload {
  sub: string;
  role: "student" | "admin";
  exp: number;
}

export function signAuthToken(sub: string, role: "student" | "admin"): string {
  const payload: AuthTokenPayload = {
    sub,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payloadB64, sig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", TOKEN_SECRET)
      .update(payloadB64)
      .digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as AuthTokenPayload;
    if (!decoded.sub || typeof decoded.exp !== "number" || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function sanitizePublicProfile(user: StoredProfile): Omit<StoredProfile, "passwordHash"> {
  const { passwordHash: _removed, ...rest } = user;
  void _removed;
  return rest;
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDateOffsetStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildDefaultStudyPlan(
  departmentId: DepartmentId,
  weakTopics: TopicId[]
): StoredStudyTask[] {
  const dept = DEPARTMENT_MAP[departmentId] ?? DEPARTMENT_MAP["general"];
  const fallbackPool = dept.topicIds.slice(0, 6);
  const prioritized = weakTopics.length > 0 ? weakTopics : fallbackPool;
  const pick = (idx: number) => prioritized[idx % prioritized.length];

  return [
    {
      id: "day1-t1",
      day: 1,
      dayLabel: "Day 1 · Foundation Reset",
      title: `Practice 5 random questions in ${pick(0).replace(/-/g, " ")}`,
      topicId: pick(0),
      taskType: "practice",
      targetCount: 5,
      completed: false,
    },
    {
      id: "day1-t2",
      day: 1,
      dayLabel: "Day 1 · Foundation Reset",
      title: `Review core formulas for ${pick(0).replace(/-/g, " ")} and ask AI Tutor`,
      topicId: pick(0),
      taskType: "ai-review",
      completed: false,
    },
    {
      id: "day2-t1",
      day: 2,
      dayLabel: "Day 2 · Core Speed",
      title: `Solve 5 adaptive questions in ${pick(1).replace(/-/g, " ")}`,
      topicId: pick(1),
      taskType: "practice",
      targetCount: 5,
      completed: false,
    },
    {
      id: "day2-t2",
      day: 2,
      dayLabel: "Day 2 · Core Speed",
      title: "Analyze recent wrong attempts with Mistake Detective",
      taskType: "ai-review",
      completed: false,
    },
    {
      id: "day3-t1",
      day: 3,
      dayLabel: "Day 3 · Applied Practice",
      title: `Practice ${pick(2).replace(/-/g, " ")} concepts and examples`,
      topicId: pick(2),
      taskType: "practice",
      targetCount: 5,
      completed: false,
    },
    {
      id: "day4-t1",
      day: 4,
      dayLabel: "Day 4 · Mid-Week Checkpoint",
      title: "Take a 10-question Timed Placement Mock Test",
      taskType: "mock",
      completed: false,
    },
    {
      id: "day5-t1",
      day: 5,
      dayLabel: "Day 5 · Domain Strengthening",
      title: `Practice ${pick(3).replace(/-/g, " ")} at Intermediate & Advanced levels`,
      topicId: pick(3),
      taskType: "practice",
      targetCount: 5,
      completed: false,
    },
    {
      id: "day6-t1",
      day: 6,
      dayLabel: "Day 6 · Full Revision",
      title: `Revise ${pick(4).replace(/-/g, " ")} formulas and shortcuts`,
      topicId: pick(4),
      taskType: "revision",
      completed: false,
    },
    {
      id: "day7-t1",
      day: 7,
      dayLabel: "Day 7 · Placement Simulation",
      title: "Complete a Full Timed Mock Test & inspect Placement Readiness Report",
      taskType: "mock",
      completed: false,
    },
  ];
}

export function refreshUserBadgesAndStreak(
  user: StoredProfile,
  attempts: StoredAttempt[],
  testResults: StoredTestResult[]
): StoredProfile {
  const today = getTodayDateStr();
  const yesterday = getDateOffsetStr(1);
  let streakDays = user.streakDays || 1;
  if (user.lastActiveDate !== today) {
    streakDays = user.lastActiveDate === yesterday ? streakDays + 1 : 1;
  }

  const totalAttempted = attempts.length;
  const totalCorrect = attempts.filter((a) => a.isCorrect).length;
  const accuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
  const topicsCovered = new Set(attempts.map((a) => a.topicId)).size;
  const mockCount = testResults.filter((t) => t.type === "mock").length;

  const badgeSet = new Set(user.unlockedBadges ?? []);
  let bonus = 0;
  const grant = (id: string, cond: boolean, pts: number) => {
    if (cond && !badgeSet.has(id)) {
      badgeSet.add(id);
      bonus += pts;
    }
  };

  grant("first-step", totalAttempted >= 1, 20);
  grant("diagnostic-done", user.diagnosticCompleted, 50);
  grant("streak-3", streakDays >= 3, 40);
  grant("accuracy-ace", totalAttempted >= 10 && accuracy >= 80, 60);
  grant("mock-warrior", mockCount >= 1, 50);
  grant("ai-explorer", (user.aiInteractionsCount ?? 0) >= 3, 30);
  grant("topic-explorer", topicsCovered >= 6, 50);
  grant("century-points", user.points + bonus >= 200, 50);

  return {
    ...user,
    streakDays,
    lastActiveDate: today,
    points: user.points + bonus,
    unlockedBadges: Array.from(badgeSet),
  };
}

export function getCombinedQuestionBank(db: DatabaseSchema): {
  approved: BankQuestion[];
  all: BankQuestion[];
} {
  const deletedSet = new Set(db.deletedBuiltinIds);
  const customMap = new Map<string, BankQuestion>();
  for (const q of db.customQuestions) {
    customMap.set(q.id, q);
  }

  const activeBuiltins = BUILTIN_QUESTION_BANK.filter(
    (q) => !deletedSet.has(q.id) && !customMap.has(q.id)
  );
  const all = [...db.customQuestions, ...activeBuiltins];
  const approved = all.filter((q) => q.status === "approved");
  return { approved, all };
}
