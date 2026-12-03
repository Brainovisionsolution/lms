import React, { useState, useMemo } from 'react';
import { Search, CheckCircle2, ShieldCheck } from 'lucide-react';
import ProgramCard from '../components/ProgramCard';
import { useAuth } from '../context/AuthContext';

export default function ProgramsPage({ onOpenProgramDetails, setCurrentPage }) {
  const { user, programsList } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = new Set(programsList.map((p) => p.category));
    return ['All', ...unique];
  }, [programsList]);

  const filteredPrograms = useMemo(() => {
    return programsList.filter((program) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        program.title.toLowerCase().includes(q) ||
        program.shortName.toLowerCase().includes(q) ||
        program.tagline.toLowerCase().includes(q) ||
        (program.techStack || []).some((t) => t.toLowerCase().includes(q));
      const matchesCategory = selectedCategory === 'All' || program.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [programsList, searchQuery, selectedCategory]);

  const handleEnroll = () => {
    if (user?.role === 'student' && user?.approvalStatus === 'approved') {
      setCurrentPage('dashboard');
    } else if (user?.role === 'student') {
      setCurrentPage('waiting-room');
    } else {
      setCurrentPage('register');
    }
  };

  return (
    <div className="pb-20 space-y-10 bg-gradient-to-b from-sky-50/40 via-white to-white">
      <section className="relative bg-gradient-to-r from-sky-500 via-blue-600 to-blue-700 text-white pt-14 pb-20 overflow-hidden">
        <div className="w-full px-4 sm:px-8 lg:px-12 text-center max-w-4xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/30 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" /> Live Curriculum Catalog
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Academic Engineering Programs</h1>
          <p className="text-base sm:text-lg text-sky-50 max-w-2xl mx-auto">
            Browse live programs managed in MySQL. Submit your registration to request access to any cohort track.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-5 text-sm text-sky-100">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-white" /> {programsList.length} Tracks Available</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-white" /> Quizzes &amp; Coding Labs</span>
          </div>
        </div>
        <svg viewBox="0 0 1440 60" className="absolute bottom-0 left-0 w-full h-10 text-white" preserveAspectRatio="none">
          <path fill="currentColor" d="M0,28 C360,70 720,0 1080,38 C1260,55 1380,25 1440,14 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <section className="w-full px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl p-4 border border-sky-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic or stack..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  selectedCategory === cat
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-sm'
                    : 'bg-sky-50 text-blue-700 hover:bg-sky-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredPrograms.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              onOpenDetails={onOpenProgramDetails}
              onEnroll={handleEnroll}
              isEnrolled={user?.enrolledPrograms?.includes(program.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
