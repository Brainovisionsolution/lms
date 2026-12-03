import React from 'react';
import { X, Clock, Star, ArrowRight, ShieldCheck, BookOpen, Terminal, Lock } from 'lucide-react';

export default function ProgramModal({ program, onClose, onEnroll, isEnrolled }) {
  if (!program) return null;

  const modules = program.modules || [];

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 overflow-y-auto bg-blue-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-sky-200 overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="relative h-48 w-full bg-blue-900 flex-shrink-0">
          <img
            src={program.image || '/images/students/hero-students.jpg'}
            alt={program.title}
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-blue-950/90 via-blue-900/50 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-0.5 rounded-full bg-sky-500 text-white uppercase">
              <ShieldCheck className="w-3.5 h-3.5" /> {program.category}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1.5">{program.title}</h2>
          </div>
        </div>

        <div className="bg-gradient-to-r from-sky-500 to-blue-700 text-white px-6 py-2.5 text-xs sm:text-sm flex flex-wrap gap-6">
          <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> <strong>{program.duration}</strong></span>
          <span className="flex items-center gap-1.5"><Star className="w-4 h-4 fill-white" /> <strong>{program.rating} / 5</strong></span>
          <span className="flex items-center gap-1.5"><Terminal className="w-4 h-4" /> <strong>{program.level}</strong></span>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {program.isLocked && (
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-blue-900 flex items-center gap-3 text-sm">
              <Lock className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <span>This track can be unlocked once approved by Admin for your cohort.</span>
            </div>
          )}

          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-900 mb-2 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-sky-600" /> Overview
            </h4>
            <p className="text-sm text-slate-700 bg-sky-50/50 p-4 rounded-2xl border border-sky-100 leading-relaxed">
              {program.overview}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-blue-900 mb-3">
              Curriculum Modules ({modules.length})
            </h4>
            <div className="space-y-2.5">
              {modules.map((m, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-white border border-sky-200 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">{m.moduleNumber} &mdash; {m.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{m.objective}</p>
                  </div>
                  {m.url && isEnrolled && (
                    <a href={m.url} className="text-xs font-bold text-blue-700 hover:underline whitespace-nowrap">
                      Open Module
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-5 border-t border-sky-100 bg-sky-50/40 flex items-center justify-between gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-sky-200 text-slate-700 text-sm font-bold">
            Close
          </button>
          <button
            onClick={onEnroll}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-bold flex items-center gap-2 shadow"
          >
            <span>{isEnrolled ? 'Open My Dashboard' : 'Request Program Access'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
