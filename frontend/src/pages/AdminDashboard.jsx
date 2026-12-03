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
  RefreshCw
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AdminQuizzesPanel from '../components/admin/AdminQuizzesPanel';
import AdminAssignmentsPanel from '../components/admin/AdminAssignmentsPanel';
import AdminProgramsPanel from '../components/admin/AdminProgramsPanel';

export default function AdminDashboard({ setCurrentPage, onShowToast }) {
  const { user, programsList, reloadPrograms, logout } = useAuth();
  const [tab, setTab] = useState('requests'); // overview | requests | students | bulk-csv | programs | quizzes | assignments | settings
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
      const [ov, rq, st, qz, asg, sub, cfg] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest(`/api/admin/requests?status=${stFilter}&q=${encodeURIComponent(qVal)}`),
        apiRequest('/api/admin/students'),
        apiRequest('/api/admin/quizzes'),
        apiRequest('/api/admin/assignments'),
        apiRequest('/api/admin/submissions'),
        apiRequest('/api/admin/settings')
      ]);
      setOverview(ov);
      setRequests(rq.requests || []);
      setStudents(st.students || []);
      setQuizzes(qz.quizzes || []);
      setAssignments(asg.assignments || []);
      setSubmissions(sub.submissions || []);
      if (cfg?.smtp) setSmtp((prev) => ({ ...prev, ...cfg.smtp, pass: '' }));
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
  const navItems = [
    { id: 'overview', label: 'Analytics Overview', icon: ShieldCheck },
    { id: 'requests', label: `Access Requests (${stats.pendingRequests || 0})`, icon: Clock },
    { id: 'students', label: `Students (${stats.totalStudents || 0})`, icon: Users },
    { id: 'bulk-csv', label: 'CSV Bulk Import (500)', icon: FileSpreadsheet },
    { id: 'programs', label: `Programs & Modules (${programsList.length})`, icon: BookOpen },
    { id: 'quizzes', label: `Quizzes (${quizzes.length})`, icon: HelpCircle },
    { id: 'assignments', label: `Coding & Assignments (${assignments.length})`, icon: Code2 },
    { id: 'settings', label: 'OTP & Email Settings', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/70 via-white to-blue-50/30 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-sky-200 flex-shrink-0 flex flex-col">
        <div className="p-5 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-700 text-white space-y-2">
          <div className="flex items-center gap-2.5">
            <img src="/brainovision-logo.png" alt="Brainovision" className="h-9 w-auto bg-white rounded-lg p-1" />
            <div>
              <p className="text-xs uppercase tracking-widest text-sky-100 font-bold">Admin Control Center</p>
              <p className="text-sm font-extrabold truncate">{user.email}</p>
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-x-auto lg:overflow-x-visible flex lg:flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2.5 whitespace-nowrap transition-all text-left ${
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

        {/* 1. OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Pending Approval Requests', value: stats.pendingRequests || 0, sub: 'Waiting Room queue' },
                { label: 'Approved Students', value: stats.approvedStudents || 0, sub: 'Active LMS learners' },
                { label: 'Programs & Modules', value: `${stats.totalPrograms || 0} / ${stats.totalModules || 0}`, sub: 'Live curriculum' },
                { label: 'Quizzes & Assignments', value: `${stats.totalQuizzes || 0} / ${stats.totalAssignments || 0}`, sub: `${stats.pendingSubmissions || 0} pending review` }
              ].map((card, i) => (
                <div key={i} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm">
                  <p className="text-xs font-bold uppercase text-blue-700">{card.label}</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{card.value}</p>
                  <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
                <h3 className="font-extrabold text-slate-900">Recent Student Requests</h3>
                {(overview.recentRequests || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No student registrations yet.</p>
                ) : (
                  overview.recentRequests.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-sky-50/50 border border-sky-100 flex items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-bold text-slate-900">{r.full_name} ({r.roll_no})</p>
                        <p className="text-xs text-slate-600">{r.college_name}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        r.approval_status === 'approved' ? 'bg-blue-600 text-white' :
                        r.approval_status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-sky-200 text-blue-900'
                      }`}>
                        {r.approval_status}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
                <h3 className="font-extrabold text-slate-900">Recent CSV Bulk Import Batches</h3>
                {(overview.recentBatches || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No CSV imports uploaded yet.</p>
                ) : (
                  overview.recentBatches.map((b) => (
                    <div key={b.id} className="p-3 rounded-xl bg-sky-50/50 border border-sky-100 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{b.filename}</p>
                        <p className="text-slate-500">Imported by {b.imported_by}</p>
                      </div>
                      <span className="font-bold text-blue-700">
                        +{b.inserted_count} new / {b.updated_count} updated
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. ACCESS REQUESTS QUEUE */}
        {tab === 'requests' && (
          <div className="space-y-5">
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

        {tab === 'programs' && <AdminProgramsPanel programs={programsList} onReload={handleProgramsMutated} onToast={onShowToast} />}
        {tab === 'quizzes' && <AdminQuizzesPanel quizzes={quizzes} programs={programsList} onReload={loadAll} onToast={onShowToast} />}
        {tab === 'assignments' && <AdminAssignmentsPanel assignments={assignments} submissions={submissions} programs={programsList} onReload={loadAll} onToast={onShowToast} />}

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
