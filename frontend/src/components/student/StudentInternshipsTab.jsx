import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase, Calendar, Clock, Video, Film, Bell, CheckCircle2,
  ExternalLink, Play, BookOpen, X, Layers
} from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function StudentInternshipsTab({ onOpenProgram, onToast }) {
  const [internships, setInternships] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePlayer, setActivePlayer] = useState(null);
  const [loadingPlayer, setLoadingPlayer] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [intRes, lcRes, recRes] = await Promise.all([
        apiRequest('/api/student/internships'),
        apiRequest('/api/student/live-classes'),
        apiRequest('/api/student/recordings'),
      ]);
      setInternships(intRes?.internships || []);
      setNotifications(intRes?.notifications || []);
      setLiveClasses(lcRes?.liveClasses || []);
      setRecordings(recRes?.recordings || []);
    } catch (err) {
      onToast?.(err.message || 'Failed to load internship workspace');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleMarkNotificationRead = async (id) => {
    try {
      await apiRequest(`/api/student/notifications/${id}/read`, { method: 'POST' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch {
      // ignore
    }
  };

  const handleWatchRecording = async (rec) => {
    setLoadingPlayer(true);
    try {
      const streamInfo = await apiRequest(`/api/student/recordings/${rec.id}/play`);
      setActivePlayer(streamInfo);
    } catch (err) {
      onToast?.(err.message || 'Access denied or recording unavailable');
    } finally {
      setLoadingPlayer(false);
    }
  };

  const handleMarkRecordingComplete = async (recId) => {
    try {
      await apiRequest(`/api/student/recordings/${recId}/progress`, {
        method: 'POST',
        body: JSON.stringify({ watchedSeconds: 1800, completed: true }),
      });
      setRecordings((prev) => prev.map((r) => (r.id === recId ? { ...r, completed: 1 } : r)));
      onToast?.('Recording marked completed!');
    } catch (err) {
      onToast?.(err.message || 'Failed to save progress');
    }
  };

  const unreadNotifications = notifications.filter((n) => !n.is_read);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-sky-200 p-8 text-center text-sm font-bold text-blue-700">
        Loading your Internship batches, live classes & recordings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Unread Notifications */}
      {unreadNotifications.length > 0 && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-900">
            <Bell className="w-4 h-4 text-blue-600" />
            Batch Alerts & Announcements ({unreadNotifications.length})
          </div>
          <div className="space-y-2">
            {unreadNotifications.slice(0, 4).map((n) => (
              <div key={n.id} className="bg-white border border-sky-100 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600">{n.message}</p>
                </div>
                <button
                  onClick={() => handleMarkNotificationRead(n.id)}
                  className="px-3 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 text-blue-800 text-xs font-bold shrink-0"
                >
                  Dismiss
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Internship & Batch Cards */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-blue-600" />
          My Assigned Internships & Batches ({internships.length})
        </h2>
        {internships.length === 0 ? (
          <div className="bg-white rounded-2xl border border-sky-200 p-8 text-center space-y-2">
            <Layers className="w-10 h-10 text-sky-400 mx-auto" />
            <p className="font-extrabold text-slate-900">Not Allocated to an Internship Batch Yet</p>
            <p className="text-sm text-slate-600">Once Admin assigns you to an internship batch, your schedule, Zoom links, and recordings will appear right here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {internships.map((item) => (
              <div key={`${item.internship_id}-${item.batch_id}`} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-100 text-blue-800 text-[11px] font-extrabold uppercase">
                      {item.domain} • {item.training_mode}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 mt-1">{item.internship_name}</h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    {item.batch_name} ({item.batch_code})
                  </span>
                </div>

                {item.description && <p className="text-xs text-slate-600">{item.description}</p>}

                <div className="flex flex-wrap gap-3 text-xs text-slate-600 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-sky-600" />
                    {item.timing_label || item.duration_label}
                  </span>
                  {item.start_date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-sky-600" />
                      {String(item.start_date).slice(0, 10)} → {item.end_date ? String(item.end_date).slice(0, 10) : 'Ongoing'}
                    </span>
                  )}
                </div>

                {(item.courses || []).length > 0 && (
                  <div className="pt-2 border-t border-sky-100 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase text-slate-500">Batch Courses:</span>
                    {item.courses.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => onOpenProgram?.(c.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-blue-700 text-xs font-bold"
                      >
                        <BookOpen className="w-3 h-3" /> {c.short_name || c.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming & Scheduled Live Classes */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Video className="w-5 h-5 text-blue-600" />
          Batch Live Classes ({liveClasses.length})
        </h2>
        {liveClasses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500 text-center">
            No upcoming live sessions scheduled for your batches yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveClasses.map((lc) => (
              <div key={lc.id} className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-blue-800 border border-sky-200">
                      {lc.batch_name}
                    </span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                      lc.status === 'live' ? 'bg-emerald-100 text-emerald-800' :
                      lc.status === 'completed' ? 'bg-slate-100 text-slate-600' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {lc.status}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">{lc.session_title}</h3>
                  <p className="text-xs text-slate-500">{lc.internship_name}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-600 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      {String(lc.session_date || '').slice(0, 10)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      {lc.start_time_ist} IST ({lc.duration_minutes} mins)
                    </span>
                  </div>
                </div>

                {lc.zoom_join_url && lc.status !== 'completed' ? (
                  <a
                    href={lc.zoom_join_url}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Join Live Class on Zoom
                  </a>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">Session {lc.status}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Authorized Batch Class Recordings */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Film className="w-5 h-5 text-blue-600" />
          Class Recordings ({recordings.length})
        </h2>
        {recordings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500 text-center">
            Recordings for your completed live sessions will appear here once published.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recordings.map((rec) => (
              <div key={rec.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {rec.batch_name}
                    </span>
                    {rec.completed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Watched
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">{rec.title}</h3>
                  <p className="text-xs text-slate-500">
                    {rec.internship_name} • {rec.duration_label || 'Recorded Session'}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => handleWatchRecording(rec)}
                    disabled={loadingPlayer}
                    className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Watch Recording
                  </button>
                  {!rec.completed && (
                    <button
                      onClick={() => handleMarkRecordingComplete(rec.id)}
                      className="px-3 py-2 rounded-xl border border-sky-200 hover:bg-sky-50 text-blue-700 text-xs font-bold"
                      title="Mark Completed"
                    >
                      Done
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Secure Recording Player Modal */}
      {activePlayer && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900">{activePlayer.title}</h3>
                <p className="text-xs text-slate-500">
                  {activePlayer.batchName} • {activePlayer.durationLabel} • Authorized Playback
                </p>
              </div>
              <button onClick={() => setActivePlayer(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/\.(mp4|webm|ogg)(\?|$)/i.test(activePlayer.playbackUrl || '') ? (
              <video
                controls
                autoPlay
                className="w-full rounded-xl bg-black max-h-[440px]"
                src={activePlayer.playbackUrl}
              />
            ) : (
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-6 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">
                  Your batch access has been verified. Click below to launch the protected cloud recording stream:
                </p>
                <a
                  href={activePlayer.playbackUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
                >
                  <ExternalLink className="w-4 h-4" />
                  Launch Cloud Player
                </a>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                onClick={() => handleMarkRecordingComplete(activePlayer.id)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Mark as Watched
              </button>
              <button
                onClick={() => setActivePlayer(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
