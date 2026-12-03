import React, { useState } from 'react';
import {
  UserPlus,
  User,
  Mail,
  Phone,
  School,
  BookOpen,
  Lock,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Hash,
  MapPin,
  Globe,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage({ setCurrentPage, onShowToast }) {
  const { registerStudent, programsList } = useAuth();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    rollNo: '',
    collegeName: '',
    phone: '',
    degree: 'B.Tech',
    branch: 'Computer Science & Engineering (CSE)',
    yearOfStudy: '3rd Year',
    city: '',
    state: '',
    githubUrl: '',
    bio: '',
    requestedPrograms: ['agentic-ai'],
    password: '',
    confirmPassword: '',
    agreeTerms: true
  });

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const toggleProgram = (programId) => {
    setFormData((prev) => {
      const exists = prev.requestedPrograms.includes(programId);
      const next = exists
        ? prev.requestedPrograms.filter((id) => id !== programId)
        : [...prev.requestedPrograms, programId];
      return { ...prev, requestedPrograms: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.fullName.trim()) return setError('Please enter your full name.');
    if (!formData.email.trim() || !formData.email.includes('@')) return setError('Please enter a valid email address.');
    if (!formData.rollNo.trim()) return setError('Please enter your college Roll Number / Hall Ticket ID.');
    if (!formData.collegeName.trim()) return setError('Please enter your engineering college or university name.');
    if (!formData.phone.trim()) return setError('Please enter your mobile number.');
    if (formData.requestedPrograms.length === 0) return setError('Select at least one program you want LMS access for.');
    if (formData.password.length < 6) return setError('Password must be at least 6 characters.');
    if (formData.password !== formData.confirmPassword) return setError('Passwords do not match.');
    if (!formData.agreeTerms) return setError('Please accept the Brainovision Academic Code of Conduct.');

    setSubmitting(true);
    try {
      await registerStudent({
        fullName: formData.fullName,
        email: formData.email,
        rollNo: formData.rollNo,
        collegeName: formData.collegeName,
        phone: formData.phone,
        degree: formData.degree,
        branch: formData.branch,
        yearOfStudy: formData.yearOfStudy,
        city: formData.city,
        state: formData.state,
        githubUrl: formData.githubUrl,
        bio: formData.bio,
        requestedPrograms: formData.requestedPrograms,
        password: formData.password
      });
      if (onShowToast) onShowToast('Access request submitted! You are now in the Waiting Room.');
      setCurrentPage('waiting-room');
    } catch (err) {
      setError(err.message || 'Unable to submit registration request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative bg-gradient-to-b from-sky-50/70 via-white to-blue-50/40 py-10 px-4 sm:px-8 lg:px-12 overflow-hidden">
      {/* Decorative blue circles */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-sky-200/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 -left-24 w-72 h-72 rounded-full bg-blue-200/30 blur-3xl" />

      <div className="relative max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-sky-200 shadow-2xl shadow-blue-900/10 bg-white">
        {/* Left Brand & Onboarding Guide */}
        <div className="lg:col-span-4 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-800 text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-14 -top-14 w-52 h-52 rounded-full border-[24px] border-white/10" />
          <div className="absolute -left-12 bottom-10 w-44 h-44 rounded-full bg-sky-300/20" />

          <div className="relative z-10 space-y-5">
            <div className="flex items-center gap-3">
              <img
                src="/brainovision-logo.png"
                alt="Brainovision Solutions"
                className="h-11 w-auto object-contain bg-white rounded-xl p-1.5 shadow-md"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-sky-100">Student Onboarding</p>
                <p className="text-base font-extrabold text-white">LMS Access Request</p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border-2 border-white/30 shadow-lg">
              <img
                src="/images/students/student-coding-lab.jpg"
                alt="Brainovision engineering student"
                className="w-full h-44 object-cover"
              />
            </div>

            <h2 className="text-2xl font-extrabold leading-snug">
              Request Verified Access to Your Engineering Program
            </h2>
            <p className="text-sm text-sky-50 leading-relaxed">
              Complete your college registration details and select your program track. Once submitted, your profile enters the <strong>LMS Waiting Room</strong> for quick Admin verification.
            </p>

            <div className="space-y-3 pt-3 border-t border-white/20 text-sm">
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">1</span>
                <span>Submit your Name, Email, Roll No, College & desired Program(s).</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">2</span>
                <span>Wait in the live LMS Waiting Room while Admin approves access.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">3</span>
                <span>Unlock interactive lessons, Quizzes, Coding Challenges & Certificates.</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 mt-6 border-t border-white/20 text-xs text-sky-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-white flex-shrink-0" />
            <span>Protected MySQL Institutional Registry</span>
          </div>
        </div>

        {/* Right Form */}
        <div className="lg:col-span-8 p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6 pb-4 border-b border-sky-100">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Student LMS Registration</h1>
              <p className="text-sm text-slate-600 mt-1">
                Submit accurate collegiate details for immediate verification and Waiting Room activation.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-blue-700 text-xs font-bold">
              <Clock className="w-3.5 h-3.5" /> Waiting Room Flow Active
            </span>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Row 1: Full Name + Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Full Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="e.g. ananya@college.edu.in"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Roll No + Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">College Roll Number *</label>
                <div className="relative">
                  <Hash className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="rollNo"
                    value={formData.rollNo}
                    onChange={handleChange}
                    placeholder="e.g. 22JNTUH05A1"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm uppercase focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Mobile / WhatsApp Number *</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                  />
                </div>
              </div>
            </div>

            {/* Row 3: College Name */}
            <div>
              <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">College / University Name *</label>
              <div className="relative">
                <School className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="collegeName"
                  value={formData.collegeName}
                  onChange={handleChange}
                  placeholder="e.g. JNTU College of Engineering Hyderabad"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                />
              </div>
            </div>

            {/* Row 4: Degree, Branch, Year */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Degree *</label>
                <select
                  name="degree"
                  value={formData.degree}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:border-blue-600"
                >
                  <option>B.Tech</option>
                  <option>B.E</option>
                  <option>M.Tech</option>
                  <option>MCA</option>
                  <option>BCA</option>
                  <option>B.Sc (CS / IT)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Department / Branch *</label>
                <input
                  type="text"
                  name="branch"
                  value={formData.branch}
                  onChange={handleChange}
                  placeholder="CSE / AI & ML / ECE"
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Year / Semester *</label>
                <select
                  name="yearOfStudy"
                  value={formData.yearOfStudy}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-sm bg-white focus:outline-none focus:border-blue-600"
                >
                  <option>1st Year</option>
                  <option>2nd Year</option>
                  <option>3rd Year</option>
                  <option>Final Year (4th Year)</option>
                  <option>Graduated (2025/2026)</option>
                </select>
              </div>
            </div>

            {/* Row 5: City, State, GitHub */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">City</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Hyderabad"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="Telangana"
                  className="w-full px-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">GitHub / Portfolio URL</label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    name="githubUrl"
                    value={formData.githubUrl}
                    onChange={handleChange}
                    placeholder="https://github.com/..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            {/* Program Multi-Selection */}
            <div className="bg-sky-50/70 rounded-2xl p-4 border border-sky-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  Select Program(s) for LMS Access *
                </label>
                <span className="text-xs font-semibold text-blue-700">
                  {formData.requestedPrograms.length} selected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {programsList.map((prog) => {
                  const selected = formData.requestedPrograms.includes(prog.id);
                  return (
                    <button
                      type="button"
                      key={prog.id}
                      onClick={() => toggleProgram(prog.id)}
                      className={`text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 ${selected
                        ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-white border-sky-200 text-slate-800 hover:border-blue-400'
                        }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 flex-shrink-0 mt-0.5 ${selected ? 'text-white' : 'text-sky-300'
                          }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-snug truncate">{prog.shortName}</p>
                        <p className={`text-xs truncate ${selected ? 'text-sky-100' : 'text-slate-500'}`}>
                          {prog.duration} &bull; {prog.category}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Password Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Create Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">Confirm Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                name="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
                className="mt-1 rounded border-sky-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                I confirm my collegiate details are accurate and agree to abide by the Brainovision Solutions Academic Code of Conduct.
              </span>
            </label>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-blue-700 hover:from-sky-600 hover:to-blue-800 text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>{submitting ? 'Submitting Request...' : 'Submit Registration Request'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-sm text-slate-600">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => setCurrentPage('login')}
                  className="text-blue-700 font-bold hover:underline"
                >
                  Sign In / Check Status
                </button>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
