import React from 'react';
import { Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Footer({ setCurrentPage, onSelectProgram }) {
  const { programsList } = useAuth();
  const currentYear = new Date().getFullYear();

  const handleNav = (pageId) => {
    setCurrentPage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative bg-gradient-to-b from-blue-700 via-blue-800 to-blue-950 text-sky-50 overflow-hidden">
      <div className="border-b border-white/15 bg-blue-600/80 py-5">
        <div className="w-full px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold text-white">Officially Recognized by AICTE &amp; APSCHE</p>
              <p className="text-xs text-sky-100">Partnered with 500+ Indian engineering colleges for industry skill cohorts</p>
            </div>
          </div>
          <span className="text-xs font-bold uppercase tracking-wider bg-white/15 border border-white/30 px-3.5 py-1.5 rounded-full">
            ISO 9001:2015 Certified LMS
          </span>
        </div>
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-12 max-w-7xl mx-auto py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center gap-3">
            <img src="/brainovision-logo.png" alt="Brainovision Solutions" className="h-11 w-auto bg-white rounded-xl p-1.5" />
            <div>
              <p className="text-lg font-extrabold text-white">Brainovision Solutions</p>
              <p className="text-xs text-sky-200">India Pvt. Ltd.</p>
            </div>
          </div>
          <p className="text-sky-100 leading-relaxed max-w-md">
            Headquartered in HITEC City, Hyderabad, Brainovision delivers verified engineering tracks across AI, Cloud DevOps, and Full Stack systems.
          </p>
          <div className="space-y-1.5 text-xs text-sky-100">
            <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> Cyber Hills, HITEC City, Hyderabad - 500081</p>
            <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> it@brainovision.in / support@brainovision.in</p>
            <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> +91 90590 99912</p>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="font-extrabold uppercase tracking-wider text-xs text-sky-200">Portal Access</p>
          <ul className="space-y-2 text-sky-100">
            <li><button onClick={() => handleNav('home')} className="hover:text-white">Home Showcase</button></li>
            <li><button onClick={() => handleNav('programs')} className="hover:text-white">Programs Catalog</button></li>
            <li><button onClick={() => handleNav('register')} className="hover:text-white">Student Access Request</button></li>
            <li><button onClick={() => handleNav('login')} className="hover:text-white">Student &amp; Admin OTP Login</button></li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-extrabold uppercase tracking-wider text-xs text-sky-200">Live Cohorts</p>
          <ul className="space-y-1.5 text-sky-100">
            {programsList.slice(0, 6).map((p) => (
              <li key={p.id}>
                <button onClick={() => onSelectProgram(p.id)} className="hover:text-white text-left">
                  {p.shortName}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-sky-200">
        &copy; {currentYear} Brainovision Solutions India Pvt. Ltd. All rights reserved.
      </div>
    </footer>
  );
}
