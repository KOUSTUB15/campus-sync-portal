import React, { useState } from 'react';
import { Send, Download, Upload, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  useCampusStore,
  normalizePlatformState,
  PageHeader,
  EmptyState,
  DoubleConfirmResetModal,
} from '@campus/shared-core';

export default function PlatformBroadcastAudit() {
  const { platform, updatePlatform, postPlatformNotice, wipeAllData, showToast } = useCampusStore();
  const [notice, setNotice] = useState({ title: '', body: '', targetCollegeId: 'ALL', priority: 'High' });
  const [resetOpen, setResetOpen] = useState(false);

  const handlePost = (e) => {
    e.preventDefault();
    if (!notice.title.trim() || !notice.body.trim()) return;
    postPlatformNotice(notice);
    setNotice({ title: '', body: '', targetCollegeId: 'ALL', priority: 'High' });
  };

  const exportFullPlatform = () => {
    const blob = new Blob([JSON.stringify(platform, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `founder-all-colleges-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importFullPlatform = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const normalized = normalizePlatformState(parsed);
        updatePlatform(normalized, `Restored backup (${normalized.colleges.length} college(s))!`);
      } catch {
        showToast('Invalid JSON backup file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="stack">
      <PageHeader
        title="Platform Notices, Founder Audit Log &amp; Full Backups"
        subtitle="Send Founder circulars to all colleges or a specific institution, and export/restore the complete multi-college database."
      />

      <div className="grid-2">
        <form className="card stack" onSubmit={handlePost}>
          <div className="row"><Send size={17} color="var(--accent)" /><span className="card-title">Broadcast Platform Notice to Colleges</span></div>
          <div className="grid-2">
            <div className="field">
              <label>Target College</label>
              <select className="select" value={notice.targetCollegeId} onChange={(e) => setNotice({ ...notice, targetCollegeId: e.target.value })}>
                <option value="ALL">All Onboarded Colleges ({(platform.colleges || []).length})</option>
                {(platform.colleges || []).map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
              </select>
            </div>
            <div className="field">
              <label>Priority</label>
              <select className="select" value={notice.priority} onChange={(e) => setNotice({ ...notice, priority: e.target.value })}>
                <option>High</option><option>Normal</option><option>Urgent</option>
              </select>
            </div>
          </div>
          <div className="field"><label>Notice Title *</label><input className="input" placeholder="e.g. Scheduled Maintenance / New Feature Release" value={notice.title} onChange={(e) => setNotice({ ...notice, title: e.target.value })} required /></div>
          <div className="field"><label>Message *</label><textarea className="textarea" placeholder="Write message to deliver into the selected college(s)' Global Notices..." value={notice.body} onChange={(e) => setNotice({ ...notice, body: e.target.value })} required /></div>
          <div><button type="submit" className="btn btn-primary"><Send size={14} /> Deliver Notice</button></div>
        </form>

        <div className="card stack">
          <div className="row"><ShieldCheck size={17} color="var(--accent)" /><span className="card-title">Multi-College Backup, Restore &amp; Platform Reset</span></div>
          <p className="card-sub">
            Export a single JSON snapshot containing all {(platform.colleges || []).length} college(s), their Master/College/Teacher/Student/Worker databases, and your Founder registry.
          </p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={exportFullPlatform}><Download size={14} /> Export All-Colleges JSON</button>
            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Restore JSON Backup
              <input type="file" accept=".json" style={{ display: 'none' }} onChange={importFullPlatform} />
            </label>
          </div>
          <div className="divider" />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong>Complete Platform Factory Reset</strong>
              <div className="card-sub">Wipes all colleges and Founder settings (requires 2 confirmations).</div>
            </div>
            <button type="button" className="btn btn-danger" onClick={() => setResetOpen(true)}>
              <RotateCcw size={14} /> Reset Platform
            </button>
          </div>
        </div>
      </div>

      <div className="card stack">
        <div className="card-title">Founder Audit Trail ({(platform.platformAuditLogs || []).length})</div>
        {(platform.platformAuditLogs || []).length === 0 ? (
          <EmptyState title="No Audit Entries Yet" message="Every onboarding, license toggle, and credential reset is tracked here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Timestamp</th><th>Action</th><th>Target</th><th>Performed By</th></tr></thead>
              <tbody>
                {(platform.platformAuditLogs || []).map((a) => (
                  <tr key={a.id}>
                    <td>{a.at}</td>
                    <td><span className="badge badge-info">{a.action}</span></td>
                    <td><strong>{a.target}</strong></td>
                    <td>{a.by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DoubleConfirmResetModal open={resetOpen} onClose={() => setResetOpen(false)} onConfirmReset={wipeAllData} />
    </div>
  );
}
