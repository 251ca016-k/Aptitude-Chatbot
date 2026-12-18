import React, { useState } from 'react';
import { ArrowRight, BookOpen, BrainCircuit, CheckCircle2, Compass, Target } from 'lucide-react';

interface WelcomePageProps {
  onStartLearning: (firstName: string, targetCompany: string) => void;
}

const TARGET_COMPANIES = [
  'IT Placement General',
  'TCS / Infosys / Wipro',
  'Accenture / Cognizant / Capgemini',
  'Product & Cloud Companies',
];

export const WelcomePage: React.FC<WelcomePageProps> = ({ onStartLearning }) => {
  const [firstName, setFirstName] = useState('');
  const [targetCompany, setTargetCompany] = useState(TARGET_COMPANIES[0]);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = firstName.trim();
    if (!trimmed) {
      setError('Please enter your first name to begin your personalised learning journey.');
      return;
    }
    if (trimmed.length < 2) {
      setError('Please enter at least 2 characters for your first name.');
      return;
    }
    setError('');
    onStartLearning(trimmed, targetCompany);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="w-full bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white font-display font-bold text-sm">
              AP
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900">
              AptitudePrep AI
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <span className="whitespace-nowrap shrink-0">12 Core Topics</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="whitespace-nowrap shrink-0">Diagnostic &amp; Mock Tests</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="whitespace-nowrap shrink-0">Gemini AI Tutor</span>
          </nav>
          <a
            href="#get-started"
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Start Learning
          </a>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="flex-1 flex items-center">
        <div className="max-w-7xl mx-auto w-full px-6 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Column: Welcome & Name Form */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-violet-700 mb-3">
                Placement Aptitude &amp; Reasoning Studio
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight mb-5 [text-wrap:balance]">
                Master IT placement aptitude with personalised AI guidance
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-xl">
                Welcome to AptitudePrep AI. Build accuracy and speed across 12 essential placement topics, uncover weak spots with smart diagnostics, and ask doubts anytime using text, voice, or photo upload.
              </p>

              {/* Entry Card */}
              <form
                id="get-started"
                onSubmit={handleSubmit}
                noValidate
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs max-w-xl"
              >
                <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
                  Personalise your workspace
                </h2>
                <p className="text-sm text-slate-500 mb-5">
                  Enter your first name so we can track your scores, study plan, and readiness report.
                </p>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="student-first-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Your First Name
                    </label>
                    <input
                      id="student-first-name"
                      type="text"
                      value={firstName}
                      onChange={(e) => {
                        setFirstName(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="e.g., Ananya or Karthik"
                      maxLength={40}
                      autoFocus
                      className="w-full px-4 py-2.5 text-base bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
                    />
                    {error && (
                      <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                        {error}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="target-company"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Placement Focus
                    </label>
                    <select
                      id="target-company"
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    >
                      {TARGET_COMPANIES.map((company) => (
                        <option key={company} value={company}>
                          {company}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 text-base font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <span>Start Learning</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>

            {/* Right Column: Editorial Hero Visual + Key Capabilities */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="relative flex-1 min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-white">
                {!imgFailed ? (
                  <img
                    src="/src/assets/images/hero_aptitude_learning_1797569125958.jpg"
                    alt="Clean geometric math prisms and study notebook for aptitude learning"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[260px] bg-gradient-to-br from-blue-50 via-white to-violet-50 flex flex-col items-center justify-center p-8 text-center">
                    <Compass className="w-12 h-12 text-blue-600 mb-3" />
                    <p className="font-display font-semibold text-slate-800">
                      Structured Quantitative &amp; Placement Prep
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <BookOpen className="w-5 h-5 text-blue-600 mb-2" />
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    12 Aptitude Topics
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Concepts, formulas, examples, and step-by-step shortcuts.
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <BrainCircuit className="w-5 h-5 text-violet-600 mb-2" />
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    AI Tutor &amp; Vision
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Ask by text, voice, or upload a photo of any math problem.
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <Target className="w-5 h-5 text-blue-600 mb-2" />
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Mock &amp; Readiness
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Timed placement tests, mistake detective, and 7-day plan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>AptitudePrep AI · Student Placement Preparation Platform</span>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Progress saved automatically on this device</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
