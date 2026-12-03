import React from 'react';
import {
  Cpu, Bot, Cloud, Code2, Terminal, Layers, Palette, Smartphone,
  Clock, ArrowRight, Star, Check, Lock
} from 'lucide-react';

const iconMap = { Cpu, Bot, Cloud, Code2, Terminal, Layers, Palette, Smartphone };

export default function ProgramCard({ program, onOpenDetails, onEnroll, isEnrolled }) {
  const IconComponent = iconMap[program.icon] || Code2;
  const isLocked = program.isLocked;

  return (
    <div className={`group bg-white rounded-3xl border transition-all duration-300 flex flex-col overflow-hidden ${
      isLocked
        ? 'border-sky-100 opacity-85 hover:opacity-100'
        : 'border-sky-200 hover:border-blue-500 shadow-lg shadow-blue-900/5'
    }`}>
      <div className="relative h-44 w-full overflow-hidden bg-blue-900">
        <img
          src={program.image || '/images/students/hero-students.jpg'}
          alt={program.title}
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105 opacity-85"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-blue-950/85 via-blue-900/35 to-transparent" />

        <div className="absolute top-3 right-3">
          {isLocked ? (
            <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-white/90 text-slate-700 flex items-center gap-1 shadow">
              <Lock className="w-3 h-3" /> Locked
            </span>
          ) : (
            <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 text-white flex items-center gap-1 shadow">
              Open Track
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
          <span className="text-xs font-bold uppercase tracking-wide text-sky-100">{program.category}</span>
          <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur border border-white/40 flex items-center justify-center">
            <IconComponent className="w-4 h-4 text-white" />
          </div>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-700 leading-snug line-clamp-1 mb-1">
          {program.title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 mb-4 line-clamp-2 leading-relaxed">{program.tagline}</p>

        <div className="flex items-center justify-between text-xs text-slate-600 bg-sky-50/70 rounded-xl p-2.5 mb-4 border border-sky-100">
          <span className="flex items-center gap-1 font-bold text-blue-900">
            <Clock className="w-3.5 h-3.5 text-sky-600" /> {program.duration}
          </span>
          <span className="flex items-center gap-1 font-bold text-slate-900">
            <Star className="w-3.5 h-3.5 fill-sky-500 text-sky-500" /> {program.rating}
          </span>
          <span className="text-slate-500">{program.studentsCount}</span>
        </div>

        <div className="mb-4 flex-1 flex flex-wrap gap-1.5 content-start">
          {(program.techStack || []).slice(0, 4).map((tech, i) => (
            <span key={i} className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-blue-800 border border-sky-200">
              {tech}
            </span>
          ))}
        </div>

        <div className="pt-3 border-t border-sky-100 grid grid-cols-2 gap-2 mt-auto">
          <button
            onClick={() => onOpenDetails(program)}
            className="py-2.5 px-3 rounded-xl border border-sky-200 hover:bg-sky-50 text-xs font-bold text-blue-800 transition-all"
          >
            Syllabus
          </button>

          {isEnrolled ? (
            <button
              onClick={() => (program.programUrl ? (window.location.href = program.programUrl) : onEnroll(program))}
              className="py-2.5 px-3 rounded-xl bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1 shadow"
            >
              <Check className="w-3.5 h-3.5" /> Open Track
            </button>
          ) : (
            <button
              onClick={() => onEnroll(program)}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1 shadow"
            >
              <span>Request</span> <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
