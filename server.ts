import "dotenv/config";
import crypto from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import { DEPARTMENT_MAP, type DepartmentId, type TopicId } from "./shared/departments";
import {
  BUILTIN_QUESTION_BANK,
  findDuplicateGroups,
  isDuplicateQuestionText,
  type BankQuestion,
  type DifficultyLevel,
} from "./shared/questionBank";
import {
  buildDefaultStudyPlan,
  getCombinedQuestionBank,
  getTodayDateStr,
  hashPassword,
  loadDb,
  refreshUserBadgesAndStreak,
  sanitizePublicProfile,
  saveDb,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
  type AuthTokenPayload,
  type StoredAttempt,
  type StoredProfile,
  type StoredStudyTask,
  type StoredTestResult,
} from "./server/db";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

interface AuthedRequest extends Request {
  authPayload?: AuthTokenPayload;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes("429") ||
        msg.includes("503") ||
        msg.includes("500") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("RESOURCE_EXHAUSTED");
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("GEMINI_API_KEY")) {
    return { status: 503, message: raw };
  }
  if (raw.includes("API_KEY_INVALID") || raw.includes("403") || raw.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message: "Gemini API key was rejected. Please verify your key in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "AI rate limit reached. Please wait a few seconds and try again.",
    };
  }
  return {
    status: 500,
    message: raw || "Unable to reach the AI tutor right now. Please try again.",
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Please sign in to access your account." });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: "Session expired. Please sign in again." });
    return;
  }
  req.authPayload = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Administrator sign-in required." });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload || payload.role !== "admin") {
    res.status(403).json({ error: "Access restricted to authorized administrators." });
    return;
  }
  req.authPayload = payload;
  next();
}

function getConfiguredEnvPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE?.trim();
  if (!raw || raw === "MY_ADMIN_PASSCODE") return null;
  return raw;
}

const app = express();
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "AptitudePrep AI" });
});

/* ============================================================================
   PUBLIC AUTHENTICATION & STUDENT ACCOUNTS
   ============================================================================ */

app.post("/api/auth/register", (req, res) => {
  const body = req.body ?? {};
  const firstName = typeof body.firstName === "string" ? body.firstName.trim().slice(0, 60) : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 120) : "";
  const password = typeof body.password === "string" ? body.password : "";
  const departmentId: DepartmentId =
    typeof body.departmentId === "string" && body.departmentId in DEPARTMENT_MAP
      ? (body.departmentId as DepartmentId)
      : "cs-it";
  const dept = DEPARTMENT_MAP[departmentId];
  const preferredDomain =
    typeof body.preferredDomain === "string" && dept.domains.includes(body.preferredDomain)
      ? body.preferredDomain
      : dept.domains[0];
  const targetCompany =
    typeof body.targetCompany === "string" && body.targetCompany.trim()
      ? body.targetCompany.trim().slice(0, 80)
      : "Campus Placement";

  if (firstName.length < 2) {
    res.status(400).json({ error: "Please enter a valid first name (at least 2 characters)." });
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters long." });
    return;
  }

  const db = loadDb();
  if (db.emailToUserId[email]) {
    res.status(409).json({ error: "An account with this email already exists. Please log in instead." });
    return;
  }

  const id = `stu-${crypto.randomUUID()}`;
  const profile: StoredProfile = {
    id,
    firstName,
    email,
    passwordHash: hashPassword(password),
    role: "student",
    departmentId,
    preferredDomain,
    targetCompany,
    createdAt: new Date().toISOString(),
    points: 10,
    streakDays: 1,
    lastActiveDate: getTodayDateStr(),
    unlockedBadges: [],
    diagnosticCompleted: false,
    aiInteractionsCount: 0,
  };

  const studyPlan = buildDefaultStudyPlan(departmentId, []);
  db.users[id] = profile;
  db.emailToUserId[email] = id;
  db.attempts[id] = [];
  db.testResults[id] = [];
  db.studyPlans[id] = studyPlan;
  saveDb(db);

  const token = signAuthToken(id, "student");
  res.status(201).json({
    token,
    profile: sanitizePublicProfile(profile),
    attempts: [],
    testResults: [],
    studyPlan,
  });
});

app.post("/api/auth/login", (req, res) => {
  const body = req.body ?? {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    res.status(400).json({ error: "Please enter both email and password." });
    return;
  }

  const db = loadDb();
  const userId = db.emailToUserId[email];
  const user = userId ? db.users[userId] : undefined;

  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const attempts = db.attempts[user.id] ?? [];
  const testResults = db.testResults[user.id] ?? [];
  const studyPlan =
    db.studyPlans[user.id] ?? buildDefaultStudyPlan(user.departmentId, []);
  const refreshed = refreshUserBadgesAndStreak(user, attempts, testResults);
  db.users[user.id] = refreshed;
  saveDb(db);

  const token = signAuthToken(user.id, user.role);
  res.json({
    token,
    profile: sanitizePublicProfile(refreshed),
    attempts,
    testResults,
    studyPlan,
  });
});

app.get("/api/auth/me", requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const user = db.users[req.authPayload!.sub];
  if (!user) {
    res.status(404).json({ error: "Student account not found." });
    return;
  }
  res.json({
    profile: sanitizePublicProfile(user),
    attempts: db.attempts[user.id] ?? [],
    testResults: db.testResults[user.id] ?? [],
    studyPlan: db.studyPlans[user.id] ?? [],
  });
});

/* ============================================================================
   PRIVATE PER-STUDENT RECORDS ROUTES
   ============================================================================ */

app.patch("/api/student/profile", requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const user = db.users[req.authPayload!.sub];
  if (!user) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }

  const body = req.body ?? {};
  const firstName =
    typeof body.firstName === "string" && body.firstName.trim().length >= 2
      ? body.firstName.trim().slice(0, 60)
      : user.firstName;
  const departmentId: DepartmentId =
    typeof body.departmentId === "string" && body.departmentId in DEPARTMENT_MAP
      ? (body.departmentId as DepartmentId)
      : user.departmentId;
  const dept = DEPARTMENT_MAP[departmentId];
  const preferredDomain =
    typeof body.preferredDomain === "string" && dept.domains.includes(body.preferredDomain)
      ? body.preferredDomain
      : dept.domains[0];
  const targetCompany =
    typeof body.targetCompany === "string" && body.targetCompany.trim()
      ? body.targetCompany.trim().slice(0, 80)
      : user.targetCompany;

  const updated: StoredProfile = {
    ...user,
    firstName,
    departmentId,
    preferredDomain,
    targetCompany,
  };
  db.users[user.id] = updated;
  saveDb(db);

  res.json({ profile: sanitizePublicProfile(updated) });
});

app.post("/api/student/attempts", requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const user = db.users[req.authPayload!.sub];
  if (!user) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }

  const body = req.body ?? {};
  const attempt: StoredAttempt = {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    questionId: String(body.questionId ?? ""),
    topicId: body.topicId as TopicId,
    difficulty: (body.difficulty ?? "Beginner") as DifficultyLevel,
    questionText: String(body.questionText ?? ""),
    options: Array.isArray(body.options) ? body.options.map(String) : [],
    selectedIndex: Number(body.selectedIndex ?? -1),
    correctIndex: Number(body.correctIndex ?? 0),
    isCorrect: Boolean(body.isCorrect),
    timeTakenSec: Math.max(1, Number(body.timeTakenSec ?? 1)),
    mode: body.mode ?? "topic",
    timestamp: new Date().toISOString(),
    formula: String(body.formula ?? ""),
    solution: String(body.solution ?? ""),
  };

  const userAttempts = [attempt, ...(db.attempts[user.id] ?? [])];
  const userTests = db.testResults[user.id] ?? [];
  const pointsGain = attempt.isCorrect ? 10 : 3;

  const updatedUser = refreshUserBadgesAndStreak(
    { ...user, points: user.points + pointsGain },
    userAttempts,
    userTests
  );

  db.attempts[user.id] = userAttempts;
  db.users[user.id] = updatedUser;
  saveDb(db);

  res.json({
    attempt,
    profile: sanitizePublicProfile(updatedUser),
  });
});

app.post("/api/student/tests", requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const user = db.users[req.authPayload!.sub];
  if (!user) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }

  const body = req.body ?? {};
  const rawResult = body.result ?? {};
  const rawAttempts: StoredAttempt[] = Array.isArray(body.attempts) ? body.attempts : [];
  const now = new Date().toISOString();

  const fullResult: StoredTestResult = {
    id: `test-${Date.now()}`,
    type: rawResult.type === "diagnostic" ? "diagnostic" : "mock",
    title: String(rawResult.title ?? "Placement Test"),
    score: Number(rawResult.score ?? 0),
    totalQuestions: Number(rawResult.totalQuestions ?? 0),
    percentage: Number(rawResult.percentage ?? 0),
    durationSec: Number(rawResult.durationSec ?? 0),
    timestamp: now,
    topicBreakdown: Array.isArray(rawResult.topicBreakdown) ? rawResult.topicBreakdown : [],
    weakTopics: Array.isArray(rawResult.weakTopics) ? rawResult.weakTopics : [],
    strongTopics: Array.isArray(rawResult.strongTopics) ? rawResult.strongTopics : [],
    review: Array.isArray(rawResult.review) ? rawResult.review : [],
  };

  const formattedAttempts: StoredAttempt[] = rawAttempts.map((a, idx) => ({
    ...a,
    id: `tatt-${Date.now()}-${idx}`,
    timestamp: now,
  }));

  const userAttempts = [...formattedAttempts, ...(db.attempts[user.id] ?? [])];
  const userTests = [fullResult, ...(db.testResults[user.id] ?? [])];
  const isDiagnostic = fullResult.type === "diagnostic";
  const pointsGain = fullResult.score * 10 + 25;

  const updatedUser = refreshUserBadgesAndStreak(
    {
      ...user,
      points: user.points + pointsGain,
      diagnosticCompleted: user.diagnosticCompleted || isDiagnostic,
    },
    userAttempts,
    userTests
  );

  let nextPlan = db.studyPlans[user.id] ?? [];
  if (isDiagnostic || nextPlan.length === 0) {
    nextPlan = buildDefaultStudyPlan(user.departmentId, fullResult.weakTopics);
  }

  db.attempts[user.id] = userAttempts;
  db.testResults[user.id] = userTests;
  db.studyPlans[user.id] = nextPlan;
  db.users[user.id] = updatedUser;
  saveDb(db);

  res.json({
    result: fullResult,
    attempts: formattedAttempts,
    profile: sanitizePublicProfile(updatedUser),
    studyPlan: nextPlan,
  });
});

app.put("/api/student/study-plan", requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const user = db.users[req.authPayload!.sub];
  if (!user) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }

  const body = req.body ?? {};
  if (body.regenerate === true) {
    const weakTopics: TopicId[] = Array.isArray(body.weakTopics) ? body.weakTopics : [];
    const plan = buildDefaultStudyPlan(user.departmentId, weakTopics);
    db.studyPlans[user.id] = plan;
    saveDb(db);
    res.json({ studyPlan: plan });
    return;
  }

  const plan: StoredStudyTask[] = Array.isArray(body.studyPlan) ? body.studyPlan : [];
  db.studyPlans[user.id] = plan;
  saveDb(db);
  res.json({ studyPlan: plan });
});

app.post("/api/student/ai-usage", requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const user = db.users[req.authPayload!.sub];
  if (!user) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }
  const attempts = db.attempts[user.id] ?? [];
  const tests = db.testResults[user.id] ?? [];
  const updated = refreshUserBadgesAndStreak(
    {
      ...user,
      aiInteractionsCount: (user.aiInteractionsCount ?? 0) + 1,
      points: user.points + 5,
    },
    attempts,
    tests
  );
  db.users[user.id] = updated;
  saveDb(db);
  res.json({ profile: sanitizePublicProfile(updated) });
});

app.delete("/api/student/reset", requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const user = db.users[req.authPayload!.sub];
  if (!user) {
    res.status(404).json({ error: "Student profile not found." });
    return;
  }

  const freshPlan = buildDefaultStudyPlan(user.departmentId, []);
  const resetUser: StoredProfile = {
    ...user,
    points: 10,
    streakDays: 1,
    lastActiveDate: getTodayDateStr(),
    unlockedBadges: [],
    diagnosticCompleted: false,
    aiInteractionsCount: 0,
  };
  db.users[user.id] = resetUser;
  db.attempts[user.id] = [];
  db.testResults[user.id] = [];
  db.studyPlans[user.id] = freshPlan;
  saveDb(db);

  res.json({
    profile: sanitizePublicProfile(resetUser),
    attempts: [],
    testResults: [],
    studyPlan: freshPlan,
  });
});

/* ============================================================================
   QUESTION BANK SYNC & GEMINI AI QUESTION GENERATOR
   ============================================================================ */

app.get("/api/questions/bank", (_req, res) => {
  const db = loadDb();
  const customApproved = db.customQuestions.filter((q) => q.status === "approved");
  const combined = getCombinedQuestionBank(db);
  res.json({
    customApproved,
    deletedBuiltinIds: db.deletedBuiltinIds,
    totalApprovedCount: combined.approved.length,
  });
});

app.post("/api/ai/generate-question", async (req, res) => {
  try {
    const body = req.body ?? {};
    const topicId = (typeof body.topicId === "string" ? body.topicId : "percentage") as TopicId;
    const topicName =
      typeof body.topicName === "string" && body.topicName.trim()
        ? body.topicName.trim()
        : topicId;
    const difficulty: DifficultyLevel =
      body.difficulty === "Intermediate" || body.difficulty === "Advanced"
        ? body.difficulty
        : "Beginner";
    const departmentId: DepartmentId | undefined =
      typeof body.departmentId === "string" && body.departmentId in DEPARTMENT_MAP
        ? (body.departmentId as DepartmentId)
        : undefined;

    const db = loadDb();
    const combined = getCombinedQuestionBank(db);
    const existingSamples = combined.all
      .filter((q) => q.topicId === topicId)
      .slice(0, 12)
      .map((q) => q.question)
      .join("\n- ");

    const prompt = [
      `Create ONE brand new, mathematically verified ${difficulty}-level placement aptitude multiple-choice question on the topic "${topicName}".`,
      departmentId ? `Target college department: ${DEPARTMENT_MAP[departmentId].name}.` : "",
      "Requirements:",
      "1. All 4 options must be distinct and plausible.",
      "2. Double-check every calculation so correctIndex (0, 1, 2, or 3) points to the exact mathematically right option.",
      "3. Provide the required formula, clear step-by-step explanation, and a short exam shortcut.",
      existingSamples
        ? `4. Do NOT duplicate or closely copy these existing questions:\n- ${existingSamples}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const ai = getAiClient();
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction:
          "You are an expert IT placement aptitude question author. Verify all calculations twice before outputting JSON. Ensure correctIndex matches the exact right option in the 4-element options array.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              question: { type: "string" },
              options: {
                type: "array",
                items: { type: "string" },
              },
              correctIndex: { type: "integer" },
              formula: { type: "string" },
              solution: { type: "string" },
              shortcut: { type: "string" },
            },
            required: ["question", "options", "correctIndex", "formula", "solution", "shortcut"],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: "Gemini AI returned an empty question draft." });
      return;
    }

    const generated = JSON.parse(raw) as {
      question: string;
      options: string[];
      correctIndex: number;
      formula: string;
      solution: string;
      shortcut: string;
    };

    if (
      !generated.question ||
      !Array.isArray(generated.options) ||
      generated.options.length !== 4 ||
      generated.correctIndex < 0 ||
      generated.correctIndex > 3
    ) {
      res.status(502).json({ error: "Generated question had an invalid format. Please try again." });
      return;
    }

    const duplicate = isDuplicateQuestionText(generated.question, combined.all);
    if (duplicate) {
      res.status(409).json({
        error: "Generated question matched an existing question in the bank. Click Generate again for a fresh variation.",
      });
      return;
    }

    const newDraft: BankQuestion = {
      id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      topicId,
      topicName,
      difficulty,
      question: generated.question.trim(),
      options: [
        String(generated.options[0]),
        String(generated.options[1]),
        String(generated.options[2]),
        String(generated.options[3]),
      ],
      correctIndex: generated.correctIndex as 0 | 1 | 2 | 3,
      formula: String(generated.formula),
      solution: String(generated.solution),
      shortcut: String(generated.shortcut),
      departmentIds: departmentId ? [departmentId] : undefined,
      source: "ai",
      status: "pending", // Unverified until approved by Admin!
    };

    db.customQuestions.unshift(newDraft);
    saveDb(db);

    res.status(201).json({
      question: newDraft,
      message: "Generated and saved as Pending Review. Admin approval adds it to official tests.",
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

/* ============================================================================
   PROTECTED ADMIN QUESTION BANK MANAGEMENT
   ============================================================================ */

app.get("/api/admin/status", (_req, res) => {
  const db = loadDb();
  const envConfigured = Boolean(getConfiguredEnvPasscode());
  res.json({
    envConfigured,
    hasClaimedPasscode: Boolean(db.adminPasscodeHash),
  });
});

app.post("/api/admin/claim", (req, res) => {
  const envPasscode = getConfiguredEnvPasscode();
  const db = loadDb();
  if (envPasscode || db.adminPasscodeHash) {
    res.status(403).json({
      error: "Admin passcode has already been configured. Please sign in with Admin Login.",
    });
    return;
  }

  const body = req.body ?? {};
  const passcode = typeof body.passcode === "string" ? body.passcode.trim() : "";
  if (passcode.length < 6) {
    res.status(400).json({ error: "Admin passcode must be at least 6 characters." });
    return;
  }

  db.adminPasscodeHash = hashPassword(passcode);
  saveDb(db);

  const token = signAuthToken("admin-root", "admin");
  res.json({ token, claimed: true });
});

app.post("/api/admin/login", (req, res) => {
  const body = req.body ?? {};
  const passcode = typeof body.passcode === "string" ? body.passcode.trim() : "";
  if (!passcode) {
    res.status(400).json({ error: "Please enter the administrator passcode." });
    return;
  }

  const envPasscode = getConfiguredEnvPasscode();
  const db = loadDb();

  let valid = false;
  if (envPasscode) {
    const a = Buffer.from(passcode, "utf8");
    const b = Buffer.from(envPasscode, "utf8");
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else if (db.adminPasscodeHash) {
    valid = verifyPassword(passcode, db.adminPasscodeHash);
  } else {
    res.status(400).json({ error: "Admin passcode not set up yet. Please claim admin access first." });
    return;
  }

  if (!valid) {
    res.status(401).json({ error: "Incorrect administrator passcode." });
    return;
  }

  const token = signAuthToken("admin-root", "admin");
  res.json({ token });
});

app.get("/api/admin/questions", requireAdmin, (_req, res) => {
  const db = loadDb();
  const combined = getCombinedQuestionBank(db);
  const duplicates = findDuplicateGroups(combined.all);
  const pendingQuestions = db.customQuestions.filter((q) => q.status === "pending");

  const countsByTopic: Record<string, number> = {};
  for (const q of combined.approved) {
    countsByTopic[q.topicId] = (countsByTopic[q.topicId] ?? 0) + 1;
  }

  res.json({
    totalApprovedCount: combined.approved.length,
    totalPendingCount: pendingQuestions.length,
    builtinActiveCount: combined.all.filter((q) => q.source === "builtin").length,
    customQuestions: db.customQuestions,
    deletedBuiltinIds: db.deletedBuiltinIds,
    countsByTopic,
    duplicateGroups: duplicates,
    registeredStudentsCount: Object.keys(db.users).length,
  });
});

app.post("/api/admin/questions", requireAdmin, (req, res) => {
  const body = req.body ?? {};
  const topicId = (typeof body.topicId === "string" ? body.topicId : "") as TopicId;
  const topicName = typeof body.topicName === "string" ? body.topicName.trim() : topicId;
  const difficulty: DifficultyLevel =
    body.difficulty === "Intermediate" || body.difficulty === "Advanced"
      ? body.difficulty
      : "Beginner";
  const questionText = typeof body.question === "string" ? body.question.trim() : "";
  const options = Array.isArray(body.options) ? body.options.map((o: unknown) => String(o).trim()) : [];
  const correctIndex = Number(body.correctIndex);
  const formula = typeof body.formula === "string" ? body.formula.trim() : "";
  const solution = typeof body.solution === "string" ? body.solution.trim() : "";
  const shortcut = typeof body.shortcut === "string" ? body.shortcut.trim() : "";
  const departmentIds = Array.isArray(body.departmentIds)
    ? (body.departmentIds.filter((d: unknown): d is DepartmentId => typeof d === "string" && d in DEPARTMENT_MAP))
    : undefined;

  if (
    !topicId ||
    !questionText ||
    options.length !== 4 ||
    options.some((o: string) => !o) ||
    Number.isNaN(correctIndex) ||
    correctIndex < 0 ||
    correctIndex > 3
  ) {
    res.status(400).json({ error: "Please complete the question, 4 non-empty options, and correct answer." });
    return;
  }

  const db = loadDb();
  const combined = getCombinedQuestionBank(db);
  const duplicate = isDuplicateQuestionText(questionText, combined.all);
  if (duplicate) {
    res.status(409).json({
      error: `Duplicate detected: a question with identical wording already exists (ID: ${duplicate.id}).`,
    });
    return;
  }

  const created: BankQuestion = {
    id: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    topicId,
    topicName,
    difficulty,
    question: questionText,
    options: [options[0], options[1], options[2], options[3]],
    correctIndex: correctIndex as 0 | 1 | 2 | 3,
    formula: formula || "Direct Concept / Standard Method",
    solution: solution || "Verified by administrator.",
    shortcut: shortcut || "Verify units and options.",
    departmentIds: departmentIds && departmentIds.length > 0 ? departmentIds : undefined,
    source: "admin",
    status: "approved",
  };

  db.customQuestions.unshift(created);
  saveDb(db);
  res.status(201).json({ question: created });
});

app.put("/api/admin/questions/:id", requireAdmin, (req, res) => {
  const targetId = String(req.params.id ?? "").trim();
  const body = req.body ?? {};
  const db = loadDb();

  const existingCustomIdx = db.customQuestions.findIndex((q) => q.id === targetId);
  const existingBuiltin = BUILTIN_QUESTION_BANK.find((q) => q.id === targetId);

  if (existingCustomIdx === -1 && !existingBuiltin) {
    res.status(404).json({ error: "Question not found." });
    return;
  }

  const baseQuestion =
    existingCustomIdx !== -1 ? db.customQuestions[existingCustomIdx] : existingBuiltin!;

  const updatedOptions = Array.isArray(body.options) && body.options.length === 4
    ? ([
        String(body.options[0]).trim(),
        String(body.options[1]).trim(),
        String(body.options[2]).trim(),
        String(body.options[3]).trim(),
      ] as [string, string, string, string])
    : baseQuestion.options;

  const updated: BankQuestion = {
    ...baseQuestion,
    topicId: (typeof body.topicId === "string" ? body.topicId : baseQuestion.topicId) as TopicId,
    topicName: typeof body.topicName === "string" ? body.topicName.trim() : baseQuestion.topicName,
    difficulty:
      body.difficulty === "Beginner" ||
      body.difficulty === "Intermediate" ||
      body.difficulty === "Advanced"
        ? body.difficulty
        : baseQuestion.difficulty,
    question:
      typeof body.question === "string" && body.question.trim()
        ? body.question.trim()
        : baseQuestion.question,
    options: updatedOptions,
    correctIndex:
      typeof body.correctIndex === "number" && body.correctIndex >= 0 && body.correctIndex <= 3
        ? (body.correctIndex as 0 | 1 | 2 | 3)
        : baseQuestion.correctIndex,
    formula: typeof body.formula === "string" ? body.formula.trim() : baseQuestion.formula,
    solution: typeof body.solution === "string" ? body.solution.trim() : baseQuestion.solution,
    shortcut: typeof body.shortcut === "string" ? body.shortcut.trim() : baseQuestion.shortcut,
    status: body.status === "approved" || body.status === "pending" ? body.status : baseQuestion.status,
  };

  if (existingCustomIdx !== -1) {
    db.customQuestions[existingCustomIdx] = updated;
  } else {
    db.customQuestions.unshift(updated);
  }
  saveDb(db);
  res.json({ question: updated });
});

app.delete("/api/admin/questions/:id", requireAdmin, (req, res) => {
  const targetId = String(req.params.id ?? "").trim();
  const db = loadDb();

  const customIdx = db.customQuestions.findIndex((q) => q.id === targetId);
  if (customIdx !== -1) {
    db.customQuestions.splice(customIdx, 1);
  }

  const isBuiltin = BUILTIN_QUESTION_BANK.some((q) => q.id === targetId);
  if (isBuiltin && !db.deletedBuiltinIds.includes(targetId)) {
    db.deletedBuiltinIds.push(targetId);
  }

  saveDb(db);
  res.json({ deleted: true, id: targetId });
});

/* ============================================================================
   EXISTING GEMINI AI TUTOR, MISTAKE DETECTIVE, VISION SOLVER & STUDY TIPS
   ============================================================================ */

app.post("/api/ai/chat", async (req, res) => {
  try {
    const body = req.body ?? {};
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const mode =
      body.mode === "formula" || body.mode === "shortcut" ? body.mode : "easy";
    const studentName =
      typeof body.studentName === "string" ? body.studentName.trim().slice(0, 60) : "Student";
    const departmentName =
      typeof body.departmentName === "string" ? body.departmentName.trim().slice(0, 60) : "";
    const preferredDomain =
      typeof body.preferredDomain === "string" ? body.preferredDomain.trim().slice(0, 60) : "";
    const weakTopics = Array.isArray(body.weakTopics)
      ? body.weakTopics.filter((t: unknown): t is string => typeof t === "string").slice(0, 5)
      : [];
    const history: { role: string; text: string }[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (h: unknown): h is { role: string; text: string } =>
              Boolean(h) &&
              typeof h === "object" &&
              typeof (h as { role?: unknown }).role === "string" &&
              typeof (h as { text?: unknown }).text === "string"
          )
          .slice(-8)
      : [];

    if (!message) {
      res.status(400).json({ error: "Please enter a question before sending." });
      return;
    }
    if (message.length > 4000) {
      res.status(400).json({ error: "Question is too long (maximum 4000 characters)." });
      return;
    }

    const modeInstruction =
      mode === "formula"
        ? "EXPLANATION MODE: Formula Method. Start by stating the exact standard formula clearly, define each variable, substitute the numbers step-by-step, verify the arithmetic, and state the final answer."
        : mode === "shortcut"
          ? "EXPLANATION MODE: Shortcut Method. Show the fastest placement exam trick (ratios, fraction equivalents, percentage shifts, or mental math) so the student can solve it in under 30 seconds, plus a quick sanity check."
          : "EXPLANATION MODE: Easy Explanation. Use very simple, friendly English. Break down the logic into small numbered steps without skipping any calculation so a beginner can understand clearly.";

    const systemInstruction = [
      `You are AptitudePrep AI Tutor, helping a college student named ${studentName}${
        departmentName ? ` from the ${departmentName} department` : ""
      }${preferredDomain ? ` focusing on ${preferredDomain}` : ""} prepare for campus placements.`,
      modeInstruction,
      weakTopics.length > 0
        ? `The student currently needs extra practice in: ${weakTopics.join(", ")}.`
        : "",
      "Always verify all arithmetic and algebraic steps before answering. Use plain, clear formatting with clean spacing (no raw HTML). If the student asks for a similar practice question, provide a fresh placement-level question with 4 options (A, B, C, D).",
    ]
      .filter(Boolean)
      .join("\n\n");

    const transcript =
      history.length > 0
        ? history
            .map((h) => `${h.role === "user" ? "Student" : "Tutor"}: ${h.text.slice(0, 1200)}`)
            .join("\n\n") + `\n\nStudent: ${message}`
        : message;

    const ai = getAiClient();
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: transcript,
        system_instruction: systemInstruction,
        store: false,
      })
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: "The AI tutor returned an empty response. Please try again." });
      return;
    }

    res.json({ reply, mode });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/ai/mistake-detective", async (req, res) => {
  try {
    const body = req.body ?? {};
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const topic = typeof body.topic === "string" ? body.topic.trim() : "Aptitude";
    const options: string[] = Array.isArray(body.options)
      ? body.options.filter((o: unknown): o is string => typeof o === "string")
      : [];
    const selectedIndex = typeof body.selectedIndex === "number" ? body.selectedIndex : -1;
    const correctIndex = typeof body.correctIndex === "number" ? body.correctIndex : -1;
    const standardSolution =
      typeof body.standardSolution === "string" ? body.standardSolution.trim() : "";

    if (!question || options.length !== 4 || selectedIndex < 0 || correctIndex < 0) {
      res.status(400).json({ error: "Invalid question attempt payload for Mistake Detective." });
      return;
    }

    const selectedOption = options[selectedIndex] ?? "Unknown";
    const correctOption = options[correctIndex] ?? "Unknown";

    const prompt = [
      `Topic: ${topic}`,
      `Question: ${question}`,
      `Options: ${options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(" | ")}`,
      `Student selected: ${String.fromCharCode(65 + selectedIndex)}) ${selectedOption}`,
      `Correct answer: ${String.fromCharCode(65 + correctIndex)}) ${correctOption}`,
      standardSolution ? `Reference solution: ${standardSolution}` : "",
      "Analyze why the student likely picked the wrong option, identify any calculation or conceptual mistake, show the exact verified correct calculation, and create ONE brand new similar practice question (different numbers, same concept) with 4 options and verified answer.",
    ]
      .filter(Boolean)
      .join("\n");

    const ai = getAiClient();
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction:
          "You are an expert aptitude Mistake Detective for college placement students. Use simple English. Double-check all math in both your explanation and the new similar practice problem so the correctIndex matches the exact right option.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              mistakeType: { type: "string" },
              whyWrong: { type: "string" },
              correctCalculation: { type: "string" },
              preventionTip: { type: "string" },
              similarProblem: {
                type: "object",
                properties: {
                  question: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correctIndex: { type: "integer" },
                  formula: { type: "string" },
                  solution: { type: "string" },
                },
                required: ["question", "options", "correctIndex", "formula", "solution"],
              },
            },
            required: [
              "mistakeType",
              "whyWrong",
              "correctCalculation",
              "preventionTip",
              "similarProblem",
            ],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: "Mistake Detective returned an empty analysis." });
      return;
    }

    res.json(JSON.parse(raw));
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/ai/solve-image", async (req, res) => {
  try {
    const body = req.body ?? {};
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const mimeType = typeof body.mimeType === "string" ? body.mimeType.trim() : "";
    const followUpQuestion =
      typeof body.followUpQuestion === "string" ? body.followUpQuestion.trim() : "";
    const extractedContext =
      typeof body.extractedContext === "string" ? body.extractedContext.trim() : "";

    const allowedMimes = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"]);
    if (!imageBase64 || !allowedMimes.has(mimeType)) {
      res.status(400).json({ error: "Please upload a valid PNG, JPG, or WEBP image." });
      return;
    }
    if (imageBase64.length > 10_000_000) {
      res.status(400).json({ error: "Image is too large. Please use an image under 7 MB." });
      return;
    }

    const normalizedMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
    const ai = getAiClient();

    if (followUpQuestion) {
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: [
            { type: "image", mime_type: normalizedMime, data: imageBase64 },
            {
              type: "text",
              text: `${
                extractedContext
                  ? `Previous extracted question context:\n${extractedContext}\n\n`
                  : ""
              }Student follow-up doubt: ${followUpQuestion}`,
            },
          ],
          system_instruction:
            "You are an aptitude tutor helping a college student understand the math question shown in the uploaded image. Answer their follow-up doubt clearly in simple English and verify all calculations.",
          store: false,
        })
      );
      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: "AI returned an empty answer for your follow-up." });
        return;
      }
      res.json({ reply });
      return;
    }

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: [
          { type: "image", mime_type: normalizedMime, data: imageBase64 },
          {
            type: "text",
            text: "Read the aptitude or mathematical problem from this image. Extract the exact question text, identify the topic, write the key formula, solve it step by step with verified arithmetic, provide a placement shortcut method if applicable, and state the final answer.",
          },
        ],
        system_instruction:
          "You are an expert aptitude solver using vision. Extract exact numbers and symbols carefully, verify all arithmetic before answering, and write in simple English.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              readable: { type: "boolean" },
              extractedQuestion: { type: "string" },
              topic: { type: "string" },
              formula: { type: "string" },
              stepByStepSolution: { type: "string" },
              shortcutMethod: { type: "string" },
              finalAnswer: { type: "string" },
            },
            required: [
              "readable",
              "extractedQuestion",
              "topic",
              "formula",
              "stepByStepSolution",
              "shortcutMethod",
              "finalAnswer",
            ],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: "Unable to extract question from the image." });
      return;
    }

    res.json(JSON.parse(raw));
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post("/api/ai/study-tips", async (req, res) => {
  try {
    const body = req.body ?? {};
    const studentName =
      typeof body.studentName === "string" ? body.studentName.trim().slice(0, 60) : "Student";
    const weakTopics = Array.isArray(body.weakTopics)
      ? body.weakTopics.filter((t: unknown): t is string => typeof t === "string").slice(0, 6)
      : [];
    const strongTopics = Array.isArray(body.strongTopics)
      ? body.strongTopics.filter((t: unknown): t is string => typeof t === "string").slice(0, 6)
      : [];
    const accuracy = typeof body.accuracy === "number" ? Math.round(body.accuracy) : 0;
    const readinessScore =
      typeof body.readinessScore === "number" ? Math.round(body.readinessScore) : 0;

    const ai = getAiClient();
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        input: `Student: ${studentName}. Overall Accuracy: ${accuracy}%. Placement Readiness: ${readinessScore}/100. Strong topics: ${strongTopics.join(", ") || "None yet"}. Weak topics: ${weakTopics.join(", ") || "None identified yet"}. Give 3 concise, specific, encouraging placement preparation recommendations in simple English.`,
        system_instruction:
          "You are a placement aptitude mentor. Give practical, encouraging advice in simple English.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              summary: { type: "string" },
              tips: { type: "array", items: { type: "string" } },
            },
            required: ["summary", "tips"],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: "AI coaching returned an empty response." });
      return;
    }

    res.json(JSON.parse(raw));
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AptitudePrep AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
