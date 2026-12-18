import type {
  BankQuestion,
  DepartmentId,
  DifficultyLevel,
  QuestionAttempt,
  StudentProfile,
  StudyTask,
  TestResult,
  TopicId,
} from '../types/aptitude';

export type ExplanationMode = 'easy' | 'formula' | 'shortcut';

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface MistakeDetectiveResponse {
  mistakeType: string;
  whyWrong: string;
  correctCalculation: string;
  preventionTip: string;
  similarProblem: {
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    formula: string;
    solution: string;
  };
}

export interface ImageSolveResponse {
  readable: boolean;
  extractedQuestion: string;
  topic: string;
  formula: string;
  stepByStepSolution: string;
  shortcutMethod: string;
  finalAnswer: string;
}

export interface StudyTipsResponse {
  summary: string;
  tips: string[];
}

export interface AuthSessionResponse {
  token: string;
  profile: StudentProfile;
  attempts: QuestionAttempt[];
  testResults: TestResult[];
  studyPlan: StudyTask[];
}

export interface BankSyncResponse {
  customApproved: BankQuestion[];
  deletedBuiltinIds: string[];
  totalApprovedCount: number;
}

export interface AdminOverviewResponse {
  totalApprovedCount: number;
  totalPendingCount: number;
  builtinActiveCount: number;
  customQuestions: BankQuestion[];
  deletedBuiltinIds: string[];
  countsByTopic: Record<string, number>;
  duplicateGroups: { normalizedText: string; items: BankQuestion[] }[];
  registeredStudentsCount: number;
}

async function requestJson<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(url, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

/* ============================================================================
   STUDENT AUTHENTICATION & ACCOUNT STORAGE APIs
   ============================================================================ */

export async function registerStudent(params: {
  firstName: string;
  email: string;
  password: string;
  departmentId: DepartmentId;
  preferredDomain: string;
  targetCompany: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/register', {
    method: 'POST',
    body: params,
  });
}

export async function loginStudent(params: {
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: params,
  });
}

export async function fetchCurrentStudent(
  token: string
): Promise<Omit<AuthSessionResponse, 'token'>> {
  return requestJson<Omit<AuthSessionResponse, 'token'>>('/api/auth/me', {
    method: 'GET',
    token,
  });
}

export async function updateStudentProfileApi(
  token: string,
  params: {
    firstName: string;
    departmentId: DepartmentId;
    preferredDomain: string;
    targetCompany: string;
  }
): Promise<{ profile: StudentProfile }> {
  return requestJson<{ profile: StudentProfile }>('/api/student/profile', {
    method: 'PATCH',
    body: params,
    token,
  });
}

export async function recordAttemptApi(
  token: string,
  attempt: Omit<QuestionAttempt, 'id' | 'timestamp'>
): Promise<{ attempt: QuestionAttempt; profile: StudentProfile }> {
  return requestJson<{ attempt: QuestionAttempt; profile: StudentProfile }>(
    '/api/student/attempts',
    {
      method: 'POST',
      body: attempt,
      token,
    }
  );
}

export async function recordTestApi(
  token: string,
  params: {
    result: Omit<TestResult, 'id' | 'timestamp'>;
    attempts: Omit<QuestionAttempt, 'id' | 'timestamp'>[];
  }
): Promise<{
  result: TestResult;
  attempts: QuestionAttempt[];
  profile: StudentProfile;
  studyPlan: StudyTask[];
}> {
  return requestJson('/api/student/tests', {
    method: 'POST',
    body: params,
    token,
  });
}

export async function updateStudyPlanApi(
  token: string,
  params: { studyPlan?: StudyTask[]; regenerate?: boolean; weakTopics?: TopicId[] }
): Promise<{ studyPlan: StudyTask[] }> {
  return requestJson<{ studyPlan: StudyTask[] }>('/api/student/study-plan', {
    method: 'PUT',
    body: params,
    token,
  });
}

export async function trackAiUsageApi(token: string): Promise<{ profile: StudentProfile }> {
  return requestJson<{ profile: StudentProfile }>('/api/student/ai-usage', {
    method: 'POST',
    body: {},
    token,
  });
}

export async function resetStudentDataApi(
  token: string
): Promise<Omit<AuthSessionResponse, 'token'>> {
  return requestJson<Omit<AuthSessionResponse, 'token'>>('/api/student/reset', {
    method: 'DELETE',
    token,
  });
}

/* ============================================================================
   QUESTION BANK SYNC & AI QUESTION GENERATOR
   ============================================================================ */

export async function fetchApprovedBankDeltas(): Promise<BankSyncResponse> {
  return requestJson<BankSyncResponse>('/api/questions/bank', { method: 'GET' });
}

export async function generateAiQuestionApi(params: {
  topicId: TopicId;
  topicName: string;
  difficulty: DifficultyLevel;
  departmentId?: DepartmentId;
}): Promise<{ question: BankQuestion; message: string }> {
  return requestJson('/api/ai/generate-question', {
    method: 'POST',
    body: params,
  });
}

/* ============================================================================
   ADMIN QUESTION BANK MANAGEMENT APIs
   ============================================================================ */

export async function fetchAdminStatus(): Promise<{
  envConfigured: boolean;
  hasClaimedPasscode: boolean;
}> {
  return requestJson('/api/admin/status', { method: 'GET' });
}

export async function claimAdminPasscode(
  passcode: string
): Promise<{ token: string; claimed: boolean }> {
  return requestJson('/api/admin/claim', {
    method: 'POST',
    body: { passcode },
  });
}

export async function loginAdmin(passcode: string): Promise<{ token: string }> {
  return requestJson('/api/admin/login', {
    method: 'POST',
    body: { passcode },
  });
}

export async function fetchAdminQuestions(adminToken: string): Promise<AdminOverviewResponse> {
  return requestJson('/api/admin/questions', {
    method: 'GET',
    token: adminToken,
  });
}

export async function createAdminQuestion(
  adminToken: string,
  payload: {
    topicId: TopicId;
    topicName: string;
    difficulty: DifficultyLevel;
    question: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    formula: string;
    solution: string;
    shortcut: string;
    departmentIds?: DepartmentId[];
  }
): Promise<{ question: BankQuestion }> {
  return requestJson('/api/admin/questions', {
    method: 'POST',
    body: payload,
    token: adminToken,
  });
}

export async function updateAdminQuestion(
  adminToken: string,
  id: string,
  payload: Partial<Omit<BankQuestion, 'id'>>
): Promise<{ question: BankQuestion }> {
  return requestJson(`/api/admin/questions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
    token: adminToken,
  });
}

export async function deleteAdminQuestion(
  adminToken: string,
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return requestJson(`/api/admin/questions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token: adminToken,
  });
}

/* ============================================================================
   GEMINI AI TUTOR, MISTAKE DETECTIVE, IMAGE SOLVER & STUDY TIPS
   ============================================================================ */

export async function sendAiChat(params: {
  message: string;
  mode: ExplanationMode;
  history: ChatTurn[];
  studentName?: string;
  departmentName?: string;
  preferredDomain?: string;
  weakTopics?: string[];
}): Promise<{ reply: string; mode: ExplanationMode }> {
  return requestJson('/api/ai/chat', { method: 'POST', body: params });
}

export async function analyzeMistakeWithAi(params: {
  question: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  topic: string;
  standardSolution?: string;
}): Promise<MistakeDetectiveResponse> {
  return requestJson('/api/ai/mistake-detective', { method: 'POST', body: params });
}

export async function solveImageQuestion(params: {
  imageBase64: string;
  mimeType: string;
  followUpQuestion?: string;
  extractedContext?: string;
}): Promise<ImageSolveResponse & { reply?: string }> {
  return requestJson('/api/ai/solve-image', { method: 'POST', body: params });
}

export async function fetchAiStudyTips(params: {
  studentName: string;
  weakTopics: string[];
  strongTopics: string[];
  accuracy: number;
  readinessScore: number;
}): Promise<StudyTipsResponse> {
  return requestJson('/api/ai/study-tips', { method: 'POST', body: params });
}
