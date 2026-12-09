import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  Users,
  Clock,
  BookOpen,
  FileSpreadsheet,
  HelpCircle,
  Code2,
  Settings,
  CheckCircle2,
  XCircle,
  Search,
  Upload,
  Download,
  Plus,
  Trash2,
  Edit3,
  Mail,
  LogOut,
  RefreshCw,
  Briefcase,
  Layers,
  Video,
  Film,
  Award,
  BarChart3,
  Plug
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AdminQuizzesPanel from '../components/admin/AdminQuizzesPanel';
import AdminAssignmentsPanel from '../components/admin/AdminAssignmentsPanel';
import AdminProgramsPanel from '../components/admin/AdminProgramsPanel';
import AdminAnalyticsPanel from '../components/admin/AdminAnalyticsPanel';
import AdminInternshipsPanel from '../components/admin/AdminInternshipsPanel';
import AdminBatchesPanel from '../components/admin/AdminBatchesPanel';
import AdminLiveClassesPanel from '../components/admin/AdminLiveClassesPanel';
import AdminRecordingsPanel from '../components/admin/AdminRecordingsPanel';
import AdminSystemLogsPanel from '../components/admin/AdminSystemLogsPanel';

export default function AdminDashboard({ setCurrentPage, onShowToast }) {
  const { user, programsList, reloadPrograms, logout } = useAuth();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState({ stats: {}, recentRequests: [], recentBatches: [] });
  const [requests, setRequests] = useState([]);
  const [reqFilter, setReqFilter] = useState('pending');
  const [searchQ, setSearchQ] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const [students, setStudents] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [allPrograms, setAllPrograms] = useState([]);
  const [internships, setInternships] = useState([]);
  const [batches, setBatches] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [courseRequests, setCourseRequests] = useState([]);
  const [preselectedInternshipId, setPreselectedInternshipId] = useState('');
  const [preselectedBatchId, setPreselectedBatchId] = useState('');

  // Access edit drawer
  const [editStudent, setEditStudent] = useState(null);
  const [accessPrograms, setAccessPrograms] = useState([]);

  // Manual student creation
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({
    fullName: '',
    email: '',
    rollNo: '',
    collegeName: '',
    phone: '',
    degree: 'B.Tech',
    branch: 'CSE',
    yearOfStudy: '3rd Year',
    password: '',
    programs: ['agentic-ai']
  });

  // Bulk CSV upload (up to 500 students)
  const [csvFile, setCsvFile] = useState(null);
  const [csvText, setCsvText] = useState('');
  const [csvDefaultPrograms, setCsvDefaultPrograms] = useState(['agentic-ai']);
  const [csvDefaultPassword, setCsvDefaultPassword] = useState('Brainovision@123');
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvReport, setCsvReport] = useState(null);

  // SMTP Settings
  const [smtp, setSmtp] = useState({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    user: '',
    pass: '',
    from: 'Brainovision LMS <it@brainovision.in>'
  });

  const toastRef = useRef(onShowToast);
  toastRef.current = onShowToast;
  const filterRef = useRef({ reqFilter, searchQ });
  filterRef.current = { reqFilter, searchQ };

  const loadRequestsOnly = useCallback(async (statusVal, queryVal) => {
    try {
      const rq = await apiRequest(
        `/api/admin/requests?status=${statusVal}&q=${encodeURIComponent(queryVal)}`
      );
      setRequests(rq.requests || []);
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const { reqFilter: stFilter, searchQ: qVal } = filterRef.current;
      const results = await Promise.allSettled([
        apiRequest('/api/admin/overview'),
        apiRequest(`/api/admin/requests?status=${stFilter}&q=${encodeURIComponent(qVal)}`),
        apiRequest('/api/admin/students'),
        apiRequest('/api/admin/quizzes'),
        apiRequest('/api/admin/assignments'),
        apiRequest('/api/admin/submissions'),
        apiRequest('/api/admin/settings'),
        apiRequest('/api/programs?includeAll=1'),
        apiRequest('/api/admin/internships'),
        apiRequest('/api/admin/batches'),
        apiRequest('/api/admin/live-classes'),
        apiRequest('/api/admin/recordings'),
        apiRequest('/api/admin/course-requests')
      ]);

      const pick = (idx, fallback = null) => (results[idx]?.status === 'fulfilled' ? results[idx].value : fallback);
      const ov = pick(0);
      const rq = pick(1);
      const st = pick(2);
      const qz = pick(3);
      const asg = pick(4);
      const sub = pick(5);
      const cfg = pick(6);
      const prgAll = pick(7);
      const intRes = pick(8);
      const batRes = pick(9);
      const lcRes = pick(10);
      const recRes = pick(11);
      const crRes = pick(12);

      if (ov) setOverview(ov);
      if (rq) setRequests(rq.requests || []);
      if (st) setStudents(st.students || []);
      if (qz) setQuizzes(qz.quizzes || []);
      if (asg) setAssignments(asg.assignments || []);
      if (sub) setSubmissions(sub.submissions || []);
      if (prgAll) setAllPrograms(prgAll.programs || []);
      if (intRes) setInternships(intRes.internships || []);
      if (batRes) setBatches(batRes.batches || []);
      if (lcRes) setLiveClasses(lcRes.liveClasses || []);
      if (recRes) setRecordings(recRes.recordings || []);
      if (crRes) setCourseRequests(crRes.courseRequests || []);
      if (cfg?.smtp) setSmtp((prev) => ({ ...prev, ...cfg.smtp, pass: '' }));

      const firstErr = results.find((r) => r.status === 'rejected');
      if (firstErr && toastRef.current) {
        toastRef.current(firstErr.reason?.message || 'Some admin modules failed to load.');
      }
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user?.id, user?.role, loadAll]);

  useEffect(() => {
    if (user?.role !== 'admin') return undefined;
    const t = setTimeout(() => {
      loadRequestsOnly(reqFilter, searchQ);
    }, 150);
    return () => clearTimeout(t);
  }, [reqFilter, searchQ, user?.role, loadRequestsOnly]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto py-20 px-4 text-center space-y-4">
        <ShieldCheck className="w-12 h-12 text-blue-600 mx-auto" />
        <h2 className="text-2xl font-extrabold text-slate-900">Admin Authentication Required</h2>
        <p className="text-sm text-slate-600">Sign in using <code>it@brainovision.in</code> with Email OTP verification.</p>
        <button
          onClick={() => setCurrentPage('login')}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm"
        >
          Go to Admin OTP Login
        </button>
      </div>
    );
  }

  const handleProgramsMutated = useCallback(async () => {
    await reloadPrograms();
    await loadAll();
  }, [reloadPrograms, loadAll]);

  const programNameMap = Object.fromEntries(programsList.map((p) => [p.id, p.shortName]));

  const handleApprove = async (reqItem) => {
    try {
      await apiRequest(`/api/admin/requests/${reqItem.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ programs: reqItem.requestedPrograms })
      });
      if (toastRef.current) toastRef.current(`Approved LMS access for ${reqItem.fullName}`);
      await loadAll();
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    }
  };

  const handleReject = async (reqItem) => {
    const reason = window.prompt(`Reason for declining ${reqItem.fullName}:`, 'Verification details incomplete.');
    if (reason === null) return;
    try {
      await apiRequest(`/api/admin/requests/${reqItem.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      if (toastRef.current) toastRef.current(`Rejected request from ${reqItem.fullName}`);
      await loadAll();
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    try {
      await apiRequest('/api/admin/requests/bulk-action', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action })
      });
      setSelectedIds([]);
      if (toastRef.current) toastRef.current(`Bulk ${action} completed.`);
      await loadAll();
    } catch (err) {
      if (toastRef.current) toastRef.current(err.message);
    }
  };

  const handleAddSingleStudent = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/students', {
        method: 'POST',
        body: JSON.stringify(newStudent)
      });
      setShowAddStudent(false);
      setNewStudent({
        fullName: '', email: '', rollNo: '', collegeName: '', phone: '',
        degree: 'B.Tech', branch: 'CSE', yearOfStudy: '3rd Year', password: '', programs: ['agentic-ai']
      });
      if (onShowToast) onShowToast('Student created with approved access.');
      await loadAll();
    } catch (err) {
      if (onShowToast) onShowToast(err.message);
    }
  };

  const handleSaveStudentAccess = async () => {
    if (!editStudent) return;
    await apiRequest(`/api/admin/students/${editStudent.id}/access`, {
      method: 'PUT',
      body: JSON.stringify({ programs: accessPrograms })
    });
    setEditStudent(null);
    if (onShowToast) onShowToast('Updated student program access.');
    await loadAll();
  };

  const handleBulkCsvSubmit = async (e) => {
    e.preventDefault();
    setCsvImporting(true);
    setCsvReport(null);
    try {
      let res;
      if (csvFile) {
        const fd = new FormData();
        fd.append('file', csvFile);
        fd.append('defaultPrograms', JSON.stringify(csvDefaultPrograms));
        fd.append('defaultPassword', csvDefaultPassword);
        res = await apiRequest('/api/admin/students/bulk-csv', { method: 'POST', body: fd });
      } else {
        res = await apiRequest('/api/admin/students/bulk-csv', {
          method: 'POST',
          body: JSON.stringify({
            csvText,
            defaultPrograms: csvDefaultPrograms,
            defaultPassword: csvDefaultPassword
          })
        });
      }
      setCsvReport(res.summary);
      if (onShowToast) onShowToast(res.message);
      await loadAll();
    } catch (err) {
      if (onShowToast) onShowToast(err.message);
    } finally {
      setCsvImporting(false);
    }
  };

  const handleDownloadTemplate = async () => {
    const token = localStorage.getItem('brainovision_lms_token');
    const resp = await fetch('/api/admin/students/csv-template', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'brainovision_bulk_students_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    await apiRequest('/api/admin/settings', { method: 'PUT', body: JSON.stringify(smtp) });
    if (onShowToast) onShowToast('SMTP settings saved in MySQL.');
  };

  const stats = overview.stats || {};
  const sidebarSections = [
    {
      heading: 'GENERAL',
      items: [
        { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
        { id: 'students', label: `Students (${stats.totalStudents || 0})`, icon: Users },
        { id: 'requests', label: `Registration Requests (${stats.pendingRequests || 0})`, icon: Clock },
        { id: 'bulk-csv', label: 'Bulk Student Import', icon: FileSpreadsheet }
      ]
    },
    {
      heading: 'LEARNING MANAGEMENT',
      items: [
        { id: 'programs', label: `Courses (${allPrograms.length || programsList.length})`, icon: BookOpen },
        { id: 'internships', label: `Internships (${internships.length})`, icon: Briefcase },
        { id: 'batches', label: `Batches (${batches.length})`, icon: Layers },
        { id: 'live-classes', label: `Live Classes (${liveClasses.length})`, icon: Video },
        { id: 'recordings', label: `Class Recordings (${recordings.length})`, icon: Film }
      ]
    },
    {
      heading: 'ASSESSMENTS',
      items: [
        { id: 'quizzes', label: `Quizzes (${quizzes.length})`, icon: HelpCircle },
        { id: 'assignments', label: `Assignments (${assignments.length})`, icon: Code2 },
        { id: 'certificates', label: 'Certificates', icon: Award }
      ]
    },
    {
      heading: 'SYSTEM',
      items: [
        { id: 'email-logs', label: 'Email Logs', icon: Mail },
        { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
        { id: 'integrations', label: 'Integrations', icon: Plug },
        { id: 'settings', label: 'Settings', icon: Settings }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-white to-blue-50/30 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-sky-200 flex-shrink-0 flex flex-col">
        <div className="p-5 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-700 text-white space-y-2">
          <div className="flex items-center gap-2.5">
            <img src="/brainovision-logo.png" alt="Brainovision" className="h-9 w-auto bg-white rounded-lg p-1" />
            <div>
              <p className="text-[11px] uppercase tracking-widest text-sky-100 font-bold">BRAINOVISION LMS</p>
              <p className="text-xs font-semibold text-white/90">Administration Console</p>
              <p className="text-[11px] text-sky-100 truncate">{user.email}</p>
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

        <div className="p-4 border-t border-sky-100 hidden lg:block">
          <button
            onClick={() => { logout(); setCurrentPage('home'); }}
            className="w-full py-2.5 rounded-xl border border-sky-200 text-slate-700 hover:bg-sky-50 text-xs font-bold flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Sign Out Admin
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 space-y-6 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-2xl border border-sky-200 shadow-sm text-xs">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${loading ? 'bg-sky-500 animate-pulse' : 'bg-blue-600'}`} />
            <span className="font-bold text-blue-950">
              {loading ? 'Refreshing MySQL data...' : 'MySQL Connected & Synced'}
            </span>
          </div>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="px-3 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-blue-700 font-bold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* 1. OVERVIEW & ANALYTICS / REPORTS */}
        {(tab === 'overview' || tab === 'reports') && (
          <AdminAnalyticsPanel
            programs={allPrograms.length ? allPrograms : programsList}
            internships={internships}
            batches={batches}
            mode={tab === 'reports' ? 'reports' : 'overview'}
            onToast={onShowToast}
          />
        )}

        {/* 2. ACCESS REQUESTS QUEUE */}
        {tab === 'requests' && (
          <div className="space-y-5">
            {courseRequests.length > 0 && (
              <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200 shadow-sm space-y-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Locked Course Access Requests ({courseRequests.length})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Approved students requesting Admin unlock for additional locked courses in their dashboard.
                  </p>
                </div>
                <div className="space-y-2">
                  {courseRequests.map((cr) => (
                    <div key={`${cr.user_id}-${cr.program_id}`} className="bg-white rounded-xl border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{cr.full_name}</span>
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-blue-800 text-xs font-mono font-bold">{cr.roll_no}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                            Course: {cr.course_short_name || cr.course_title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{cr.email} &bull; {cr.college_name}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={async () => {
                            await apiRequest('/api/admin/course-requests/grant', {
                              method: 'POST',
                              body: JSON.stringify({ userId: cr.user_id, programId: cr.program_id })
                            });
                            if (toastRef.current) toastRef.current(`Unlocked ${cr.course_short_name} for ${cr.full_name}`);
                            await loadAll();
                          }}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Grant Course Access
                        </button>
                        <button
                          onClick={async () => {
                            await apiRequest('/api/admin/course-requests/decline', {
                              method: 'POST',
                              body: JSON.stringify({ userId: cr.user_id, programId: cr.program_id })
                            });
                            if (toastRef.current) toastRef.current('Course request declined.');
                            await loadAll();
                          }}
                          className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white p-5 rounded-2xl border border-sky-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Student LMS Access Requests</h2>
                <p className="text-sm text-slate-600">Approve or decline waiting-room registrations and grant program access.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {['pending', 'approved', 'rejected', 'all'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setReqFilter(st)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize ${
                      reqFilter === st ? 'bg-blue-600 text-white' : 'bg-sky-50 text-blue-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search name, email, roll no, college..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-sky-200 bg-white text-sm"
                />
              </div>

              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2">
                  <button onClick={() => handleBulkAction('approve')} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
                    Approve Selected ({selectedIds.length})
                  </button>
                  <button onClick={() => handleBulkAction('reject')} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold">
                    Reject Selected
                  </button>
                </div>
              )}
            </div>

            {requests.length === 0 ? (
              <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center text-sm text-slate-500">
                No {reqFilter === 'all' ? '' : reqFilter} requests found.
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((r) => (
                  <div key={r.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(r.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id)
                          )
                        }
                        className="mt-1.5 rounded border-sky-300"
                      />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-slate-900">{r.fullName}</h3>
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-blue-800 text-xs font-mono font-bold">{r.rollNo}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            r.approvalStatus === 'approved' ? 'bg-blue-600 text-white' :
                            r.approvalStatus === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-sky-200 text-blue-950'
                          }`}>
                            {r.approvalStatus.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {r.email} &bull; {r.phone} &bull; <strong>{r.collegeName}</strong> ({r.degree} {r.branch}, {r.yearOfStudy})
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(r.requestedPrograms || []).map((pid) => (
                            <span key={pid} className="px-2.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-blue-700 text-xs font-semibold">
                              Requested: {programNameMap[pid] || pid}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end lg:self-center">
                      <button
                        onClick={() => handleApprove(r)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Accept Access
                      </button>
                      <button
                        onClick={() => handleReject(r)}
                        className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. STUDENTS DIRECTORY */}
        {tab === 'students' && (
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-2xl border border-sky-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Students Management</h2>
                <p className="text-sm text-slate-600">Manage student accounts, program access permissions, or manually add learners.</p>
              </div>
              <button
                onClick={() => setShowAddStudent(!showAddStudent)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-bold flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Add Student Manually
              </button>
            </div>

            {showAddStudent && (
              <form onSubmit={handleAddSingleStudent} className="bg-white p-6 rounded-2xl border-2 border-blue-400 shadow-lg grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input required placeholder="Full Name *" value={newStudent.fullName} onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })} className="px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                <input required type="email" placeholder="Email *" value={newStudent.email} onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })} className="px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                <input required placeholder="Roll Number *" value={newStudent.rollNo} onChange={(e) => setNewStudent({ ...newStudent, rollNo: e.target.value })} className="px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                <input required placeholder="College Name *" value={newStudent.collegeName} onChange={(e) => setNewStudent({ ...newStudent, collegeName: e.target.value })} className="px-3 py-2 rounded-xl border border-sky-200 text-sm sm:col-span-2" />
                <input placeholder="Password (defaults to Roll No)" value={newStudent.password} onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })} className="px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                <div className="sm:col-span-3 flex flex-wrap gap-2">
                  {programsList.map((p) => {
                    const checked = newStudent.programs.includes(p.id);
                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() =>
                          setNewStudent((prev) => ({
                            ...prev,
                            programs: checked ? prev.programs.filter((x) => x !== p.id) : [...prev.programs, p.id]
                          }))
                        }
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${checked ? 'bg-blue-600 text-white border-blue-600' : 'bg-sky-50 text-blue-700 border-sky-200'}`}
                      >
                        {p.shortName}
                      </button>
                    );
                  })}
                </div>
                <div className="sm:col-span-3 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddStudent(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold">Save & Grant Access</button>
                </div>
              </form>
            )}

            {editStudent && (
              <div className="bg-white p-6 rounded-2xl border-2 border-blue-500 shadow-lg space-y-4">
                <h3 className="font-extrabold text-blue-950">Grant / Revoke Programs for {editStudent.fullName} ({editStudent.rollNo})</h3>
                <div className="flex flex-wrap gap-2">
                  {programsList.map((p) => {
                    const active = accessPrograms.includes(p.id);
                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() =>
                          setAccessPrograms((prev) => active ? prev.filter((x) => x !== p.id) : [...prev, p.id])
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-sky-50 text-blue-800 border-sky-200'}`}
                      >
                        {p.shortName}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setEditStudent(null)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                  <button onClick={handleSaveStudentAccess} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold">Update Program Access</button>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-sky-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-sky-50 border-b border-sky-200 text-xs uppercase text-blue-900">
                  <tr>
                    <th className="p-4">Student</th>
                    <th className="p-4">Roll No & College</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Programs</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100">
                  {students.map((s) => (
                    <tr key={s.id} className="hover:bg-sky-50/40">
                      <td className="p-4">
                        <p className="font-bold text-slate-900">{s.fullName}</p>
                        <p className="text-xs text-slate-500">{s.email}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-mono text-xs font-bold text-blue-700">{s.rollNo}</p>
                        <p className="text-xs text-slate-600">{s.collegeName}</p>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          s.approvalStatus === 'approved' ? 'bg-blue-600 text-white' :
                          s.approvalStatus === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-sky-200 text-blue-900'
                        }`}>
                          {s.approvalStatus}
                        </span>
                      </td>
                      <td className="p-4 text-xs">
                        {(s.enrolledPrograms || []).length > 0 ? s.enrolledPrograms.join(', ') : 'None yet'}
                      </td>
                      <td className="p-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => { setEditStudent(s); setAccessPrograms(s.enrolledPrograms || []); }}
                          className="px-3 py-1 rounded-lg bg-sky-50 text-blue-700 text-xs font-bold"
                        >
                          <Edit3 className="w-3.5 h-3.5 inline mr-1" /> Access
                        </button>
                        <button
                          onClick={async () => {
                            if (!window.confirm(`Delete student ${s.fullName}?`)) return;
                            await apiRequest(`/api/admin/students/${s.id}`, { method: 'DELETE' });
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. CSV BULK IMPORT (UP TO 500 STUDENTS AT ONCE) */}
        {tab === 'bulk-csv' && (
          <div className="bg-white rounded-2xl border border-sky-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-sky-100">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Bulk Import Up to 500 Students via CSV</h2>
                <p className="text-sm text-slate-600">
                  Upload a CSV file containing up to 500 student rows with Name, Email, Roll No, College, Phone, Branch, Year, Programs & Password to grant instant LMS access.
                </p>
              </div>
              <button
                onClick={handleDownloadTemplate}
                className="px-4 py-2.5 rounded-xl bg-sky-50 border border-sky-300 text-blue-800 text-xs font-bold flex items-center gap-2 hover:bg-sky-100"
              >
                <Download className="w-4 h-4" /> Download Sample CSV Template
              </button>
            </div>

            <form onSubmit={handleBulkCsvSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-blue-900 uppercase mb-1.5">Default Fallback Password (if CSV row lacks password)</label>
                  <input
                    type="text"
                    value={csvDefaultPassword}
                    onChange={(e) => setCsvDefaultPassword(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-blue-900 uppercase mb-1.5">Default Program(s) (if CSV row lacks programs column)</label>
                  <div className="flex flex-wrap gap-1.5">
                    {programsList.map((p) => {
                      const active = csvDefaultPrograms.includes(p.id);
                      return (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() =>
                            setCsvDefaultPrograms((prev) => active ? prev.filter((x) => x !== p.id) : [...prev, p.id])
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-sky-50 text-blue-700 border-sky-200'}`}
                        >
                          {p.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 text-center space-y-3">
                <Upload className="w-8 h-8 text-blue-600 mx-auto" />
                <p className="text-sm font-bold text-slate-900">Choose CSV File (.csv, max 500 students per batch)</p>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                  className="text-sm text-slate-700"
                />
                {csvFile && <p className="text-xs font-bold text-blue-700">Selected: {csvFile.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase mb-1.5">Or Paste CSV Rows Directly</label>
                <textarea
                  rows={5}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="name,email,roll_no,college,phone,degree,branch,year,city,programs,password"
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 font-mono text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={csvImporting || (!csvFile && !csvText.trim())}
                className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow-lg"
              >
                {csvImporting ? 'Importing Students into MySQL...' : 'Upload & Grant Access (Up to 500 Students)'}
              </button>
            </form>

            {csvReport && (
              <div className="p-5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-sm">
                <p className="font-extrabold text-blue-900">
                  Batch Complete: {csvReport.totalRows} rows &bull; {csvReport.insertedCount} inserted &bull; {csvReport.updatedCount} updated &bull; {csvReport.failedCount} failed
                </p>
                {csvReport.errors?.length > 0 && (
                  <ul className="text-xs text-rose-700 list-disc pl-5">
                    {csvReport.errors.slice(0, 10).map((er, idx) => (
                      <li key={idx}>Row {er.row} ({er.email}): {er.reason}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'programs' && (
          <AdminProgramsPanel
            programs={allPrograms.length ? allPrograms : programsList}
            onReload={handleProgramsMutated}
            onToast={onShowToast}
          />
        )}
        {tab === 'internships' && (
          <AdminInternshipsPanel
            internships={internships}
            programs={allPrograms.length ? allPrograms : programsList}
            onReload={loadAll}
            onOpenBatches={(intId) => {
              setPreselectedInternshipId(String(intId || ''));
              setTab('batches');
            }}
            onToast={onShowToast}
          />
        )}
        {tab === 'batches' && (
          <AdminBatchesPanel
            internships={internships}
            batches={batches}
            programs={allPrograms.length ? allPrograms : programsList}
            students={students}
            preselectedInternshipId={preselectedInternshipId}
            onReload={loadAll}
            onOpenScheduleClass={(batchId) => {
              setPreselectedBatchId(String(batchId || ''));
              setTab('live-classes');
            }}
            onToast={onShowToast}
          />
        )}
        {tab === 'live-classes' && (
          <AdminLiveClassesPanel
            liveClasses={liveClasses}
            internships={internships}
            batches={batches}
            preselectedBatchId={preselectedBatchId}
            onReload={loadAll}
            onToast={onShowToast}
          />
        )}
        {tab === 'recordings' && (
          <AdminRecordingsPanel
            recordings={recordings}
            internships={internships}
            batches={batches}
            liveClasses={liveClasses}
            onReload={loadAll}
            onToast={onShowToast}
          />
        )}
        {tab === 'quizzes' && <AdminQuizzesPanel quizzes={quizzes} programs={programsList} onReload={loadAll} onToast={onShowToast} />}
        {tab === 'assignments' && <AdminAssignmentsPanel assignments={assignments} submissions={submissions} programs={programsList} onReload={loadAll} onToast={onShowToast} />}
        {tab === 'certificates' && (
          <div className="bg-white rounded-2xl border border-sky-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-blue-600" />
                  Issued Certificates Overview
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Students with approved LMS enrollment completion who qualify for verified Brainovision certificates.
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-extrabold text-blue-800">
                Approved Learners: {students.filter((s) => s.approvalStatus === 'approved').length}
              </span>
            </div>
            <div className="overflow-x-auto border border-sky-100 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-sky-50 text-xs font-bold uppercase text-blue-900">
                  <tr>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">College / Roll No</th>
                    <th className="py-3 px-4">Enrolled Courses</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100">
                  {students.filter((s) => s.approvalStatus === 'approved').slice(0, 50).map((s) => (
                    <tr key={s.id} className="hover:bg-sky-50/40">
                      <td className="py-3 px-4 font-bold text-slate-900">{s.fullName}<div className="text-xs font-normal text-slate-500">{s.email}</div></td>
                      <td className="py-3 px-4 text-slate-600">{s.collegeName || '—'} <div className="text-xs text-slate-400">{s.rollNo}</div></td>
                      <td className="py-3 px-4 text-xs text-blue-700 font-semibold">{(s.programs || []).map((pid) => programNameMap[pid] || pid).join(', ') || 'None'}</td>
                      <td className="py-3 px-4"><span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">Eligible / Active</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {(tab === 'email-logs' || tab === 'integrations') && (
          <AdminSystemLogsPanel mode={tab} onToast={onShowToast} />
        )}

        {/* 8. SMTP & OTP EMAIL SETTINGS */}
        {tab === 'settings' && (
          <div className="bg-white rounded-2xl border border-sky-200 p-6 sm:p-8 shadow-sm max-w-3xl space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Admin OTP Email Settings (it@brainovision.in)</h2>
              <p className="text-sm text-slate-600 mt-1">
                Configure your live SMTP host and App Password so Admin Login OTPs are emailed directly to <code>it@brainovision.in</code>.
              </p>
            </div>

            <form onSubmit={handleSaveSmtp} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-blue-900 uppercase mb-1">SMTP Host</label>
                  <input value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-blue-900 uppercase mb-1">SMTP Port</label>
                  <input type="number" value={smtp.port} onChange={(e) => setSmtp({ ...smtp, port: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-blue-900 uppercase mb-1">SMTP Username (e.g. it@brainovision.in)</label>
                  <input value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-blue-900 uppercase mb-1">SMTP App Password</label>
                  <input type="password" value={smtp.pass} onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })} placeholder={smtp.hasPassword ? '•••••••• (leave blank to keep)' : 'Enter Gmail/Workspace App Password'} className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm" />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button type="submit" className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow">
                  Save SMTP Config
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await apiRequest('/api/admin/settings/test-smtp', { method: 'POST' });
                    if (onShowToast) onShowToast(`${r.deliveryMode}: ${r.deliveryInfo}`);
                  }}
                  className="px-5 py-2.5 rounded-xl border border-sky-300 text-blue-700 font-bold text-sm flex items-center gap-1.5"
                >
                  <Mail className="w-4 h-4" /> Test OTP Dispatch
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
