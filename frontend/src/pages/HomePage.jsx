import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  GraduationCap,
  Terminal,
  BookOpen,
  Code2,
  Award,
  Clock,
  Sparkles,
  Users
} from 'lucide-react';
import ProgramCard from '../components/ProgramCard';
import { statistics, whyChooseBrainovision } from '../data/programsData';
import { useAuth } from '../context/AuthContext';

export default function HomePage({ setCurrentPage, onOpenProgramDetails }) {
  const { user, programsList } = useAuth();

  const handleGetAccess = () => {
    if (user?.role === 'admin') {
      setCurrentPage('admin');
    } else if (user?.approvalStatus === 'approved') {
      setCurrentPage('dashboard');
    } else if (user) {
      setCurrentPage('waiting-room');
    } else {
      setCurrentPage('register');
    }
  };

  return (
    <div className="bg-white text-slate-900 overflow-x-hidden">
      {/* HERO SECTION: PURE BLUE & WHITE WITH CURVES, CIRCLES & WAVES */}
      <section className="relative bg-gradient-to-br from-sky-500 via-blue-600 to-blue-800 text-white pt-14 pb-28 sm:pt-20 sm:pb-36 overflow-hidden">
        {/* Decorative Translucent Blue/White Circles */}
        <div className="pointer-events-none absolute -top-28 -left-28 w-96 h-96 rounded-full bg-white/10 border border-white/20" />
        <div className="pointer-events-none absolute top-16 right-12 w-72 h-72 rounded-full border-[32px] border-sky-300/15" />
        <div className="pointer-events-none absolute bottom-20 left-1/3 w-44 h-44 rounded-full bg-sky-300/15 blur-2xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur border border-white/30 text-xs sm:text-sm font-bold tracking-wider uppercase">
              <ShieldCheck className="w-4 h-4 text-white" />
              <span>AICTE &amp; APSCHE Institutional Skill Partner</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight leading-[1.12]">
              Next-Gen Engineering LMS Built for{' '}
              <span className="inline-block bg-white text-blue-700 px-3 py-0.5 rounded-2xl shadow-md">
                Collegiate Talent
              </span>
            </h1>

            <p className="text-base sm:text-lg text-sky-50 leading-relaxed max-w-xl">
              Master Artificial Intelligence, RAG Architectures, LangChain, Cloud DevOps, and Full Stack Engineering through structured modules, live quizzes, and real coding evaluations.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={handleGetAccess}
                className="px-7 py-3.5 rounded-full bg-white text-blue-700 hover:bg-sky-50 font-extrabold text-sm shadow-xl shadow-blue-950/20 flex items-center gap-2 transition-all"
              >
                <GraduationCap className="w-4 h-4" />
                <span>{user ? 'Open My Workspace' : 'Request Student Access'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setCurrentPage('programs')}
                className="px-7 py-3.5 rounded-full bg-blue-900/40 hover:bg-blue-900/60 border border-white/40 text-white font-bold text-sm backdrop-blur transition-all"
              >
                Explore All Cohorts
              </button>
            </div>

            <div className="pt-3 flex flex-wrap items-center gap-5 text-xs sm:text-sm text-sky-100 font-semibold">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-white" /> Guided Study Labs</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-white" /> Live Coding Reviews</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-white" /> Instant Admin Approval Flow</span>
            </div>
          </div>

          {/* Right Student Visual Collage with Curved White Card & Circular Frames */}
          <div className="lg:col-span-6 relative flex justify-center">
            <div className="relative w-full max-w-xl">
              {/* Background white ring */}
              <div className="absolute -inset-4 rounded-[2.75rem] border-2 border-dashed border-white/35 rotate-2" />

              <div className="relative rounded-[2.25rem] overflow-hidden border-4 border-white shadow-2xl shadow-blue-950/30 bg-white">
                <img
                  src="/images/students/hero-students.jpg"
                  alt="Brainovision students collaborating with laptops"
                  className="w-full h-72 sm:h-96 object-cover"
                />
                <div className="bg-gradient-to-r from-sky-50 via-white to-sky-50 px-5 py-3.5 flex items-center justify-between text-slate-900 border-t border-sky-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full bg-blue-600 animate-pulse" />
                    <span className="text-xs sm:text-sm font-extrabold text-blue-900">100% Real-Time Cohorts &amp; Evaluations</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-xs font-bold">500+ Colleges</span>
                </div>
              </div>

              {/* Floating Circular Inset Student Card */}
              <div className="hidden sm:flex items-center gap-3 absolute -bottom-7 -left-6 bg-white text-slate-900 p-2.5 pr-5 rounded-full shadow-xl border-2 border-sky-200">
                <img
                  src="/images/students/student-coding-lab.jpg"
                  alt="Student coding"
                  className="w-14 h-14 rounded-full object-cover border-2 border-blue-600"
                />
                <div>
                  <p className="text-xs font-extrabold text-blue-700 uppercase">Code-First Labs</p>
                  <p className="text-xs text-slate-600 font-semibold">Quizzes + GitHub Reviews</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hero Metrics Ribbon */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statistics.map((stat, i) => (
            <div key={i} className="p-4 rounded-2xl bg-white/15 backdrop-blur-md border border-white/30 text-center">
              <p className="text-2xl sm:text-3xl font-extrabold text-white">{stat.value}</p>
              <p className="text-xs sm:text-sm text-sky-100 font-semibold mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Smooth Multi-Layer White Wave Divider */}
        <svg viewBox="0 0 1440 110" className="absolute bottom-0 left-0 w-full h-16 sm:h-24 text-white" preserveAspectRatio="none">
          <path fill="rgba(255,255,255,0.28)" d="M0,44 C280,104 620,6 960,54 C1180,86 1340,42 1440,22 L1440,110 L0,110 Z" />
          <path fill="currentColor" d="M0,64 C320,120 680,18 1060,70 C1240,94 1360,54 1440,38 L1440,110 L0,110 Z" />
        </svg>
      </section>

      {/* STUDENT EXPERIENCE CIRCLE & ARCH SHOWCASE */}
      <section className="relative py-16 sm:py-20 bg-white overflow-hidden">
        <div className="pointer-events-none absolute top-8 -right-24 w-80 h-80 rounded-full bg-sky-100/70" />
        <div className="pointer-events-none absolute -bottom-16 -left-20 w-72 h-72 rounded-full border-[24px] border-sky-100/80" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-5 items-center">
            <div className="rounded-t-[5rem] rounded-b-3xl overflow-hidden border-4 border-sky-100 shadow-xl">
              <img
                src="/images/students/student-coding-lab.jpg"
                alt="Student building Python cloud code"
                className="w-full h-64 sm:h-72 object-cover"
              />
            </div>
            <div className="space-y-5 pt-8">
              <div className="rounded-3xl overflow-hidden border-4 border-blue-100 shadow-xl">
                <img
                  src="/images/students/students-celebrating.jpg"
                  alt="Students celebrating certification"
                  className="w-full h-56 object-cover"
                />
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm font-extrabold">Verified Outcomes</p>
                  <p className="text-xs text-sky-100">AICTE certificates + mentor grades</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Designed for Engineering Success
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              From Registration Request to Production Coding Mastery
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Every cohort combines crystal-clear study guides, automated MySQL-backed quizzes, hands-on Python/Full-Stack coding challenges, and direct admin evaluation inside one unified Blue &amp; White portal.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {whyChooseBrainovision.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 hover:border-blue-400 transition-all">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center">
                      0{idx + 1}
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-900">{item.title}</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CURVED LIGHT BLUE BAND: 4-STEP STUDENT JOURNEY */}
      <section className="relative bg-gradient-to-b from-sky-50 via-blue-50/60 to-sky-50 py-20 overflow-hidden border-y border-sky-100">
        <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full border border-sky-200/70" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold text-blue-700 uppercase tracking-widest bg-white px-3.5 py-1 rounded-full border border-sky-200">
              How Admission Works
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
              Seamless Student Onboarding Flow
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Users, step: '01', title: 'Submit Registration', desc: 'Enter Name, Email, Roll No, College details & choose desired programs.' },
              { icon: Clock, step: '02', title: 'Live Waiting Room', desc: 'Track your verification live while the Admin reviews access requests.' },
              { icon: Code2, step: '03', title: 'Labs, Quizzes & Code', desc: 'Unlock interactive lessons, solve coding challenges & take quizzes.' },
              { icon: Award, step: '04', title: 'Earn Certificates', desc: 'Receive Admin grades, mentor feedback & AICTE completion credentials.' }
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.step} className="bg-white rounded-3xl p-6 border border-sky-200 shadow-lg shadow-blue-900/5 relative overflow-hidden">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-md mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-extrabold text-sky-600 uppercase">Step {card.step}</span>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-1">{card.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* LIVE PROGRAMS CATALOG PREVIEW */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold text-blue-700 uppercase tracking-widest bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
                Technical Curricula
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2">
                Featured Industry Cohorts
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-1">
                Synchronized directly with our live MySQL curriculum registry.
              </p>
            </div>
            <button
              onClick={() => setCurrentPage('programs')}
              className="px-5 py-2.5 rounded-full border border-sky-300 bg-sky-50 hover:bg-blue-600 hover:text-white text-blue-700 font-bold text-sm flex items-center gap-2 transition-all self-start"
            >
              <span>View All {programsList.length} Programs</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {programsList.slice(0, 4).map((program) => (
              <ProgramCard
                key={program.id}
                program={program}
                onOpenDetails={onOpenProgramDetails}
                onEnroll={handleGetAccess}
                isEnrolled={user?.enrolledPrograms?.includes(program.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CURVED BOTTOM BLUE WAVE CTA BANNER */}
      <section className="relative bg-gradient-to-r from-sky-500 via-blue-600 to-blue-800 text-white py-20 overflow-hidden">
        <svg viewBox="0 0 1440 70" className="absolute top-0 left-0 w-full h-10 text-white rotate-180" preserveAspectRatio="none">
          <path fill="currentColor" d="M0,24 C360,72 720,0 1080,44 C1260,64 1380,26 1440,14 L1440,70 L0,70 Z" />
        </svg>
        <div className="pointer-events-none absolute -right-20 -bottom-20 w-72 h-72 rounded-full bg-white/10" />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-8 text-center space-y-5">
          <span className="inline-block px-4 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-widest">
            Start Learning Today
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold">
            Ready to Unlock Your Engineering Track?
          </h2>
          <p className="text-sm sm:text-base text-sky-100 max-w-2xl mx-auto">
            Register in under 60 seconds, select your target program, or sign in via OTP if you are an LMS Administrator.
          </p>
          <div className="flex flex-wrap justify-center gap-3.5 pt-2">
            <button
              onClick={() => setCurrentPage('register')}
              className="px-7 py-3.5 rounded-full bg-white text-blue-700 hover:bg-sky-50 font-extrabold text-sm shadow-xl flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" /> Request Student Access
            </button>
            <button
              onClick={() => setCurrentPage('login')}
              className="px-7 py-3.5 rounded-full bg-blue-900/50 border border-white/40 text-white hover:bg-blue-900/70 font-bold text-sm flex items-center gap-2"
            >
              <Terminal className="w-4 h-4" /> Student / Admin OTP Login
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
