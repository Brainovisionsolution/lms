import React, { useMemo, useState } from 'react';
import {
  Video, Plus, Calendar, Clock, Copy, ExternalLink,
  Mail, Trash2, Edit3, X, CheckCircle2, Users, Film
} from 'lucide-react';
import { apiRequest } from '../../api/client';

const STATUS_BADGE = {
  scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  live: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AdminLiveClassesPanel({
  liveClasses = [],
  internships = [],
  batches = [],
  onReload,
  onToast,
  preselectedBatchId = '',
}) {
  const [filterInternship, setFilterInternship] = useState('');
  const [filterBatch, setFilterBatch] = useState(preselectedBatchId || '');
  const [filterStatus, setFilterStatus] = useState('');
  const [showCreate, setShowCreate] = useState(Boolean(preselectedBatchId));
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [form, setForm] = useState({
    internshipId: '',
    batchId: preselectedBatchId || '',
    sessionTitle: '',
    sessionDate: new Date().toISOString().slice(0, 10),
    startTimeIst: '19:00',
    durationMinutes: 90,
    autoRecord: true,
    reminderMinutes: 15,
    sendEmail: true,
  });

  const batchOptions = useMemo(() => {
    if (!form.internshipId) return batches;
    return batches.filter((b) => String(b.internship_id) === String(form.internshipId));
  }, [batches, form.internshipId]);

  const selectedBatchObj = useMemo(
    () => batches.find((b) => String(b.id) === String(form.batchId)),
    [batches, form.batchId]
  );

  const filteredClasses = useMemo(() => {
    return liveClasses.filter((lc) => {
      if (filterInternship && String(lc.internship_id) !== String(filterInternship)) return false;
      if (filterBatch && String(lc.batch_id) !== String(filterBatch)) return false;
      if (filterStatus && lc.status !== filterStatus) return false;
      return true;
    });
  }, [liveClasses, filterInternship, filterBatch, filterStatus]);

  const handleBatchSelect = (batchId) => {
    const b = batches.find((item) => String(item.id) === String(batchId));
    setForm((prev) => ({
      ...prev,
      batchId,
      internshipId: b ? String(b.internship_id) : prev.internshipId,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.batchId || !form.sessionTitle.trim()) {
      onToast?.('Please select a batch and enter a session title.', 'error');
      return;
    }
    setBusyId('create');
    try {
      const res = await apiRequest('/api/admin/live-classes', {
        method: 'POST',
        body: JSON.stringify({
          internshipId: Number(form.internshipId || selectedBatchObj?.internship_id),
          batchId: Number(form.batchId),
          sessionTitle: form.sessionTitle.trim(),
          sessionDate: form.sessionDate,
          startTimeIst: form.startTimeIst,
          durationMinutes: Number(form.durationMinutes) || 90,
          autoRecord: Boolean(form.autoRecord),
          reminderMinutes: Number(form.reminderMinutes) || 15,
          sendEmail: Boolean(form.sendEmail),
        }),
      });
      onToast?.(res?.message || 'Live class scheduled and students notified.', 'success');
      setForm((prev) => ({ ...prev, sessionTitle: '' }));
      setShowCreate(false);
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to schedule live class', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setBusyId(`edit-${editing.id}`);
    try {
      await apiRequest(`/api/admin/live-classes/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          sessionTitle: editing.session_title,
          sessionDate: String(editing.session_date || '').slice(0, 10),
          startTimeIst: editing.start_time_ist,
          durationMinutes: Number(editing.duration_minutes) || 90,
          status: editing.status,
          notifyStudents: Boolean(editing.notifyStudents),
        }),
      });
      onToast?.('Live class updated.', 'success');
      setEditing(null);
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to update live class', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleNotify = async (lc) => {
    setBusyId(`notify-${lc.id}`);
    try {
      const res = await apiRequest(`/api/admin/live-classes/${lc.id}/notify`, { method: 'POST' });
      onToast?.(res?.message || 'Reminder emails queued for batch students.', 'success');
    } catch (err) {
      onToast?.(err.message || 'Failed to queue notification emails', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncRecording = async (lc) => {
    setBusyId(`sync-${lc.id}`);
    try {
      const res = await apiRequest('/api/admin/recordings/sync', {
        method: 'POST',
        body: JSON.stringify({ liveClassId: lc.id }),
      });
      onToast?.(res?.message || 'Recording synced.', 'success');
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to sync recording', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (lc) => {
    if (!window.confirm(`Cancel & remove "${lc.session_title}"?`)) return;
    setBusyId(`del-${lc.id}`);
    try {
      await apiRequest(`/api/admin/live-classes/${lc.id}`, { method: 'DELETE' });
      onToast?.('Live class cancelled.', 'success');
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to delete live class', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const copyLink = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast?.(`${label} copied to clipboard.`, 'success');
    } catch {
      onToast?.('Could not copy automatically. Please copy manually.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Video className="w-5 h-5 text-sky-600" />
            Live Classes & Zoom Scheduler
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Schedule batch-restricted Zoom sessions, launch as Host, copy participant links, and trigger email reminders.
          </p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          {showCreate ? 'Close Scheduler' : 'Schedule Live Class'}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white border border-sky-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">New Live Class Session</h3>
            {selectedBatchObj && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                <Users className="w-3.5 h-3.5" />
                Eligible Batch Students: {selectedBatchObj.student_count || 0}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Internship Program</label>
              <select
                value={form.internshipId}
                onChange={(e) => setForm((p) => ({ ...p, internshipId: e.target.value, batchId: '' }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">All Internships</option>
                {internships.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Batch *</label>
              <select
                required
                value={form.batchId}
                onChange={(e) => handleBatchSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">Select Batch...</option>
                {batchOptions.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.batch_code}) — {b.student_count || 0} students
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Session Title *</label>
              <input
                type="text"
                required
                placeholder="e.g., Agentic RAG & Tool Calling"
                value={form.sessionTitle}
                onChange={(e) => setForm((p) => ({ ...p, sessionTitle: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Session Date *</label>
              <input
                type="date"
                required
                value={form.sessionDate}
                onChange={(e) => setForm((p) => ({ ...p, sessionDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Start Time (IST) *</label>
              <input
                type="time"
                required
                value={form.startTimeIst}
                onChange={(e) => setForm((p) => ({ ...p, startTimeIst: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Duration (Minutes)</label>
              <input
                type="number"
                min="15"
                max="480"
                value={form.durationMinutes}
                onChange={(e) => setForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoRecord}
                onChange={(e) => setForm((p) => ({ ...p, autoRecord: e.target.checked }))}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              Enable Cloud Auto-Recording
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.sendEmail}
                onChange={(e) => setForm((p) => ({ ...p, sendEmail: e.target.checked }))}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              Queue Immediate Batch Email Notification
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'create'}
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {busyId === 'create' ? 'Scheduling Zoom...' : 'Create Zoom Class'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <select
          value={filterInternship}
          onChange={(e) => setFilterInternship(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">All Internships</option>
          {internships.map((i) => (
            <option key={i.id} value={i.id}>{i.name}</option>
          ))}
        </select>

        <select
          value={filterBatch}
          onChange={(e) => setFilterBatch(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">All Batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>{b.name} ({b.batch_code})</option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="live">Live</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <span className="ml-auto text-xs font-medium text-slate-500">
          Showing {filteredClasses.length} session{filteredClasses.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="space-y-3">
        {filteredClasses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">
            No live classes match the selected filters. Click <strong>Schedule Live Class</strong> above to create one.
          </div>
        ) : (
          filteredClasses.map((lc) => (
            <div key={lc.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-sky-200 transition">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${STATUS_BADGE[lc.status] || STATUS_BADGE.scheduled}`}>
                      {lc.status}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                      {lc.meeting_mode === 'zoom_api' ? 'Live Zoom API' : 'Example / Demo Mode'}
                    </span>
                    <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full">
                      {lc.internship_name} • {lc.batch_name}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{lc.session_title}</h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {String(lc.session_date || '').slice(0, 10)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {lc.start_time_ist} IST ({lc.duration_minutes} mins)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {lc.student_count || 0} batch students
                    </span>
                    {lc.zoom_meeting_id && (
                      <span className="font-mono text-slate-600">ID: {lc.zoom_meeting_id}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {lc.zoom_start_url && lc.status !== 'cancelled' && (
                    <a
                      href={lc.zoom_start_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Start as Host
                    </a>
                  )}
                  {lc.zoom_join_url && (
                    <button
                      onClick={() => copyLink(lc.zoom_join_url, 'Student Join Link')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Join Link
                    </button>
                  )}
                  <button
                    onClick={() => handleNotify(lc)}
                    disabled={busyId === `notify-${lc.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-sky-50 text-sky-700 text-xs font-semibold disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Send Email
                  </button>
                  <button
                    onClick={() => handleSyncRecording(lc)}
                    disabled={busyId === `sync-${lc.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50"
                  >
                    <Film className="w-3.5 h-3.5" />
                    Sync Rec
                  </button>
                  <button
                    onClick={() => setEditing({ ...lc, notifyStudents: true })}
                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
                    title="Edit / Reschedule"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(lc)}
                    disabled={busyId === `del-${lc.id}`}
                    className="p-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 disabled:opacity-50"
                    title="Cancel & Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleUpdate} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Reschedule / Update Session</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Session Title</label>
              <input
                type="text"
                required
                value={editing.session_title}
                onChange={(e) => setEditing((p) => ({ ...p, session_title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={String(editing.session_date || '').slice(0, 10)}
                  onChange={(e) => setEditing((p) => ({ ...p, session_date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Start Time (IST)</label>
                <input
                  type="time"
                  required
                  value={editing.start_time_ist}
                  onChange={(e) => setEditing((p) => ({ ...p, start_time_ist: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Duration (mins)</label>
                <input
                  type="number"
                  value={editing.duration_minutes}
                  onChange={(e) => setEditing((p) => ({ ...p, duration_minutes: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="live">Live</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.notifyStudents}
                onChange={(e) => setEditing((p) => ({ ...p, notifyStudents: e.target.checked }))}
                className="rounded border-slate-300 text-sky-600"
              />
              Email batch students about this update
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === `edit-${editing.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" />
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
