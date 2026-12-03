import React from 'react';
import { 
  Building2, 
  ShieldCheck, 
  Target, 
  Compass, 
  MapPin, 
  Award,
  Users
} from 'lucide-react';

export default function AboutPage({ setCurrentPage }) {
  const milestones = [
    { year: '2014', title: 'Established in Hyderabad', desc: 'Founded in HITEC City to provide industry skill programs for engineering institutions.' },
    { year: '2018', title: 'AICTE Collaboration', desc: 'Conducted national Faculty Development Programs training 20,000+ engineering educators.' },
    { year: '2021', title: 'Statewide University MoUs', desc: 'Established partnerships with over 500 engineering institutions across India.' },
    { year: '2024+', title: 'Next-Gen LMS Rollout', desc: 'Launched modern LMS offering hands-on Generative AI, Cloud DevOps, and Full Stack training.' }
  ];

  return (
    <div className="pb-16 space-y-14 font-sans">
      
      {/* HEADER SECTION WITH HERO IMAGE */}
      <section className="relative bg-gradient-to-br from-sky-500 via-blue-600 to-blue-700 text-white py-16 sm:py-20 border-b border-sky-300/40 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80" 
            alt="Brainovision headquarters"
            className="w-full h-full object-cover opacity-15"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-sky-500/95 via-blue-600/90 to-blue-700/95" />
        </div>

        <div className="relative z-10 w-full px-4 sm:px-8 lg:px-12 text-center max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white/15 border border-white/30 text-white text-sm font-semibold mb-4 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>Brainovision Solutions India Pvt. Ltd.</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Engineering Skill Development Since 2014
          </h1>

          <p className="mt-3 text-base sm:text-lg text-sky-50 leading-relaxed max-w-2xl mx-auto">
            Headquartered in HITEC City, Hyderabad, Brainovision Solutions bridges collegiate engineering curricula with modern software development practices.
          </p>
        </div>
      </section>

      {/* MISSION & VISION */}
      <section className="w-full px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          
          <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200">
            <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-400/30 text-blue-600 flex items-center justify-center mb-4">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Our Mission</h3>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              To provide undergraduate engineering students with verified, project-backed technical instruction in emerging domains, accelerating workplace readiness and industry employability.
            </p>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-300 text-slate-800 flex items-center justify-center mb-4">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Our Vision</h3>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              To be India's benchmark technological education partner, maintaining accredited institutional alliances and cultivating software engineers across artificial intelligence, cloud, and modern web systems.
            </p>
          </div>

        </div>

        {/* INSTITUTIONAL PILLARS */}
        <div className="bg-slate-100/80 rounded-2xl p-6 sm:p-8 border border-slate-200 mb-12">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-sm font-bold text-blue-600 uppercase tracking-wider">Accredited Operations</span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">Core Operational Standards</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <ShieldCheck className="w-6 h-6 text-sky-500 mb-2.5" />
              <h4 className="font-bold text-slate-900 text-sm mb-1">AICTE Alignment</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Formally recognized under technical education initiatives, supporting student academic credit recommendations.
              </p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <Users className="w-6 h-6 text-sky-500 mb-2.5" />
              <h4 className="font-bold text-slate-900 text-sm mb-1">Faculty & Student Training</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Trained over 20,000 professors and 150,000 students across 500+ affiliated engineering colleges.
              </p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <Award className="w-6 h-6 text-sky-500 mb-2.5" />
              <h4 className="font-bold text-slate-900 text-sm mb-1">ISO 9001:2015 Quality</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Audited curriculum delivery standards with verified completion certificates and evaluation frameworks.
              </p>
            </div>
          </div>
        </div>

        {/* MILESTONE TIMELINE */}
        <div className="mb-12">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="text-sm font-bold text-blue-600 uppercase tracking-wider">Institutional Growth</span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">Key Organizational Milestones</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {milestones.map((m, i) => (
              <div key={i} className="bg-white p-5 rounded-xl border border-slate-200">
                <span className="text-sm font-bold px-2.5 py-0.5 rounded bg-sky-50 text-blue-600 border border-sky-400/30 inline-block mb-2.5">
                  {m.year}
                </span>
                <h4 className="text-sm font-bold text-slate-900 mb-1">{m.title}</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* HEADQUARTERS LOCATION CARD */}
        <div className="bg-gradient-to-r from-sky-600 to-blue-700 text-white text-white p-6 sm:p-8 rounded-xl border border-sky-300/40 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 text-sky-500 text-sm font-bold uppercase tracking-wider">
              <MapPin className="w-4 h-4" />
              <span>Headquarters</span>
            </div>
            <h4 className="text-lg font-bold text-white">Brainovision Solutions India Pvt. Ltd.</h4>
            <p className="text-sm text-sky-50 max-w-xl leading-relaxed">
              Cyber Hills, HITEC City, Hyderabad, Telangana - 500081.<br />
              Email: <strong>support@brainovision.in</strong> | Phone: <strong>+91 90590 99912</strong>
            </p>
          </div>

          <button
            onClick={() => setCurrentPage('programs')}
            className="px-6 py-3 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-sm whitespace-nowrap transition-all shadow-sm"
          >
            Explore Programs
          </button>
        </div>

      </section>

    </div>
  );
}
