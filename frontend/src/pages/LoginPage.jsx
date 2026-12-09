import React, { useState, useEffect } from 'react';
import {
  LogIn,
  Mail,
  Lock,
  ShieldCheck,
  AlertCircle,
  KeyRound,
  Send,
  GraduationCap,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage({ setCurrentPage, onShowToast, initialTab = 'student' }) {
  const { loginStudent, sendAdminOtp, verifyAdminOtp } = useAuth();

  const [mode, setMode] = useState(initialTab); // 'student' | 'admin'

  // Student form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Admin OTP state
  const [adminEmail, setAdminEmail] = useState('it@brainovision.in');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpBanner, setOtpBanner] = useState(null);
  const [timeLeftSec, setTimeLeftSec] = useState(0);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!otpSent || timeLeftSec <= 0) return undefined;
    const timer = setInterval(() => {
      setTimeLeftSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSent, timeLeftSec]);

  const formatTimer = (sec) => {
    const mins = String(Math.floor(sec / 60)).padStart(2, '0');
    const rem = String(sec % 60).padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      return setError('Enter your Email or Roll Number and password.');
    }

    setLoading(true);
    try {
      const res = await loginStudent(identifier, password);
      if (res.user.approvalStatus === 'approved') {
        if (onShowToast) onShowToast(`Welcome back, ${res.user.fullName}!`);
        setCurrentPage('dashboard');
      } else {
        if (onShowToast) onShowToast('Opened your live LMS Waiting Room.');
        setCurrentPage('waiting-room');
      }
    } catch (err) {
      setError(err.message || 'Invalid login credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setOtpBanner(null);

    if (adminEmail.trim().toLowerCase() !== 'it@brainovision.in') {
      return setError('Admin access is strictly locked to it@brainovision.in');
    }

    setLoading(true);
    try {
      const res = await sendAdminOtp(adminEmail.trim().toLowerCase());
      setOtpSent(true);
      setOtpCode('');
      setOtpBanner(res);
      setTimeLeftSec(res.expiresInSeconds || 120);
      if (onShowToast) onShowToast('6-digit OTP emailed to it@brainovision.in (valid 2 mins).');
    } catch (err) {
      setError(err.message || 'Unable to send Admin OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (timeLeftSec <= 0) {
      return setError('This OTP has expired after 2 minutes. Click Resend to get a new OTP.');
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      return setError('Please enter the 6-digit numeric OTP from your email.');
    }

    setLoading(true);
    try {
      await verifyAdminOtp(adminEmail.trim().toLowerCase(), otpCode.trim());
      if (onShowToast) onShowToast('Admin OTP verified! Welcome to Control Center.');
      setCurrentPage('admin');
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative bg-gradient-to-b from-sky-50/70 via-white to-blue-50/40 py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-sky-200/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-80 h-80 rounded-full bg-blue-200/40 blur-3xl" />

      <div className="relative max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden border border-sky-200 shadow-2xl shadow-blue-900/10 bg-white">
        {/* Left Visual Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-sky-500 via-blue-600 to-blue-800 text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-14 -bottom-14 w-56 h-56 rounded-full border-[26px] border-white/10" />

          <div className="relative z-10 flex items-center gap-3">
            <img src="/brainovision-logo.png" alt="Brainovision" className="h-10 w-auto bg-white rounded-xl p-1.5 shadow-sm" />
            <div>
              <p className="text-xs uppercase tracking-widest text-sky-100 font-bold">Brainovision Portal</p>
              <p className="text-base font-extrabold">Secure Authentication</p>
            </div>
          </div>

          <div className="relative z-10 my-8 space-y-4">
            <div className="rounded-2xl overflow-hidden border-2 border-white/30 shadow-lg">
              <img src="/images/students/hero-students.jpg" alt="Students collaborating" className="w-full h-44 object-cover" />
            </div>

            <h3 className="text-2xl font-extrabold leading-snug">
              {mode === 'admin'
                ? 'Administrator OTP Security Verification'
                : 'Student Portal & Live Waiting Room Access'}
            </h3>
            <p className="text-sm text-sky-50 leading-relaxed">
              {mode === 'admin'
                ? 'Restricted to it@brainovision.in with a time-limited 6-digit email OTP to manage admissions, bulk CSV uploads, programs, quizzes & coding assignments.'
                : 'Sign in with your Email or College Roll Number to access your approved cohorts, live interactive lessons, quizzes, and coding submissions.'}
            </p>
          </div>

          <div className="relative z-10 text-xs text-sky-100 pt-4 border-t border-white/20 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-white" />
            <span>MySQL Encrypted Sessions &bull; Role-Based Security</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          {/* Segmented Role Switch */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-sky-50 border border-sky-200 mb-7">
            <button
              type="button"
              onClick={() => {
                setMode('student');
                setError('');
              }}
              className={`py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                mode === 'student'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Student Login</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError('');
              }}
              className={`py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                mode === 'admin'
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Admin OTP Login</span>
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'student' ? (
            <form onSubmit={handleStudentLogin} className="space-y-4">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Student Sign In</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter your registered Email or College Roll Number.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">
                  Email or Roll Number
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. ananya@college.edu.in or 22JNTUH05A1"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Signing In...' : 'Sign In to LMS'}</span>
              </button>

              <p className="text-center text-sm text-slate-600 pt-3 border-t border-sky-100">
                Need LMS access?{' '}
                <button
                  type="button"
                  onClick={() => setCurrentPage('register')}
                  className="text-blue-700 font-bold hover:underline"
                >
                  Request Student Access
                </button>
              </p>
            </form>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Admin Security Login</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter the verified Admin email <code className="text-blue-700 font-bold">it@brainovision.in</code> to receive your 6-digit OTP.
                </p>
              </div>

              {!otpSent ? (
                <form onSubmit={handleRequestOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">
                      Official Admin Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-sky-200 text-sm font-semibold focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>{loading ? 'Sending Security OTP...' : 'Send OTP to it@brainovision.in'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  {otpBanner && (
                    <div className={`p-4 rounded-2xl border text-sm space-y-2 ${
                      timeLeftSec > 0 ? 'bg-sky-50 border-sky-200' : 'bg-rose-50 border-rose-200'
                    }`}>
                      <div className="flex items-center justify-between gap-2">
                        <p className={`font-bold flex items-center gap-1.5 ${
                          timeLeftSec > 0 ? 'text-blue-900' : 'text-rose-800'
                        }`}>
                          <CheckCircle2 className={`w-4 h-4 ${timeLeftSec > 0 ? 'text-blue-600' : 'text-rose-600'}`} />
                          {timeLeftSec > 0
                            ? 'OTP Sent to Email Inbox'
                            : 'OTP Expired (2-Minute Limit Reached)'}
                        </p>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-xs font-extrabold ${
                          timeLeftSec > 0 ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'
                        }`}>
                          <Clock className="w-3.5 h-3.5" />
                          {formatTimer(timeLeftSec)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {timeLeftSec > 0
                          ? `Check ${adminEmail} inbox (and spam folder) and enter the 6-digit OTP before the 2-minute timer expires.`
                          : 'Your previous OTP is now invalid. Click Resend to receive a fresh 6-digit OTP by email.'}
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5">
                      Enter 6-Digit Email OTP
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      disabled={timeLeftSec <= 0}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      className="w-full text-center font-mono text-2xl font-extrabold tracking-[0.5em] py-3 rounded-xl border border-sky-300 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-sky-200"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={loading || timeLeftSec <= 0}
                      className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg"
                    >
                      {loading ? 'Verifying...' : 'Verify OTP & Enter Dashboard'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode('');
                        setOtpBanner(null);
                        setTimeLeftSec(0);
                        setError('');
                      }}
                      className="px-4 py-3 rounded-xl border border-sky-200 text-blue-700 font-bold text-sm hover:bg-sky-50"
                    >
                      Resend
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
