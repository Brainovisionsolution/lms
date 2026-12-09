import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  BookOpen,
  HelpCircle,
  Code2,
  Award,
  User,
  CheckCircle2,
  ExternalLink,
  Send,
  GraduationCap,
  Clock,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Briefcase,
  Lock,
  MessageSquare,
  LayoutDashboard,
  Home,
  LogOut,
  RefreshCw
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StudentInternshipsTab from '../components/student/StudentInternshipsTab';
import StudentAvailableCoursesTab from '../components/student/StudentAvailableCoursesTab';
import StudentCommunityTab from '../components/student/StudentCommunityTab';

export default function StudentDashboard({ setCurrentPage, onShowToast }) {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('overview'); // overview | programs | catalog | internships | assignments | quizzes | certificates | community | profile
  const [data, setData] = useState({ myPrograms: [], availablePrograms: [], quizzes: [], assignments: [] });
  const [loading, setLoading] = useState(true);

  // GfG 2-pane Reader State (Programs tab)
  const [selectedProgramId, setSelectedProgramId] = useState(null);
  const [selectedModule, setSelectedModule] = useState(null);

  // GfG Quiz Runner State
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizSecondsLeft, setQuizSecondsLeft] = useState(0);

  // GfG Split-IDE Assignment State
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [subCode, setSubCode] = useState('');
  const [subRepo, setSubRepo] = useState('');
  const [subNotes, setSubNotes] = useState('');

  const toastRef = useRef(onShowToast);
  toastRef.current = onShowToast;

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/student/dashboard');
      setData(res);
      const firstProg = res.myPrograms?.[0];
      if (firstProg) {
        setSelectedProgramId((prev) => prev || firstProg.id);
        setSelectedModule((prev) => prev || firstProg.modules?.[0] || null);
      }
      if (res.assignments?.length > 0) {
        setActiveAssignment((prev) => {
          if (prev) return res.assignments.find((a) => a.id === prev.id) || res.assignments[0];
          const firstA = res.assignments[0];
          setSubCode(firstA.submission?.submission_code || firstA.starterCode || '');
          setSubRepo(firstA.submission?.repo_url || '');
          setSubNotes(firstA.submission?.notes || '');
          return firstA;
        });
      }
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'student' && user?.approvalStatus === 'approved') {
      loadDashboard();
    }
  }, [user?.id, user?.role, user?.approvalStatus, loadDashboard]);

  // Quiz countdown timer
  useEffect(() => {
    if (!activeQuiz || quizResult || quizSecondsLeft <= 0) return undefined;
    const t = setInterval(() => {
      setQuizSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [activeQuiz, quizResult, quizSecondsLeft]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center space-y-4">
        <GraduationCap className="w-12 h-12 text-blue-600 mx-auto" />
        <h2 className="text-2xl font-extrabold text-slate-900">Student Sign In Required</h2>
        <button onClick={() => setCurrentPage('login')} className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm">
          Sign In
        </button>
      </div>
    );
  }

  if (user.role === 'student' && user.approvalStatus !== 'approved') {
    return (
      <div className="max-w-lg mx-auto py-20 px-4 text-center space-y-4">
        <Clock className="w-12 h-12 text-blue-600 mx-auto" />
        <h2 className="text-2xl font-extrabold text-slate-900">Waiting for Admin Approval</h2>
        <p className="text-sm text-slate-600">Your account is currently in the Waiting Room queue.</p>
        <button onClick={() => setCurrentPage('waiting-room')} className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm">
          Open Waiting Room Status
        </button>
      </div>
    );
  }

  const toggleModuleProgress = async (programId, moduleId, currentlyDone) => {
    try {
      await apiRequest('/api/student/progress', {
        method: 'POST',
        body: JSON.stringify({ programId, moduleId, completed: !currentlyDone })
      });
      if (toastRef.current) toastRef.current(currentlyDone ? 'Module unmarked' : 'Module marked completed!');
      await loadDashboard();
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    }
  };

  const startQuiz = async (quizId) => {
    const res = await apiRequest(`/api/student/quizzes/${quizId}`);
    setActiveQuiz(res.quiz);
    setQIndex(0);
    setAnswers({});
    setQuizResult(null);
    setQuizSecondsLeft((res.quiz.durationMinutes || 20) * 60);
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    try {
      const res = await apiRequest(`/api/student/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers })
      });
      setQuizResult(res.result);
      if (toastRef.current) toastRef.current(`Quiz graded: ${res.result.percentage}%`);
      await loadDashboard();
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    }
  };

  const submitAssignment = async (e) => {
    e.preventDefault();
    if (!activeAssignment) return;
    try {
      await apiRequest(`/api/student/assignments/${activeAssignment.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ submissionCode: subCode, repoUrl: subRepo, notes: subNotes })
      });
      if (toastRef.current) toastRef.current('Solution submitted for Admin review!');
      await loadDashboard();
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    }
  };

  const formatSec = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const myPrograms = data.myPrograms || [];
  const availablePrograms = data.availablePrograms || [];
  const quizzes = data.quizzes || [];
  const assignments = data.assignments || [];
  const currentProgram = myPrograms.find((p) => p.id === selectedProgramId) || myPrograms[0];
  const currentModules = currentProgram?.modules || [];
  const activeModIdx = currentModules.findIndex((m) => m.id === selectedModule?.id);

  const lockedCourses = availablePrograms.filter((p) => !p.isEnrolled && p.isLocked);
  const avgProgress = myPrograms.length
    ? Math.round(myPrograms.reduce((acc, p) => acc + (p.progressPct || 0), 0) / myPrograms.length)
    : 0;

  const sidebarSections = [
    {
      heading: 'LEARNING',
      items: [
        { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
        { id: 'programs', label: `Enrolled Courses (${myPrograms.length})`, icon: BookOpen },
        { id: 'catalog', label: `Available Courses (${availablePrograms.length})`, icon: Lock },
        { id: 'internships', label: 'Internships & Live', icon: Briefcase }
      ]
    },
    {
      heading: 'PRACTICE & EXAMS',
      items: [
        { id: 'quizzes', label: `Quizzes (${quizzes.length})`, icon: HelpCircle },
        { id: 'assignments', label: `Assignments (${assignments.length})`, icon: Code2 },
        { id: 'certificates', label: 'Certificates', icon: Award }
      ]
    },
    {
      heading: 'COMMUNITY & ACCOUNT',
      items: [
        { id: 'community', label: 'Student Community', icon: MessageSquare },
        { id: 'profile', label: 'My Profile', icon: User }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-white to-blue-50/30 flex flex-col lg:flex-row">
      {/* Left-Sidebar Student Console */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-sky-200 flex-shrink-0 flex flex-col">
        <div className="p-5 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-700 text-white space-y-2">
          <div className="flex items-center gap-2.5">
            <img src="/brainovision-logo.png" alt="Brainovision" className="h-9 w-auto bg-white rounded-lg p-1" />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-sky-100 font-bold">BRAINOVISION LMS</p>
              <p className="text-xs font-semibold text-white/95 truncate">{user.fullName}</p>
              <p className="text-[11px] text-sky-100 font-mono truncate">{user.rollNo}</p>
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-4 flex-1 overflow-x-auto lg:overflow-y-auto flex lg:flex-col gap-2">
          {sidebarSections.map((sec) => (
            <div key={sec.heading} className="space-y-1 flex lg:flex-col gap-1">
              <p className="hidden lg:block px-3 pt-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {sec.heading}
              </p>
              {sec.items.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2.5 whitespace-nowrap transition-all text-left ${
                      active
                        ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                        : 'text-slate-700 hover:bg-sky-50 hover:text-blue-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-sky-100 hidden lg:flex flex-col gap-2">
          <button
            onClick={() => setCurrentPage('home')}
            className="w-full py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-2"
          >
            <Home className="w-3.5 h-3.5" /> Public Home
          </button>
          <button
            onClick={() => { logout(); setCurrentPage('home'); }}
            className="w-full py-2 rounded-xl border border-sky-200 text-slate-700 hover:bg-sky-50 text-xs font-bold flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out Student
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 space-y-6 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-2xl border border-sky-200 shadow-sm text-xs">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${loading ? 'bg-sky-500 animate-pulse' : 'bg-emerald-500'}`} />
            <span className="font-bold text-blue-950">
              {loading ? 'Loading student workspace...' : `${user.collegeName} • Student Dashboard`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="px-3 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-blue-700 font-bold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => { logout(); setCurrentPage('home'); }}
              className="lg:hidden px-3 py-1 rounded-lg border border-sky-200 text-slate-700 font-bold"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Enrolled Courses', value: myPrograms.length, sub: `${avgProgress}% avg progress`, target: 'programs' },
                { label: 'Available Courses', value: availablePrograms.length, sub: `${lockedCourses.length} locked • click to browse`, target: 'catalog' },
                { label: 'Published Quizzes', value: quizzes.length, sub: 'Timed MCQ assessments', target: 'quizzes' },
                { label: 'Assignments', value: assignments.length, sub: 'Coding & project labs', target: 'assignments' }
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setTab(card.target)}
                  className="text-left bg-white rounded-2xl border border-sky-200 hover:border-blue-400 p-5 shadow-sm transition"
                >
                  <p className="text-xs font-bold uppercase text-blue-700">{card.label}</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{card.value}</p>
                  <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900">Your Unlocked Enrolled Courses</h3>
                  <button onClick={() => setTab('programs')} className="text-xs font-bold text-blue-700 hover:underline">Open Reader →</button>
                </div>
                {myPrograms.length === 0 ? (
                  <p className="text-sm text-slate-500">No unlocked courses yet. Request access in Available Courses.</p>
                ) : (
                  <div className="space-y-2.5">
                    {myPrograms.map((p) => (
                      <div key={p.id} className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-100 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold text-slate-900 truncate">{p.shortName || p.title}</p>
                          <div className="w-full h-1.5 bg-sky-100 rounded-full mt-1.5 overflow-hidden">
                            <div className="h-full bg-blue-600" style={{ width: `${p.progressPct || 0}%` }} />
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedProgramId(p.id);
                            setSelectedModule(p.modules?.[0] || null);
                            setTab('programs');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold shrink-0"
                        >
                          Resume ({p.progressPct || 0}%)
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-slate-900">Available Courses ({availablePrograms.length})</h3>
                  <button onClick={() => setTab('catalog')} className="text-xs font-bold text-blue-700 hover:underline">Browse All →</button>
                </div>
                {lockedCourses.length === 0 ? (
                  <p className="text-sm text-slate-500">All {availablePrograms.length} courses are unlocked for your account!</p>
                ) : (
                  <div className="space-y-2.5">
                    {lockedCourses.slice(0, 4).map((p) => (
                      <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            {p.shortName || p.title}
                          </p>
                          <p className="text-xs text-slate-500">{p.category} • {p.modulesCount || 0} modules</p>
                        </div>
                        <button
                          onClick={() => setTab('catalog')}
                          className="px-3 py-1.5 rounded-lg border border-sky-200 bg-white text-blue-700 text-xs font-bold shrink-0"
                        >
                          {p.accessStatus === 'requested' ? 'Pending' : 'Request'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'catalog' && (
          <StudentAvailableCoursesTab
            availablePrograms={availablePrograms}
            onRequested={loadDashboard}
            onOpenEnrolled={(progId) => {
              const found = myPrograms.find((p) => p.id === progId);
              if (found) {
                setSelectedProgramId(found.id);
                setSelectedModule(found.modules?.[0] || null);
              }
              setTab('programs');
            }}
            onToast={onShowToast}
          />
        )}

        {tab === 'community' && (
          <StudentCommunityTab
            programs={availablePrograms}
            onToast={onShowToast}
          />
        )}

        {tab === 'internships' && (
          <StudentInternshipsTab
            onToast={onShowToast}
            onOpenProgram={(progId) => {
              const found = myPrograms.find((p) => p.id === progId);
              if (found) {
                setSelectedProgramId(found.id);
                setSelectedModule(found.modules?.[0] || null);
                setTab('programs');
              } else {
                setTab('programs');
              }
            }}
          />
        )}

        {/* TAB 1: GEEKSFORGEEKS 2-PANE READER (LEFT SYLLABUS SIDEBAR + INTEGRATED ARTICLE READER) */}
        {tab === 'programs' && (
          myPrograms.length === 0 ? (
            <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
              <BookOpen className="w-10 h-10 text-sky-400 mx-auto" />
              <p className="font-extrabold text-slate-900">No Programs Assigned Yet</p>
              <p className="text-sm text-slate-600">Ask Admin to assign your course enrollment.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left GfG Chapter Sidebar */}
              <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-sky-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-sky-50 border-b border-sky-200 space-y-2">
                  <label className="text-[11px] font-extrabold text-blue-900 uppercase tracking-wider block">
                    Active Track
                  </label>
                  <select
                    value={currentProgram?.id || ''}
                    onChange={(e) => {
                      const found = myPrograms.find((p) => p.id === e.target.value);
                      setSelectedProgramId(e.target.value);
                      setSelectedModule(found?.modules?.[0] || null);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-sm font-bold text-slate-900"
                  >
                    {myPrograms.map((p) => (
                      <option key={p.id} value={p.id}>{p.shortName} ({p.progressPct || 0}%)</option>
                    ))}
                  </select>
                  <div className="w-full h-2 rounded-full bg-sky-100 overflow-hidden">
                    <div className="h-full bg-blue-600 transition-all" style={{ width: `${currentProgram?.progressPct || 0}%` }} />
                  </div>
                  <p className="text-xs font-bold text-blue-700">{currentProgram?.progressPct || 0}% Completed</p>
                </div>

                <div className="max-h-[540px] overflow-y-auto divide-y divide-sky-100">
                  {currentModules.map((mod) => {
                    const done = (currentProgram?.completedModuleIds || []).includes(mod.id);
                    const active = selectedModule?.id === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setSelectedModule(mod)}
                        className={`w-full text-left p-3.5 transition-all flex items-start gap-2.5 ${
                          active ? 'bg-blue-600 text-white' : 'hover:bg-sky-50 text-slate-800'
                        }`}
                      >
                        <CheckCircle2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                          active ? 'text-white' : done ? 'text-blue-600' : 'text-sky-200'
                        }`} />
                        <div className="min-w-0">
                          <span className={`text-[10px] font-extrabold uppercase block ${active ? 'text-sky-100' : 'text-sky-600'}`}>
                            {mod.moduleNumber}
                          </span>
                          <p className="text-xs font-bold leading-snug line-clamp-2">{mod.title}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Right GfG Article / Embedded Lesson Reader */}
              <div className="lg:col-span-8 xl:col-span-9 bg-white rounded-2xl border border-sky-200 shadow-sm overflow-hidden flex flex-col">
                {selectedModule ? (
                  <>
                    <div className="p-4 sm:p-5 border-b border-sky-100 bg-sky-50/40 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-extrabold text-blue-700 uppercase">
                          {currentProgram?.shortName} &bull; {selectedModule.moduleNumber}
                        </span>
                        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{selectedModule.title}</h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(() => {
                          const done = (currentProgram?.completedModuleIds || []).includes(selectedModule.id);
                          return (
                            <button
                              onClick={() => toggleModuleProgress(currentProgram.id, selectedModule.id, done)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                                done ? 'bg-blue-600 text-white shadow' : 'bg-white border border-sky-300 text-blue-700 hover:bg-sky-50'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{done ? 'Completed' : 'Mark Completed'}</span>
                            </button>
                          );
                        })()}

                        {selectedModule.url && (
                          <a
                            href={selectedModule.url}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                          >
                            <Maximize2 className="w-3.5 h-3.5" /> Fullscreen Study Guide
                          </a>
                        )}
                      </div>
                    </div>

                    {selectedModule.url ? (
                      <iframe
                        key={selectedModule.url}
                        src={selectedModule.url}
                        title={selectedModule.title}
                        className="w-full h-[640px] border-0 bg-white"
                      />
                    ) : (
                      <div className="p-8 space-y-4">
                        <p className="text-base text-slate-700 leading-relaxed">{selectedModule.objective}</p>
                        {selectedModule.practical && (
                          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sm text-blue-950">
                            <strong>Practical Outcome:</strong> {selectedModule.practical}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Prev / Next Module Footer Bar */}
                    <div className="p-4 border-t border-sky-100 bg-sky-50/40 flex items-center justify-between gap-2">
                      <button
                        disabled={activeModIdx <= 0}
                        onClick={() => activeModIdx > 0 && setSelectedModule(currentModules[activeModIdx - 1])}
                        className="px-4 py-2 rounded-xl border border-sky-200 bg-white disabled:opacity-40 text-xs font-bold text-blue-700 flex items-center gap-1"
                      >
                        <ChevronLeft className="w-4 h-4" /> Previous Module
                      </button>
                      <button
                        disabled={activeModIdx < 0 || activeModIdx >= currentModules.length - 1}
                        onClick={() => activeModIdx < currentModules.length - 1 && setSelectedModule(currentModules[activeModIdx + 1])}
                        className="px-4 py-2 rounded-xl bg-blue-600 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1"
                      >
                        Next Module <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-10 text-center text-sm text-slate-500">Select a module on the left to start reading.</div>
                )}
              </div>
            </div>
          )
        )}

        {/* TAB 2: GEEKSFORGEEKS PRACTICE 2-PANE CODING SPLIT VIEW */}
        {tab === 'assignments' && (
          assignments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
              <Code2 className="w-10 h-10 text-sky-400 mx-auto" />
              <p className="font-bold text-slate-800">No Coding Tasks Assigned Yet</p>
              <p className="text-sm text-slate-500">Assignments published by Admin for your programs appear right here in split-IDE view.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Problem Switcher Bar */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {assignments.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      setActiveAssignment(a);
                      setSubCode(a.submission?.submission_code || a.starterCode || '');
                      setSubRepo(a.submission?.repo_url || '');
                      setSubNotes(a.submission?.notes || '');
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                      activeAssignment?.id === a.id
                        ? 'bg-blue-600 text-white border-blue-600 shadow'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    {a.title} ({a.language})
                  </button>
                ))}
              </div>

              {activeAssignment && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left: Problem Statement & Evaluation Rubric */}
                  <div className="lg:col-span-5 bg-white rounded-2xl border border-sky-200 p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-blue-800 text-xs font-bold">{activeAssignment.programName}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">{activeAssignment.difficulty}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-xs font-bold">{activeAssignment.maxMarks} Marks</span>
                    </div>

                    <h2 className="text-xl font-extrabold text-slate-900">{activeAssignment.title}</h2>
                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-sky-50/40 p-4 rounded-xl border border-sky-100">
                      {activeAssignment.description}
                    </div>

                    {activeAssignment.evaluationCriteria && (
                      <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-blue-950 space-y-1">
                        <strong className="uppercase block">Evaluation Criteria / Test Cases:</strong>
                        <p className="whitespace-pre-line">{activeAssignment.evaluationCriteria}</p>
                      </div>
                    )}

                    {activeAssignment.submission && (
                      <div className="p-4 rounded-xl bg-blue-50 border border-blue-300 text-xs space-y-1">
                        <p className="font-extrabold text-blue-900">
                          Status: {activeAssignment.submission.status.toUpperCase()}
                          {activeAssignment.submission.marks_awarded !== null && ` | Grade: ${activeAssignment.submission.marks_awarded} / ${activeAssignment.maxMarks}`}
                        </p>
                        {activeAssignment.submission.feedback && (
                          <p className="text-slate-700">Mentor Feedback: {activeAssignment.submission.feedback}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Code Editor + Submission Box */}
                  <form onSubmit={submitAssignment} className="lg:col-span-7 bg-white rounded-2xl border border-sky-200 overflow-hidden shadow-sm flex flex-col">
                    <div className="bg-slate-900 text-sky-100 px-4 py-2.5 flex items-center justify-between text-xs font-mono">
                      <span>Solution Editor &bull; {activeAssignment.language}</span>
                      {activeAssignment.dueDate && <span className="text-sky-300">Due: {activeAssignment.dueDate}</span>}
                    </div>

                    <textarea
                      rows={13}
                      value={subCode}
                      onChange={(e) => setSubCode(e.target.value)}
                      placeholder="// Write or paste your clean solution code here..."
                      className="w-full p-4 bg-slate-950 text-sky-100 font-mono text-xs sm:text-sm outline-none leading-relaxed flex-1"
                    />

                    <div className="p-4 bg-sky-50/60 border-t border-sky-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="url"
                          value={subRepo}
                          onChange={(e) => setSubRepo(e.target.value)}
                          placeholder="GitHub Repository URL (optional)"
                          className="px-3 py-2 rounded-xl border border-sky-200 bg-white text-sm"
                        />
                        <input
                          type="text"
                          value={subNotes}
                          onChange={(e) => setSubNotes(e.target.value)}
                          placeholder="Implementation notes..."
                          className="px-3 py-2 rounded-xl border border-sky-200 bg-white text-sm"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button type="submit" className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm flex items-center gap-2 shadow">
                          <Send className="w-4 h-4" /> Submit Code for Grading
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )
        )}

        {/* TAB 3: GEEKSFORGEEKS TIMED QUIZ RUNNER WITH QUESTION PALETTE */}
        {tab === 'quizzes' && (
          <div className="space-y-6">
            {activeQuiz ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Main Question Area */}
                <div className="lg:col-span-8 bg-white rounded-3xl border border-sky-200 p-6 sm:p-8 shadow-sm space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-sky-100">
                    <div>
                      <h2 className="text-xl font-extrabold text-blue-950">{activeQuiz.title}</h2>
                      <p className="text-xs text-slate-600">Pass Score: {activeQuiz.passingScore}% &bull; {activeQuiz.questions.length} Questions</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!quizResult && (
                        <span className="px-3 py-1 rounded-full bg-blue-600 text-white font-mono text-xs font-extrabold">
                          {formatSec(quizSecondsLeft)}
                        </span>
                      )}
                      <button onClick={() => setActiveQuiz(null)} className="px-3 py-1 rounded-lg border border-sky-200 text-xs font-bold text-slate-600">
                        Exit
                      </button>
                    </div>
                  </div>

                  {quizResult ? (
                    <div className="space-y-4">
                      <div className={`p-5 rounded-2xl border ${quizResult.passed ? 'bg-sky-50 border-blue-400' : 'bg-rose-50 border-rose-200'}`}>
                        <p className="text-xl font-extrabold text-slate-900">
                          Result: {quizResult.scoreObtained} / {quizResult.totalMarks} ({quizResult.percentage}%) &mdash; {quizResult.passed ? 'PASSED' : 'NEEDS RETRY'}
                        </p>
                      </div>
                      {quizResult.breakdown.map((b, idx) => (
                        <div key={b.questionId} className="p-4 rounded-xl bg-sky-50/40 border border-sky-200 text-sm space-y-1">
                          <p className="font-bold text-slate-900">{idx + 1}. {b.questionText}</p>
                          <p className={`text-xs font-bold ${b.isCorrect ? 'text-blue-700' : 'text-rose-700'}`}>
                            {b.isCorrect ? 'Correct' : `Incorrect (Correct option #${b.correctIndex + 1})`}
                          </p>
                          {b.explanation && <p className="text-xs text-slate-600">{b.explanation}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    (() => {
                      const q = activeQuiz.questions[qIndex];
                      if (!q) return null;
                      return (
                        <div className="space-y-5">
                          <div className="p-5 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-4">
                            <span className="text-xs font-extrabold text-blue-700 uppercase">
                              Question {qIndex + 1} of {activeQuiz.questions.length} ({q.marks} Mark)
                            </span>
                            <p className="text-base sm:text-lg font-bold text-slate-900">{q.questionText}</p>
                            <div className="space-y-2.5">
                              {q.options.map((opt, oIdx) => (
                                <label key={oIdx} className={`p-3.5 rounded-xl border text-sm cursor-pointer flex items-center gap-3 transition-all ${
                                  answers[q.id] === oIdx
                                    ? 'bg-blue-600 text-white border-blue-600 shadow'
                                    : 'bg-white border-sky-200 text-slate-800 hover:bg-sky-50'
                                }`}>
                                  <input
                                    type="radio"
                                    name={`q-${q.id}`}
                                    checked={answers[q.id] === oIdx}
                                    onChange={() => setAnswers({ ...answers, [q.id]: oIdx })}
                                    className="sr-only"
                                  />
                                  <span className="font-bold">{String.fromCharCode(65 + oIdx)}.</span>
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <button
                              type="button"
                              disabled={qIndex === 0}
                              onClick={() => setQIndex((i) => Math.max(0, i - 1))}
                              className="px-4 py-2 rounded-xl border border-sky-200 disabled:opacity-40 text-xs font-bold text-blue-700"
                            >
                              Previous
                            </button>

                            {qIndex < activeQuiz.questions.length - 1 ? (
                              <button
                                type="button"
                                onClick={() => setQIndex((i) => i + 1)}
                                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                              >
                                Save &amp; Next
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={submitQuiz}
                                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow"
                              >
                                Final Submit Quiz
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>

                {/* Right Question Navigator Palette */}
                {!quizResult && (
                  <aside className="lg:col-span-4 bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-4">
                    <h3 className="font-extrabold text-sm text-slate-900">Question Palette</h3>
                    <div className="grid grid-cols-5 gap-2">
                      {activeQuiz.questions.map((item, idx) => {
                        const answered = answers[item.id] !== undefined;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setQIndex(idx)}
                            className={`h-10 rounded-xl text-xs font-extrabold border transition-all ${
                              idx === qIndex
                                ? 'ring-2 ring-blue-600 bg-sky-100 text-blue-900 border-blue-400'
                                : answered
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-slate-700 border-sky-200'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={submitQuiz}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white text-xs font-bold shadow"
                    >
                      Submit Assessment ({Object.keys(answers).length}/{activeQuiz.questions.length} Answered)
                    </button>
                  </aside>
                )}
              </div>
            ) : quizzes.length === 0 ? (
              <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
                <HelpCircle className="w-10 h-10 text-sky-400 mx-auto" />
                <p className="font-bold text-slate-800">No Quizzes Published Yet</p>
                <p className="text-sm text-slate-500">Quizzes published by Admin appear automatically here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {quizzes.map((q) => {
                  const best = q.attempts?.length ? Math.max(...q.attempts.map((a) => a.percentage)) : null;
                  return (
                    <div key={q.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">{q.programName}</span>
                        <h3 className="text-lg font-extrabold text-slate-900 mt-2">{q.title}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {q.questionCount} Questions &bull; {q.durationMinutes} min &bull; Attempts: {q.attempts.length}/{q.maxAttempts}
                        </p>
                        {best !== null && <p className="text-xs font-bold text-blue-700 mt-1">Best Score: {best}%</p>}
                      </div>
                      <button
                        disabled={q.attempts.length >= q.maxAttempts}
                        onClick={() => startQuiz(q.id)}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 disabled:opacity-50 text-white font-bold text-sm"
                      >
                        {q.attempts.length >= q.maxAttempts ? 'Attempts Completed' : 'Start Timed Quiz'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CERTIFICATES */}
        {tab === 'certificates' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {myPrograms.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border border-sky-200 p-6 shadow-sm space-y-3">
                <Award className={`w-10 h-10 ${p.progressPct >= 80 ? 'text-blue-600' : 'text-sky-300'}`} />
                <h3 className="text-lg font-extrabold text-slate-900">{p.title}</h3>
                <p className="text-sm text-slate-600">
                  Progress: <strong>{p.progressPct || 0}%</strong> ({p.completedModuleIds?.length || 0}/{(p.modules || []).length} modules)
                </p>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                  p.progressPct >= 80 ? 'bg-blue-600 text-white' : 'bg-sky-50 text-blue-800 border border-sky-200'
                }`}>
                  {p.progressPct >= 80 ? 'Eligible for AICTE Certificate' : 'Reach 80% completion to unlock'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: PROFILE */}
        {tab === 'profile' && (
          <div className="bg-white rounded-3xl border border-sky-200 p-6 sm:p-8 shadow-sm max-w-3xl space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">Verified Student Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100"><strong className="block text-xs text-blue-800">Full Name</strong>{user.fullName}</div>
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100"><strong className="block text-xs text-blue-800">Roll Number</strong>{user.rollNo}</div>
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100"><strong className="block text-xs text-blue-800">Email</strong>{user.email}</div>
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100"><strong className="block text-xs text-blue-800">Phone</strong>{user.phone}</div>
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100 sm:col-span-2"><strong className="block text-xs text-blue-800">College</strong>{user.collegeName} ({user.degree} - {user.branch}, {user.yearOfStudy})</div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
