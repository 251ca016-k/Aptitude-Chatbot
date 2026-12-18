import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Compass,
  Loader2,
  ShieldCheck,
  Target,
  UserPlus,
} from 'lucide-react';
import { DEPARTMENTS, DEPARTMENT_MAP } from '../../shared/departments';
import type { DepartmentId } from '../types/aptitude';
import {
  claimAdminPasscode,
  fetchAdminStatus,
  loginAdmin,
  loginStudent,
  registerStudent,
  type AuthSessionResponse,
} from '../utils/api';

interface WelcomePageProps {
  onAuthenticated: (session: AuthSessionResponse) => void;
  onAdminAuthenticated: (adminToken: string) => void;
}

type AuthTab = 'register' | 'login' | 'admin';

const TARGET_COMPANIES = [
  'Campus Placement General',
  'TCS / Infosys / Wipro',
  'Accenture / Cognizant / Capgemini',
  'Product & Cloud Companies',
  'Banking / Finance / Analytics',
];

export const WelcomePage: React.FC<WelcomePageProps> = ({
  onAuthenticated,
  onAdminAuthenticated,
}) => {
  const [activeTab, setActiveTab] = useState<AuthTab>('register');

  // Register fields
  const [firstName, setFirstName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [departmentId, setDepartmentId] = useState<DepartmentId>('cs-it');
  const [preferredDomain, setPreferredDomain] = useState(DEPARTMENT_MAP['cs-it'].domains[0]);
  const [targetCompany, setTargetCompany] = useState(TARGET_COMPANIES[0]);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Admin fields
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminStatus, setAdminStatus] = useState<{
    envConfigured: boolean;
    hasClaimedPasscode: boolean;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const selectedDept = DEPARTMENT_MAP[departmentId];

  useEffect(() => {
    setPreferredDomain(selectedDept.domains[0]);
  }, [departmentId, selectedDept]);

  useEffect(() => {
    if (activeTab === 'admin' && !adminStatus) {
      fetchAdminStatus()
        .then(setAdminStatus)
        .catch(() => {
          // Ignore silently until submit
        });
    }
  }, [activeTab, adminStatus]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = firstName.trim();
    const trimmedEmail = regEmail.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Please enter at least 2 characters for your first name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const session = await registerStudent({
        firstName: trimmedName,
        email: trimmedEmail,
        password: regPassword,
        departmentId,
        preferredDomain,
        targetCompany,
      });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register student account.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = loginEmail.trim().toLowerCase();
    if (!trimmedEmail || !loginPassword) {
      setError('Please enter your registered email and password.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const session = await loginStudent({
        email: trimmedEmail,
        password: loginPassword,
      });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPasscode.trim().length < 6) {
      setError('Administrator passcode must be at least 6 characters.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const needsClaim =
        adminStatus && !adminStatus.envConfigured && !adminStatus.hasClaimedPasscode;
      const res = needsClaim
        ? await claimAdminPasscode(adminPasscode.trim())
        : await loginAdmin(adminPasscode.trim());
      onAdminAuthenticated(res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const needsAdminClaim =
    Boolean(adminStatus && !adminStatus.envConfigured && !adminStatus.hasClaimedPasscode);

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
            <span className="whitespace-nowrap shrink-0">6 College Departments</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="whitespace-nowrap shrink-0">1,400+ Verified Questions</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="whitespace-nowrap shrink-0">Gemini AI Tutor</span>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                setError('');
              }}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Admin Bank
            </button>
            <a
              href="#get-started"
              onClick={() => setActiveTab('register')}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Start Learning
            </a>
          </div>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="flex-1 flex items-center">
        <div className="max-w-7xl mx-auto w-full px-6 py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Multi-Department Registration / Login / Admin */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-violet-700 mb-2">
                Multi-Department Placement &amp; Aptitude Platform
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight mb-4 [text-wrap:balance]">
                Master campus placements with personalised AI guidance
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6 max-w-xl">
                Built for CS &amp; IT, Commerce, Engineering, Arts &amp; Science, MBA, and General Placement students. Get randomised non-repeating tests from 1,400+ verified questions and instant Gemini AI explanations.
              </p>

              {/* Auth Card */}
              <div
                id="get-started"
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs max-w-xl"
              >
                {/* Segmented Auth Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('register');
                      setError('');
                    }}
                    className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      activeTab === 'register'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    New Student
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('login');
                      setError('');
                    }}
                    className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      activeTab === 'login'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Student Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('admin');
                      setError('');
                    }}
                    className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      activeTab === 'admin'
                        ? 'bg-white text-violet-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Admin Login
                  </button>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                  >
                    {error}
                  </p>
                )}

                {activeTab === 'register' && (
                  <form onSubmit={handleRegister} noValidate className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="reg-first-name"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          First Name
                        </label>
                        <input
                          id="reg-first-name"
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="e.g., Ananya or Karthik"
                          maxLength={50}
                          autoFocus
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-email"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Student Email
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="student@college.edu"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="reg-department"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          College Department
                        </label>
                        <select
                          id="reg-department"
                          value={departmentId}
                          onChange={(e) => setDepartmentId(e.target.value as DepartmentId)}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          {DEPARTMENTS.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.code}. {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-domain"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Preferred Placement Domain
                        </label>
                        <select
                          id="reg-domain"
                          value={preferredDomain}
                          onChange={(e) => setPreferredDomain(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          {selectedDept.domains.map((domain) => (
                            <option key={domain} value={domain}>
                              {domain}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="reg-password"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Password (min 6 chars)
                        </label>
                        <input
                          id="reg-password"
                          type="password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Create a password"
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-company"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Placement Focus
                        </label>
                        <select
                          id="reg-company"
                          value={targetCompany}
                          onChange={(e) => setTargetCompany(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          {TARGET_COMPANIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 disabled:opacity-60 rounded-lg transition-all cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Creating Account...</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>Register &amp; Start Learning</span>
                        </>
                      )}
                    </button>
                  </form>
                )}

                {activeTab === 'login' && (
                  <form onSubmit={handleLogin} noValidate className="space-y-4">
                    <p className="text-xs text-slate-500">
                      Sign in with your student email and password to load your personal scores, department track, and test history.
                    </p>
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Student Email
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="student@college.edu"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Password
                      </label>
                      <input
                        id="login-password"
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Signing In...</span>
                        </>
                      ) : (
                        <>
                          <span>Log In to My Dashboard</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}

                {activeTab === 'admin' && (
                  <form onSubmit={handleAdminSubmit} noValidate className="space-y-4">
                    <div className="p-3.5 rounded-lg bg-violet-50 border border-violet-200 text-xs text-violet-900">
                      {needsAdminClaim ? (
                        <>
                          <strong>First-Time Admin Setup:</strong> Set an administrator passcode (at least 6 characters) to protect the Question Bank Manager.
                        </>
                      ) : (
                        <>
                          <strong>Protected Admin Portal:</strong> Sign in with the administrator passcode to manage, verify, add, edit, or delete questions.
                        </>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="admin-passcode"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        {needsAdminClaim ? 'Create Admin Passcode' : 'Administrator Passcode'}
                      </label>
                      <input
                        id="admin-passcode"
                        type="password"
                        value={adminPasscode}
                        onChange={(e) => setAdminPasscode(e.target.value)}
                        placeholder="Enter passcode (min 6 chars)"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Verifying...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            {needsAdminClaim
                              ? 'Set Passcode & Open Admin Bank'
                              : 'Open Admin Question Bank'}
                          </span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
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
                    className="w-full h-full object-cover max-h-[360px]"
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
                    1,400+ Question Bank
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    100+ verified questions per aptitude topic with randomised non-repeating sets.
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <BrainCircuit className="w-5 h-5 text-violet-600 mb-2" />
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    AI Tutor &amp; Generator
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Text, voice &amp; photo solving plus AI-assisted verified question drafts.
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <Target className="w-5 h-5 text-blue-600 mb-2" />
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    6 College Departments
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    CS/IT, Commerce, Engineering, Arts &amp; Science, MBA, and General Placement.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>AptitudePrep AI · Public Multi-Department Student Placement Platform</span>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Private per-student scores, attempts &amp; test history</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
