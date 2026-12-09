import React, { useMemo, useState } from 'react';
import {
  Lock, Unlock, Clock, Search, BookOpen, CheckCircle2, ShieldAlert, X, Send, ArrowRight
} from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function StudentAvailableCoursesTab({
  availablePrograms = [],
  onRequested,
  onOpenEnrolled,
  onToast,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [accessFilter, setAccessFilter] = useState('all'); // all | unlocked | locked
  const [previewProg, setPreviewProg] = useState(null);
  const [requestingId, setRequestingId] = useState(null);

  const categories = useMemo(
    () => [...new Set(availablePrograms.map((p) => p.category).filter(Boolean))],
    [availablePrograms]
  );

  const unlockedCount = useMemo(
    () => availablePrograms.filter((p) => p.isEnrolled || !p.isLocked).length,
    [availablePrograms]
  );
  const lockedCount = availablePrograms.length - unlockedCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availablePrograms.filter((p) => {
      const unlocked = Boolean(p.isEnrolled || !p.isLocked);
      if (accessFilter === 'unlocked' && !unlocked) return false;
      if (accessFilter === 'locked' && unlocked) return false;
      if (category && p.category !== category) return false;
      if (!q) return true;
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.shortName || '').toLowerCase().includes(q) ||
        (p.tagline || '').toLowerCase().includes(q)
      );
    });
  }, [availablePrograms, category, accessFilter, search]);

  const handleRequestAccess = async (prog) => {
    setRequestingId(prog.id);
    try {
      const res = await apiRequest(`/api/student/courses/${prog.id}/request-access`, {
        method: 'POST',
      });
      onToast?.(res?.message || `Access requested for ${prog.shortName}`);
      await onRequested?.();
    } catch (err) {
      onToast?.(err.message || 'Failed to request access');
    } finally {
      setRequestingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Filters */}
      <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              All Available Courses ({availablePrograms.length})
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Complete Brainovision catalog — enrolled courses are unlocked, while remaining courses stay locked until Admin grants access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All (${availablePrograms.length})` },
              { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
              { id: 'locked', label: `Locked (${lockedCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAccessFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  accessFilter === f.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-sky-50 text-blue-700 hover:bg-sky-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search all courses by name, skill, or topic..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-sky-200 text-sm bg-sky-50/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-sky-400 mx-auto" />
          <p className="font-extrabold text-slate-900">No courses match your filters.</p>
          <p className="text-sm text-slate-500">Clear search or filter options to view all available courses.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((prog) => {
            const isUnlocked = Boolean(prog.isEnrolled || !prog.isLocked);
            const isRequested = !isUnlocked && prog.accessStatus === 'requested';
            return (
              <div
                key={prog.id}
                className={`bg-white rounded-2xl border overflow-hidden shadow-sm flex flex-col justify-between ${
                  isUnlocked ? 'border-sky-300 ring-1 ring-sky-100' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="relative h-36 bg-slate-900 overflow-hidden">
                    {prog.image && (
                      <img
                        src={prog.image}
                        alt={prog.shortName}
                        className={`w-full h-full object-cover ${
                          isUnlocked ? 'opacity-85' : 'opacity-55 grayscale-[35%]'
                        }`}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/40 to-transparent" />
                    <div className="absolute top-3 left-3">
                      {isUnlocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-extrabold uppercase shadow-sm">
                          <Unlock className="w-3 h-3" /> Unlocked ({prog.progressPct || 0}%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/85 text-amber-300 border border-amber-400/40 text-[11px] font-extrabold uppercase">
                          <Lock className="w-3 h-3" /> Locked Course
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                        {prog.category} &bull; {prog.duration}
                      </p>
                      <h3 className="text-base font-extrabold leading-tight line-clamp-1">
                        {prog.shortName || prog.title}
                      </h3>
                    </div>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <p className="text-xs font-bold text-slate-800 line-clamp-2">{prog.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-2">{prog.tagline}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-600">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                        <BookOpen className="w-3 h-3 inline mr-1 text-slate-500" />
                        {prog.modulesCount || prog.modules?.length || 0} Modules
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                        {prog.level}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewProg(prog)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold"
                  >
                    Syllabus
                  </button>
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onOpenEnrolled?.(prog.id)}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      Open Course <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : isRequested ? (
                    <div className="flex-1 py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold flex items-center justify-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Pending Admin
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={requestingId === prog.id}
                      onClick={() => handleRequestAccess(prog)}
                      className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {requestingId === prog.id ? 'Requesting...' : 'Request Access'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Course Syllabus Modal */}
      {previewProg && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex items-start justify-between gap-3">
              <div>
                {previewProg.isEnrolled || !previewProg.isLocked ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[11px] font-bold">
                    <Unlock className="w-3 h-3" /> Unlocked Course
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[11px] font-bold">
                    <Lock className="w-3 h-3" /> Locked Curriculum Preview
                  </span>
                )}
                <h3 className="text-lg font-extrabold mt-1.5">{previewProg.title}</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {previewProg.category} &bull; {previewProg.duration} &bull; {previewProg.level}
                </p>
              </div>
              <button onClick={() => setPreviewProg(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {!(previewProg.isEnrolled || !previewProg.isLocked) && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Lessons, quizzes, and assignments inside this course are locked. Request Admin unlock to gain full interactive access.
                  </span>
                </div>
              )}

              <p className="text-sm text-slate-700">{previewProg.overview || previewProg.tagline}</p>

              <div className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Syllabus Outline ({previewProg.modules?.length || 0} Modules)
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {(previewProg.modules || []).map((m) => (
                    <div key={m.id} className="p-3 flex items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="text-xs font-bold text-slate-400 mr-2">{m.moduleNumber}</span>
                        <span className="font-semibold text-slate-800">{m.title}</span>
                      </div>
                      {previewProg.isEnrolled || !previewProg.isLocked ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                onClick={() => setPreviewProg(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 bg-white"
              >
                Close
              </button>
              {previewProg.isEnrolled || !previewProg.isLocked ? (
                <button
                  onClick={() => {
                    onOpenEnrolled?.(previewProg.id);
                    setPreviewProg(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                >
                  Open in Reader
                </button>
              ) : previewProg.accessStatus !== 'requested' ? (
                <button
                  disabled={requestingId === previewProg.id}
                  onClick={async () => {
                    await handleRequestAccess(previewProg);
                    setPreviewProg(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold"
                >
                  Request Admin Access
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
