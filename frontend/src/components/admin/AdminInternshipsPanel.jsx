import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Save, Layers, Calendar, Users } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminInternshipsPanel({ internships, programs, onReload, onOpenBatches, onToast }) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    domain: 'Agentic AI',
    startDate: '',
    endDate: '',
    durationLabel: '45 Days',
    trainingMode: 'Online',
    courseId: '',
    description: '',
    status: 'active'
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      domain: 'Agentic AI',
      startDate: '',
      endDate: '',
      durationLabel: '45 Days',
      trainingMode: 'Online',
      courseId: programs?.[0]?.id || '',
      description: '',
      status: 'active'
    });
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      domain: item.domain,
      startDate: item.start_date ? String(item.start_date).slice(0, 10) : '',
      endDate: item.end_date ? String(item.end_date).slice(0, 10) : '',
      durationLabel: item.duration_label || '45 Days',
      trainingMode: item.training_mode || 'Online',
      courseId: item.course_id || '',
      description: item.description || '',
      status: item.status || 'active'
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiRequest(`/api/admin/internships/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        onToast('Internship updated.');
      } else {
        await apiRequest('/api/admin/internships', { method: 'POST', body: JSON.stringify(form) });
        onToast('New internship created.');
      }
      setShowForm(false);
      resetForm();
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this internship and its batches?')) return;
    try {
      await apiRequest(`/api/admin/internships/${id}`, { method: 'DELETE' });
      onToast('Internship deleted.');
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-sky-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Internship Program Management</h2>
          <p className="text-sm text-slate-600">Create internship tracks independently, link existing LMS learning content, and launch batches.</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm); }}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm shadow flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Internship
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border-2 border-blue-400 shadow-lg space-y-4">
          <div className="flex items-center justify-between border-b border-sky-100 pb-3">
            <h3 className="text-lg font-extrabold text-blue-950">{editingId ? 'Edit Internship' : 'Create New Internship'}</h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs font-bold text-slate-500">Cancel</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Internship Name *</label>
              <input required type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Agentic AI Summer Internship 2027" className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Technology / Domain *</label>
              <input required type="text" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="Agentic AI" className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Training Mode</label>
              <select value={form.trainingMode} onChange={(e) => setForm({ ...form, trainingMode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white">
                <option>Online</option>
                <option>Offline</option>
                <option>Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">End Date</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Duration</label>
              <input type="text" value={form.durationLabel} onChange={(e) => setForm({ ...form, durationLabel: e.target.value })} placeholder="45 Days / 6 Weeks" className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white">
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Associated Learning Course</label>
              <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white">
                <option value="">None (Standalone Live Track)</option>
                {(programs || []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Description</label>
              <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Industry-oriented internship with live sessions & projects" className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow flex items-center gap-2">
              <Save className="w-4 h-4" /> Save Internship
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(internships || []).map((item) => (
          <div key={item.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-blue-800 text-xs font-bold">{item.domain} &bull; {item.training_mode}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${item.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">{item.name}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 pt-1">
                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-sky-600" /> {item.duration_label}</span>
                <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5 text-sky-600" /> {item.batch_count || 0} Batches</span>
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-sky-600" /> {item.student_count || 0} Students</span>
              </div>
              {item.course_title && (
                <p className="text-xs text-blue-800 bg-sky-50 border border-sky-100 px-2.5 py-1 rounded-lg">
                  <strong>Linked Course:</strong> {item.course_title}
                </p>
              )}
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <button onClick={() => onOpenBatches(item.id)} className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
                Manage Batches &rarr;
              </button>
              <div className="flex gap-1.5">
                <button onClick={() => handleEdit(item)} className="p-2 rounded-lg border border-sky-200 text-blue-700 hover:bg-sky-50"><Edit3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => handleDelete(item.id)} className="p-2 rounded-lg bg-rose-50 text-rose-700"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
