import React, { useEffect, useState, useCallback } from 'react';
import {
  Mail, RefreshCw, ShieldCheck, Video, CheckCircle2,
  AlertTriangle, Activity, Copy, Save
} from 'lucide-react';
import { apiRequest } from '../../api/client';

const EMAIL_STATUS_COLORS = {
  sent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  queued: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AdminSystemLogsPanel({ mode = 'email-logs', onToast }) {
  const [emailLogs, setEmailLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const [zoom, setZoom] = useState({
    accountId: '',
    clientId: '',
    clientSecret: '',
    hostEmail: '',
    webhookSecret: '',
    isConfigured: false,
  });
  const [zoomTestResult, setZoomTestResult] = useState(null);
  const [savingZoom, setSavingZoom] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'email-logs') {
        const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
        const [eRes, aRes] = await Promise.all([
          apiRequest(`/api/admin/email-logs${qs}`),
          apiRequest('/api/admin/audit-logs'),
        ]);
        setEmailLogs(eRes?.logs || []);
        setAuditLogs(aRes?.logs || []);
      } else if (mode === 'integrations') {
        const zRes = await apiRequest('/api/admin/integrations/zoom');
        if (zRes?.zoom) setZoom(zRes.zoom);
      }
    } catch (err) {
      onToast?.(err.message || 'Failed to load system logs', 'error');
    } finally {
      setLoading(false);
    }
  }, [mode, statusFilter, onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRetryOne = async (id) => {
    setRetrying(true);
    try {
      await apiRequest(`/api/admin/email-logs/${id}/retry`, { method: 'POST' });
      onToast?.('Email queued for retry.', 'success');
      await loadData();
    } catch (err) {
      onToast?.(err.message || 'Retry failed', 'error');
    } finally {
      setRetrying(false);
    }
  };

  const handleRetryAllFailed = async () => {
    setRetrying(true);
    try {
      const res = await apiRequest('/api/admin/email-logs/retry-failed', { method: 'POST' });
      onToast?.(res?.message || 'Queued all failed emails for retry.', 'success');
      await loadData();
    } catch (err) {
      onToast?.(err.message || 'Bulk retry failed', 'error');
    } finally {
      setRetrying(false);
    }
  };

  const handleSaveZoom = async (e) => {
    e.preventDefault();
    setSavingZoom(true);
    try {
      const res = await apiRequest('/api/admin/integrations/zoom', {
        method: 'PUT',
        body: JSON.stringify(zoom),
      });
      onToast?.(res?.message || 'Zoom settings saved.', 'success');
      await loadData();
    } catch (err) {
      onToast?.(err.message || 'Failed to save Zoom settings', 'error');
    } finally {
      setSavingZoom(false);
    }
  };

  const handleTestZoom = async () => {
    setSavingZoom(true);
    setZoomTestResult(null);
    try {
      const res = await apiRequest('/api/admin/integrations/zoom/test', { method: 'POST' });
      setZoomTestResult(res);
      onToast?.(res?.message || 'Zoom test completed.', 'success');
    } catch (err) {
      setZoomTestResult({ ok: false, message: err.message || 'Test failed' });
      onToast?.(err.message || 'Zoom connection test failed', 'error');
    } finally {
      setSavingZoom(false);
    }
  };

  const webhookEndpoint = `${window.location.origin}/api/webhooks/zoom`;

  if (mode === 'integrations') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Video className="w-5 h-5 text-sky-600" />
              Zoom Server-to-Server OAuth Integration
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Connect live Zoom credentials for real automated meetings & Cloud recording sync, or run in Example Simulation Mode until ready.
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
            zoom.isConfigured
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-sky-50 text-sky-700 border-sky-200'
          }`}>
            Current Mode: {zoom.isConfigured ? 'LIVE ZOOM API' : 'EXAMPLE / SIMULATION MODE'}
          </span>
        </div>

        <form onSubmit={handleSaveZoom} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Zoom Account ID</label>
              <input
                type="text"
                placeholder="e.g., xYz123AbC..."
                value={zoom.accountId || ''}
                onChange={(e) => setZoom((p) => ({ ...p, accountId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Client ID</label>
              <input
                type="text"
                placeholder="Server-to-Server OAuth Client ID"
                value={zoom.clientId || ''}
                onChange={(e) => setZoom((p) => ({ ...p, clientId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Client Secret</label>
              <input
                type="password"
                placeholder="Leave blank or enter secret"
                value={zoom.clientSecret || ''}
                onChange={(e) => setZoom((p) => ({ ...p, clientSecret: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Default Host Email</label>
              <input
                type="email"
                placeholder="host@brainovision.in"
                value={zoom.hostEmail || ''}
                onChange={(e) => setZoom((p) => ({ ...p, hostEmail: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Zoom Webhook Secret Token (for recording.completed)</label>
              <input
                type="password"
                placeholder="Optional Webhook Secret Token"
                value={zoom.webhookSecret || ''}
                onChange={(e) => setZoom((p) => ({ ...p, webhookSecret: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-700">Zoom Webhook Endpoint URL</div>
              <code className="text-xs text-sky-700 break-all">{webhookEndpoint}</code>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(webhookEndpoint);
                onToast?.('Webhook URL copied.', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Copy className="w-3.5 h-3.5" /> Copy URL
            </button>
          </div>

          {zoomTestResult && (
            <div className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
              zoomTestResult.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              {zoomTestResult.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>{zoomTestResult.message}</span>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={handleTestZoom}
              disabled={savingZoom}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              Test Connection
            </button>
            <button
              type="submit"
              disabled={savingZoom}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
            >
              <Save className="w-4 h-4" />
              Save Credentials
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-5 h-5 text-sky-600" />
            Email Delivery Logs & Audit Trail
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Monitor queued & sent batch class emails via SMTP and retry failed deliveries without blocking admin actions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="sent">Sent</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
          </select>
          <button
            onClick={handleRetryAllFailed}
            disabled={retrying}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4" />
            Retry All Failed
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
              <th className="py-3 px-4">Recipient</th>
              <th className="py-3 px-4">Subject / Type</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Attempts</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {loading ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-500">Loading logs...</td></tr>
            ) : emailLogs.filter((l) => !statusFilter || l.status === statusFilter).length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-500">No email logs match this filter.</td></tr>
            ) : (
              emailLogs
                .filter((l) => !statusFilter || l.status === statusFilter)
                .map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-medium text-slate-800">{log.recipient_email}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{log.subject}</div>
                    <div className="text-xs text-slate-500">{log.category} {log.error_message ? `• ${log.error_message}` : ''}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${EMAIL_STATUS_COLORS[log.status] || EMAIL_STATUS_COLORS.queued}`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{log.attempts || 0}</td>
                  <td className="py-3 px-4 text-right">
                    {log.status !== 'sent' && (
                      <button
                        onClick={() => handleRetryOne(log.id)}
                        disabled={retrying}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 text-sky-700 hover:bg-sky-50 text-xs font-semibold"
                      >
                        <RefreshCw className="w-3 h-3" /> Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Activity className="w-4 h-4 text-sky-600" />
          Recent Admin Audit Trail
        </h3>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-slate-500">No admin activity recorded yet.</p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {auditLogs.slice(0, 25).map((a) => (
              <div key={a.id} className="flex items-center justify-between text-xs border border-slate-100 rounded-xl px-3.5 py-2 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span className="font-semibold text-slate-800">{a.action}</span>
                  <span className="text-slate-500">({a.entity_type} #{a.entity_id})</span>
                </div>
                <span className="text-slate-400">{String(a.created_at || '').slice(0, 19).replace('T', ' ')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
