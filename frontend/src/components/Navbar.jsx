import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Menu, X, LogOut, LogIn, UserPlus, ShieldCheck, KeyRound, Clock, LayoutDashboard } from 'lucide-react';

export default function Navbar({ currentPage, setCurrentPage }) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'programs', label: 'Programs' },
    { id: 'about', label: 'About Us' }
  ];

  const handleNavClick = (pageId) => {
    setCurrentPage(pageId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-sky-200 text-slate-900 shadow-sm font-sans">
      <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-blue-700 text-xs sm:text-sm px-4 py-1.5 text-white">
        <div className="w-full px-2 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
            <span className="font-semibold">Brainovision Solutions India Pvt. Ltd. &bull; AICTE &amp; APSCHE Partner</span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-sky-100 text-xs">
            <span>HITEC City, Hyderabad</span>
            <span>support@brainovision.in</span>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between h-20">
          <div onClick={() => handleNavClick('home')} className="flex items-center gap-3 cursor-pointer">
            <img
              src="/brainovision-logo.png"
              alt="Brainovision Solutions"
              className="h-12 w-auto object-contain bg-white rounded-xl px-2 py-1 border border-sky-200 shadow-sm"
            />
            <div className="flex flex-col">
              <span className="px-2 py-0.5 rounded text-xs font-extrabold bg-sky-50 text-blue-700 border border-sky-200 tracking-widest uppercase w-fit">
                LMS Portal
              </span>
              <span className="text-xs font-semibold text-slate-500 mt-0.5 uppercase tracking-wider">
                Student &amp; Admin Workspace
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  currentPage === link.id
                    ? 'text-blue-700 bg-sky-50 border border-sky-200'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-sky-50'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <>
                {user.role === 'admin' ? (
                  <button
                    onClick={() => handleNavClick('admin')}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white text-sm font-bold flex items-center gap-1.5 shadow"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Admin Control Center</span>
                  </button>
                ) : user.approvalStatus === 'approved' ? (
                  <button
                    onClick={() => handleNavClick('dashboard')}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white text-sm font-bold flex items-center gap-1.5 shadow"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>{user.fullName} (Dashboard)</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleNavClick('waiting-room')}
                    className="px-4 py-2 rounded-xl bg-sky-100 border border-sky-300 text-blue-800 text-sm font-bold flex items-center gap-1.5"
                  >
                    <Clock className="w-4 h-4" />
                    <span>Waiting Room ({user.approvalStatus})</span>
                  </button>
                )}

                <button
                  onClick={() => { logout(); handleNavClick('home'); }}
                  className="p-2.5 rounded-xl border border-sky-200 text-slate-600 hover:text-blue-700 hover:bg-sky-50"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleNavClick('login')}
                  className="px-4 py-2 rounded-xl border border-sky-200 text-blue-700 hover:bg-sky-50 font-bold text-sm flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In / Admin OTP</span>
                </button>
                <button
                  onClick={() => handleNavClick('register')}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-sm flex items-center gap-1.5 shadow-md"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Request Student Access</span>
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
