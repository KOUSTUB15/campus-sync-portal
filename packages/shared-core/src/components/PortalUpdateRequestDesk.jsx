import React, { useState, useMemo } from 'react';
import {
  Send,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  Trash2,
  MessageSquare,
} from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import { getFacilityOptions, getFounderOptions } from '../initialData.js';
import { PageHeader, StatCard, EmptyState, FileUploadButton, DownloadFileButton } from './UI.jsx';

/**
 * Two-Tier Portal Update Request Workflow:
 * - mode="submit-to-college": Used in Teachers, Student & College Worker portals -> submits requests to College Admin.
 * - mode="college-admin": Used in College Portal -> manages incoming requests from Teachers/Students/Workers
 *     (Approve/Resolve, Reject, or Escalate to Master Portal) AND lets College Admin submit direct requests to Master Portal.
 * - mode="master": Used in Master Portal -> manages all requests sent or escalated by College Admin.
 */
export function PortalUpdateRequestDesk({ mode = 'submit-to-college', compact = false }) {
  const { db, updateDb, platform, activeCollege, submitMasterToFounderRequest, addFounderRequestComment, currentUser, portalRole, showToast } = useCampusStore();
  const founderOpts = getFounderOptions(platform);
  const facOpts = getFacilityOptions(db);

  const [subTab, setSubTab] = useState(mode === 'college-admin' ? 'incoming' : 'list');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [noteDrafts, setNoteDrafts] = useState({});

  const [form, setForm] = useState({
    category: facOpts.requestCategories[0] || 'Portal Feature / Option Update',
    affectedArea: '',
    priority: 'Normal',
    title: '',
    description: '',
    attachmentName: '',
    attachmentDataUrl: '',
  });


  const [masterSubTab, setMasterSubTab] = useState('collegeAdmin'); // collegeAdmin | toFounder
  const [fForm, setFForm] = useState({
    category: founderOpts.founderRequestCategories[0] || 'New Feature / Module Request',
    targetPortal: 'All Portals',
    priority: 'Normal',
    title: '',
    description: '',
    attachmentName: '',
    attachmentDataUrl: '',
  });
  const [commentDrafts, setCommentDrafts] = useState({});

  const handleSubmitToFounder = (e) => {
    e.preventDefault();
    if (!fForm.title.trim() || !fForm.description.trim()) return;
    submitMasterToFounderRequest(fForm);
    setFForm((p) => ({ ...p, title: '', description: '', attachmentName: '', attachmentDataUrl: '' }));
  };

  const escalateCollegeReqToFounder = (r) => {
    const extraNote = (noteDrafts[r.id] || '').trim();
    const created = submitMasterToFounderRequest({
      category: founderOpts.founderRequestCategories[0] || 'Portal UI / Customization Change',
      targetPortal: r.sourcePortalLabel || 'College Admin Portal',
      priority: r.priority || 'High',
      title: `[Escalated ${r.id}] ${r.title}`,
      description: `${r.description}${extraNote ? `\n\nMaster Escalation Note: ${extraNote}` : ''}`,
      attachmentName: r.attachmentName || '',
      attachmentDataUrl: r.attachmentDataUrl || '',
      escalatedFromRequestId: r.id,
    });
    handleMasterAction(r.id, `Escalated to Founder (${created.id})`);
  };

  const portalLabelMap = {
    master: 'Master Portal',
    college: 'College Admin Portal',
    teacher: 'Teachers Portal',
    student: 'Student Portal',
    worker: 'College Worker Portal',
  };

  const allRequests = db.portalUpdateRequests || [];

  const submitRequest = (e, targetTier) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) return;
    const isToMaster = targetTier === 'master';
    const entry = {
      id: `REQ-${Date.now().toString().slice(-5)}`,
      sourcePortal: portalRole,
      sourcePortalLabel: portalLabelMap[portalRole] || portalRole,
      targetTier, // 'college_admin' | 'master'
      requestedById: currentUser?.refId || currentUser?.id || '',
      requestedByName: currentUser?.name || 'User',
      requestedByRole: currentUser?.subRole || portalRole,
      category: form.category,
      affectedArea: form.affectedArea.trim(),
      priority: form.priority,
      title: form.title.trim(),
      description: form.description.trim(),
      attachmentName: form.attachmentName,
      attachmentDataUrl: form.attachmentDataUrl,
      status: isToMaster ? 'Pending Master Approval' : 'Pending College Admin',
      collegeAdminNotes: '',
      masterNotes: '',
      escalatedBy: '',
      escalatedAt: '',
      createdAt: new Date().toLocaleString(),
      updatedAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      portalUpdateRequests: [entry, ...(prev.portalUpdateRequests || [])],
    }), isToMaster ? `Update request ${entry.id} sent to Master Portal!` : `Update request ${entry.id} sent to College Admin Portal!`);
    setForm((p) => ({ ...p, title: '', affectedArea: '', description: '', attachmentName: '', attachmentDataUrl: '' }));
  };

  const handleCollegeAction = (id, action) => {
    const note = (noteDrafts[id] || '').trim();
    updateDb((prev) => ({
      ...prev,
      portalUpdateRequests: (prev.portalUpdateRequests || []).map((r) => {
        if (r.id !== id) return r;
        if (action === 'escalate') {
          return {
            ...r,
            targetTier: 'master',
            status: 'Escalated to Master Portal',
            collegeAdminNotes: note || r.collegeAdminNotes || 'Forwarded by College Admin for Master Portal review.',
            escalatedBy: currentUser?.name || 'College Admin',
            escalatedAt: new Date().toLocaleString(),
            updatedAt: new Date().toLocaleString(),
          };
        }
        return {
          ...r,
          status: action === 'approve' ? 'Completed by College Admin' : 'Rejected by College Admin',
          collegeAdminNotes: note || r.collegeAdminNotes || (action === 'approve' ? 'Approved & updated by College Admin.' : 'Declined by College Admin.'),
          updatedAt: new Date().toLocaleString(),
        };
      }),
    }), action === 'escalate' ? 'Request escalated to Master Portal!' : `Request updated (${action}).`);
  };

  const handleMasterAction = (id, nextStatus) => {
    const note = (noteDrafts[id] || '').trim();
    updateDb((prev) => ({
      ...prev,
      portalUpdateRequests: (prev.portalUpdateRequests || []).map((r) =>
        r.id === id
          ? {
              ...r,
              status: nextStatus,
              masterNotes: note || r.masterNotes || `Marked as ${nextStatus} by Master Portal.`,
              masterHandledBy: currentUser?.name || 'Master Admin',
              updatedAt: new Date().toLocaleString(),
            }
          : r
      ),
    }), `Request marked "${nextStatus}" by Master Portal!`);
  };

  const deleteRequest = (id) => {
    updateDb((prev) => ({
      ...prev,
      portalUpdateRequests: (prev.portalUpdateRequests || []).filter((r) => r.id !== id),
    }), 'Request deleted.');
  };

  const statusBadgeClass = (st = '') => {
    if (/completed|approved|implemented/i.test(st)) return 'badge-success';
    if (/rejected/i.test(st)) return 'badge-danger';
    if (/escalated|progress/i.test(st)) return 'badge-info';
    return 'badge-warning';
  };

  const renderRequestForm = (targetTier, heading, subtitle) => (
    <form className="card stack" onSubmit={(e) => submitRequest(e, targetTier)}>
      <div>
        <div className="card-title">{heading}</div>
        <div className="card-sub">{subtitle}</div>
      </div>
      <div className="grid-4">
        <div className="field">
          <label>Request Category</label>
          <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {facOpts.requestCategories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field" style={{ gridColumn: 'span 2' }}>
          <label>Request Subject / Update Title *</label>
          <input
            className="input"
            placeholder={targetTier === 'master' ? 'e.g. Add New Hostel Block / Update Fee Rule / Add Bus Route' : 'e.g. Update Timetable / Change Mess Plan / Correct Profile Data'}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label>Priority</label>
          <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option>Normal</option><option>High</option><option>Urgent</option>
          </select>
        </div>
        <div className="field" style={{ gridColumn: 'span 2' }}>
          <label>Portal / Section / Module Affected</label>
          <input className="input" placeholder="e.g. Student Admission / Hostel Block A / Bus Route 2 / Subjects" value={form.affectedArea} onChange={(e) => setForm({ ...form, affectedArea: e.target.value })} />
        </div>
        <div className="field" style={{ gridColumn: 'span 2' }}>
          <label>Supporting Attachment (Optional PDF / Image)</label>
          <FileUploadButton
            label={form.attachmentName ? `Attached: ${form.attachmentName.slice(0, 22)}` : 'Attach Reference PDF / Screenshot'}
            onUploaded={(f) => setForm((p) => ({ ...p, attachmentName: f.name, attachmentDataUrl: f.dataUrl }))}
            onError={(m) => showToast(m, 'error')}
          />
        </div>
      </div>
      <div className="field">
        <label>Detailed Update Description *</label>
        <textarea
          className="textarea"
          placeholder="Explain clearly what needs to be updated, added, or modified in the portal..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          required
        />
      </div>
      <div>
        <button type="submit" className="btn btn-primary">
          <Send size={14} /> {targetTier === 'master' ? 'Send Request to Master Portal' : 'Submit Request to College Admin'}
        </button>
      </div>
    </form>
  );

  // ==================== MODE 1: TEACHERS / STUDENT / WORKER -> COLLEGE ADMIN ====================
  if (mode === 'submit-to-college') {
    const myReqs = allRequests.filter((r) => r.requestedById === (currentUser?.refId || currentUser?.id));
    return (
      <div className="stack">
        {!compact && (
          <PageHeader
            title="Portal Update Requests (To College Admin)"
            subtitle="All update requests from Teachers, Student, and College Worker portals go first to College Admin (who resolves or escalates to Master Portal)."
          />
        )}
        <div className="alert-panel alert-info">
          <strong>Request Routing Flow:</strong> Your Portal ({portalLabelMap[portalRole]}) &rarr; <strong>College Admin Portal</strong> &rarr; (if institutional/master change needed) <strong>Master Portal</strong>.
        </div>

        {renderRequestForm(
          'college_admin',
          'Submit Portal Update Request to College Admin',
          'Request record corrections, hostel/mess/bus changes, room/vehicle updates, or new portal features.'
        )}

        <div className="card stack">
          <div className="card-title">My Submitted Portal Update Requests ({myReqs.length})</div>
          {myReqs.length === 0 ? (
            <EmptyState title="No Update Requests Sent Yet" message="Submit a request above to notify College Admin." />
          ) : (
            <div className="stack">
              {myReqs.map((r) => (
                <div key={r.id} className="ticket-row-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div className="row">
                      <code>{r.id}</code>
                      <strong>{r.title}</strong>
                      <span className="badge badge-info">{r.category}</span>
                      <span className={`badge ${r.priority === 'Urgent' ? 'badge-danger' : 'badge-warning'}`}>{r.priority}</span>
                    </div>
                    <span className={`badge ${statusBadgeClass(r.status)}`}>{r.status}</span>
                  </div>
                  <div className="card-sub">
                    Submitted: {r.createdAt} {r.affectedArea ? `• Section: ${r.affectedArea}` : ''}
                  </div>
                  <div style={{ fontSize: 13 }}>{r.description}</div>
                  {r.attachmentDataUrl && (
                    <div><DownloadFileButton fileName={r.attachmentName} dataUrl={r.attachmentDataUrl} label={`Attachment: ${r.attachmentName}`} /></div>
                  )}
                  {r.collegeAdminNotes && (
                    <div className="alert-panel alert-info" style={{ padding: '7px 10px', fontSize: 12.5 }}>
                      <strong>College Admin Response:</strong> {r.collegeAdminNotes}
                    </div>
                  )}
                  {r.masterNotes && (
                    <div className="alert-panel alert-success" style={{ padding: '7px 10px', fontSize: 12.5 }}>
                      <strong>Master Portal Response ({r.masterHandledBy || 'Master'}):</strong> {r.masterNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== MODE 2: COLLEGE ADMIN PORTAL (INCOMING + TO MASTER) ====================
  if (mode === 'college-admin') {
    const incomingReqs = allRequests.filter((r) => r.sourcePortal !== 'college');
    const myToMasterReqs = allRequests.filter((r) => r.sourcePortal === 'college' || r.targetTier === 'master');

    const filteredIncoming = incomingReqs.filter((r) => {
      if (sourceFilter !== 'all' && r.sourcePortal !== sourceFilter) return false;
      if (statusFilter === 'pending' && !/pending/i.test(r.status)) return false;
      if (statusFilter === 'escalated' && r.targetTier !== 'master') return false;
      if (statusFilter === 'completed' && !/completed|implemented/i.test(r.status)) return false;
      return true;
    });

    return (
      <div className="stack">
        <PageHeader
          title="Portal Update Requests — College Admin Desk"
          subtitle="Manage all incoming portal update requests from Teachers, Students & College Workers, escalate Master-level changes, or send direct requests to Master Portal."
        />

        <div className="grid-4">
          <StatCard label="Incoming Requests" value={incomingReqs.length} hint="From Teachers, Students & Workers" icon={MessageSquare} />
          <StatCard label="Pending Review" value={incomingReqs.filter((r) => r.status === 'Pending College Admin').length} icon={Clock} tone="warning" />
          <StatCard label="Sent / Escalated to Master" value={myToMasterReqs.length} icon={ArrowUpRight} tone="info" />
          <StatCard label="Completed" value={allRequests.filter((r) => /completed|implemented/i.test(r.status)).length} icon={CheckCircle2} tone="success" />
        </div>

        <div className="report-tabs">
          <button type="button" className={`tab-btn ${subTab === 'incoming' ? 'active' : ''}`} onClick={() => setSubTab('incoming')}>
            Incoming from Other Portals ({incomingReqs.length})
          </button>
          <button type="button" className={`tab-btn ${subTab === 'toMaster' ? 'active' : ''}`} onClick={() => setSubTab('toMaster')}>
            Request to Master Portal ({myToMasterReqs.length})
          </button>
        </div>

        {subTab === 'incoming' && (
          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row"><Filter size={15} color="var(--accent)" /><span className="card-title">Requests from Teachers, Students &amp; College Workers</span></div>
              <div className="row">
                <select className="select" style={{ width: 170 }} value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                  <option value="all">All Portals</option>
                  <option value="teacher">Teachers Portal</option>
                  <option value="student">Student Portal</option>
                  <option value="worker">College Worker Portal</option>
                </select>
                <select className="select" style={{ width: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending Only</option>
                  <option value="escalated">Escalated to Master</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            {filteredIncoming.length === 0 ? (
              <EmptyState title="No Incoming Requests" message="Portal update requests raised from Teachers, Student, or College Worker portals will appear here." />
            ) : (
              <div className="stack">
                {filteredIncoming.map((r) => (
                  <div key={r.id} className="ticket-row-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div className="row">
                        <code>{r.id}</code>
                        <span className="badge">{r.sourcePortalLabel}</span>
                        <strong>{r.title}</strong>
                        <span className="badge badge-info">{r.category}</span>
                        <span className={`badge ${r.priority === 'Urgent' ? 'badge-danger' : 'badge-warning'}`}>{r.priority}</span>
                      </div>
                      <span className={`badge ${statusBadgeClass(r.status)}`}>{r.status}</span>
                    </div>
                    <div className="card-sub">
                      Requested by <strong>{r.requestedByName}</strong> ({r.requestedByRole}) &middot; {r.createdAt} {r.affectedArea ? `• Section: ${r.affectedArea}` : ''}
                    </div>
                    <div style={{ fontSize: 13 }}>{r.description}</div>
                    {r.attachmentDataUrl && (
                      <div><DownloadFileButton fileName={r.attachmentName} dataUrl={r.attachmentDataUrl} label={`Attachment: ${r.attachmentName}`} /></div>
                    )}
                    {r.collegeAdminNotes && (
                      <div className="alert-panel alert-info" style={{ padding: '6px 10px', fontSize: 12.5 }}>
                        <strong>College Admin Note:</strong> {r.collegeAdminNotes}
                      </div>
                    )}
                    {r.masterNotes && (
                      <div className="alert-panel alert-success" style={{ padding: '6px 10px', fontSize: 12.5 }}>
                        <strong>Master Portal Update ({r.masterHandledBy || 'Master'}):</strong> {r.masterNotes}
                      </div>
                    )}
                    <div className="custom-input-row">
                      <input
                        className="input"
                        placeholder="Add College Admin remarks or escalation note for Master Portal..."
                        value={noteDrafts[r.id] ?? ''}
                        onChange={(e) => setNoteDrafts((p) => ({ ...p, [r.id]: e.target.value }))}
                      />
                      <button type="button" className="btn btn-sm btn-success" onClick={() => handleCollegeAction(r.id, 'approve')}>
                        <CheckCircle2 size={13} /> Resolve
                      </button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => handleCollegeAction(r.id, 'escalate')}>
                        <ArrowUpRight size={13} /> Escalate to Master
                      </button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => handleCollegeAction(r.id, 'reject')}>
                        <XCircle size={13} /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {subTab === 'toMaster' && (
          <div className="stack">
            {renderRequestForm(
              'master',
              'Send Direct Portal Update Request to Master Portal',
              'Request Master Portal to add/update vehicles, buildings, hostels, mess halls, roles, rules, or global customizations.'
            )}

            <div className="card stack">
              <div className="card-title">Requests Sent / Escalated to Master Portal ({myToMasterReqs.length})</div>
              {myToMasterReqs.length === 0 ? (
                <EmptyState title="No Requests Sent to Master Yet" message="Use the form above or escalate an incoming request to Master Portal." />
              ) : (
                <div className="stack">
                  {myToMasterReqs.map((r) => (
                    <div key={r.id} className="ticket-row-card">
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <div className="row">
                          <code>{r.id}</code>
                          <strong>{r.title}</strong>
                          <span className="badge badge-info">{r.category}</span>
                          {r.escalatedBy && <span className="badge">Escalated from {r.sourcePortalLabel}</span>}
                        </div>
                        <span className={`badge ${statusBadgeClass(r.status)}`}>{r.status}</span>
                      </div>
                      <div className="card-sub">By {r.requestedByName} • {r.createdAt}</div>
                      <div style={{ fontSize: 13 }}>{r.description}</div>
                      {r.masterNotes && (
                        <div className="alert-panel alert-success" style={{ padding: '6px 10px', fontSize: 12.5 }}>
                          <strong>Master Portal Response:</strong> {r.masterNotes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== MODE 3: MASTER PORTAL (COLLEGE ADMIN REQUESTS + REQUEST UPDATE TO FOUNDER) ====================
  const masterQueue = allRequests.filter((r) => r.targetTier === 'master');
  const filteredMaster = masterQueue.filter((r) => {
    if (statusFilter === 'pending') return /pending|escalated|progress/i.test(r.status);
    if (statusFilter === 'completed') return /completed|implemented|approved/i.test(r.status);
    if (statusFilter === 'rejected') return /rejected/i.test(r.status);
    return true;
  });

  const currentCollegeId = activeCollege?.id || '';
  const currentCollegeCode = (activeCollege?.code || db.masterSettings?.institutionCode || '').toUpperCase();
  const myFounderReqs = (platform.founderUpdateRequests || []).filter(
    (fr) => (currentCollegeId && fr.collegeId === currentCollegeId) || (currentCollegeCode && (fr.collegeCode || '').toUpperCase() === currentCollegeCode)
  );

  return (
    <div className="stack">
      <PageHeader
        title="Portal Update Requests (College Admin ↔ Master ↔ Founder)"
        subtitle="Approve/implement requests from College Admin, escalate platform-level updates to the Founder, or submit your own portal update requests directly to the Founder Portal."
      />

      <div className="grid-4">
        <StatCard label="College Admin Queue" value={masterQueue.length} hint={`${masterQueue.filter((r) => /pending|escalated/i.test(r.status)).length} awaiting Master`} icon={MessageSquare} />
        <StatCard label="Sent to Founder" value={myFounderReqs.length} hint={`${myFounderReqs.filter((r) => /pending|review|progress/i.test(r.status)).length} active`} icon={Send} tone="info" />
        <StatCard label="Founder Implemented" value={myFounderReqs.filter((r) => /implemented|approved/i.test(r.status)).length} icon={CheckCircle2} tone="success" />
        <StatCard label="All College Requests" value={allRequests.length} hint="Across your 5 portals" icon={ArrowUpRight} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${masterSubTab === 'collegeAdmin' ? 'active' : ''}`} onClick={() => setMasterSubTab('collegeAdmin')}>
          1. Incoming from College Admin ({masterQueue.length})
        </button>
        <button type="button" className={`tab-btn ${masterSubTab === 'toFounder' ? 'active' : ''}`} onClick={() => setMasterSubTab('toFounder')}>
          2. Request Portal Update to Founder ({myFounderReqs.length})
        </button>
      </div>

      {masterSubTab === 'collegeAdmin' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <span className="card-title">Master Approval Queue ({filteredMaster.length})</span>
            <div className="row">
              {['all', 'pending', 'completed', 'rejected'].map((f) => (
                <button key={f} type="button" className={`btn btn-sm ${statusFilter === f ? 'btn-primary' : ''}`} onClick={() => setStatusFilter(f)}>
                  {f === 'all' ? 'All' : f === 'pending' ? 'Pending / Escalated' : f === 'completed' ? 'Implemented' : 'Rejected'}
                </button>
              ))}
            </div>
          </div>

          {filteredMaster.length === 0 ? (
            <EmptyState title="No Requests in Master Queue" message="Requests sent or escalated by College Admin will appear here for Master approval." />
          ) : (
            <div className="stack">
              {filteredMaster.map((r) => (
                <div key={r.id} className="ticket-row-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div className="row">
                      <code>{r.id}</code>
                      <strong>{r.title}</strong>
                      <span className="badge badge-info">{r.category}</span>
                      <span className="badge">{r.escalatedBy ? `Escalated by ${r.escalatedBy} (Origin: ${r.sourcePortalLabel})` : 'Direct from College Admin'}</span>
                      <span className={`badge ${r.priority === 'Urgent' ? 'badge-danger' : 'badge-warning'}`}>{r.priority}</span>
                    </div>
                    <span className={`badge ${statusBadgeClass(r.status)}`}>{r.status}</span>
                  </div>
                  <div className="card-sub">
                    Requested by <strong>{r.requestedByName}</strong> ({r.requestedByRole}) &middot; {r.createdAt} {r.affectedArea ? `• Section: ${r.affectedArea}` : ''}
                  </div>
                  <div style={{ fontSize: 13 }}>{r.description}</div>
                  {r.attachmentDataUrl && (
                    <div><DownloadFileButton fileName={r.attachmentName} dataUrl={r.attachmentDataUrl} label={`Attachment: ${r.attachmentName}`} /></div>
                  )}
                  {r.collegeAdminNotes && (
                    <div className="alert-panel alert-info" style={{ padding: '6px 10px', fontSize: 12.5 }}>
                      <strong>College Admin Note:</strong> {r.collegeAdminNotes}
                    </div>
                  )}
                  {r.masterNotes && (
                    <div className="alert-panel alert-success" style={{ padding: '6px 10px', fontSize: 12.5 }}>
                      <strong>Master Decision:</strong> {r.masterNotes}
                    </div>
                  )}
                  <div className="custom-input-row">
                    <input
                      className="input"
                      placeholder="Write Master decision or escalation note for Founder..."
                      value={noteDrafts[r.id] ?? ''}
                      onChange={(e) => setNoteDrafts((p) => ({ ...p, [r.id]: e.target.value }))}
                    />
                    <button type="button" className="btn btn-sm" onClick={() => handleMasterAction(r.id, 'In Progress (Master)')}>In Progress</button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => handleMasterAction(r.id, 'Implemented by Master')}>
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button type="button" className="btn btn-sm btn-warning" onClick={() => escalateCollegeReqToFounder(r)}>
                      <ArrowUpRight size={13} /> Escalate to Founder
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleMasterAction(r.id, 'Rejected by Master')}>
                      <XCircle size={13} /> Reject
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteRequest(r.id)} title="Delete"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {masterSubTab === 'toFounder' && (
        <div className="stack">
          <div className="alert-panel alert-info">
            <strong>Direct Line to Platform Founder:</strong> Need a new feature, custom portal update, license/plan upgrade, capacity increase, or technical fix? Submit a request below and track live Founder updates &amp; replies.
          </div>

          <form className="card stack" onSubmit={handleSubmitToFounder}>
            <div className="card-title">Submit Portal Update Request to Founder Portal</div>
            <div className="grid-4">
              <div className="field">
                <label>Update Category (Founder Customizable)</label>
                <select className="select" value={fForm.category} onChange={(e) => setFForm({ ...fForm, category: e.target.value })}>
                  {founderOpts.founderRequestCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Affected Portal</label>
                <select className="select" value={fForm.targetPortal} onChange={(e) => setFForm({ ...fForm, targetPortal: e.target.value })}>
                  <option>All Portals</option>
                  <option>Master Portal</option>
                  <option>College Portal</option>
                  <option>Teachers Portal</option>
                  <option>Student Portal</option>
                  <option>College Worker Portal</option>
                </select>
              </div>
              <div className="field">
                <label>Priority</label>
                <select className="select" value={fForm.priority} onChange={(e) => setFForm({ ...fForm, priority: e.target.value })}>
                  <option>Normal</option><option>High</option><option>Urgent</option>
                </select>
              </div>
              <div className="field">
                <label>Attachment (Optional PDF/Screenshot)</label>
                <FileUploadButton
                  label={fForm.attachmentName ? `Attached: ${fForm.attachmentName.slice(0, 18)}` : 'Attach File'}
                  onUploaded={(f) => setFForm((p) => ({ ...p, attachmentName: f.name, attachmentDataUrl: f.dataUrl }))}
                  onError={(m) => showToast(m, 'error')}
                />
              </div>
              <div className="field" style={{ gridColumn: 'span 4' }}>
                <label>Request Subject / Feature Title *</label>
                <input className="input" placeholder="e.g. Add Biometric Sync / Upgrade Plan to Enterprise / Add Custom Report Format" value={fForm.title} onChange={(e) => setFForm({ ...fForm, title: e.target.value })} required />
              </div>
            </div>
            <div className="field">
              <label>Detailed Update Requirements *</label>
              <textarea className="textarea" placeholder="Describe the portal update, customization, or license change you need from the Founder..." value={fForm.description} onChange={(e) => setFForm({ ...fForm, description: e.target.value })} required />
            </div>
            <div>
              <button type="submit" className="btn btn-primary"><Send size={14} /> Send Request to Founder Portal</button>
            </div>
          </form>

          <div className="card stack">
            <div className="card-title">My Requests to Founder Portal ({myFounderReqs.length})</div>
            {myFounderReqs.length === 0 ? (
              <EmptyState title="No Requests Sent to Founder Yet" message="Use the form above to request any portal update, feature, or license change from the Founder." />
            ) : (
              <div className="stack">
                {myFounderReqs.map((fr) => (
                  <div key={fr.id} className="ticket-row-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div className="row">
                        <code>{fr.id}</code>
                        <strong>{fr.title}</strong>
                        <span className="badge badge-info">{fr.category}</span>
                        <span className="badge">{fr.targetPortal}</span>
                        <span className={`badge ${fr.priority === 'Urgent' ? 'badge-danger' : 'badge-warning'}`}>{fr.priority}</span>
                        {fr.releaseVersion && <span className="badge badge-success">Release {fr.releaseVersion}</span>}
                      </div>
                      <span className={`badge ${statusBadgeClass(fr.status)}`}>{fr.status}</span>
                    </div>
                    <div className="card-sub">Submitted: {fr.createdAt} &middot; Updated: {fr.updatedAt}</div>
                    <div style={{ fontSize: 13 }}>{fr.description}</div>
                    {fr.attachmentDataUrl && (
                      <div><DownloadFileButton fileName={fr.attachmentName} dataUrl={fr.attachmentDataUrl} label={`Attachment: ${fr.attachmentName}`} /></div>
                    )}
                    {fr.founderNotes && (
                      <div className="alert-panel alert-success" style={{ padding: '7px 10px', fontSize: 12.5 }}>
                        <strong>Founder Update ({fr.handledBy || 'Platform Founder'}):</strong> {fr.founderNotes}
                      </div>
                    )}
                    {(fr.comments || []).length > 0 && (
                      <div className="comment-thread">
                        {fr.comments.map((c) => (
                          <div key={c.id} className={`comment-bubble ${c.authorRole === 'Platform Founder' ? 'from-founder' : ''}`}>
                            <strong>{c.authorName}</strong> <span className="card-sub">({c.authorRole} • {c.at})</span>
                            <div>{c.text}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="custom-input-row">
                      <input
                        className="input"
                        placeholder="Add follow-up message to Founder..."
                        value={commentDrafts[fr.id] || ''}
                        onChange={(e) => setCommentDrafts((p) => ({ ...p, [fr.id]: e.target.value }))}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          addFounderRequestComment(fr.id, commentDrafts[fr.id], 'master');
                          setCommentDrafts((p) => ({ ...p, [fr.id]: '' }));
                        }}
                      >
                        <Send size={12} /> Reply
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
