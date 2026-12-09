import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Save, BookOpen, Lock, Unlock, ChevronDown, ChevronUp, Archive, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminProgramsPanel({ programs, onReload, onToast }) {
  const [expandedId, setExpandedId] = useState(null);
  const [editingProgram, setEditingProgram] = useState(null);
  const [newProgramMode, setNewProgramMode] = useState(false);
  const [progForm, setProgForm] = useState({
    id: '',
    title: '',
    shortName: '',
    category: 'Artificial Intelligence',
    badge: 'Open',
    duration: '10 Weeks',
    level: 'Beginner to Advanced',
    tagline: '',
    overview: '',
    programUrl: '',
    techStackText: 'Python, AI, Cloud',
    isLocked: false
  });
  const [newMod, setNewMod] = useState({ moduleNumber: '', title: '', objective: '', practical: '', url: '' });

  const startCreate = () => {
    setEditingProgram(null);
    setNewProgramMode(true);
    setProgForm({
      id: '',
      title: '',
      shortName: '',
      category: 'Artificial Intelligence',
      badge: 'Open',
      duration: '10 Weeks',
      level: 'Beginner to Advanced',
      tagline: '',
      overview: '',
      programUrl: '',
      techStackText: 'Python, FastAPI, React',
      isLocked: false
    });
  };

  const startEdit = (p) => {
    setNewProgramMode(false);
    setEditingProgram(p.id);
    setProgForm({
      id: p.id,
      title: p.title,
      shortName: p.shortName,
      category: p.category,
      badge: p.badge || 'Open',
      duration: p.duration,
      level: p.level,
      tagline: p.tagline,
      overview: p.overview,
      programUrl: p.programUrl || '',
      techStackText: (p.techStack || []).join(', '),
      isLocked: Boolean(p.isLocked)
    });
  };

  const handleSaveProgram = async (e) => {
    e.preventDefault();
    const payload = {
      ...progForm,
      techStack: progForm.techStackText.split(',').map((s) => s.trim()).filter(Boolean)
    };
    try {
      if (editingProgram) {
        await apiRequest(`/api/programs/${editingProgram}`, { method: 'PUT', body: JSON.stringify(payload) });
        onToast('Program updated in MySQL.');
        setEditingProgram(null);
      } else {
        await apiRequest('/api/programs', { method: 'POST', body: JSON.stringify(payload) });
        onToast('New program created!');
        setNewProgramMode(false);
      }
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleDeleteProgram = async (id) => {
    if (!window.confirm('Delete this unused program and its modules?')) return;
    try {
      await apiRequest(`/api/programs/${id}`, { method: 'DELETE' });
      onToast('Program removed.');
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleToggleArchive = async (p) => {
    try {
      const res = await apiRequest(`/api/programs/${p.id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived: !p.isArchived })
      });
      onToast(res.message);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleTogglePublish = async (p) => {
    try {
      const res = await apiRequest(`/api/programs/${p.id}/publish`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublished: !p.isPublished })
      });
      onToast(res.message);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleAddModule = async (programId) => {
    if (!newMod.moduleNumber.trim() || !newMod.title.trim()) {
      return onToast('Module Number and Title are required.');
    }
    await apiRequest(`/api/programs/${programId}/modules`, {
      method: 'POST',
      body: JSON.stringify(newMod)
    });
    setNewMod({ moduleNumber: '', title: '', objective: '', practical: '', url: '' });
    onToast('Module added to curriculum.');
    await onReload();
  };

  const handleDeleteModule = async (programId, moduleId) => {
    await apiRequest(`/api/programs/${programId}/modules/${moduleId}`, { method: 'DELETE' });
    onToast('Module deleted.');
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-sky-200 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Programs, Courses & Modules Manager</h2>
          <p className="text-sm text-slate-600">Add, edit, lock/unlock, or reorganize any program and its learning modules live.</p>
        </div>
        <button
          onClick={startCreate}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm shadow flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create New Program
        </button>
      </div>

      {(newProgramMode || editingProgram) && (
        <form onSubmit={handleSaveProgram} className="bg-white p-6 rounded-2xl border-2 border-blue-400 shadow-lg space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sky-100">
            <h3 className="text-lg font-extrabold text-blue-950">
              {editingProgram ? `Edit Program: ${progForm.shortName}` : 'Add New Program'}
            </h3>
            <button
              type="button"
              onClick={() => { setEditingProgram(null); setNewProgramMode(false); }}
              className="text-sm font-bold text-slate-500"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {!editingProgram && (
              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Program Slug ID *</label>
                <input
                  type="text"
                  value={progForm.id}
                  onChange={(e) => setProgForm({ ...progForm, id: e.target.value })}
                  placeholder="e.g. data-science-ai"
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Full Program Title *</label>
              <input
                type="text"
                value={progForm.title}
                onChange={(e) => setProgForm({ ...progForm, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Short Name *</label>
              <input
                type="text"
                value={progForm.shortName}
                onChange={(e) => setProgForm({ ...progForm, shortName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Category *</label>
              <select
                value={progForm.category}
                onChange={(e) => setProgForm({ ...progForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                <option>Artificial Intelligence</option>
                <option>Cloud & Infrastructure</option>
                <option>Web Development</option>
                <option>Design & Product</option>
                <option>Mobile Development</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Duration</label>
              <input
                type="text"
                value={progForm.duration}
                onChange={(e) => setProgForm({ ...progForm, duration: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Access State</label>
              <select
                value={progForm.isLocked ? 'locked' : 'open'}
                onChange={(e) => setProgForm({ ...progForm, isLocked: e.target.value === 'locked', badge: e.target.value === 'locked' ? 'Locked' : 'Open' })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                <option value="open">Open Cohort</option>
                <option value="locked">Locked / Upcoming</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Tagline</label>
              <input
                type="text"
                value={progForm.tagline}
                onChange={(e) => setProgForm({ ...progForm, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Tech Stack (Comma Separated)</label>
              <input
                type="text"
                value={progForm.techStackText}
                onChange={(e) => setProgForm({ ...progForm, techStackText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Overview Description</label>
            <textarea
              rows={2}
              value={progForm.overview}
              onChange={(e) => setProgForm({ ...progForm, overview: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow flex items-center gap-2">
              <Save className="w-4 h-4" /> Save Program
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {programs.map((p) => {
          const isOpen = expandedId === p.id;
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-sky-200 overflow-hidden shadow-sm">
              <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">
                      {p.category}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                      p.isLocked ? 'bg-slate-100 text-slate-600' : 'bg-blue-600 text-white'
                    }`}>
                      {p.isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      {p.isLocked ? 'Locked' : 'Open'}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{p.title}</h3>
                  <p className="text-xs text-slate-500">
                    ID: <code className="text-blue-700">{p.id}</code> &bull; {p.duration} &bull; {(p.modules || []).length} Module(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {p.programUrl && (
                    <a
                      href={p.programUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl border border-sky-200 text-slate-700 hover:bg-sky-50 text-xs font-bold flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Preview
                    </a>
                  )}
                  <button
                    onClick={() => handleTogglePublish(p)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 ${
                      p.isPublished ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {p.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {p.isPublished ? 'Published' : 'Unpublished'}
                  </button>
                  <button
                    onClick={() => handleToggleArchive(p)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 ${
                      p.isArchived ? 'border-amber-300 bg-amber-100 text-amber-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Archive className="w-3.5 h-3.5" /> {p.isArchived ? 'Restore' : 'Archive'}
                  </button>
                  <button
                    onClick={() => setExpandedId(isOpen ? null : p.id)}
                    className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-blue-800 text-xs font-bold flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Modules ({(p.modules || []).length})
                    {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => startEdit(p)}
                    className="px-3.5 py-2 rounded-xl border border-sky-200 text-blue-700 hover:bg-sky-50 text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDeleteProgram(p.id)}
                    className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                    title="Delete unused course (or Archive to keep enrollments)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="bg-sky-50/50 border-t border-sky-200 p-5 space-y-4">
                  <div className="space-y-2">
                    {(p.modules || []).map((m) => (
                      <div key={m.id} className="bg-white p-3.5 rounded-xl border border-sky-200 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{m.moduleNumber} &mdash; {m.title}</p>
                          <p className="text-xs text-slate-600">{m.objective}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteModule(p.id, m.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete module"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-sky-200 space-y-3">
                    <p className="text-xs font-bold uppercase text-blue-900">Add New Module to {p.shortName}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        placeholder="Module Number (e.g. Module 14)"
                        value={newMod.moduleNumber}
                        onChange={(e) => setNewMod({ ...newMod, moduleNumber: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-sky-200 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Module Title"
                        value={newMod.title}
                        onChange={(e) => setNewMod({ ...newMod, title: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-sky-200 text-xs sm:col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="Learning Objective"
                        value={newMod.objective}
                        onChange={(e) => setNewMod({ ...newMod, objective: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-sky-200 text-xs sm:col-span-2"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddModule(p.id)}
                        className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Module
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
