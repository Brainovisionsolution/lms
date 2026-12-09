import React, { useState, useMemo } from 'react';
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
  Search,
  Sparkles,
  Users,
  HelpCircle,
  Compass
} from 'lucide-react';
import ProgramCard from '../components/ProgramCard';
import { statistics, whyChooseBrainovision } from '../data/programsData';
import { useAuth } from '../context/AuthContext';

export default function HomePage({ setCurrentPage, onOpenProgramDetails }) {
  const { user, programsList } = useAuth();
  const [heroSearch, setHeroSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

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

  const categories = useMemo(() => {
    return ['All', ...new Set(programsList.map((p) => p.category))];
  }, [programsList]);

  const filteredCohorts = useMemo(() => {
    const q = heroSearch.trim().toLowerCase();
    return programsList.filter((p) => {
      const catOk = activeCategory === 'All' || p.category === activeCategory;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        (p.techStack || []).some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [programsList, heroSearch, activeCategory]);

  const featuredModules = (programsList.find((p) => p.id === 'agentic-ai')?.modules || []).slice(0, 6);

  return (
    <div className="bg-white text-slate-900 overflow-x-hidden">
      {/* 1. GEEKSFORGEEKS-STYLE CENTERED LEARNING HERO + CURVES & WAVES */}
      <section className="relative bg-gradient-to-br from-sky-500 via-blue-600 to-blue-800 text-white pt-12 pb-28 sm:pt-16 sm:pb-32 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/10 border border-white/20" />
        <div className="pointer-events-none absolute top-14 right-10 w-64 h-64 rounded-full border-[28px] border-sky-300/15" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Centered Search & Intent Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 border border-white/30 text-xs font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-white" />
              <span>AICTE &amp; APSCHE Accredited Engineering Portal</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Hello, What Do You Want To{' '}
              <span className="inline-block bg-white text-blue-700 px-3 py-0.5 rounded-2xl shadow-md">
                Master Today?
              </span>
            </h1>

            <p className="text-base sm:text-lg text-sky-50 leading-relaxed max-w-2xl">
              Learn structured AI, RAG, LangChain, Cloud DevOps, and Full Stack Engineering with interactive tutorials, live timed quizzes, and coding challenges graded directly in one workspace.
            </p>

            {/* GfG Signature Prominent Search Input */}
            <div className="bg-white rounded-2xl p-1.5 shadow-2xl shadow-blue-950/30 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-2xl">
              <div className="relative flex-1 flex items-center">
                <Search className="w-5 h-5 text-blue-600 ml-3 flex-shrink-0" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search AI Generalist, RAG, LangChain, AWS, MERN..."
                  className="w-full px-3 py-2.5 text-slate-900 text-sm sm:text-base outline-none bg-transparent"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('courses-directory');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 hover:from-sky-600 hover:to-blue-800 text-white font-extrabold text-sm shadow whitespace-nowrap"
              >
                Explore Tracks
              </button>
            </div>

            {/* Trending Topic Quick Chips */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-sky-100 font-bold">Popular:</span>
              {['Transformers', 'RAG', 'LangChain', 'Python', 'AWS', 'React'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setHeroSearch(tag);
                    document.getElementById('courses-directory')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3 py-1 rounded-full bg-white/15 hover:bg-white text-white hover:text-blue-700 border border-white/30 font-bold transition-all"
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="pt-1 flex flex-wrap gap-3">
              <button
                onClick={handleGetAccess}
                className="px-6 py-3 rounded-full bg-white text-blue-700 hover:bg-sky-50 font-extrabold text-sm shadow-lg flex items-center gap-2"
              >
                <GraduationCap className="w-4 h-4" />
                <span>{user ? 'Go to My Workspace' : 'Apply for Student Access'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage('login')}
                className="px-6 py-3 rounded-full bg-blue-900/40 hover:bg-blue-900/60 border border-white/40 text-white font-bold text-sm"
              >
                Student &amp; Admin OTP Login
              </button>
            </div>
          </div>

          {/* Right Student Visual Frame */}
          <div className="lg:col-span-5 relative flex justify-center">
            <div className="relative w-full max-w-md">
              <div className="absolute -inset-3 rounded-[2.5rem] border-2 border-dashed border-white/35 rotate-2" />
              <div className="relative rounded-[2rem] overflow-hidden border-4 border-white shadow-2xl bg-white">
                <img
                  src="/images/students/hero-students.jpg"
                  alt="Students learning engineering together"
                  className="w-full h-72 object-cover"
                />
                <div className="p-4 bg-sky-50 border-t border-sky-100 flex items-center justify-between text-slate-900">
                  <div>
                    <p className="text-xs font-extrabold text-blue-800 uppercase">Interactive Campus Cohorts</p>
                    <p className="text-xs text-slate-600">Tutorials + Quizzes + Live IDE Tasks</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-bold">500+ Colleges</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* White Flowing Wave */}
        <svg viewBox="0 0 1440 100" className="absolute bottom-0 left-0 w-full h-16 sm:h-20 text-white" preserveAspectRatio="none">
          <path fill="rgba(255,255,255,0.28)" d="M0,44 C300,100 660,10 1020,56 C1220,82 1360,38 1440,22 L1440,100 L0,100 Z" />
          <path fill="currentColor" d="M0,62 C360,115 700,18 1080,68 C1260,92 1380,50 1440,36 L1440,100 L0,100 Z" />
        </svg>
      </section>

      {/* 2. GEEKSFORGEEKS-STYLE 4 LEARNING ACTION PILLARS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 -mt-6 relative z-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: BookOpen, title: 'Read Interactive Guides', desc: 'Step-by-step study notes with diagrams & code labs.', action: () => setCurrentPage('programs') },
            { icon: Code2, title: 'Practice Coding Tasks', desc: 'Solve Admin-assigned coding challenges with feedback.', action: handleGetAccess },
            { icon: HelpCircle, title: 'Attempt Timed Quizzes', desc: 'Auto-graded assessments with detailed explanations.', action: handleGetAccess },
            { icon: Award, title: 'Track Progress & Certs', desc: 'Real MySQL completion tracking & AICTE credentials.', action: handleGetAccess }
          ].map((tile, idx) => {
            const Icon = tile.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={tile.action}
                className="text-left bg-white hover:bg-sky-50/70 rounded-2xl p-5 border border-sky-200 hover:border-blue-500 shadow-lg shadow-blue-900/5 transition-all flex items-start gap-3.5 group"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-700">{tile.title}</h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{tile.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. GEEKSFORGEEKS-STYLE STRUCTURED TUTORIAL ROADMAP + STUDENT LAB PHOTO */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Curated Topic Index (GfG Sidebar Feel) */}
          <div className="lg:col-span-5 bg-sky-50/60 rounded-3xl border border-sky-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-sky-200 pb-3">
              <div>
                <span className="text-xs font-extrabold text-blue-700 uppercase tracking-wider">Featured Track</span>
                <h2 className="text-xl font-extrabold text-slate-900">AI Generalist Learning Path</h2>
              </div>
              <Compass className="w-6 h-6 text-blue-600" />
            </div>

            <div className="space-y-2.5">
              {featuredModules.map((mod, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (mod.url && user?.approvalStatus === 'approved') {
                      window.location.href = mod.url;
                    } else {
                      onOpenProgramDetails('agentic-ai');
                    }
                  }}
                  className="w-full text-left bg-white hover:bg-blue-600 hover:text-white p-3.5 rounded-2xl border border-sky-200 transition-all flex items-center justify-between gap-3 group shadow-sm"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-extrabold text-sky-600 group-hover:text-sky-100 uppercase block">
                      {mod.moduleNumber}
                    </span>
                    <p className="text-sm font-bold text-slate-900 group-hover:text-white truncate">{mod.title}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-blue-600 group-hover:text-white flex-shrink-0" />
                </button>
              ))}
            </div>

            <button
              onClick={() => onOpenProgramDetails('agentic-ai')}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow"
            >
              View Complete 24-Module Syllabus (8 Phases)
            </button>
          </div>

          {/* Right Student Visual & Code Showcase */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
              <div className="rounded-t-[4rem] rounded-b-3xl overflow-hidden border-4 border-sky-100 shadow-xl">
                <img src="/images/students/student-coding-lab.jpg" alt="Student coding workspace" className="w-full h-60 object-cover" />
              </div>
              <div className="rounded-3xl overflow-hidden border-4 border-blue-100 shadow-xl">
                <img src="/images/students/students-celebrating.jpg" alt="Students celebrating success" className="w-full h-60 object-cover" />
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-sky-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" /> Built-In Coding Practice + Instant Evaluation
                </span>
                <span className="text-xs font-bold text-slate-500">4 Key Advantages</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {whyChooseBrainovision.map((item, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-sky-50/50 border border-sky-100">
                    <h3 className="font-extrabold text-sm text-blue-950">{item.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FILTERABLE COURSES DIRECTORY (GEEKSFORGEEKS CATALOG FEEL) */}
      <section id="courses-directory" className="py-16 bg-gradient-to-b from-sky-50/70 via-blue-50/30 to-white border-t border-sky-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold text-blue-700 uppercase tracking-widest bg-white px-3 py-1 rounded-full border border-sky-200">
                Course Directory
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2">
                Courses &amp; Certification Tracks
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    activeCategory === cat
                      ? 'bg-blue-600 text-white shadow'
                      : 'bg-white text-blue-800 border border-sky-200 hover:bg-sky-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredCohorts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-sky-200 p-10 text-center space-y-3">
              <p className="font-bold text-slate-800">No cohorts match &ldquo;{heroSearch}&rdquo;.</p>
              <button
                onClick={() => { setHeroSearch(''); setActiveCategory('All'); }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredCohorts.map((program) => (
                <ProgramCard
                  key={program.id}
                  program={program}
                  onOpenDetails={onOpenProgramDetails}
                  onEnroll={handleGetAccess}
                  isEnrolled={user?.enrolledPrograms?.includes(program.id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. METRICS + ONBOARDING STEPS WAVE FOOTER CALLOUT */}
      <section className="relative bg-gradient-to-r from-sky-500 via-blue-600 to-blue-800 text-white py-16 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10 relative z-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statistics.map((stat, i) => (
              <div key={i} className="p-4 rounded-2xl bg-white/15 border border-white/25 text-center">
                <p className="text-2xl sm:text-3xl font-extrabold">{stat.value}</p>
                <p className="text-xs sm:text-sm text-sky-100 font-semibold mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="bg-white/10 backdrop-blur rounded-3xl border border-white/25 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h3 className="text-2xl font-extrabold">Ready to Join the Next Engineering Cohort?</h3>
              <p className="text-sm text-sky-100">
                Register with your Roll No &amp; College &rarr; Enter the Live Waiting Room &rarr; Start Learning &amp; Coding!
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleGetAccess}
                className="px-6 py-3 rounded-full bg-white text-blue-700 hover:bg-sky-50 font-extrabold text-sm shadow-xl"
              >
                {user ? 'Open Workspace' : 'Register Now'}
              </button>
              <button
                onClick={() => setCurrentPage('login')}
                className="px-6 py-3 rounded-full bg-blue-900/50 border border-white/40 text-white font-bold text-sm"
              >
                Admin / Student Login
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
