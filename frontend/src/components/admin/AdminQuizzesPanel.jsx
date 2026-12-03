import React, { useState } from 'react';
import { Plus, Trash2, Edit3, CheckCircle2, Save, HelpCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';

const EMPTY_QUESTION = () => ({
  questionText: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
  marks: 1
});

export default function AdminQuizzesPanel({ quizzes, programs, onReload, onToast }) {
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    programId: programs[0]?.id || 'agentic-ai',
    title: '',
    description: '',
    durationMinutes: 20,
    passingScore: 60,
    maxAttempts: 3,
    isPublished: true,
    questions: [EMPTY_QUESTION()]
  });
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setForm({
      programId: programs[0]?.id || 'agentic-ai',
      title: '',
      description: '',
      durationMinutes: 20,
      passingScore: 60,
      maxAttempts: 3,
      isPublished: true,
      questions: [EMPTY_QUESTION()]
    });
    setShowForm(true);
  };

  const openEdit = (q) => {
    setEditingId(q.id);
    setForm({
      programId: q.programId,
      title: q.title,
      description: q.description || '',
      durationMinutes: q.durationMinutes || 20,
      passingScore: q.passingScore || 60,
      maxAttempts: q.maxAttempts || 3,
      isPublished: Boolean(q.isPublished),
      questions: q.questions?.length ? q.questions : [EMPTY_QUESTION()]
    });
    setShowForm(true);
  };

  const updateQuestion = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    }));
  };

  const updateOption = (qIdx, optIdx, val) => {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((item, i) => {
        if (i !== qIdx) return item;
        const nextOpts = [...(item.options || ['', '', '', ''])];
        nextOpts[optIdx] = val;
        return { ...item, options: nextOpts };
      })
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return onToast('Enter a Quiz Title.');
    if (form.questions.some((q) => !q.questionText.trim() || q.options.some((o) => !o.trim()))) {
      return onToast('Complete every question text and all 4 answer options.');
    }
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/api/admin/quizzes/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        onToast('Quiz updated in MySQL.');
      } else {
        await apiRequest('/api/admin/quizzes', { method: 'POST', body: JSON.stringify(form) });
        onToast('New quiz published successfully.');
      }
      setShowForm(false);
      await onReload();
    } catch (err) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this quiz and all student attempts?')) return;
    await apiRequest(`/api/admin/quizzes/${id}`, { method: 'DELETE' });
    onToast('Quiz deleted.');
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-sky-200 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Quiz & Assessment Builder</h2>
          <p className="text-sm text-slate-600">Create custom quizzes with unlimited questions, options, marks & pass rules.</p>
        </div>
        <button
          onClick={openNew}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm shadow flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create New Quiz
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border-2 border-blue-400 shadow-lg space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-sky-100">
            <h3 className="text-lg font-extrabold text-blue-950">
              {editingId ? 'Edit Quiz & Questions' : 'Build New Quiz'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-sm font-bold text-slate-500 hover:text-slate-800">
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Quiz Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Module 4 RAG Architecture Evaluation"
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Program *</label>
              <select
                value={form.programId}
                onChange={(e) => setForm({ ...form, programId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>{p.shortName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Status</label>
              <select
                value={form.isPublished ? 'yes' : 'no'}
                onChange={(e) => setForm({ ...form, isPublished: e.target.value === 'yes' })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                <option value="yes">Published (Visible to Students)</option>
                <option value="no">Draft (Hidden)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Duration (Minutes)</label>
              <input
                type="number"
                min={1}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Passing Score (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.passingScore}
                onChange={(e) => setForm({ ...form, passingScore: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Max Attempts</label>
              <input
                type="number"
                min={1}
                value={form.maxAttempts}
                onChange={(e) => setForm({ ...form, maxAttempts: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Total Questions</label>
              <div className="px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sm font-bold text-blue-800">
                {form.questions.length} Question(s)
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-sm">Questions List</h4>
              <button
                type="button"
                onClick={() => setForm({ ...form, questions: [...form.questions, EMPTY_QUESTION()] })}
                className="px-3.5 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-blue-800 font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>

            {form.questions.map((q, qIdx) => (
              <div key={qIdx} className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-blue-800 uppercase">Question {qIdx + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                      Marks:
                      <input
                        type="number"
                        min={1}
                        value={q.marks}
                        onChange={(e) => updateQuestion(qIdx, { marks: Number(e.target.value) || 1 })}
                        className="w-16 px-2 py-1 rounded border border-sky-200 bg-white text-xs"
                      />
                    </label>
                    {form.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, questions: form.questions.filter((_, i) => i !== qIdx) })}
                        className="text-rose-600 hover:text-rose-800 text-xs font-bold flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={q.questionText}
                  onChange={(e) => updateQuestion(qIdx, { questionText: e.target.value })}
                  placeholder="Enter question statement..."
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-sm"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(q.options || ['', '', '', '']).map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2 bg-white p-2 rounded-xl border border-sky-200">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        checked={Number(q.correctIndex) === oIdx}
                        onChange={() => updateQuestion(qIdx, { correctIndex: oIdx })}
                        className="text-blue-600"
                        title="Mark as correct option"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        className="flex-1 text-sm outline-none"
                      />
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={q.explanation || ''}
                  onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                  placeholder="Optional answer explanation shown after student submits..."
                  className="w-full px-3 py-1.5 rounded-xl border border-sky-200 bg-white text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : editingId ? 'Update Quiz' : 'Publish Quiz'}
            </button>
          </div>
        </form>
      )}

      {quizzes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
          <HelpCircle className="w-10 h-10 text-sky-400 mx-auto" />
          <p className="font-bold text-slate-800">No Quizzes Created Yet</p>
          <p className="text-sm text-slate-500">Click "Create New Quiz" to build real assessments stored in MySQL.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quizzes.map((q) => (
            <div key={q.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">
                    {q.programName}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    q.isPublished ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {q.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">{q.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {q.questions.length} Questions &bull; {q.durationMinutes} min &bull; Pass {q.passingScore}% &bull; {q.attemptCount} attempts
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-sky-100">
                <button
                  onClick={() => openEdit(q)}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-blue-700 text-xs font-bold flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => handleDelete(q.id)}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
