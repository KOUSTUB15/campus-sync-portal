import React, { useState, useMemo } from 'react';
import {
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  Filter,
  Download,
  Trash2,
  Layers,
  MessageSquare,
} from 'lucide-react';
import {
  useCampusStore,
  getFounderOptions,
  PageHeader,
  StatCard,
  EmptyState,
  DownloadFileButton,
  exportToCSV,
} from '@campus/shared-core';

export default function FounderRequestsManager({ onNavigate }) {
  const {
    platform,
    updateFounderRequest,
    addFounderRequestComment,
    deleteFounderRequest,
    selectCollege,
  } = useCampusStore();

  const founderOpts = getFounderOptions(platform);
  const colleges = platform.colleges || [];
  const allReqs = platform.founderUpdateRequests || [];

  const [collegeFilter, setCollegeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');

  const [noteDrafts, setNoteDrafts] = useState({});
  const [verDrafts, setVerDrafts] = useState({});
  const [replyDrafts, setReplyDrafts] = useState({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allReqs.filter((r) => {
      if (collegeFilter && r.collegeId !== collegeFilter) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      if (statusFilter === 'pending' && !/pending|review|progress/i.test(r.status || '')) return false;
      if (statusFilter === 'implemented' && !/implemented|approved/i.test(r.status || '')) return false;
      if (statusFilter === 'rejected' && !/rejected/i.test(r.status || '')) return false;
      if (q && !`${r.id} ${r.collegeName} ${r.collegeCode} ${r.title} ${r.description} ${r.requestedByName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allReqs, collegeFilter, categoryFilter, statusFilter, search]);

  const statusBadgeClass = (st = '') => {
    if (/implemented|approved/i.test(st)) return 'badge-success';
    if (/rejected/i.test(st)) return 'badge-danger';
    if (/progress|review/i.test(st)) return 'badge-info';
    return 'badge-warning';
  };

  const applyFounderDecision = (req, nextStatus) => {
    const note = (noteDrafts[req.id] || '').trim();
    const relVer = (verDrafts[req.id] || req.releaseVersion || '').trim();
    updateFounderRequest(req.id, {
      status: nextStatus,
      releaseVersion: relVer,
      founderNotes: note || req.founderNotes || `Marked as ${nextStatus} by Founder.`,
    });
  };

  const handleExport = () => {
    if (!filtered.length) return;
    exportToCSV(`founder-master-requests-${new Date().toISOString().slice(0, 10)}.csv`, filtered.map((r) => ({
      Request_ID: r.id,
      College_Code: r.collegeCode,
      College_Name: r.collegeName,
      Requested_By: r.requestedByName,
      Category: r.category,
      Target_Portal: r.targetPortal,
      Priority: r.priority,
      Title: r.title,
      Description: r.description,
      Status: r.status,
      Release_Version: r.releaseVersion || '',
      Founder_Notes: r.founderNotes || '',
      Created_At: r.createdAt,
    })));
  };

  return (
    <div className="stack">
      <PageHeader
        title="Master Portal Update Requests (From All Colleges)"
        subtitle="Review feature, customization, license, and portal update requests submitted by Master Portal admins across every college."
        actions={
          filtered.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={handleExport}>
              <Download size={14} /> Export Requests CSV
            </button>
          )
        }
      />

      <div className="grid-4">
        <StatCard label="Total Master Requests" value={allReqs.length} icon={MessageSquare} />
        <StatCard label="Pending Review" value={allReqs.filter((r) => /pending/i.test(r.status || '')).length} icon={Clock} tone="warning" />
        <StatCard label="In Progress" value={allReqs.filter((r) => /progress|review/i.test(r.status || '') && !/pending/i.test(r.status || '')).length} icon={Send} tone="info" />
        <StatCard label="Implemented" value={allReqs.filter((r) => /implemented|approved/i.test(r.status || '')).length} icon={CheckCircle2} tone="success" />
      </div>

      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row"><Filter size={15} color="var(--accent)" /><span className="card-title">Filter Requests ({filtered.length})</span></div>
          <div className="row">
            <select className="select" style={{ width: 195 }} value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)}>
              <option value="">All Colleges ({colleges.length})</option>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </select>
            <select className="select" style={{ width: 190 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {founderOpts.founderRequestCategories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <select className="select" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="pending">Active / Pending</option>
              <option value="implemented">Implemented</option>
              <option value="rejected">Rejected</option>
            </select>
            <input className="input" style={{ width: 190 }} placeholder="Search title, college..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No Master Portal Requests Found"
            message="When any college's Master Admin submits an update request from Master Portal → Portal Requests → Request Update to Founder, it appears here live."
          />
        ) : (
          <div className="stack">
            {filtered.map((req) => (
              <div key={req.id} className="ticket-row-card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div className="row">
                    <code>{req.id}</code>
                    <span className="badge badge-info">{req.collegeName} ({req.collegeCode})</span>
                    <strong>{req.title}</strong>
                    <span className="badge">{req.category}</span>
                    <span className="badge">{req.targetPortal}</span>
                    <span className={`badge ${req.priority === 'Urgent' ? 'badge-danger' : 'badge-warning'}`}>{req.priority}</span>
                    {req.releaseVersion && <span className="badge badge-success">Release {req.releaseVersion}</span>}
                  </div>
                  <div className="row">
                    <span className={`badge ${statusBadgeClass(req.status)}`}>{req.status}</span>
                    {req.collegeId && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => { selectCollege(req.collegeId); onNavigate('explorer'); }}
                      >
                        <Layers size={12} /> Inspect College
                      </button>
                    )}
                  </div>
                </div>

                <div className="card-sub">
                  Requested by <strong>{req.requestedByName}</strong> ({req.requestedByEmail || 'Master Admin'}) &middot; {req.createdAt}
                  {req.escalatedFromRequestId ? ` • Escalated from ${req.escalatedFromRequestId}` : ''}
                </div>
                <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{req.description}</div>

                {req.attachmentDataUrl && (
                  <div><DownloadFileButton fileName={req.attachmentName} dataUrl={req.attachmentDataUrl} label={`Attachment: ${req.attachmentName}`} /></div>
                )}

                {req.founderNotes && (
                  <div className="alert-panel alert-success" style={{ padding: '7px 10px', fontSize: 12.5 }}>
                    <strong>Founder Official Note:</strong> {req.founderNotes}
                  </div>
                )}

                {/* Live Comment Thread between Founder & Master */}
                {(req.comments || []).length > 0 && (
                  <div className="comment-thread">
                    {req.comments.map((c) => (
                      <div key={c.id} className={`comment-bubble ${c.authorRole === 'Platform Founder' ? 'from-founder' : ''}`}>
                        <strong>{c.authorName}</strong> <span className="card-sub">({c.authorRole} • {c.at})</span>
                        <div>{c.text}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid-4" style={{ gap: 8 }}>
                  <input
                    className="input"
                    style={{ gridColumn: 'span 2' }}
                    placeholder="Official Founder decision / implementation notes..."
                    value={noteDrafts[req.id] ?? ''}
                    onChange={(e) => setNoteDrafts((p) => ({ ...p, [req.id]: e.target.value }))}
                  />
                  <input
                    className="input"
                    placeholder="Release / Version (e.g. v16.1)"
                    value={verDrafts[req.id] ?? req.releaseVersion ?? ''}
                    onChange={(e) => setVerDrafts((p) => ({ ...p, [req.id]: e.target.value }))}
                  />
                  <div className="custom-input-row">
                    <input
                      className="input"
                      placeholder="Quick chat reply..."
                      value={replyDrafts[req.id] || ''}
                      onChange={(e) => setReplyDrafts((p) => ({ ...p, [req.id]: e.target.value }))}
                    />
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        addFounderRequestComment(req.id, replyDrafts[req.id], 'founder');
                        setReplyDrafts((p) => ({ ...p, [req.id]: '' }));
                      }}
                    >
                      Reply
                    </button>
                  </div>
                </div>

                <div className="row">
                  <button type="button" className="btn btn-sm" onClick={() => applyFounderDecision(req, 'Under Review')}>Under Review</button>
                  <button type="button" className="btn btn-sm" onClick={() => applyFounderDecision(req, 'In Progress')}>In Progress</button>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => applyFounderDecision(req, 'Implemented')}>
                    <CheckCircle2 size={13} /> Approve &amp; Mark Implemented
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => applyFounderDecision(req, 'Rejected')}>
                    <XCircle size={13} /> Reject
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: 'auto' }} onClick={() => deleteFounderRequest(req.id)} title="Delete Request">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
