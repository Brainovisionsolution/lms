import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Menu,
  X,
  LogOut,
  LogIn,
  UserPlus,
  ShieldCheck,
  KeyRound,
  Clock,
  LayoutDashboard,
  Search,
  ChevronRight
} from 'lucide-react';

export default function Navbar({ currentPage, setCurrentPage, onSelectProgram }) {
  const { user, logout, programsList } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'programs', label: 'Courses' },
    { id: 'about', label: 'About' }
  ];

  const quickTopics = [
    { label: 'AI Generalist (24M)', action: () => onSelectProgram && onSelectProgram('agentic-ai') },
    { label: 'Gen AI & LLMs', action: () => onSelectProgram && onSelectProgram('gen-ai') },
    { label: 'Python AI / ML / DL', action: () => onSelectProgram && onSelectProgram('python-ai-ml-dl') },
    { label: 'Python Data Science', action: () => onSelectProgram && onSelectProgram('python-ds') },
    { label: 'Python Variables', url: '/agentic-ai/module-2/part2.html' },
    { label: 'NLP & Embeddings', url: '/agentic-ai/module-6/part1.html' },
    { label: 'Transformers & LLMs', url: '/agentic-ai/module-7/part1.html' },
    { label: 'Agents From Scratch', url: '/agentic-ai/module-10/part1.html' },
    { label: 'RAG & Agentic RAG', url: '/agentic-ai/module-14/part1.html' },
    { label: 'AWS & DevOps', action: () => onSelectProgram && onSelectProgram('aws-devops') },
    { label: 'MERN Stack (7M)', action: () => onSelectProgram && onSelectProgram('mern-stack') },
    { label: 'HTML / CSS / JS', url: '/mern-stack/module-1/part1.html' },
    { label: 'Java Full Stack (5M)', action: () => onSelectProgram && onSelectProgram('java-fullstack') }
  ];

  const searchResults = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    for (const p of programsList) {
      if (
        p.title.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        (p.techStack || []).some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({ type: 'Course', title: p.title, sub: `${p.category} • ${p.duration}`, id: p.id });
      }
      for (const m of p.modules || []) {
        if (m.title.toLowerCase().includes(q)) {
          results.push({ type: 'Module', title: `${m.moduleNumber}: ${m.title}`, sub: p.shortName, id: p.id, url: m.url });
        }
      }
    }
    return results.slice(0, 7);
  }, [navSearch, programsList]);

  const handleNavClick = (pageId) => {
    setCurrentPage(pageId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-sky-200 text-slate-900 shadow-sm font-sans">
      {/* Slim Top Institutional Strip */}
      <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-blue-700 text-xs px-4 py-1 text-white">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
            <span className="font-semibold">Brainovision LMS &bull; AICTE &amp; APSCHE Partner</span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-sky-100">
            <span>support@brainovision.in</span>
            <span>Admin: it@brainovision.in</span>
          </div>
        </div>
      </div>

      {/* Main Nav Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <div onClick={() => handleNavClick('home')} className="flex items-center gap-2.5 cursor-pointer flex-shrink-0">
            <img
              src="/brainovision-logo.png"
              alt="Brainovision Solutions"
              className="h-10 w-auto object-contain bg-white rounded-xl px-1.5 py-0.5 border border-sky-200 shadow-sm"
            />
            <div className="hidden sm:flex flex-col">
              <span className="text-sm font-extrabold text-blue-900 leading-tight">Brainovision</span>
              <span className="text-[11px] font-bold text-sky-600 uppercase tracking-wider leading-tight">Learn &bull; Practice</span>
            </div>
          </div>

          {/* Primary Nav */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
                  currentPage === link.id
                    ? 'text-blue-700 bg-sky-50 border border-sky-200'
                    : 'text-slate-700 hover:text-blue-700 hover:bg-sky-50'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* GfG-Style Instant Search Bar */}
          <div className="relative flex-1 max-w-md hidden md:block">
            <Search className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={navSearch}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Search courses, RAG, Transformers, Python, AWS..."
              className="w-full pl-9 pr-4 py-2 rounded-full border border-sky-200 bg-sky-50/50 focus:bg-white text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200 transition-all"
            />

            {searchFocused && navSearch.trim() && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl border border-sky-200 shadow-2xl overflow-hidden z-50">
                {searchResults.length === 0 ? (
                  <p className="p-3.5 text-xs text-slate-500">No matching courses or modules found.</p>
                ) : (
                  searchResults.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={() => {
                        setNavSearch('');
                        if (item.url && user?.approvalStatus === 'approved') {
                          window.location.href = item.url;
                        } else if (onSelectProgram) {
                          onSelectProgram(item.id);
                        }
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-sky-50 border-b border-sky-100 last:border-0 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">{item.sub}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-blue-800 text-[10px] font-bold flex-shrink-0">
                        {item.type}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Auth Actions */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            {user ? (
              <>
                {user.role === 'admin' ? (
                  <button
                    onClick={() => handleNavClick('admin')}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-sky-500 to-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Admin Console</span>
                  </button>
                ) : user.approvalStatus === 'approved' ? (
                  <button
                    onClick={() => handleNavClick('dashboard')}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-sky-500 to-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Workspace</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleNavClick('waiting-room')}
                    className="px-3.5 py-2 rounded-full bg-sky-100 border border-sky-300 text-blue-800 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Waiting Room</span>
                  </button>
                )}

                <button
                  onClick={() => { logout(); handleNavClick('home'); }}
                  className="p-2 rounded-full border border-sky-200 text-slate-600 hover:text-blue-700 hover:bg-sky-50"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleNavClick('login')}
                  className="px-4 py-2 rounded-full border border-sky-300 text-blue-700 hover:bg-sky-50 font-bold text-xs flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  onClick={() => handleNavClick('register')}
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Register</span>
                </button>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl border border-sky-200 text-blue-700"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* GeeksforGeeks-Style Horizontal Topic Sub-Nav Bar */}
      {(currentPage === 'home' || currentPage === 'programs') && (
        <div className="bg-sky-50/90 border-t border-sky-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-extrabold text-blue-800 uppercase tracking-wider flex items-center gap-1 flex-shrink-0 pr-2 border-r border-sky-200">
              Explore <ChevronRight className="w-3 h-3" />
            </span>
            {quickTopics.map((topic, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (topic.action) {
                    topic.action();
                  } else if (topic.url && user?.approvalStatus === 'approved') {
                    window.location.href = topic.url;
                  } else {
                    handleNavClick('programs');
                  }
                }}
                className="px-3 py-1 rounded-full bg-white hover:bg-blue-600 text-slate-700 hover:text-white border border-sky-200 text-xs font-bold whitespace-nowrap transition-all shadow-sm"
              >
                {topic.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-sky-100 bg-white px-4 py-4 space-y-2">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.id)}
              className="w-full text-left px-3 py-2 rounded-xl font-bold text-sm text-slate-700 hover:bg-sky-50"
            >
              {link.label}
            </button>
          ))}
          {!user ? (
            <div className="pt-2 space-y-2 border-t border-sky-100">
              <button onClick={() => handleNavClick('login')} className="w-full py-2.5 rounded-xl border border-sky-200 text-blue-700 font-bold text-sm">
                Sign In / Admin OTP
              </button>
              <button onClick={() => handleNavClick('register')} className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm">
                Request Student Access
              </button>
            </div>
          ) : (
            <div className="pt-2 space-y-2 border-t border-sky-100">
              <button
                onClick={() => handleNavClick(user.role === 'admin' ? 'admin' : user.approvalStatus === 'approved' ? 'dashboard' : 'waiting-room')}
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm"
              >
                Open Workspace
              </button>
              <button onClick={() => { logout(); handleNavClick('home'); }} className="w-full py-2 rounded-xl border border-sky-200 text-slate-600 text-sm font-bold">
                Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
