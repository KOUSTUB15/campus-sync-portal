import React, { useState } from 'react';
import {
  MessageSquare,
  Calendar,
  Clock,
  ShieldCheck,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  Users,
} from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  getTerminology,
  PageHeader,
  StatCard,
  EmptyState,
  exportToCSV,
  MasterCustomSelect,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function CampusCommandHub() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const terms = getTerminology(db);

  const [subTab, setSubTab] = useState('helpdesk'); // helpdesk | events | visitors | shifts
  const [ticketFilter, setTicketFilter] = useState('all'); // all | Open | In Progress | Resolved
  const [replyDrafts, setReplyDrafts] = useState({});

  // Event / Placement Drive creation form
  const [evForm, setEvForm] = useState({
    title: '',
    category: facOpts.eventCategories[0] || 'Workshop / Seminar',
    date: new Date().toISOString().slice(0, 10),
    time: '10:00',
    venue: '',
    audience: 'All Portals',
    dept: '',
    organizer: currentUser?.name || 'Master Administration',
    description: '',
    registrationOpen: true,
  });

  const grievances = db.grievances || [];
  const events = db.campusEvents || [];
  const visitors = db.visitorLogs || [];
  const shifts = db.shiftCheckins || [];

  const filteredTickets = ticketFilter === 'all'
    ? grievances
    : grievances.filter((g) => (g.status || 'Open') === ticketFilter);

  const updateTicket = (id, status) => {
    const reply = (replyDrafts[id] || '').trim();
    updateDb((prev) => ({
      ...prev,
      grievances: (prev.grievances || []).map((g) =>
        g.id === id
          ? {
              ...g,
              status,
              resolutionNotes: reply || g.resolutionNotes || '',
              handledBy: currentUser?.name || 'Master Admin',
              updatedAt: new Date().toLocaleString(),
            }
          : g
      ),
    }), `Ticket marked "${status}"!`);
  };

  const addEvent = (e) => {
    e.preventDefault();
    if (!evForm.title.trim()) return;
    const rec = {
      id: `EVT-${Date.now().toString().slice(-4)}`,
      ...evForm,
      title: evForm.title.trim(),
      registrations: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      campusEvents: [rec, ...(prev.campusEvents || [])],
    }), `Published "${rec.title}" across portals!`);
    setEvForm((p) => ({ ...p, title: '', venue: '', description: '' }));
  };

  const toggleEventReg = (id) => {
    updateDb((prev) => ({
      ...prev,
      campusEvents: (prev.campusEvents || []).map((ev) =>
        ev.id === id ? { ...ev, registrationOpen: ev.registrationOpen === false } : ev
      ),
    }), 'Event registration status toggled.');
  };

  const exportEventAttendees = (ev) => {
    if (!ev.registrations?.length) return;
    exportToCSV(`${ev.title.replace(/\s+/g, '-').toLowerCase()}-attendees.csv`, ev.registrations.map((r, i) => ({
      Sl_No: i + 1,
      ID: r.userId,
      Name: r.name,
      Portal_Role: r.role,
      Department: r.dept || '',
      Registered_At: r.registeredAt,
    })));
  };

  return (
    <div className="stack">
      <PageHeader
        title="Campus Command Hub — Helpdesk, Events, Gate &amp; Shift Monitor"
        subtitle="Centralized Master oversight for grievances across all 5 portals, campus events/placements, visitor gate passes & daily College Worker shift attendance."
      />

      <div className="grid-4">
        <StatCard label="Open Helpdesk Tickets" value={grievances.filter((g) => g.status !== 'Resolved').length} hint={`${grievances.length} total`} icon={MessageSquare} tone={grievances.some((g) => g.status !== 'Resolved') ? 'warning' : 'success'} />
        <StatCard label="Campus Events &amp; Drives" value={events.length} hint={`${events.reduce((a, e) => a + (e.registrations?.length || 0), 0)} total RSVPs`} icon={Calendar} />
        <StatCard label="Gate Visitors Logged" value={visitors.length} hint={`${visitors.filter((v) => !v.checkOutTime).length} currently inside`} icon={ShieldCheck} />
        <StatCard label="Worker Shift Punches" value={shifts.length} hint={`${shifts.filter((s) => !s.checkOutTime).length} currently on duty`} icon={Clock} tone="success" />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'helpdesk' ? 'active' : ''}`} onClick={() => setSubTab('helpdesk')}>
          Helpdesk &amp; Grievances ({grievances.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'events' ? 'active' : ''}`} onClick={() => setSubTab('events')}>
          Events, Workshops &amp; Placements ({events.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'visitors' ? 'active' : ''}`} onClick={() => setSubTab('visitors')}>
          Campus Gate Visitor Log ({visitors.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'shifts' ? 'active' : ''}`} onClick={() => setSubTab('shifts')}>
          Worker Shift Attendance ({shifts.length})
        </button>
      </div>

      {/* TAB 1: HELPDESK & GRIEVANCES */}
      {subTab === 'helpdesk' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <span className="card-title">All-Portal Helpdesk &amp; Maintenance Tickets</span>
            <div className="row">
              {['all', 'Open', 'In Progress', 'Resolved'].map((st) => (
                <button key={st} type="button" className={`btn btn-sm ${ticketFilter === st ? 'btn-primary' : ''}`} onClick={() => setTicketFilter(st)}>
                  {st === 'all' ? `All (${grievances.length})` : st}
                </button>
              ))}
            </div>
          </div>

          {filteredTickets.length === 0 ? (
            <EmptyState title="No Helpdesk Tickets" message="Tickets submitted by Students, Teachers, Office Staff, or College Workers appear here in real time." />
          ) : (
            <div className="stack">
              {filteredTickets.map((t) => (
                <div key={t.id} className="ticket-row-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div className="row">
                      <code>{t.id}</code>
                      <strong>{t.subject}</strong>
                      <span className="badge badge-info">{t.category}</span>
                      <span className={`badge ${t.priority === 'Urgent' ? 'badge-danger' : 'badge-warning'}`}>{t.priority || 'Normal'}</span>
                    </div>
                    <span className={`badge ${t.status === 'Resolved' ? 'badge-success' : t.status === 'In Progress' ? 'badge-info' : 'badge-warning'}`}>
                      {t.status || 'Open'}
                    </span>
                  </div>
                  <div className="card-sub">
                    Raised by <strong>{t.raisedByName}</strong> ({t.raisedByRole} • {t.raisedByPortal}) on {t.createdAt} {t.location ? `• Location: ${t.location}` : ''}
                  </div>
                  <div style={{ fontSize: 13 }}>{t.description}</div>
                  {t.resolutionNotes && (
                    <div className="alert-panel alert-success" style={{ padding: '7px 10px', fontSize: 12.5 }}>
                      <strong>Latest Response ({t.handledBy || 'Admin'}):</strong> {t.resolutionNotes}
                    </div>
                  )}
                  <div className="custom-input-row">
                    <input
                      className="input"
                      placeholder="Write official response / action taken..."
                      value={replyDrafts[t.id] ?? ''}
                      onChange={(e) => setReplyDrafts((p) => ({ ...p, [t.id]: e.target.value }))}
                    />
                    <button type="button" className="btn btn-sm" onClick={() => updateTicket(t.id, 'In Progress')}>In Progress</button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => updateTicket(t.id, 'Resolved')}><CheckCircle2 size={13} /> Resolve</button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, grievances: (prev.grievances || []).filter((x) => x.id !== t.id) }), 'Ticket deleted')}><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CAMPUS EVENTS & PLACEMENTS */}
      {subTab === 'events' && (
        <div className="stack">
          <UniversalExcelBar datasetKey="campusEvents" label="Campus Events & Placement Drives — Excel Import / Export" />
          <form className="card stack" onSubmit={addEvent}>
            <div className="card-title">Publish Campus Event, Workshop, Hackathon or Placement Drive</div>
            <div className="grid-4">
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Event / Drive Title *</label>
                <input className="input" placeholder="e.g. Annual Tech Hackathon / Campus Placement Drive" value={evForm.title} onChange={(e) => setEvForm({ ...evForm, title: e.target.value })} required />
              </div>
              <MasterCustomSelect
                label="Event Category"
                optionGroup="facility"
                listKey="eventCategories"
                value={evForm.category}
                onChange={(val) => setEvForm((p) => ({ ...p, category: val }))}
                options={facOpts.eventCategories}
              />
              <div className="field">
                <label>Target {terms.deptLabel}</label>
                <select className="select" value={evForm.dept} onChange={(e) => setEvForm({ ...evForm, dept: e.target.value })}>
                  <option value="">All {terms.deptLabel}s</option>
                  {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
                </select>
              </div>
              <div className="field"><label>Date *</label><input type="date" className="input" value={evForm.date} onChange={(e) => setEvForm({ ...evForm, date: e.target.value })} required /></div>
              <div className="field"><label>Time</label><input type="time" className="input" value={evForm.time} onChange={(e) => setEvForm({ ...evForm, time: e.target.value })} /></div>
              <div className="field"><label>Venue / Auditorium</label><input className="input" placeholder="e.g. Main Auditorium / Seminar Hall" value={evForm.venue} onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })} /></div>
              <div className="field"><label>Organizer / Coordinator</label><input className="input" value={evForm.organizer} onChange={(e) => setEvForm({ ...evForm, organizer: e.target.value })} /></div>
            </div>
            <div className="field">
              <label>Details, Eligibility &amp; Instructions</label>
              <textarea className="textarea" placeholder="Schedule, eligibility criteria, dress code, or registration notes..." value={evForm.description} onChange={(e) => setEvForm({ ...evForm, description: e.target.value })} />
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Publish Event to Portals</button></div>
          </form>

          <div className="card stack">
            <div className="card-title">Published Events &amp; Registrations ({events.length})</div>
            {events.length === 0 ? (
              <EmptyState title="No Events Published Yet" message="Create a seminar, workshop, hackathon, or placement drive above." />
            ) : (
              <div className="grid-2">
                {events.map((ev) => (
                  <div key={ev.id} className="event-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span className="badge badge-info">{ev.category}</span>
                      <span className={`badge ${ev.registrationOpen !== false ? 'badge-success' : 'badge-warning'}`}>
                        {ev.registrationOpen !== false ? 'Registration Open' : 'Closed'}
                      </span>
                    </div>
                    <strong style={{ fontSize: 15 }}>{ev.title}</strong>
                    <div className="card-sub">
                      {ev.date} {ev.time ? `at ${ev.time}` : ''} &middot; {ev.venue || 'Campus'} &middot; {ev.dept || `All ${terms.deptLabel}s`}
                    </div>
                    {ev.description && <div style={{ fontSize: 13 }}>{ev.description}</div>}
                    <div className="row" style={{ justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                      <span className="badge"><Users size={12} /> {(ev.registrations || []).length} Registered</span>
                      <div className="row">
                        <button type="button" className="btn btn-sm" onClick={() => toggleEventReg(ev.id)}>
                          {ev.registrationOpen !== false ? 'Close RSVP' : 'Reopen RSVP'}
                        </button>
                        {(ev.registrations || []).length > 0 && (
                          <button type="button" className="btn btn-sm" onClick={() => exportEventAttendees(ev)}>
                            <Download size={13} /> CSV
                          </button>
                        )}
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, campusEvents: (prev.campusEvents || []).filter((x) => x.id !== ev.id) }), 'Event deleted')}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CAMPUS GATE VISITOR LOG */}
      {subTab === 'visitors' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <span className="card-title">Campus Gate &amp; Office Visitor Register ({visitors.length})</span>
            {visitors.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={() => exportToCSV('campus-visitor-log.csv', visitors)}>
                <Download size={13} /> Export CSV
              </button>
            )}
          </div>
          {visitors.length === 0 ? (
            <EmptyState title="No Visitors Logged Yet" message="Visitors checked in via College Portal or College Worker Portal appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Pass No &amp; Date</th><th>Visitor &amp; Phone</th><th>Purpose &amp; Meeting</th><th>Vehicle / ID</th><th>In / Out</th><th>Action</th></tr></thead>
                <tbody>
                  {visitors.map((v) => (
                    <tr key={v.id}>
                      <td><code>{v.passNo || v.id}</code><div className="card-sub">{v.date}</div></td>
                      <td><strong>{v.visitorName}</strong><div className="card-sub">{v.phone || '—'}</div></td>
                      <td>{v.purpose}<div className="card-sub">Host: {v.whomToMeet || 'Office'}</div></td>
                      <td>{v.vehicleNo || 'On Foot'}<div className="card-sub">{v.idProof || '—'}</div></td>
                      <td>
                        <div>In: {v.checkInTime}</div>
                        <div className="card-sub">{v.checkOutTime ? `Out: ${v.checkOutTime}` : <span className="badge badge-warning">Inside Campus</span>}</div>
                      </td>
                      <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, visitorLogs: (prev.visitorLogs || []).filter((x) => x.id !== v.id) }), 'Visitor entry deleted')}><Trash2 size={13} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: WORKER DAILY SHIFT ATTENDANCE */}
      {subTab === 'shifts' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <span className="card-title">College Worker Daily Shift Attendance ({shifts.length})</span>
            {shifts.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={() => exportToCSV('worker-shift-attendance.csv', shifts)}>
                <Download size={13} /> Export CSV
              </button>
            )}
          </div>
          {shifts.length === 0 ? (
            <EmptyState title="No Shift Check-Ins Recorded Yet" message="When College Workers punch In/Out inside College Worker Portal, their daily shift logs appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Worker &amp; Role</th><th>Shift &amp; Unit</th><th>Check-In</th><th>Check-Out</th><th>Handover Notes</th></tr></thead>
                <tbody>
                  {shifts.map((s) => (
                    <tr key={s.id}>
                      <td>{s.date}</td>
                      <td><strong>{s.workerName}</strong><div className="card-sub">{s.workerRole}</div></td>
                      <td><span className="badge badge-info">{s.shift}</span><div className="card-sub">{s.unit || 'Campus'}</div></td>
                      <td><strong>{s.checkInTime}</strong></td>
                      <td>{s.checkOutTime ? <strong>{s.checkOutTime}</strong> : <span className="badge badge-success">On Duty</span>}</td>
                      <td>{s.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
