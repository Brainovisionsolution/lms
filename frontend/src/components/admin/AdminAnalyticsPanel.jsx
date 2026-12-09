import React, { useEffect, useState, useCallback } from 'react';
import { Download, Filter, RefreshCw, TrendingUp, Users, BookOpen, Video, PlayCircle, Award, Layers } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminAnalyticsPanel({ programs, internships, batches, mode = 'overview', onToast }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    fromDate: '',
    toDate: '',
    college: '',
    department: '',
    courseId: '',
    internshipId: '',
    batchId: '',
    status: ''
  });

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) qs.set(k, v);
      });
      const res = await apiRequest(`/api/admin/analytics?${qs.toString()}`);
      setAnalytics(res);
    } catch (err) {
      if (onToast) onToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, onToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleExportCsv = async () => {
    try {
      const token = localStorage.getItem('bov_lms_token');
      const res = await fetch('/api/admin/analytics/export', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'brainovision-lms-report.csv';
      a.click();
      URL.revokeObjectURL(url);
      if (onToast) onToast('Exported CSV analytics report.');
    } catch (err) {
      if (onToast) onToast(err.message);
    }
  };

  const s = analytics?.stats || {};
  const charts = analytics?.charts || { registrationGrowth: [], programEnrollments: [], registrationStatus: [] };
  const opts = analytics?.filterOptions || { colleges: [], departments: [] };

  const kpis = [
    { label: 'Total Registered Students', value: s.totalStudents ?? 0, icon: Users, color: 'text-blue-700 bg-sky-50 border-sky-200' },
    { label: 'Approved Students', value: s.approvedStudents ?? 0, icon: Users, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { label: 'Pending Registrations', value: s.pendingStudents ?? 0, icon: Users, color: 'text-amber-700 bg-amber-50 border-amber-200' },
    { label: 'Rejected Registrations', value: s.rejectedStudents ?? 0, icon: Users, color: 'text-rose-700 bg-rose-50 border-rose-200' },
    { label: 'Total Courses', value: s.totalCourses ?? 0, icon: BookOpen, color: 'text-blue-700 bg-sky-50 border-sky-200' },
    { label: 'Active Internships', value: s.activeInternships ?? 0, icon: Layers, color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
    { label: 'Active Batches', value: s.activeBatches ?? 0, icon: Layers, color: 'text-sky-700 bg-sky-50 border-sky-200' },
    { label: 'Upcoming Live Classes', value: s.upcomingLiveClasses ?? 0, icon: Video, color: 'text-blue-700 bg-blue-50 border-blue-200' },
    { label: 'Completed Live Classes', value: s.completedLiveClasses ?? 0, icon: Video, color: 'text-slate-700 bg-slate-50 border-slate-200' },
    { label: 'Available Recordings', value: s.availableRecordings ?? 0, icon: PlayCircle, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    { label: 'Course Enrollments', value: s.totalEnrollments ?? 0, icon: TrendingUp, color: 'text-blue-700 bg-sky-50 border-sky-200' },
    { label: 'Certificates Issued', value: s.certificatesIssued ?? 0, icon: Award, color: 'text-amber-700 bg-amber-50 border-amber-200' }
  ];

  const maxEnr = Math.max(1, ...(charts.programEnrollments || []).map((p) => Number(p.count || 0)));
  const maxReg = Math.max(1, ...(charts.registrationGrowth || []).map((g) => Number(g.count || 0)));
  const totalRegStatus = Math.max(1, (s.approvedStudents || 0) + (s.pendingStudents || 0) + (s.rejectedStudents || 0));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {mode === 'reports' ? 'Analytics & Custom Export Reports' : 'Platform Overview & Real-Time Analytics'}
          </h2>
          <p className="text-sm text-slate-600">Live MySQL counts across students, courses, internships, batches, live Zoom classes, and recordings.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={loadAnalytics} className="px-4 py-2 rounded-xl border border-sky-200 text-blue-800 hover:bg-sky-50 text-xs font-bold flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button onClick={handleExportCsv} className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-bold flex items-center gap-1.5 shadow">
            <Download className="w-3.5 h-3.5" /> Export CSV Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-sky-200 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase text-blue-900 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-sky-600" /> Analytics Filters
          </span>
          <button
            onClick={() => setFilters({ fromDate: '', toDate: '', college: '', department: '', courseId: '', internshipId: '', batchId: '', status: '' })}
            className="text-xs font-bold text-blue-700 hover:underline"
          >
            Reset Filters
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
          <input type="date" value={filters.fromDate} onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })} className="px-2.5 py-2 rounded-xl border border-sky-200" title="From Date" />
          <input type="date" value={filters.toDate} onChange={(e) => setFilters({ ...filters, toDate: e.target.value })} className="px-2.5 py-2 rounded-xl border border-sky-200" title="To Date" />
          <select value={filters.college} onChange={(e) => setFilters({ ...filters, college: e.target.value })} className="px-2.5 py-2 rounded-xl border border-sky-200 bg-white">
            <option value="">All Colleges</option>
            {opts.colleges.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={filters.department} onChange={(e) => setFilters({ ...filters, department: e.target.value })} className="px-2.5 py-2 rounded-xl border border-sky-200 bg-white">
            <option value="">All Departments</option>
            {opts.departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={filters.courseId} onChange={(e) => setFilters({ ...filters, courseId: e.target.value })} className="px-2.5 py-2 rounded-xl border border-sky-200 bg-white">
            <option value="">All Courses</option>
            {(programs || []).map((p) => <option key={p.id} value={p.id}>{p.shortName}</option>)}
          </select>
          <select value={filters.internshipId} onChange={(e) => setFilters({ ...filters, internshipId: e.target.value, batchId: '' })} className="px-2.5 py-2 rounded-xl border border-sky-200 bg-white">
            <option value="">All Internships</option>
            {(internships || []).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <select value={filters.batchId} onChange={(e) => setFilters({ ...filters, batchId: e.target.value })} className="px-2.5 py-2 rounded-xl border border-sky-200 bg-white">
            <option value="">All Batches</option>
            {(batches || []).filter((b) => !filters.internshipId || String(b.internship_id) === String(filters.internshipId)).map((b) => (
              <option key={b.id} value={b.id}>{b.name} ({b.batch_code})</option>
            ))}
          </select>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="px-2.5 py-2 rounded-xl border border-sky-200 bg-white">
            <option value="">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* 12 Real-Time KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <div key={idx} className={`rounded-2xl border p-4 shadow-sm flex items-center justify-between gap-3 ${k.color}`}>
              <div>
                <p className="text-2xl font-extrabold">{k.value}</p>
                <p className="text-xs font-bold opacity-85 mt-0.5">{k.label}</p>
              </div>
              <Icon className="w-6 h-6 opacity-75 flex-shrink-0" />
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Student Registration Growth */}
        <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900">Student Registration Growth</h3>
          {(charts.registrationGrowth || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No registrations recorded for selected filters yet.</p>
          ) : (
            <div className="flex items-end gap-2 h-40 pt-4 border-b border-slate-100">
              {charts.registrationGrowth.map((g, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-bold text-blue-800">{g.count}</span>
                  <div className="w-full max-w-[28px] rounded-t-lg bg-gradient-to-t from-blue-600 to-sky-400" style={{ height: `${Math.max(12, Math.round((g.count / maxReg) * 100))}%` }} />
                  <span className="text-[9px] text-slate-500 truncate w-full text-center">{g.dayLabel.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Program-Wise Enrollments */}
        <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">Program-Wise Enrollments</h3>
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {(charts.programEnrollments || []).map((p, i) => (
              <div key={i} className="space-y-1 text-xs">
                <div className="flex justify-between font-semibold text-slate-700">
                  <span className="truncate">{p.label}</span>
                  <span className="font-bold text-blue-800">{p.count}</span>
                </div>
                <div className="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-sky-500 to-blue-700" style={{ width: `${Math.round((Number(p.count || 0) / maxEnr) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Registration Status Breakdown */}
        <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900">Registration Status Breakdown</h3>
          <div className="space-y-3 pt-2">
            {[
              { label: 'Approved', count: s.approvedStudents || 0, bar: 'bg-emerald-500' },
              { label: 'Pending', count: s.pendingStudents || 0, bar: 'bg-amber-500' },
              { label: 'Rejected', count: s.rejectedStudents || 0, bar: 'bg-rose-500' }
            ].map((row) => {
              const pct = Math.round((row.count / totalRegStatus) * 100);
              return (
                <div key={row.label} className="space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span>{row.label}</span>
                    <span>{row.count} ({pct}%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${row.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
