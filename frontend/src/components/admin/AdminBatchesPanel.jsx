import React, { useState, useEffect } from 'react';
import { Plus, Users, BookOpen, Upload, ArrowRightLeft, Trash2, Video } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminBatchesPanel({
  internships,
  batches,
  programs,
  students,
  preselectedInternshipId,
  onReload,
  onOpenScheduleClass,
  onToast
}) {
  const [filterIntId, setFilterIntId] = useState(preselectedInternshipId || '');
  const [showCreate, setShowCreate] = useState(false);
  const [activeBatchId, setActiveBatchId] = useState(null);
  const [batchDetails, setBatchDetails] = useState({ students: [], courses: [] });
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [csvText, setCsvText] = useState('');
  const [transferTarget, setTransferTarget] = useState({});

  const [form, setForm] = useState({
    internshipId: preselectedInternshipId || internships?.[0]?.id || '',
    batchCode: '',
    name: '',
    capacity: 120,
    timingLabel: '09:00 AM – 10:30 AM IST',
    collegeName: 'All Partner Colleges',
    department: 'CSE / AI & ML',
    status: 'active',
    courseIds: []
  });

  useEffect(() => {
    if (preselectedInternshipId) {
      setFilterIntId(String(preselectedInternshipId));
      setForm((f) => ({ ...f, internshipId: preselectedInternshipId }));
    }
  }, [preselectedInternshipId]);

  const loadBatchDetails = async (batchId) => {
    try {
      const res = await apiRequest(`/api/admin/batches/${batchId}/details`);
      setBatchDetails(res);
      setActiveBatchId(batchId);
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/batches', { method: 'POST', body: JSON.stringify(form) });
      onToast('Batch created under internship.');
      setShowCreate(false);
      setForm({ ...form, batchCode: '', name: '' });
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleAddStudents = async (batchId) => {
    if (selectedStudentIds.length === 0) return onToast('Select at least one student.');
    try {
      const res = await apiRequest(`/api/admin/batches/${batchId}/students`, {
        method: 'POST',
        body: JSON.stringify({ userIds: selectedStudentIds })
      });
      onToast(res.message);
      setSelectedStudentIds([]);
      await loadBatchDetails(batchId);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleRemoveStudent = async (batchId, userId) => {
    try {
      await apiRequest(`/api/admin/batches/${batchId}/students/${userId}`, { method: 'DELETE' });
      onToast('Removed student from batch.');
      await loadBatchDetails(batchId);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleTransfer = async (fromBatchId, userId) => {
    const toBatch = transferTarget[userId];
    if (!toBatch) return onToast('Pick a target batch first.');
    try {
      await apiRequest(`/api/admin/batches/${fromBatchId}/transfer`, {
        method: 'POST',
        body: JSON.stringify({ userId, targetBatchId: Number(toBatch) })
      });
      onToast('Student transferred.');
      await loadBatchDetails(fromBatchId);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleCsvBatchImport = async (batchId) => {
    if (!csvText.trim()) return onToast('Paste CSV rows with full_name,email columns.');
    try {
      const res = await apiRequest(`/api/admin/batches/${batchId}/import`, {
        method: 'POST',
        body: JSON.stringify({ csvText })
      });
      onToast(res.message);
      setCsvText('');
      await loadBatchDetails(batchId);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleAssignCourses = async (batchId, courseId) => {
    const current = (batches.find((b) => b.id === batchId)?.assignedCourseIds) || [];
    const next = current.includes(courseId) ? current.filter((c) => c !== courseId) : [...current, courseId];
    try {
      const res = await apiRequest(`/api/admin/batches/${batchId}/courses`, {
        method: 'POST',
        body: JSON.stringify({ courseIds: next })
      });
      onToast(res.message);
      await loadBatchDetails(batchId);
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const handleDeleteBatch = async (id) => {
    if (!window.confirm('Delete this batch?')) return;
    try {
      await apiRequest(`/api/admin/batches/${id}`, { method: 'DELETE' });
      if (activeBatchId === id) setActiveBatchId(null);
      onToast('Batch deleted.');
      await onReload();
    } catch (err) {
      onToast(err.message);
    }
  };

  const filtered = (batches || []).filter((b) => !filterIntId || String(b.internship_id) === String(filterIntId));
  const approvedStudents = (students || []).filter((s) => s.approval_status === 'approved');

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-sky-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Batch Management &amp; Student Allocation</h2>
          <p className="text-sm text-slate-600">Split internships into timed batches, assign students &amp; courses, and control recording access.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={filterIntId} onChange={(e) => setFilterIntId(e.target.value)} className="px-3 py-2 rounded-xl border border-sky-200 text-xs font-bold bg-white">
            <option value="">All Internships</option>
            {(internships || []).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-bold flex items-center gap-1.5 shadow">
            <Plus className="w-4 h-4" /> Create Batch
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreateBatch} className="bg-white p-6 rounded-2xl border-2 border-blue-400 shadow-lg space-y-4">
          <h3 className="text-lg font-extrabold text-blue-950">Create Internship Batch</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Internship *</label>
              <select required value={form.internshipId} onChange={(e) => setForm({ ...form, internshipId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white">
                <option value="">Select Internship</option>
                {(internships || []).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Batch Code *</label>
              <input required type="text" value={form.batchCode} onChange={(e) => setForm({ ...form, batchCode: e.target.value })} placeholder="BOV-AI-2027-C" className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Batch Name *</label>
              <input required type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Batch C" className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Class Timings</label>
              <input type="text" value={form.timingLabel} onChange={(e) => setForm({ ...form, timingLabel: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Capacity</label>
              <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">College Mapping</label>
              <input type="text" value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase mb-1">Department</label>
              <input type="text" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-sky-200" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">Save Batch</button>
          </div>
        </form>
      )}

      {/* Batch Cards */}
      <div className="space-y-4">
        {filtered.map((b) => {
          const isOpen = activeBatchId === b.id;
          return (
            <div key={b.id} className="bg-white rounded-2xl border border-sky-200 shadow-sm overflow-hidden">
              <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-blue-800 font-bold">{b.batch_code}</span>
                    <span className="font-bold text-slate-600">{b.internship_name}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold uppercase">{b.status}</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{b.name} &bull; {b.timing_label}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Enrolled: <strong>{b.student_count || 0} / {b.capacity}</strong> students &bull; {b.college_name || 'All Colleges'} ({b.department || 'All Depts'})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => onOpenScheduleClass(b.internship_id, b.id)} className="px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-blue-800 text-xs font-bold flex items-center gap-1">
                    <Video className="w-3.5 h-3.5" /> Schedule Class
                  </button>
                  <button onClick={() => (isOpen ? setActiveBatchId(null) : loadBatchDetails(b.id))} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {isOpen ? 'Close Workspace' : 'Allocate Students & Courses'}
                  </button>
                  <button onClick={() => handleDeleteBatch(b.id)} className="p-2 rounded-xl bg-rose-50 text-rose-700"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>

              {isOpen && (
                <div className="bg-sky-50/60 border-t border-sky-200 p-5 space-y-5">
                  {/* Course Assignment */}
                  <div className="bg-white p-4 rounded-xl border border-sky-200 space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase text-blue-900 flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5" /> Batch Course Access</h4>
                    <div className="flex flex-wrap gap-2">
                      {(programs || []).map((p) => {
                        const checked = (b.assignedCourseIds || []).includes(p.id);
                        return (
                          <button key={p.id} type="button" onClick={() => handleAssignCourses(b.id, p.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${checked ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-sky-200'}`}>
                            {checked ? '✓ ' : '+ '}{p.shortName}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Add Approved Students + Batch CSV Import */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-sky-200 space-y-3">
                      <h4 className="text-xs font-extrabold uppercase text-blue-900">Select Registered Approved Students ({approvedStudents.length})</h4>
                      <div className="max-h-40 overflow-y-auto space-y-1 border border-slate-100 rounded-lg p-2">
                        {approvedStudents.map((st) => (
                          <label key={st.id} className="flex items-center gap-2 text-xs p-1 hover:bg-sky-50 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedStudentIds.includes(st.id)}
                              onChange={(e) =>
                                setSelectedStudentIds(e.target.checked ? [...selectedStudentIds, st.id] : selectedStudentIds.filter((x) => x !== st.id))
                              }
                            />
                            <span className="font-semibold">{st.full_name}</span>
                            <span className="text-slate-500 truncate">({st.email})</span>
                          </label>
                        ))}
                      </div>
                      <button type="button" onClick={() => handleAddStudents(b.id)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
                        Add Selected Students ({selectedStudentIds.length})
                      </button>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-sky-200 space-y-2.5">
                      <h4 className="text-xs font-extrabold uppercase text-blue-900 flex items-center gap-1"><Upload className="w-3.5 h-3.5" /> Direct Bulk CSV Import Into {b.name}</h4>
                      <textarea rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder={'full_name,email,roll_no,college_name,branch\nPriya Nair,priya@college.edu,22CSE09,JNTU,CSE'} className="w-full p-2.5 rounded-xl border border-sky-200 font-mono text-xs" />
                      <button type="button" onClick={() => handleCsvBatchImport(b.id)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Import CSV to Batch</button>
                    </div>
                  </div>

                  {/* Current Batch Members with Transfer & Remove */}
                  <div className="bg-white p-4 rounded-xl border border-sky-200 space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase text-blue-900">Active Students in {b.name} ({batchDetails.students.length})</h4>
                    {batchDetails.students.length === 0 ? (
                      <p className="text-xs text-slate-500">No students allocated to this batch yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {batchDetails.students.map((st) => (
                          <div key={st.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="font-bold text-slate-900">{st.full_name}</span> &bull; <span className="text-slate-600">{st.email}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <select value={transferTarget[st.id] || ''} onChange={(e) => setTransferTarget({ ...transferTarget, [st.id]: e.target.value })} className="px-2 py-1 rounded border border-sky-200 bg-white">
                                <option value="">Transfer to...</option>
                                {batches.filter((ob) => ob.id !== b.id).map((ob) => <option key={ob.id} value={ob.id}>{ob.name} ({ob.batch_code})</option>)}
                              </select>
                              <button onClick={() => handleTransfer(b.id, st.id)} className="px-2.5 py-1 rounded bg-sky-100 text-blue-800 font-bold flex items-center gap-1"><ArrowRightLeft className="w-3 h-3" /> Move</button>
                              <button onClick={() => handleRemoveStudent(b.id, st.id)} className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 font-bold">Remove</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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
