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
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard({ setCurrentPage, onShowToast }) {
  const { user } = useAuth();
  const [tab, setTab] = useState('programs'); // programs | quizzes | assignments | certificates | profile
  const [data, setData] = useState({ myPrograms: [], quizzes: [], assignments: [] });
  const [loading, setLoading] = useState(true);

  // Quiz runner state
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  // Assignment submit state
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
    await apiRequest('/api/student/progress', {
      method: 'POST',
      body: JSON.stringify({ programId, moduleId, completed: !currentlyDone })
    });
    if (onShowToast) onShowToast(currentlyDone ? 'Module unmarked' : 'Module marked completed!');
    await loadDashboard();
  };

  const startQuiz = async (quizId) => {
    const res = await apiRequest(`/api/student/quizzes/${quizId}`);
    setActiveQuiz(res.quiz);
    setAnswers({});
    setQuizResult(null);
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    try {
      const res = await apiRequest(`/api/student/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers })
      });
      setQuizResult(res.result);
      if (onShowToast) onShowToast(`Quiz graded: ${res.result.percentage}%`);
      await loadDashboard();
    } catch (err) {
      if (onShowToast) onShowToast(err.message);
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
      setActiveAssignment(null);
      if (onShowToast) onShowToast('Solution submitted for Admin review!');
      await loadDashboard();
    } catch (err) {
      if (onShowToast) onShowToast(err.message);
    }
  };

  const myPrograms = data.myPrograms || [];
  const quizzes = data.quizzes || [];
  const assignments = data.assignments || [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-white to-blue-50/40 py-8 px-4 sm:px-8 lg:px-12">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-sky-500 via-blue-600 to-blue-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10" />
          <div className="relative z-10 space-y-1">
            <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-xs font-bold uppercase tracking-widest">
              Verified Student &bull; {user.rollNo}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Welcome, {user.fullName}</h1>
            <p className="text-sm text-sky-100">{user.collegeName} &bull; {user.degree} ({user.branch})</p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-2">
            {[
              { id: 'programs', label: `My Programs (${myPrograms.length})`, icon: BookOpen },
              { id: 'quizzes', label: `Quizzes (${quizzes.length})`, icon: HelpCircle },
              { id: 'assignments', label: `Coding Tasks (${assignments.length})`, icon: Code2 },
              { id: 'certificates', label: 'Certificates', icon: Award },
              { id: 'profile', label: 'Profile', icon: User }
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                    tab === t.id ? 'bg-white text-blue-700 shadow' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {loading && <div className="text-xs font-bold text-blue-600">Loading your MySQL workspace...</div>}

        {/* PROGRAMS TAB */}
        {tab === 'programs' && (
          myPrograms.length === 0 ? (
            <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-3">
              <BookOpen className="w-10 h-10 text-sky-400 mx-auto" />
              <p className="font-extrabold text-slate-900">No Programs Assigned Yet</p>
              <p className="text-sm text-slate-600">Contact Brainovision Admin to grant program enrollments.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {myPrograms.map((p) => (
                <div key={p.id} className="bg-white rounded-3xl border border-sky-200 p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sky-100">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">
                        {p.category} &bull; {p.duration}
                      </span>
                      <h2 className="text-2xl font-extrabold text-slate-900 mt-1">{p.title}</h2>
                      <p className="text-sm text-slate-600">{p.tagline}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-500 uppercase">Completion</p>
                        <p className="text-2xl font-extrabold text-blue-700">{p.progressPct || 0}%</p>
                      </div>
                      {p.programUrl && (
                        <a
                          href={p.programUrl}
                          className="px-5 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-bold flex items-center gap-1.5 shadow"
                        >
                          <span>Launch Interactive Portal</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-sky-100 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all" style={{ width: `${p.progressPct || 0}%` }} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(p.modules || []).map((mod) => {
                      const done = (p.completedModuleIds || []).includes(mod.id);
                      return (
                        <div key={mod.id} className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${done ? 'bg-sky-50/80 border-blue-400' : 'bg-white border-sky-200'}`}>
                          <div className="space-y-1">
                            <p className="text-sm font-extrabold text-slate-900">{mod.moduleNumber}: {mod.title}</p>
                            <p className="text-xs text-slate-600">{mod.objective}</p>
                            {mod.url && (
                              <a href={mod.url} className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline pt-1">
                                Open Study Guide <ArrowRight className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <button
                            onClick={() => toggleModuleProgress(p.id, mod.id, done)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex-shrink-0 flex items-center gap-1 ${
                              done ? 'bg-blue-600 text-white' : 'bg-sky-50 text-blue-700 border border-sky-200'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{done ? 'Completed' : 'Mark Done'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* QUIZZES TAB */}
        {tab === 'quizzes' && (
          <div className="space-y-6">
            {activeQuiz ? (
              <div className="bg-white rounded-3xl border-2 border-blue-400 p-6 sm:p-8 shadow-lg space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-sky-100">
                  <div>
                    <h2 className="text-xl font-extrabold text-blue-950">{activeQuiz.title}</h2>
                    <p className="text-xs text-slate-600">Passing Score: {activeQuiz.passingScore}% &bull; {activeQuiz.questions.length} Questions</p>
                  </div>
                  <button onClick={() => setActiveQuiz(null)} className="text-sm font-bold text-slate-500">Close</button>
                </div>

                {quizResult ? (
                  <div className="space-y-4">
                    <div className={`p-5 rounded-2xl border ${quizResult.passed ? 'bg-sky-50 border-blue-400' : 'bg-rose-50 border-rose-200'}`}>
                      <p className="text-xl font-extrabold text-slate-900">
                        Score: {quizResult.scoreObtained} / {quizResult.totalMarks} ({quizResult.percentage}%) &mdash; {quizResult.passed ? 'PASSED' : 'NEEDS RETRY'}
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
                  <div className="space-y-5">
                    {activeQuiz.questions.map((q, idx) => (
                      <div key={q.id} className="p-4 rounded-2xl bg-sky-50/50 border border-sky-200 space-y-2.5">
                        <p className="font-bold text-slate-900">{idx + 1}. {q.questionText}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => (
                            <label key={oIdx} className={`p-3 rounded-xl border text-sm cursor-pointer flex items-center gap-2 ${
                              answers[q.id] === oIdx ? 'bg-blue-600 text-white border-blue-600' : 'bg-white border-sky-200 text-slate-800'
                            }`}>
                              <input
                                type="radio"
                                name={`q-${q.id}`}
                                checked={answers[q.id] === oIdx}
                                onChange={() => setAnswers({ ...answers, [q.id]: oIdx })}
                                className="sr-only"
                              />
                              <span>{String.fromCharCode(65 + oIdx)}. {opt}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}

                    <button onClick={submitQuiz} className="px-7 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow">
                      Submit Quiz Answers
                    </button>
                  </div>
                )}
              </div>
            ) : quizzes.length === 0 ? (
              <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
                <HelpCircle className="w-10 h-10 text-sky-400 mx-auto" />
                <p className="font-bold text-slate-800">No Quizzes Published Yet</p>
                <p className="text-sm text-slate-500">Quizzes published by your Admin for your enrolled programs will appear here automatically.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizzes.map((q) => {
                  const best = q.attempts?.length ? Math.max(...q.attempts.map((a) => a.percentage)) : null;
                  return (
                    <div key={q.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">{q.programName}</span>
                        <h3 className="text-lg font-extrabold text-slate-900 mt-2">{q.title}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {q.questionCount} Questions &bull; {q.durationMinutes} min &bull; Attempts used: {q.attempts.length}/{q.maxAttempts}
                        </p>
                        {best !== null && <p className="text-xs font-bold text-blue-700 mt-1">Best Score: {best}%</p>}
                      </div>
                      <button
                        disabled={q.attempts.length >= q.maxAttempts}
                        onClick={() => startQuiz(q.id)}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 disabled:opacity-50 text-white font-bold text-sm"
                      >
                        {q.attempts.length >= q.maxAttempts ? 'Attempts Completed' : 'Start Quiz'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ASSIGNMENTS & CODING CHALLENGES TAB */}
        {tab === 'assignments' && (
          <div className="space-y-6">
            {activeAssignment && (
              <form onSubmit={submitAssignment} className="bg-white rounded-3xl border-2 border-blue-400 p-6 shadow-lg space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-sky-100">
                  <h3 className="text-lg font-extrabold text-blue-950">Submit Solution: {activeAssignment.title}</h3>
                  <button type="button" onClick={() => setActiveAssignment(null)} className="text-sm font-bold text-slate-500">Cancel</button>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-line">{activeAssignment.description}</p>
                {activeAssignment.starterCode && (
                  <pre className="p-3 rounded-xl bg-slate-900 text-sky-100 text-xs font-mono overflow-x-auto">{activeAssignment.starterCode}</pre>
                )}
                <div>
                  <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Your Code Solution</label>
                  <textarea
                    rows={7}
                    value={subCode}
                    onChange={(e) => setSubCode(e.target.value)}
                    placeholder="Paste or write your working code here..."
                    className="w-full px-3 py-2.5 rounded-xl border border-sky-200 font-mono text-xs bg-slate-50"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="url"
                    value={subRepo}
                    onChange={(e) => setSubRepo(e.target.value)}
                    placeholder="GitHub Repository URL (optional)"
                    className="px-3 py-2 rounded-xl border border-sky-200 text-sm"
                  />
                  <input
                    type="text"
                    value={subNotes}
                    onChange={(e) => setSubNotes(e.target.value)}
                    placeholder="Implementation notes for Admin reviewer..."
                    className="px-3 py-2 rounded-xl border border-sky-200 text-sm"
                  />
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm flex items-center gap-2">
                  <Send className="w-4 h-4" /> Submit Assignment
                </button>
              </form>
            )}

            {assignments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
                <Code2 className="w-10 h-10 text-sky-400 mx-auto" />
                <p className="font-bold text-slate-800">No Coding Tasks Assigned Yet</p>
                <p className="text-sm text-slate-500">Assignments published by your Admin will appear here for submission and grading.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignments.map((a) => (
                  <div key={a.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">
                          {a.programName} &bull; {a.language}
                        </span>
                        <span className="text-xs font-bold text-blue-800">{a.maxMarks} Marks</span>
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900">{a.title}</h3>
                      <p className="text-sm text-slate-600 line-clamp-3">{a.description}</p>
                      {a.submission && (
                        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1">
                          <p className="font-bold text-blue-900">
                            Status: {a.submission.status.toUpperCase()} {a.submission.marks_awarded !== null ? `| Score: ${a.submission.marks_awarded}/${a.maxMarks}` : ''}
                          </p>
                          {a.submission.feedback && <p className="text-slate-600">Feedback: {a.submission.feedback}</p>}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setActiveAssignment(a);
                        setSubCode(a.submission?.submission_code || a.starterCode || '');
                        setSubRepo(a.submission?.repo_url || '');
                        setSubNotes(a.submission?.notes || '');
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm"
                    >
                      {a.submission ? 'Update Submission' : 'Solve & Submit'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CERTIFICATES TAB */}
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
                  {p.progressPct >= 80 ? 'Eligible for AICTE Certificate' : 'Reach 80% module completion to unlock'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* PROFILE TAB */}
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
      </div>
    </div>
  );
}
