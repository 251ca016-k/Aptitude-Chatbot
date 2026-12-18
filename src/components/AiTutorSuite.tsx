import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Camera,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  sendAiChat,
  solveImageQuestion,
  type ChatTurn,
  type ExplanationMode,
  type ImageSolveResponse,
} from '../utils/api';

/* =========================================================
   MODULE 6: AI LEARNING CHATBOT
   ========================================================= */

interface AiChatbotViewProps {
  studentName: string;
  departmentName?: string;
  preferredDomain?: string;
  weakTopics: string[];
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
  onTrackAiUsage: () => void;
}

const MODE_OPTIONS: { id: ExplanationMode; label: string; hint: string }[] = [
  { id: 'easy', label: 'Easy Explanation', hint: 'Simple English, step-by-step basics' },
  { id: 'formula', label: 'Formula Method', hint: 'Standard equation + substitution' },
  { id: 'shortcut', label: 'Shortcut Method', hint: 'Fastest placement exam trick' },
];

const QUICK_PROMPTS = [
  'A train 200m long crosses a bridge 300m long in 25 seconds. Find its speed in km/h.',
  'Explain all key Compound Interest vs Simple Interest formulas for placements.',
  'Give me a similar practice question on Profit & Loss discounts.',
  'What is the fastest shortcut for Time and Work efficiency problems?',
];

export const AiChatbotView: React.FC<AiChatbotViewProps> = ({
  studentName,
  departmentName,
  preferredDomain,
  weakTopics,
  initialPrompt,
  onConsumeInitialPrompt,
  onTrackAiUsage,
}) => {
  const [mode, setMode] = useState<ExplanationMode>('easy');
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'model',
      text: `Hi ${studentName}! Ask me any aptitude question, formula doubt, or request a similar practice problem. Pick Easy Explanation, Formula Method, or Shortcut Method above anytime.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [prismFailed, setPrismFailed] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;

    const nextHistory = [...messages, { role: 'user' as const, text }];
    setMessages(nextHistory);
    if (!overrideText) setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await sendAiChat({
        message: text,
        mode,
        history: messages.slice(-6),
        studentName,
        departmentName,
        preferredDomain,
        weakTopics,
      });
      setMessages((prev) => [...prev, { role: 'model', text: res.reply }]);
      onTrackAiUsage();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reach Gemini AI right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      const prompt = initialPrompt.trim();
      onConsumeInitialPrompt?.();
      void handleSend(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  return (
    <div className="space-y-4">
      {/* Header + Mode Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {!prismFailed ? (
            <img
              src="/src/assets/images/ai_tutor_prism_1797569127753.jpg"
              alt="AptitudePrep AI Tutor"
              referrerPolicy="no-referrer"
              onError={() => setPrismFailed(true)}
              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white shrink-0">
              <Bot className="w-5 h-5" />
            </div>
          )}
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              AI Learning Chatbot
            </h1>
            <p className="text-xs text-slate-500">
              Ask aptitude doubts, follow-ups, or request similar practice questions.
            </p>
          </div>
        </div>

        {/* 3 Explanation Modes */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-center">
          {MODE_OPTIONS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              title={m.hint}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === m.id
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Prompt Suggestions */}
      <div className="flex flex-wrap items-center gap-2">
        {QUICK_PROMPTS.map((qp, idx) => (
          <button
            key={idx}
            type="button"
            disabled={loading}
            onClick={() => handleSend(qp)}
            className="text-xs text-slate-700 bg-white hover:bg-blue-50 hover:text-blue-800 border border-slate-200 hover:border-blue-300 rounded-lg px-3 py-1.5 transition-colors cursor-pointer text-left"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="bg-white border border-slate-200 rounded-xl flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-600 inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Calculating &amp; verifying explanation...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div className="mx-5 mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-4 border-t border-slate-200 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask in ${MODE_OPTIONS.find((m) => m.id === mode)?.label} mode...`}
            disabled={loading}
            className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};

/* =========================================================
   MODULE 11: VOICE-BASED AI ASSISTANT
   ========================================================= */

interface VoiceAssistantViewProps {
  studentName: string;
  weakTopics: string[];
  onTrackAiUsage: () => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceAssistantView: React.FC<VoiceAssistantViewProps> = ({
  studentName,
  weakTopics,
  onTrackAiUsage,
}) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [mode, setMode] = useState<ExplanationMode>('easy');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [ttsSupported]);

  const startListening = () => {
    setError('');
    if (!speechSupported) {
      setError(
        'Voice microphone input is not supported in this browser. You can type or paste your question below and still listen to the AI answer.'
      );
      return;
    }

    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!SpeechRec) return;

      const recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        setTranscript(combined.trim());
      };

      recognition.onerror = (event) => {
        setError(`Microphone error: ${event.error}. Please check microphone permission or type below.`);
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setError('Could not start voice recognition. Please allow microphone access.');
      setListening(false);
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const speakText = (textToSpeak: string) => {
    if (!ttsSupported || !textToSpeak.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(textToSpeak.replace(/[*#`]/g, ''));
    utterance.rate = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const askVoiceAi = async () => {
    const q = transcript.trim();
    if (!q || loading) return;
    setError('');
    setLoading(true);
    stopSpeaking();

    try {
      const res = await sendAiChat({
        message: q,
        mode,
        history: [],
        studentName,
        weakTopics,
      });
      setAnswer(res.reply);
      onTrackAiUsage();
      if (ttsSupported) {
        speakText(res.reply);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get voice AI response.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Voice-Based AI Assistant
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Tap the microphone, speak your aptitude question clearly, and listen to the step-by-step explanation.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {MODE_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  mode === m.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Microphone Action Area */}
        <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center gap-4">
          <button
            type="button"
            onClick={listening ? stopListening : startListening}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              listening
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-gradient-to-br from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white'
            }`}
            aria-label={listening ? 'Stop recording' : 'Start voice question'}
          >
            {listening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
          </button>

          <div>
            <p className="text-sm font-semibold text-slate-900">
              {listening ? 'Listening... Speak your aptitude question' : 'Tap microphone to speak'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {speechSupported
                ? 'Your speech converts to editable text automatically.'
                : 'Browser speech input unavailable — type your question below to test voice output.'}
            </p>
          </div>
        </div>

        {/* Editable Transcript */}
        <div className="space-y-2">
          <label htmlFor="voice-transcript" className="block text-xs font-semibold text-slate-700">
            Recognized Question Text (editable before sending)
          </label>
          <textarea
            id="voice-transcript"
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your spoken question will appear here, e.g., 'What is the compound interest on 5000 rupees at 10 percent for 2 years?'"
            className="w-full px-4 py-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={loading || !transcript.trim()}
              onClick={askVoiceAi}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Asking Gemini AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Ask AI Assistant</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Answer & Speech Output */}
        {answer && (
          <div className="p-5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold text-blue-800">AI Tutor Answer</span>
              {ttsSupported && (
                <button
                  type="button"
                  onClick={speaking ? stopSpeaking : () => speakText(answer)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-violet-700 bg-white border border-violet-200 hover:bg-violet-50 rounded-lg cursor-pointer"
                >
                  {speaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Read Aloud</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {answer}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* =========================================================
   MODULE 12: IMAGE QUESTION SOLVER
   ========================================================= */

interface ImageSolverViewProps {
  onTrackAiUsage: () => void;
}

export const ImageSolverView: React.FC<ImageSolverViewProps> = ({ onTrackAiUsage }) => {
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('');
  const [solving, setSolving] = useState(false);
  const [result, setResult] = useState<ImageSolveResponse | null>(null);
  const [error, setError] = useState('');

  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUps, setFollowUps] = useState<{ q: string; a: string }[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a PNG, JPG, or WEBP image file.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please select an image smaller than 6 MB.');
      return;
    }

    setError('');
    setResult(null);
    setFollowUps([]);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return;
      setImagePreviewUrl(dataUrl);
      setImageBase64(dataUrl.slice(commaIdx + 1));
      setMimeType(file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleSolveImage = async () => {
    if (!imageBase64 || !mimeType || solving) return;
    setError('');
    setSolving(true);
    try {
      const solved = await solveImageQuestion({ imageBase64, mimeType });
      setResult(solved);
      onTrackAiUsage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze image right now.');
    } finally {
      setSolving(false);
    }
  };

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUpInput.trim();
    if (!q || !imageBase64 || followUpLoading) return;

    setFollowUpLoading(true);
    setError('');
    try {
      const res = await solveImageQuestion({
        imageBase64,
        mimeType,
        followUpQuestion: q,
        extractedContext: result
          ? `Question: ${result.extractedQuestion}\nSolution: ${result.stepByStepSolution}\nAnswer: ${result.finalAnswer}`
          : '',
      });
      setFollowUps((prev) => [...prev, { q, a: res.reply || '' }]);
      setFollowUpInput('');
      onTrackAiUsage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to answer follow-up question.');
    } finally {
      setFollowUpLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Image Question Solver
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a photo or screenshot of any aptitude question. Gemini vision extracts the math problem, applies the formula, and solves it step by step.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Upload & Preview */}
          <div className="lg:col-span-5 space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 text-center cursor-pointer bg-slate-50 transition-colors"
            >
              {imagePreviewUrl ? (
                <img
                  src={imagePreviewUrl}
                  alt="Uploaded aptitude question preview"
                  className="max-h-64 mx-auto rounded-lg object-contain"
                />
              ) : (
                <div className="py-8 space-y-2">
                  <Camera className="w-10 h-10 text-blue-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-800">
                    Click to upload question image
                  </p>
                  <p className="text-xs text-slate-500">PNG, JPG, or WEBP up to 6 MB</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{imagePreviewUrl ? 'Change Image' : 'Choose File'}</span>
              </button>
              <button
                type="button"
                disabled={!imageBase64 || solving}
                onClick={handleSolveImage}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg cursor-pointer"
              >
                {solving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Solving...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Extract &amp; Solve</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Extracted Solution */}
          <div className="lg:col-span-7">
            {!result ? (
              <div className="border border-slate-200 rounded-xl p-8 bg-slate-50/70 text-center space-y-2">
                <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  Solution will appear here
                </p>
                <p className="text-xs text-slate-500">
                  Upload a clear photo of an aptitude problem and click Extract &amp; Solve.
                </p>
              </div>
            ) : (
              <div className="space-y-4 border border-slate-200 rounded-xl p-5 bg-white">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-violet-700">
                    Detected Topic: {result.topic}
                  </span>
                  <span className="font-mono font-bold text-emerald-700">
                    Answer: {result.finalAnswer}
                  </span>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs font-semibold text-slate-500 mb-1">
                    Extracted Question
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {result.extractedQuestion}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-blue-50/60 border border-blue-200">
                  <p className="text-xs font-semibold text-blue-800 mb-1">Key Formula</p>
                  <p className="font-mono text-xs sm:text-sm text-blue-950 font-semibold">
                    {result.formula}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs font-semibold text-slate-500 mb-1">
                    Step-by-Step Solution
                  </p>
                  <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {result.stepByStepSolution}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-violet-50/60 border border-violet-200">
                  <p className="text-xs font-semibold text-violet-800 mb-1">
                    Placement Shortcut
                  </p>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {result.shortcutMethod}
                  </p>
                </div>

                {/* Follow-up Doubts */}
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Ask a follow-up doubt about this problem
                  </p>

                  {followUps.map((fu, idx) => (
                    <div key={idx} className="space-y-1.5 text-xs">
                      <p className="font-semibold text-blue-700">You: {fu.q}</p>
                      <p className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 whitespace-pre-wrap">
                        {fu.a}
                      </p>
                    </div>
                  ))}

                  <form onSubmit={handleFollowUp} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={followUpInput}
                      onChange={(e) => setFollowUpInput(e.target.value)}
                      placeholder="e.g., Why did we divide by 100 in step 2?"
                      disabled={followUpLoading}
                      className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="submit"
                      disabled={followUpLoading || !followUpInput.trim()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-lg cursor-pointer"
                    >
                      {followUpLoading ? 'Asking...' : 'Ask Doubt'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
