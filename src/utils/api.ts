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

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function sendAiChat(params: {
  message: string;
  mode: ExplanationMode;
  history: ChatTurn[];
  studentName?: string;
  weakTopics?: string[];
}): Promise<{ reply: string; mode: ExplanationMode }> {
  return postJson('/api/ai/chat', params);
}

export async function analyzeMistakeWithAi(params: {
  question: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  topic: string;
  standardSolution?: string;
}): Promise<MistakeDetectiveResponse> {
  return postJson('/api/ai/mistake-detective', params);
}

export async function solveImageQuestion(params: {
  imageBase64: string;
  mimeType: string;
  followUpQuestion?: string;
  extractedContext?: string;
}): Promise<ImageSolveResponse & { reply?: string }> {
  return postJson('/api/ai/solve-image', params);
}

export async function fetchAiStudyTips(params: {
  studentName: string;
  weakTopics: string[];
  strongTopics: string[];
  accuracy: number;
  readinessScore: number;
}): Promise<StudyTipsResponse> {
  return postJson('/api/ai/study-tips', params);
}
