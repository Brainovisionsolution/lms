import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Save, Code2, CheckCircle2, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminAssignmentsPanel({ assignments, submissions, programs, onReload, onToast }) {
  const [subTab, setSubTab] = useState('tasks'); // 'tasks' | 'submissions'
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    programId: programs[0]?.id || 'agentic-ai',
    title: '',
    assignmentType: 'coding',
    language: 'Python',
    difficulty: 'Intermediate',
    description: '',
    starterCode: '',
    evaluationCriteria: '',
    maxMarks: 100,
    dueDate: '',
    isPublished: true
  });
  const [gradeInputs, setGradeInputs] = useState({});

  const openNew = () => {
    setEditingId(null);
    setForm({
      programId: programs[0]?.id || 'agentic-ai',
      title: '',
      assignmentType: 'coding',
      language: 'Python',
      difficulty: 'Intermediate',
      description: '',
      starterCode: '',
      evaluationCriteria: '',
      maxMarks: 100,
      dueDate: '',
      isPublished: true
    });
    setShowForm(true);
  };

  const openEdit = (a) => {
    setEditingId(a.id);
    setForm({
      programId: a.programId,
      title: a.title,
      assignmentType: a.assignmentType || 'coding',
      language: a.language || 'Python',
      difficulty: a.difficulty || 'Intermediate',
      description: a.description || '',
      starterCode: a.starterCode || '',
      evaluationCriteria: a.evaluationCriteria || '',
      maxMarks: a.maxMarks || 100,
      dueDate: a.dueDate || '',
      isPublished: Boolean(a.isPublished)
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      return onToast('Title and Problem Statement are required.');
    }
    try {
      if (editingId) {
        await apiRequest(`/api/admin/assignments/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        onToast('Assignment updated.');
      } else {
        await apiRequest('/api/admin/assignments', { method: 'POST', body: JSON.stringify(form) });
        onToast('Coding / Project assignment published.');
      }
      setShowForm(false);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this assignment and all student submissions?')) return;
    await apiRequest(`/api/admin/assignments/${id}`, { method: 'DELETE' });
    onToast('Assignment deleted.');
    await onReload();
  };

  const handleGrade = async (sub) => {
    const val = gradeInputs[sub.id] || {};
    await apiRequest(`/api/admin/submissions/${sub.id}/grade`, {
      method: 'PUT',
      body: JSON.stringify({
        marksAwarded: val.marks ?? sub.marks_awarded ?? 0,
        status: val.status || 'graded',
        feedback: val.feedback ?? sub.feedback ?? 'Reviewed by Brainovision Admin.'
      })
    });
    onToast(`Graded ${sub.student_name}'s submission.`);
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-sky-200 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Coding Challenges & Project Assignments</h2>
          <p className="text-sm text-slate-600">Publish custom coding problems, starter templates, marks & review student code submissions.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('tasks')}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              subTab === 'tasks' ? 'bg-blue-600 text-white' : 'bg-sky-50 text-blue-700'
            }`}
          >
            Assignments ({assignments.length})
          </button>
          <button
            onClick={() => setSubTab('submissions')}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              subTab === 'submissions' ? 'bg-blue-600 text-white' : 'bg-sky-50 text-blue-700'
            }`}
          >
            Student Submissions ({submissions.length})
          </button>
          <button
            onClick={() => { setSubTab('tasks'); openNew(); }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white text-sm font-bold flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Add Assignment
          </button>
        </div>
      </div>

      {subTab === 'tasks' && showForm && (
        <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border-2 border-blue-400 shadow-lg space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sky-100">
            <h3 className="text-lg font-extrabold text-blue-950">
              {editingId ? 'Edit Assignment' : 'Create Coding / Technical Assignment'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-sm font-bold text-slate-500">Cancel</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Assignment Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Build Cosine Similarity Search in Python"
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
                {programs.map((p) => <option key={p.id} value={p.id}>{p.shortName}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Type</label>
              <select
                value={form.assignmentType}
                onChange={(e) => setForm({ ...form, assignmentType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                <option value="coding">Coding Challenge</option>
                <option value="project">Capstone / Repo Project</option>
                <option value="theory">Case Study / Architecture</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Language / Stack</label>
              <input
                type="text"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                placeholder="Python / JavaScript / SQL"
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Max Marks</label>
              <input
                type="number"
                min={1}
                value={form.maxMarks}
                onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Problem Statement & Requirements *</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the problem statement, input/output expectations, and deliverables..."
              className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Starter Code Template (Optional)</label>
              <textarea
                rows={4}
                value={form.starterCode}
                onChange={(e) => setForm({ ...form, starterCode: e.target.value })}
                placeholder="def solve(query):\n    # write your solution"
                className="w-full px-3 py-2 rounded-xl border border-sky-200 font-mono text-xs bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Evaluation Criteria / Test Cases</label>
              <textarea
                rows={4}
                value={form.evaluationCriteria}
                onChange={(e) => setForm({ ...form, evaluationCriteria: e.target.value })}
                placeholder="Test cases or rubric notes..."
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow flex items-center gap-2">
              <Save className="w-4 h-4" /> {editingId ? 'Save Changes' : 'Publish Assignment'}
            </button>
          </div>
        </form>
      )}

      {subTab === 'tasks' ? (
        assignments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
            <Code2 className="w-10 h-10 text-sky-400 mx-auto" />
            <p className="font-bold text-slate-800">No Assignments Published Yet</p>
            <p className="text-sm text-slate-500">Click "Add Assignment" to publish coding challenges or capstone projects.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignments.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">
                      {a.programName} &bull; {a.language}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 text-xs font-bold">
                      {a.maxMarks} Marks
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{a.title}</h3>
                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{a.description}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    {a.difficulty} &bull; Due: {a.dueDate || 'Flexible'} &bull; {a.submissionCount} submission(s)
                  </p>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-sky-100">
                  <button onClick={() => openEdit(a)} className="px-3 py-1.5 rounded-lg bg-sky-50 text-blue-700 text-xs font-bold flex items-center gap-1">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button onClick={() => handleDelete(a.id)} className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : submissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center text-sm text-slate-500">
          No student assignment submissions received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((s) => {
            const cur = gradeInputs[s.id] || {};
            return (
              <div key={s.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-slate-900">{s.assignment_title}</h4>
                    <p className="text-xs text-slate-600">
                      Student: <strong>{s.student_name}</strong> ({s.roll_no}) &bull; {s.college_name} &bull; {s.program_name}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    s.status === 'graded' ? 'bg-blue-600 text-white' : 'bg-sky-100 text-blue-800'
                  }`}>
                    {s.status.toUpperCase()} {s.marks_awarded !== null ? `(${s.marks_awarded}/${s.max_marks})` : ''}
                  </span>
                </div>

                {s.repo_url && (
                  <a href={s.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline">
                    <ExternalLink className="w-3.5 h-3.5" /> {s.repo_url}
                  </a>
                )}

                {s.submission_code && (
                  <pre className="p-3 rounded-xl bg-slate-900 text-sky-100 text-xs font-mono overflow-x-auto max-h-48">
                    {s.submission_code}
                  </pre>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-sky-100 items-center">
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      max={s.max_marks}
                      placeholder={`Marks / ${s.max_marks}`}
                      defaultValue={s.marks_awarded ?? ''}
                      onChange={(e) => setGradeInputs({ ...gradeInputs, [s.id]: { ...cur, marks: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      defaultValue={s.status === 'resubmit' ? 'resubmit' : 'graded'}
                      onChange={(e) => setGradeInputs({ ...gradeInputs, [s.id]: { ...cur, status: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
                    >
                      <option value="graded">Graded (Accepted)</option>
                      <option value="resubmit">Needs Resubmission</option>
                    </select>
                  </div>
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      placeholder="Write mentor feedback..."
                      defaultValue={s.feedback || ''}
                      onChange={(e) => setGradeInputs({ ...gradeInputs, [s.id]: { ...cur, feedback: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      onClick={() => handleGrade(s)}
                      className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Save Grade
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
