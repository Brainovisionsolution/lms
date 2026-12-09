import React, { useMemo, useState } from 'react';
import { Film, Plus, RefreshCw, Eye, EyeOff, Trash2, Play, Clock, X } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminRecordingsPanel({
  recordings = [],
  internships = [],
  batches = [],
  liveClasses = [],
  onReload,
  onToast,
}) {
  const [filterInternship, setFilterInternship] = useState('');
  const [filterBatch, setFilterBatch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [previewRec, setPreviewRec] = useState(null);
  const [syncLiveClassId, setSyncLiveClassId] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [form, setForm] = useState({
    internshipId: '',
    batchId: '',
    liveClassId: '',
    title: '',
    recordingUrl: '',
    durationLabel: '1 hr 30 min',
    isPublished: true,
  });

  const filtered = useMemo(() => {
    return recordings.filter((r) => {
      if (filterInternship && String(r.internship_id) !== String(filterInternship)) return false;
      if (filterBatch && String(r.batch_id) !== String(filterBatch)) return false;
      return true;
    });
  }, [recordings, filterInternship, filterBatch]);

  const handleBatchChange = (batchId) => {
    const b = batches.find((item) => String(item.id) === String(batchId));
    setForm((p) => ({
      ...p,
      batchId,
      internshipId: b ? String(b.internship_id) : p.internshipId,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.batchId || !form.title.trim() || !form.recordingUrl.trim()) {
      onToast?.('Batch, recording title, and recording URL are required.', 'error');
      return;
    }
    setBusyId('create');
    try {
      const b = batches.find((item) => String(item.id) === String(form.batchId));
      await apiRequest('/api/admin/recordings', {
        method: 'POST',
        body: JSON.stringify({
          internshipId: Number(form.internshipId || b?.internship_id),
          batchId: Number(form.batchId),
          liveClassId: form.liveClassId ? Number(form.liveClassId) : null,
          title: form.title.trim(),
          recordingUrl: form.recordingUrl.trim(),
          durationLabel: form.durationLabel.trim() || '1 hr 30 min',
          isPublished: Boolean(form.isPublished),
        }),
      });
      onToast?.('Class recording added successfully.', 'success');
      setForm({
        internshipId: '',
        batchId: '',
        liveClassId: '',
        title: '',
        recordingUrl: '',
        durationLabel: '1 hr 30 min',
        isPublished: true,
      });
      setShowAdd(false);
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to add recording', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSync = async () => {
    if (!syncLiveClassId) {
      onToast?.('Select a live class session to sync its cloud recording.', 'error');
      return;
    }
    setBusyId('sync');
    try {
      const res = await apiRequest('/api/admin/recordings/sync', {
        method: 'POST',
        body: JSON.stringify({ liveClassId: Number(syncLiveClassId) }),
      });
      onToast?.(res?.message || 'Zoom recording synced.', 'success');
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Zoom recording sync failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePublish = async (rec) => {
    setBusyId(`pub-${rec.id}`);
    try {
      await apiRequest(`/api/admin/recordings/${rec.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: rec.title,
          recordingUrl: rec.recording_url,
          durationLabel: rec.duration_label || '1 hr 30 min',
          isPublished: !rec.is_published,
        }),
      });
      onToast?.(rec.is_published ? 'Recording hidden from students.' : 'Recording published to batch students.', 'success');
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to toggle publish state', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rec) => {
    if (!window.confirm(`Delete recording "${rec.title}"?`)) return;
    setBusyId(`del-${rec.id}`);
    try {
      await apiRequest(`/api/admin/recordings/${rec.id}`, { method: 'DELETE' });
      onToast?.('Recording removed.', 'success');
      await onReload?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to delete recording', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Film className="w-5 h-5 text-sky-600" />
            Class Recordings Library
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Sync Zoom Cloud recordings automatically or add secure video links strictly visible to assigned batch students.
          </p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          {showAdd ? 'Close Form' : 'Add Recording'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="bg-white border border-sky-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900">Upload / Link Batch Recording</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Batch *</label>
              <select
                required
                value={form.batchId}
                onChange={(e) => handleBatchChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">Select Batch...</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} ({b.batch_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Linked Live Class (Optional)</label>
              <select
                value={form.liveClassId}
                onChange={(e) => setForm((p) => ({ ...p, liveClassId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">None / Standalone</option>
                {liveClasses.map((lc) => (
                  <option key={lc.id} value={lc.id}>{lc.session_title} ({String(lc.session_date || '').slice(0, 10)})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Recording Title *</label>
              <input
                type="text"
                required
                placeholder="Day 03 — LangGraph Workflows"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Video / MP4 / Zoom Share URL *</label>
              <input
                type="url"
                required
                placeholder="https://..."
                value={form.recordingUrl}
                onChange={(e) => setForm((p) => ({ ...p, recordingUrl: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Duration Label</label>
              <input
                type="text"
                placeholder="1 hr 30 min"
                value={form.durationLabel}
                onChange={(e) => setForm((p) => ({ ...p, durationLabel: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
                className="rounded border-slate-300 text-sky-600"
              />
              Publish Immediately to Batch Students
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'create'}
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
            >
              {busyId === 'create' ? 'Saving...' : 'Save Recording'}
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

        <div className="flex items-center gap-2 ml-auto">
          <select
            value={syncLiveClassId}
            onChange={(e) => setSyncLiveClassId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white max-w-xs"
          >
            <option value="">Pick Session to Sync Zoom Recording...</option>
            {liveClasses.map((lc) => (
              <option key={lc.id} value={lc.id}>{lc.session_title} — {lc.batch_name}</option>
            ))}
          </select>
          <button
            onClick={handleSync}
            disabled={busyId === 'sync'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Zoom
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
              <th className="py-3.5 px-4">Title</th>
              <th className="py-3.5 px-4">Internship / Batch</th>
              <th className="py-3.5 px-4">Source & Duration</th>
              <th className="py-3.5 px-4">Visibility</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  No recordings found yet.
                </td>
              </tr>
            ) : (
              filtered.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">{rec.title}</div>
                    <div className="text-xs text-slate-500 truncate max-w-md">{rec.recording_url}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-800">{rec.internship_name}</div>
                    <div className="text-xs text-sky-700">{rec.batch_name}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize mr-2">
                      {(rec.storage_provider || 'manual_url').replace('_', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="w-3 h-3" /> {rec.duration_label || '1 hr 30 min'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      rec.is_published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {rec.is_published ? 'Published' : 'Hidden'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => setPreviewRec(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold"
                      >
                        <Play className="w-3.5 h-3.5" /> Preview
                      </button>
                      <button
                        onClick={() => handleTogglePublish(rec)}
                        disabled={busyId === `pub-${rec.id}`}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                        title={rec.is_published ? 'Hide from students' : 'Publish to students'}
                      >
                        {rec.is_published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDelete(rec)}
                        disabled={busyId === `del-${rec.id}`}
                        className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {previewRec && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">{previewRec.title}</h3>
                <p className="text-xs text-slate-500">{previewRec.internship_name} • {previewRec.batch_name}</p>
              </div>
              <button onClick={() => setPreviewRec(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {/\.(mp4|webm|ogg)(\?|$)/i.test(previewRec.recording_url || '') ? (
              <video controls className="w-full rounded-xl bg-black max-h-[420px]" src={previewRec.recording_url} />
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center space-y-3">
                <p className="text-sm text-slate-600">External / Cloud Recording Link:</p>
                <a
                  href={previewRec.recording_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
                >
                  <Play className="w-4 h-4" /> Open Video Player
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
