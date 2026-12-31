import React, { useState } from 'react';
import { Bell, Calendar, MessageSquare, Plus, CheckCircle2, Users, Building2, Send } from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  getTerminology,
  PageHeader,
  EmptyState,
  PortalUpdateRequestDesk,
} from '@campus/shared-core';

export default function TeacherHubExtras() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const terms = getTerminology(db);

  const [subTab, setSubTab] = useState('broadcast'); // broadcast | events | helpdesk

  const [bcForm, setBcForm] = useState({
    title: '',
    body: '',
    dept: currentUser?.dept || '',
    semester: db.masterSettings.activeSemester || '',
  });

  const [ticketForm, setTicketForm] = useState({
    category: facOpts.grievanceCategories.find((c) => /lab|it|academic/i.test(c)) || facOpts.grievanceCategories[0] || 'IT / Lab / Wi-Fi',
    subject: '',
    location: '',
    priority: 'Normal',
    description: '',
  });

  const sendBroadcast = (e) => {
    e.preventDefault();
    if (!bcForm.title.trim() || !bcForm.body.trim()) return;
    const entry = {
      id: `SN-${Date.now().toString().slice(-4)}`,
      title: bcForm.title.trim(),
      body: bcForm.body.trim(),
      dept: bcForm.dept,
      semester: bcForm.semester,
      postedBy: `${currentUser.name} (${currentUser.subRole})`,
      date: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      studentNotifications: [entry, ...(prev.studentNotifications || [])],
    }), 'Announcement broadcast to students!');
    setBcForm((p) => ({ ...p, title: '', body: '' }));
  };

  const toggleEventRsvp = (evId) => {
    updateDb((prev) => ({
      ...prev,
      campusEvents: (prev.campusEvents || []).map((ev) => {
        if (ev.id !== evId) return ev;
        const regs = ev.registrations || [];
        const exists = regs.some((r) => r.userId === currentUser.refId);
        return {
          ...ev,
          registrations: exists
            ? regs.filter((r) => r.userId !== currentUser.refId)
            : [...regs, { userId: currentUser.refId, name: currentUser.name, role: currentUser.subRole, dept: currentUser.dept || '', registeredAt: new Date().toLocaleString() }],
        };
      }),
    }), 'Updated event registration!');
  };

  const submitTicket = (e) => {
    e.preventDefault();
    if (!ticketForm.subject.trim() || !ticketForm.description.trim()) return;
    const entry = {
      id: `TKT-${Date.now().toString().slice(-4)}`,
      ...ticketForm,
      raisedById: currentUser.refId,
      raisedByName: currentUser.name,
      raisedByRole: currentUser.subRole,
      raisedByPortal: 'Teachers Portal',
      status: 'Open',
      resolutionNotes: '',
      createdAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      grievances: [entry, ...(prev.grievances || [])],
    }), `Helpdesk ticket ${entry.id} submitted!`);
    setTicketForm((p) => ({ ...p, subject: '', location: '', description: '' }));
  };

  const myTickets = (db.grievances || []).filter((g) => g.raisedById === currentUser.refId);
  const events = db.campusEvents || [];

  return (
    <div className="stack">
      <PageHeader
        title="Class Broadcasts, Campus Events &amp; Faculty Helpdesk"
        subtitle="Send instant announcements to students, register for workshops/FDPs, and raise IT, Lab, or Campus Maintenance tickets."
      />

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'broadcast' ? 'active' : ''}`} onClick={() => setSubTab('broadcast')}>
          <Bell size={13} style={{ display: 'inline', marginRight: 5 }} /> Class Announcement Broadcast
        </button>
        <button type="button" className={`tab-btn ${subTab === 'events' ? 'active' : ''}`} onClick={() => setSubTab('events')}>
          <Calendar size={13} style={{ display: 'inline', marginRight: 5 }} /> Campus Events &amp; FDPs ({events.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'helpdesk' ? 'active' : ''}`} onClick={() => setSubTab('helpdesk')}>
          <MessageSquare size={13} style={{ display: 'inline', marginRight: 5 }} /> Helpdesk &amp; Lab Support ({myTickets.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'portalReq' ? 'active' : ''}`} onClick={() => setSubTab('portalReq')}>
          <Send size={13} style={{ display: 'inline', marginRight: 5 }} /> Request Portal Update (To College Admin)
        </button>
        <button type="button" className={`tab-btn ${subTab === 'buildings' ? 'active' : ''}`} onClick={() => setSubTab('buildings')}>
          <Building2 size={13} style={{ display: 'inline', marginRight: 5 }} /> {terms.deptLabel} Buildings &amp; Labs ({(db.collegeBuildings || []).length})
        </button>
      </div>

      {subTab === 'broadcast' && (
        <div className="stack">
          <form className="card stack" onSubmit={sendBroadcast}>
            <div className="card-title">Send Instant Notice to Students</div>
            <div className="grid-3">
              <div className="field"><label>Title *</label><input className="input" placeholder="e.g. Lab Viva Schedule / Extra Class" value={bcForm.title} onChange={(e) => setBcForm({ ...bcForm, title: e.target.value })} required /></div>
              <div className="field">
                <label>{terms.deptLabel}</label>
                <select className="select" value={bcForm.dept} onChange={(e) => setBcForm({ ...bcForm, dept: e.target.value })}>
                  <option value="">All {terms.deptLabel}s</option>
                  {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{terms.termLabel}</label>
                <select className="select" value={bcForm.semester} onChange={(e) => setBcForm({ ...bcForm, semester: e.target.value })}>
                  <option value="">All {terms.termLabel}s</option>
                  {(db.masterSettings.semesters || []).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <textarea className="textarea" placeholder="Write class instructions, venue change, or exam prep message..." value={bcForm.body} onChange={(e) => setBcForm({ ...bcForm, body: e.target.value })} required />
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Broadcast to Student Portal</button></div>
          </form>

          <div className="card stack">
            <div className="card-title">Recent Broadcasts ({(db.studentNotifications || []).length})</div>
            {(db.studentNotifications || []).length === 0 ? (
              <EmptyState title="No Broadcasts Sent Yet" message="Messages sent above appear instantly inside Student Portal." />
            ) : (
              (db.studentNotifications || []).slice(0, 12).map((n) => (
                <div key={n.id} className="emp-section">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{n.title}</strong>
                    <span className="badge badge-info">{n.dept || 'All'} • {n.semester || 'All'}</span>
                  </div>
                  <div className="card-sub" style={{ marginTop: 4 }}>{n.body || n.message}</div>
                  <div className="card-sub" style={{ fontSize: 11, marginTop: 4 }}>By {n.postedBy} • {n.date}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'events' && (
        <div className="card stack">
          <div className="card-title">Campus Events, Workshops &amp; FDPs</div>
          {events.length === 0 ? (
            <EmptyState title="No Campus Events Scheduled" message="Events published by Master or College Administration will appear here." />
          ) : (
            <div className="grid-2">
              {events.map((ev) => {
                const isReg = (ev.registrations || []).some((r) => r.userId === currentUser.refId);
                return (
                  <div key={ev.id} className="event-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span className="badge badge-info">{ev.category}</span>
                      <span className="badge"><Users size={12} /> {(ev.registrations || []).length}</span>
                    </div>
                    <strong>{ev.title}</strong>
                    <div className="card-sub">{ev.date} {ev.time ? `at ${ev.time}` : ''} • {ev.venue || 'Campus'}</div>
                    {ev.description && <div style={{ fontSize: 13 }}>{ev.description}</div>}
                    <div>
                      <button
                        type="button"
                        className={`btn btn-sm ${isReg ? 'btn-success' : 'btn-primary'}`}
                        disabled={ev.registrationOpen === false && !isReg}
                        onClick={() => toggleEventRsvp(ev.id)}
                      >
                        <CheckCircle2 size={13} /> {isReg ? 'Registered (Cancel)' : ev.registrationOpen === false ? 'Closed' : 'Register / RSVP'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'helpdesk' && (
        <div className="stack">
          <form className="card stack" onSubmit={submitTicket}>
            <div className="card-title">Raise Helpdesk / Lab Maintenance / IT Support Ticket</div>
            <div className="grid-4">
              <div className="field">
                <label>Category</label>
                <select className="select" value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}>
                  {facOpts.grievanceCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field"><label>Subject *</label><input className="input" placeholder="e.g. Projector / Lab PC issue" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} required /></div>
              <div className="field"><label>Room / Lab Location</label><input className="input" placeholder="e.g. CSE Lab 2 / Room 304" value={ticketForm.location} onChange={(e) => setTicketForm({ ...ticketForm, location: e.target.value })} /></div>
              <div className="field">
                <label>Priority</label>
                <select className="select" value={ticketForm.priority} onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}>
                  <option>Normal</option><option>High</option><option>Urgent</option>
                </select>
              </div>
            </div>
            <textarea className="textarea" placeholder="Describe the issue clearly..." value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} required />
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Submit Ticket</button></div>
          </form>

          <div className="card stack">
            <div className="card-title">My Submitted Tickets ({myTickets.length})</div>
            {myTickets.length === 0 ? (
              <EmptyState title="No Tickets Raised" message="Your IT, Lab, or Campus support tickets appear here." />
            ) : (
              myTickets.map((t) => (
                <div key={t.id} className="ticket-row-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div><code>{t.id}</code> <strong>{t.subject}</strong> <span className="badge badge-info">{t.category}</span></div>
                    <span className={`badge ${t.status === 'Resolved' ? 'badge-success' : 'badge-warning'}`}>{t.status}</span>
                  </div>
                  <div className="card-sub">{t.description}</div>
                  {t.resolutionNotes && <div className="alert-panel alert-success" style={{ padding: '6px 10px', fontSize: 12.5 }}><strong>Response:</strong> {t.resolutionNotes}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'portalReq' && <PortalUpdateRequestDesk mode="submit-to-college" compact />}

      {subTab === 'buildings' && (
        <div className="card stack">
          <div className="card-title">College Buildings, Classrooms &amp; {terms.practicalLabel}s (Synced from Master Portal)</div>
          {(db.collegeBuildings || []).length === 0 ? (
            <EmptyState title="No College Buildings Added Yet" message="Department buildings, classrooms & labs added in Master Portal appear here." />
          ) : (
            <div className="stack">
              {(db.collegeBuildings || []).map((b) => {
                const rooms = (db.buildingRooms || []).filter((r) => r.buildingId === b.id);
                return (
                  <div key={b.id} className="infra-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div><strong>{b.name}</strong> <code>{b.code}</code> <span className="badge badge-info">{b.buildingType}</span></div>
                      <span className="badge">{(b.departments || []).join(', ') || 'All Depts'}</span>
                    </div>
                    <div className="card-sub">Floors: {b.floors} • In-Charge: {b.inchargeName || '—'}</div>
                    {rooms.length > 0 && (
                      <div className="row" style={{ gap: 6 }}>
                        {rooms.map((sp) => (
                          <span key={sp.id} className="room-chip">
                            <strong>{sp.roomNo}</strong> {sp.name} <span className="badge badge-info">{sp.spaceType}</span> ({sp.capacity} seats)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
