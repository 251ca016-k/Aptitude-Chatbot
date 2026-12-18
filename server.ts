import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";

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

const app = express();
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "AptitudePrep AI" });
});

app.post("/api/ai/chat", async (req, res) => {
  try {
    const body = req.body ?? {};
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const mode =
      body.mode === "formula" || body.mode === "shortcut" ? body.mode : "easy";
    const studentName =
      typeof body.studentName === "string" ? body.studentName.trim().slice(0, 60) : "Student";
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
          ? "EXPLANATION MODE: Shortcut Method. Show the fastest IT placement exam trick (ratios, fraction equivalents, percentage shifts, or mental math) so the student can solve it in under 30 seconds, plus a quick sanity check."
          : "EXPLANATION MODE: Easy Explanation. Use very simple, friendly English. Break down the logic into small numbered steps without skipping any calculation so a beginner can understand clearly.";

    const systemInstruction = [
      `You are AptitudePrep AI Tutor, helping a college student named ${studentName} prepare for IT company placement aptitude tests.`,
      modeInstruction,
      weakTopics.length > 0
        ? `The student currently needs extra practice in: ${weakTopics.join(", ")}.`
        : "",
      "Always verify all arithmetic and algebraic steps before answering. Use plain, clear formatting with clean spacing (no raw HTML). If the student asks for a similar practice question, provide a fresh placement-level question with 4 options (A, B, C, D), wait or give the answer clearly labeled at the bottom if requested.",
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
          "You are an expert aptitude Mistake Detective for IT placement students. Use simple English. Double-check all math in both your explanation and the new similar practice problem so the correctIndex matches the exact right option.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              mistakeType: {
                type: "string",
                description: "Short 2-5 word label for the mistake pattern.",
              },
              whyWrong: {
                type: "string",
                description: "Clear explanation in simple English of why the selected answer is wrong and what trap occurred.",
              },
              correctCalculation: {
                type: "string",
                description: "Step-by-step verified calculation leading to the correct answer.",
              },
              preventionTip: {
                type: "string",
                description: "One practical rule to avoid this mistake in placement tests.",
              },
              similarProblem: {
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

    const parsed = JSON.parse(raw);
    res.json(parsed);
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
            {
              type: "image",
              mime_type: normalizedMime,
              data: imageBase64,
            },
            {
              type: "text",
              text: `${extractedContext ? `Previous extracted question context:\n${extractedContext}\n\n` : ""}Student follow-up doubt: ${followUpQuestion}`,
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
          {
            type: "image",
            mime_type: normalizedMime,
            data: imageBase64,
          },
          {
            type: "text",
            text: "Read the aptitude or mathematical problem from this image. Extract the exact question text, identify the topic, write the key formula, solve it step by step with verified arithmetic, provide a placement shortcut method if applicable, and state the final answer. If the image does not contain a readable math or aptitude question, explain clearly in extractedQuestion.",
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
          "You are an IT placement aptitude mentor. Give practical, encouraging advice in simple English.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              summary: { type: "string" },
              tips: {
                type: "array",
                items: { type: "string" },
              },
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
