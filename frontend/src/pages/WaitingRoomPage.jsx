import React, { useEffect, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ShieldCheck,
  School,
  Hash,
  Mail,
  BookOpen,
  ArrowRight,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function WaitingRoomPage({ setCurrentPage, onShowToast }) {
  const { user, refreshUser, programsList, logout } = useAuth();
  const [checking, setChecking] = useState(false);

  const checkNow = async (silent = false) => {
    setChecking(true);
    try {
      const latest = await refreshUser();
      if (latest?.approvalStatus === 'approved' && !silent) {
        if (onShowToast) onShowToast('Congratulations! Your LMS access has been approved.');
      } else if (!silent && onShowToast) {
        onShowToast('Status checked — waiting for Admin approval.');
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (!user || user.approvalStatus === 'approved') return undefined;
    const timer = setInterval(() => {
      refreshUser();
    }, 15000);
    return () => clearInterval(timer);
  }, [user, refreshUser]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <Clock className="w-14 h-14 text-blue-600 mx-auto" />
        <h2 className="text-2xl font-extrabold text-slate-900">Waiting Room Session Not Found</h2>
        <p className="text-sm text-slate-600">Submit a student registration request or sign in to view your Waiting Room status.</p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={() => setCurrentPage('register')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm"
          >
            New Registration Request
          </button>
          <button
            onClick={() => setCurrentPage('login')}
            className="px-5 py-2.5 rounded-xl border border-sky-300 text-blue-700 font-bold text-sm"
          >
            Student Sign In
          </button>
        </div>
      </div>
    );
  }

  const isApproved = user.approvalStatus === 'approved';
  const isRejected = user.approvalStatus === 'rejected';
  const requestedNames = (user.requestedPrograms || []).map((pid) => {
    const found = programsList.find((p) => p.id === pid);
    return found ? found.shortName : pid;
  });

  return (
    <div className="relative bg-gradient-to-b from-sky-50 via-white to-blue-50/40 py-12 px-4 sm:px-8 lg:px-12 overflow-hidden min-h-[75vh]">
      {/* Decorative circles */}
      <div className="pointer-events-none absolute top-10 left-10 w-64 h-64 rounded-full bg-sky-200/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 right-10 w-72 h-72 rounded-full bg-blue-200/40 blur-3xl" />

      <div className="relative max-w-4xl mx-auto bg-white rounded-3xl border border-sky-200 shadow-2xl shadow-blue-900/10 overflow-hidden">
        {/* Top Blue Wave Header */}
        <div className={`px-8 pt-10 pb-14 text-white relative overflow-hidden ${
          isApproved
            ? 'bg-gradient-to-r from-sky-500 via-blue-600 to-blue-700'
            : isRejected
            ? 'bg-gradient-to-r from-slate-700 via-blue-900 to-slate-900'
            : 'bg-gradient-to-r from-sky-500 via-blue-600 to-blue-700'
        }`}>
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 border border-white/30 text-xs font-bold uppercase tracking-widest">
                {isApproved ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Access Granted
                  </>
                ) : isRejected ? (
                  <>
                    <XCircle className="w-4 h-4" /> Request Declined
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 animate-spin" /> Waiting Room &bull; Verification in Progress
                  </>
                )}
              </span>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                {isApproved
                  ? `Welcome Aboard, ${user.fullName}!`
                  : isRejected
                  ? `Request Update for ${user.fullName}`
                  : `You Are in the LMS Waiting Room`}
              </h1>
              <p className="text-sm sm:text-base text-sky-50 max-w-2xl">
                {isApproved
                  ? 'Your registration has been approved by the Brainovision Admin team. All unlocked courses, labs, quizzes, and coding challenges are ready.'
                  : isRejected
                  ? 'Your previous access request was declined by the Administrator. Review the reason below or resubmit your request.'
                  : 'Your enrollment request has been saved safely in our registry. Please stay on this page — it automatically refreshes every 15 seconds once the Admin approves your access.'}
              </p>
            </div>

            {!isApproved && !isRejected && (
              <button
                onClick={() => checkNow(false)}
                disabled={checking}
                className="px-5 py-3 rounded-xl bg-white text-blue-700 hover:bg-sky-50 font-bold text-sm shadow-lg flex items-center gap-2 whitespace-nowrap self-start sm:self-center"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Checking...' : 'Check Approval Status'}</span>
              </button>
            )}
          </div>

          <svg viewBox="0 0 1440 70" className="absolute bottom-0 left-0 w-full h-10 text-white" preserveAspectRatio="none">
            <path fill="currentColor" d="M0,32 C320,76 620,0 960,36 C1200,60 1350,20 1440,12 L1440,70 L0,70 Z" />
          </svg>
        </div>

        {/* Body */}
        <div className="p-8 space-y-8">
          {/* 3-Step Live Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">1. Request Submitted</p>
                <p className="text-xs text-slate-600">Details recorded in LMS DB</p>
              </div>
            </div>

            <div className={`p-4 rounded-2xl border flex items-center gap-3 ${
              isApproved
                ? 'bg-sky-50 border-sky-200'
                : 'bg-blue-50/80 border-blue-400 ring-2 ring-sky-200'
            }`}>
              <div className={`w-10 h-10 rounded-full font-bold flex items-center justify-center flex-shrink-0 ${
                isApproved ? 'bg-blue-600 text-white' : 'bg-white border-2 border-blue-600 text-blue-600'
              }`}>
                {isApproved ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">2. Admin Verification</p>
                <p className="text-xs text-slate-600">
                  {isApproved ? 'Verified by it@brainovision.in' : 'Review by Brainovision Admin'}
                </p>
              </div>
            </div>

            <div className={`p-4 rounded-2xl border flex items-center gap-3 ${
              isApproved ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-blue-600' : 'bg-slate-50 border-slate-200 opacity-75'
            }`}>
              <div className={`w-10 h-10 rounded-full font-bold flex items-center justify-center flex-shrink-0 ${
                isApproved ? 'bg-white text-blue-700' : 'bg-slate-200 text-slate-500'
              }`}>
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold">3. Full LMS Access</p>
                <p className={`text-xs ${isApproved ? 'text-sky-100' : 'text-slate-500'}`}>
                  {isApproved ? 'Unlocked & Ready!' : 'Unlocks upon approval'}
                </p>
              </div>
            </div>
          </div>

          {isRejected && user.rejectionReason && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              <p className="font-bold mb-1">Admin Review Note:</p>
              <p>{user.rejectionReason}</p>
            </div>
          )}

          {/* Student Summary Card */}
          <div className="bg-sky-50/50 rounded-2xl p-6 border border-sky-200 space-y-4">
            <h2 className="text-base font-extrabold text-blue-950">Your Submitted Access Request Ticket</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Hash className="w-4 h-4 text-blue-600" />
                <span>Roll No: <strong className="text-slate-900">{user.rollNo}</strong></span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Email: <strong className="text-slate-900">{user.email}</strong></span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700 sm:col-span-2">
                <School className="w-4 h-4 text-blue-600" />
                <span>College: <strong className="text-slate-900">{user.collegeName}</strong> ({user.degree} &bull; {user.branch} &bull; {user.yearOfStudy})</span>
              </div>
            </div>

            <div className="pt-3 border-t border-sky-200">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-2 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Requested Program Access
              </p>
              <div className="flex flex-wrap gap-2">
                {requestedNames.map((name, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full bg-white border border-sky-300 text-blue-700 text-xs font-bold shadow-sm"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {isApproved ? (
              <button
                onClick={() => setCurrentPage('dashboard')}
                className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-700 text-white font-bold text-sm shadow-lg flex items-center gap-2"
              >
                <span>Enter My Student LMS Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : isRejected ? (
              <button
                onClick={() => setCurrentPage('register')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm"
              >
                Update & Resubmit Application
              </button>
            ) : (
              <button
                onClick={() => checkNow(false)}
                disabled={checking}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm flex items-center gap-2 shadow-md"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>Refresh Status Now</span>
              </button>
            )}

            <button
              onClick={() => {
                logout();
                setCurrentPage('home');
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 text-sm font-semibold flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
