import React, { useState } from 'react';
import {
  ClipboardCheck,
  ShieldAlert,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Plus,
  Printer,
  MessageSquare,
} from 'lucide-react';
import {
  useCampusStore,
  PageHeader,
  StatCard,
  EmptyState,
  escapeHtml,
  printDocumentHtml,
  PortalUpdateRequestDesk,
} from '@campus/shared-core';

export default function WorkerDutiesRules({ worker }) {
  const { db, updateDb, currentUser } = useCampusStore();
  const workerRoles = worker?.roles?.length ? worker.roles : [currentUser?.subRole || 'College Worker'];
  const [subTab, setSubTab] = useState('duties'); // duties | shift | visitors | tickets
  const [shiftNote, setShiftNote] = useState('');
  const [visForm, setVisForm] = useState({ visitorName: '', phone: '', purpose: '', whomToMeet: '', vehicleNo: '', idProof: '' });
  const [replyDrafts, setReplyDrafts] = useState({});
  const [sosForm, setSosForm] = useState({ category: 'Hostel Maintenance', location: '', description: '' });

  const raiseUrgentIncident = (e) => {
    e.preventDefault();
    if (!sosForm.description.trim()) return;
    const entry = {
      id: `INC-${Date.now().toString().slice(-4)}`,
      category: sosForm.category,
      subject: `[Worker Urgent Alert] ${sosForm.category}`,
      location: sosForm.location.trim() || worker?.assignedHostelBlock || worker?.assignedBusRoute || 'Campus',
      priority: 'Urgent',
      description: sosForm.description.trim(),
      raisedById: currentUser.refId,
      raisedByName: currentUser.name,
      raisedByRole: workerRoles.join(' + '),
      raisedByPortal: 'College Worker Portal',
      status: 'Open',
      resolutionNotes: '',
      createdAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      grievances: [entry, ...(prev.grievances || [])],
    }), `Urgent incident alert ${entry.id} dispatched to Master & College Admin!`);
    setSosForm((p) => ({ ...p, location: '', description: '' }));
  };

  const myTasks = (db.workerTasks || []).filter(
    (t) => !t.assignedToId || t.assignedToId === currentUser.refId
  );

  const myRules = (db.facilityRules || []).filter(
    (r) =>
      r.isActive !== false &&
      (!(r.applicableRoles || []).length ||
        (r.applicableRoles || []).some((ar) => workerRoles.includes(ar)) ||
        /general/i.test(r.domain || ''))
  );

  const myShifts = (db.shiftCheckins || []).filter((s) => s.workerId === currentUser.refId);
  const activeShift = myShifts.find((s) => !s.checkOutTime);

  const facilityTickets = (db.grievances || []).filter((g) =>
    /hostel|mess|bus|transport|ambulance|security|maintenance|general/i.test(g.category || '')
  );

  const toggleTaskDone = (id) => {
    updateDb((prev) => ({
      ...prev,
      workerTasks: (prev.workerTasks || []).map((t) =>
        t.id === id ? { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed', completedAt: new Date().toLocaleString() } : t
      ),
    }), 'Task status updated!');
  };

  const handleShiftCheckIn = () => {
    const unit = worker?.assignedHostelBlock || worker?.assignedMessUnit || worker?.assignedBusRoute || worker?.assignedAmbulanceNo || 'Campus Wide';
    const rec = {
      id: `SHF-${Date.now().toString().slice(-4)}`,
      workerId: currentUser.refId,
      workerName: currentUser.name,
      workerRole: workerRoles.join(' + '),
      shift: worker?.workerShift || 'Standard Shift',
      unit,
      date: new Date().toISOString().slice(0, 10),
      checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      checkOutTime: '',
      notes: shiftNote.trim(),
    };
    updateDb((prev) => ({
      ...prev,
      shiftCheckins: [rec, ...(prev.shiftCheckins || [])],
    }), 'Shift Check-In recorded!');
    setShiftNote('');
  };

  const handleShiftCheckOut = (shiftId) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    updateDb((prev) => ({
      ...prev,
      shiftCheckins: (prev.shiftCheckins || []).map((s) =>
        s.id === shiftId ? { ...s, checkOutTime: nowTime, notes: shiftNote.trim() || s.notes } : s
      ),
    }), 'Shift Check-Out recorded!');
    setShiftNote('');
  };

  const addVisitor = (e) => {
    e.preventDefault();
    if (!visForm.visitorName.trim()) return;
    const entry = {
      id: `VIS-${Date.now().toString().slice(-4)}`,
      passNo: `VP-${Date.now().toString().slice(-5)}`,
      date: new Date().toISOString().slice(0, 10),
      checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      checkOutTime: '',
      loggedBy: currentUser.name,
      ...visForm,
    };
    updateDb((prev) => ({
      ...prev,
      visitorLogs: [entry, ...(prev.visitorLogs || [])],
    }), `Gate Pass ${entry.passNo} issued!`);
    setVisForm({ visitorName: '', phone: '', purpose: '', whomToMeet: '', vehicleNo: '', idProof: '' });
  };

  const checkoutVisitor = (id) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    updateDb((prev) => ({
      ...prev,
      visitorLogs: (prev.visitorLogs || []).map((v) => (v.id === id ? { ...v, checkOutTime: nowTime } : v)),
    }), 'Visitor checked out!');
  };

  const printVisitorPass = (v) => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    printDocumentHtml(`Gate Pass ${v.passNo}`, `
      <div class="doc-box" style="max-width:440px;">
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub"><strong>CAMPUS GATE VISITOR PASS</strong> &middot; ${escapeHtml(v.passNo)}</div>
        <table>
          <tbody>
            <tr><th>Visitor</th><td><strong>${escapeHtml(v.visitorName)}</strong> (${escapeHtml(v.phone || '—')})</td></tr>
            <tr><th>Purpose / Host</th><td>${escapeHtml(v.purpose)} • ${escapeHtml(v.whomToMeet || 'Office')}</td></tr>
            <tr><th>Vehicle / ID</th><td>${escapeHtml(v.vehicleNo || 'On Foot')} • ${escapeHtml(v.idProof || '—')}</td></tr>
            <tr><th>Date &amp; In Time</th><td>${escapeHtml(v.date)} • ${escapeHtml(v.checkInTime)}</td></tr>
          </tbody>
        </table>
      </div>
    `);
  };

  const updateFacilityTicket = (id, status) => {
    const reply = (replyDrafts[id] || '').trim();
    updateDb((prev) => ({
      ...prev,
      grievances: (prev.grievances || []).map((g) =>
        g.id === id
          ? { ...g, status, resolutionNotes: reply || g.resolutionNotes || '', handledBy: `${currentUser.name} (${workerRoles[0]})`, updatedAt: new Date().toLocaleString() }
          : g
      ),
    }), `Ticket marked "${status}"!`);
  };

  return (
    <div className="stack">
      <PageHeader
        title="My Duties, Shift Punch, Gate Pass &amp; Master Rules"
        subtitle={`Role(s): ${workerRoles.join(' + ')} • Shift: ${worker?.workerShift || 'Standard'} ${worker?.dutyNotes ? `• ${worker.dutyNotes}` : ''}`}
        actions={
          activeShift ? (
            <button type="button" className="btn btn-sm btn-danger" onClick={() => handleShiftCheckOut(activeShift.id)}>
              <LogOut size={14} /> Punch Out (In since {activeShift.checkInTime})
            </button>
          ) : (
            <button type="button" className="btn btn-sm btn-primary" onClick={handleShiftCheckIn}>
              <LogIn size={14} /> Shift Punch In
            </button>
          )
        }
      />

      <div className="grid-4">
        <StatCard label="Pending Tasks" value={myTasks.filter((t) => t.status !== 'Completed').length} icon={ClipboardCheck} tone="warning" />
        <StatCard label="Shift Status" value={activeShift ? 'On Duty' : 'Off Duty'} hint={activeShift ? `In at ${activeShift.checkInTime}` : `${myShifts.length} total shifts`} icon={Clock} tone={activeShift ? 'success' : undefined} />
        <StatCard label="Facility Tickets" value={facilityTickets.filter((t) => t.status !== 'Resolved').length} hint="Hostel / Mess / Bus / Gate" icon={MessageSquare} />
        <StatCard label="Applicable Rules" value={myRules.length} icon={ShieldAlert} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'duties' ? 'active' : ''}`} onClick={() => setSubTab('duties')}>
          Duties &amp; Master Rules ({myTasks.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'shift' ? 'active' : ''}`} onClick={() => setSubTab('shift')}>
          Daily Shift Check-In / Out ({myShifts.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'visitors' ? 'active' : ''}`} onClick={() => setSubTab('visitors')}>
          Campus Gate Visitor Pass ({(db.visitorLogs || []).length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'tickets' ? 'active' : ''}`} onClick={() => setSubTab('tickets')}>
          Facility Helpdesk Tickets ({facilityTickets.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'portalReq' ? 'active' : ''}`} onClick={() => setSubTab('portalReq')}>
          Request Portal Update (To College Admin)
        </button>
      </div>

      {subTab === 'duties' && (
        <div className="stack">
          
          <form className="card stack" onSubmit={raiseUrgentIncident} style={{ borderLeft: '4px solid var(--danger)' }}>
            <div className="row">
              <ShieldAlert size={16} color="var(--danger)" />
              <span className="card-title">Quick Urgent Incident / Emergency Alert (Direct to Master &amp; College Office)</span>
            </div>
            <div className="grid-3">
              <select className="select" value={sosForm.category} onChange={(e) => setSosForm({ ...sosForm, category: e.target.value })}>
                <option>Hostel Maintenance</option>
                <option>Mess Food &amp; Hygiene</option>
                <option>College Bus / Transport</option>
                <option>Ambulance / Medical</option>
                <option>Campus Security / General</option>
              </select>
              <input className="input" placeholder="Exact Location / Block / Bus Route" value={sosForm.location} onChange={(e) => setSosForm({ ...sosForm, location: e.target.value })} />
              <div className="custom-input-row">
                <input className="input" placeholder="Describe urgent issue..." value={sosForm.description} onChange={(e) => setSosForm({ ...sosForm, description: e.target.value })} required />
                <button type="submit" className="btn btn-sm btn-danger-solid">Send Alert</button>
              </div>
            </div>
          </form>

          <div className="card stack">
            <div className="card-title">Assigned Duties &amp; Tasks (From Master Portal)</div>
            {myTasks.length === 0 ? (
              <EmptyState title="No Tasks Assigned Yet" message="Tasks assigned to you by Master Portal will appear here." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Task &amp; Instructions</th><th>Area / Due</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {myTasks.map((t) => (
                      <tr key={t.id}>
                        <td><strong>{t.title}</strong><div className="card-sub">{t.notes}</div></td>
                        <td>{t.location || 'Campus'} • {t.dueDate || 'Today'}</td>
                        <td><span className={`badge ${t.status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>{t.status}</span></td>
                        <td>
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => toggleTaskDone(t.id)}>
                            {t.status === 'Completed' ? 'Reopen' : 'Mark Completed'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card stack">
            <div className="card-title">Active Institutional Rules for Your Role(s)</div>
            {worker?.customRulesNote && (
              <div className="alert-panel alert-warning">
                <strong>Direct Master Instruction:</strong> {worker.customRulesNote}
              </div>
            )}
            {myRules.length === 0 ? (
              <EmptyState title="No Rules Published Yet" message="Rules published in Master Portal → College Workers & Rules will appear here." />
            ) : (
              <div className="grid-2">
                {myRules.map((rule) => (
                  <div key={rule.id} className="emp-section stack" style={{ gap: 5 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>{rule.title}</strong>
                      <span className={`badge ${rule.priority === 'Mandatory' ? 'badge-danger' : 'badge-info'}`}>{rule.domain} • {rule.priority}</span>
                    </div>
                    <div className="card-sub">{rule.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'shift' && (
        <div className="card stack">
          <div className="card-title">Daily Shift Attendance Punch &amp; Handover Notes</div>
          <div className="custom-input-row">
            <input className="input" placeholder="Shift handover remarks / vehicle keys / block status..." value={shiftNote} onChange={(e) => setShiftNote(e.target.value)} />
            {activeShift ? (
              <button type="button" className="btn btn-danger" onClick={() => handleShiftCheckOut(activeShift.id)}><LogOut size={14} /> Punch Out</button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={handleShiftCheckIn}><LogIn size={14} /> Punch In</button>
            )}
          </div>
          {myShifts.length === 0 ? (
            <EmptyState title="No Shift Punches Recorded Yet" message="Click Punch In when starting your shift." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Shift &amp; Unit</th><th>Check-In</th><th>Check-Out</th><th>Handover Notes</th></tr></thead>
                <tbody>
                  {myShifts.map((s) => (
                    <tr key={s.id}>
                      <td>{s.date}</td>
                      <td><span className="badge badge-info">{s.shift}</span> <span className="card-sub">{s.unit}</span></td>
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

      {subTab === 'visitors' && (
        <div className="stack">
          <form className="card stack" onSubmit={addVisitor}>
            <div className="card-title">Campus Security / Gate Visitor Entry</div>
            <div className="grid-3">
              <input className="input" placeholder="Visitor Name *" value={visForm.visitorName} onChange={(e) => setVisForm({ ...visForm, visitorName: e.target.value })} required />
              <input className="input" placeholder="Mobile Number" value={visForm.phone} onChange={(e) => setVisForm({ ...visForm, phone: e.target.value })} />
              <input className="input" placeholder="Purpose of Visit *" value={visForm.purpose} onChange={(e) => setVisForm({ ...visForm, purpose: e.target.value })} required />
              <input className="input" placeholder="Whom to Meet / Block" value={visForm.whomToMeet} onChange={(e) => setVisForm({ ...visForm, whomToMeet: e.target.value })} />
              <input className="input" placeholder="Vehicle No." value={visForm.vehicleNo} onChange={(e) => setVisForm({ ...visForm, vehicleNo: e.target.value })} />
              <input className="input" placeholder="ID Proof (Aadhaar / DL)" value={visForm.idProof} onChange={(e) => setVisForm({ ...visForm, idProof: e.target.value })} />
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Check-In Visitor</button></div>
          </form>

          {(db.visitorLogs || []).length > 0 && (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Pass</th><th>Visitor</th><th>Purpose &amp; Host</th><th>In / Out</th><th>Actions</th></tr></thead>
                  <tbody>
                    {(db.visitorLogs || []).map((v) => (
                      <tr key={v.id}>
                        <td><code>{v.passNo}</code><div className="card-sub">{v.date}</div></td>
                        <td><strong>{v.visitorName}</strong><div className="card-sub">{v.phone || '—'}</div></td>
                        <td>{v.purpose}<div className="card-sub">{v.whomToMeet || 'Office'}</div></td>
                        <td>In: {v.checkInTime} {v.checkOutTime ? `• Out: ${v.checkOutTime}` : ''}</td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" onClick={() => printVisitorPass(v)}><Printer size={13} /> Pass</button>
                          {!v.checkOutTime && <button type="button" className="btn btn-sm btn-primary" onClick={() => checkoutVisitor(v.id)}>Check Out</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'tickets' && (
        <div className="card stack">
          <div className="card-title">Hostel, Mess, Bus, Ambulance &amp; Campus Maintenance Tickets ({facilityTickets.length})</div>
          {facilityTickets.length === 0 ? (
            <EmptyState title="No Facility Maintenance Tickets" message="Maintenance and service tickets raised by Students or Staff appear here." />
          ) : (
            facilityTickets.map((t) => (
              <div key={t.id} className="ticket-row-card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div><code>{t.id}</code> <strong>{t.subject}</strong> <span className="badge badge-info">{t.category}</span></div>
                  <span className={`badge ${t.status === 'Resolved' ? 'badge-success' : 'badge-warning'}`}>{t.status}</span>
                </div>
                <div className="card-sub">By {t.raisedByName} {t.location ? `• Location: ${t.location}` : ''} • {t.createdAt}</div>
                <div style={{ fontSize: 13 }}>{t.description}</div>
                <div className="custom-input-row">
                  <input className="input" placeholder="Action taken / repair update..." value={replyDrafts[t.id] ?? ''} onChange={(e) => setReplyDrafts((p) => ({ ...p, [t.id]: e.target.value }))} />
                  <button type="button" className="btn btn-sm" onClick={() => updateFacilityTicket(t.id, 'In Progress')}>In Progress</button>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => updateFacilityTicket(t.id, 'Resolved')}><CheckCircle2 size={13} /> Resolve</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'portalReq' && <PortalUpdateRequestDesk mode="submit-to-college" compact />}
    </div>
  );
}
