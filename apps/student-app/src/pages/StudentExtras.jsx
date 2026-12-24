import React, { useState } from 'react';
import { Calendar, MessageSquare, Wallet, Plus, CheckCircle2, Printer, Users, Send } from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  PageHeader,
  EmptyState,
  escapeHtml,
  printDocumentHtml,
  PortalUpdateRequestDesk,
} from '@campus/shared-core';

export default function StudentExtras() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const student = db.students.find((s) => s.usn === currentUser.refId);
  const [subTab, setSubTab] = useState('events'); // events | helpdesk | receipts

  const [tForm, setTForm] = useState({
    category: facOpts.grievanceCategories[0] || 'Academic / Exam',
    subject: '',
    location: '',
    priority: 'Normal',
    description: '',
  });

  if (!student) return null;

  const events = (db.campusEvents || []).filter((ev) => !ev.dept || ev.dept === student.dept);
  const myTickets = (db.grievances || []).filter((g) => g.raisedById === student.usn);
  const myReceipts = (db.financeRecords || []).filter(
    (f) => f.type === 'Fee Receipt' && ((f.usnOrId || '').toUpperCase() === student.usn.toUpperCase() || (f.usnOrId || '').toUpperCase() === (student.idNumber || '').toUpperCase())
  );

  const toggleRegister = (evId) => {
    updateDb((prev) => ({
      ...prev,
      campusEvents: (prev.campusEvents || []).map((ev) => {
        if (ev.id !== evId) return ev;
        const regs = ev.registrations || [];
        const exists = regs.some((r) => r.userId === student.usn);
        return {
          ...ev,
          registrations: exists
            ? regs.filter((r) => r.userId !== student.usn)
            : [...regs, { userId: student.usn, name: student.name, role: 'Student', dept: student.dept || '', registeredAt: new Date().toLocaleString() }],
        };
      }),
    }), 'Event registration updated!');
  };

  const submitTicket = (e) => {
    e.preventDefault();
    if (!tForm.subject.trim() || !tForm.description.trim()) return;
    const entry = {
      id: `TKT-${Date.now().toString().slice(-4)}`,
      ...tForm,
      raisedById: student.usn,
      raisedByName: `${student.name} (${student.idNumber || student.usn})`,
      raisedByRole: `Student • ${student.dept} ${student.semester}`,
      raisedByPortal: 'Student Portal',
      status: 'Open',
      resolutionNotes: '',
      createdAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      grievances: [entry, ...(prev.grievances || [])],
    }), `Helpdesk ticket ${entry.id} submitted!`);
    setTForm((p) => ({ ...p, subject: '', location: '', description: '' }));
  };

  const printFeeStatement = () => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const bal = Math.max(0, (Number(student.feeTotal) || 0) - (Number(student.feePaid) || 0));
    const rcptRows = myReceipts.map((r) => `
      <tr>
        <td>${escapeHtml(r.receiptNo)}</td>
        <td>${escapeHtml(r.date)}</td>
        <td>${escapeHtml(r.mode)}</td>
        <td>₹${Number(r.amount || 0).toLocaleString()}</td>
        <td>${escapeHtml(r.notes || '—')}</td>
      </tr>
    `).join('');

    printDocumentHtml(`Fee Statement - ${student.name}`, `
      <div class="doc-box">
        ${db.masterSettings?.institutionLogoDataUrl ? `<img src="${db.masterSettings.institutionLogoDataUrl}" style="height:46px;object-fit:contain;display:block;margin:0 auto 6px;" />` : ''}
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub"><strong>STUDENT FEE STATEMENT &amp; RECEIPTS</strong> &middot; Academic Year ${escapeHtml(db.masterSettings.academicYear || '')}</div>
        <table>
          <tbody>
            <tr><th>Student Name</th><td><strong>${escapeHtml(student.name)}</strong></td><th>ID / USN</th><td>${escapeHtml(student.idNumber || student.usn)}</td></tr>
            <tr><th>Department / Term</th><td>${escapeHtml(student.dept || '—')} &middot; ${escapeHtml(student.semester || '—')}</td><th>Scholarship</th><td>${escapeHtml(student.scholarship || 'None')}</td></tr>
            <tr><th>Total Annual Fee</th><td>₹${(Number(student.feeTotal) || 0).toLocaleString()}</td><th>Total Paid</th><td><strong>₹${(Number(student.feePaid) || 0).toLocaleString()}</strong> (Balance: ₹${bal.toLocaleString()})</td></tr>
          </tbody>
        </table>
        <h3 style="margin-top:16px;font-size:14px;">Recorded Fee Receipts (${myReceipts.length})</h3>
        ${myReceipts.length ? `<table><thead><tr><th>Receipt No</th><th>Date</th><th>Mode</th><th>Amount</th><th>Remarks</th></tr></thead><tbody>${rcptRows}</tbody></table>` : '<p style="font-size:12.5px;color:#555;">No individual ledger receipts linked yet.</p>'}
      </div>
    `);
  };

  const feeBal = Math.max(0, (Number(student.feeTotal) || 0) - (Number(student.feePaid) || 0));

  return (
    <div className="stack">
      <PageHeader
        title="Campus Events, Helpdesk &amp; Fee Receipts"
        subtitle="Register for workshops/hackathons/placements, raise Hostel/Mess/Bus/Academic support tickets & print your official fee statement."
      />

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'events' ? 'active' : ''}`} onClick={() => setSubTab('events')}>
          <Calendar size={13} style={{ display: 'inline', marginRight: 5 }} /> Events &amp; Placements ({events.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'helpdesk' ? 'active' : ''}`} onClick={() => setSubTab('helpdesk')}>
          <MessageSquare size={13} style={{ display: 'inline', marginRight: 5 }} /> Student Helpdesk ({myTickets.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'receipts' ? 'active' : ''}`} onClick={() => setSubTab('receipts')}>
          <Wallet size={13} style={{ display: 'inline', marginRight: 5 }} /> Fee Statement &amp; Receipts ({myReceipts.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'portalReq' ? 'active' : ''}`} onClick={() => setSubTab('portalReq')}>
          <Send size={13} style={{ display: 'inline', marginRight: 5 }} /> Request Portal Update (To College Admin)
        </button>
      </div>

      {subTab === 'events' && (
        <div className="card stack">
          <div className="card-title">Upcoming Campus Events, Hackathons &amp; Placement Drives</div>
          {events.length === 0 ? (
            <EmptyState title="No Events Posted Yet" message="Workshops, hackathons, seminars, and placement drives published by Master/College appear here." />
          ) : (
            <div className="grid-2">
              {events.map((ev) => {
                const isReg = (ev.registrations || []).some((r) => r.userId === student.usn);
                return (
                  <div key={ev.id} className="event-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span className="badge badge-info">{ev.category}</span>
                      <span className="badge"><Users size={12} /> {(ev.registrations || []).length} Joined</span>
                    </div>
                    <strong style={{ fontSize: 15 }}>{ev.title}</strong>
                    <div className="card-sub">{ev.date} {ev.time ? `at ${ev.time}` : ''} • {ev.venue || 'Campus'}</div>
                    {ev.description && <div style={{ fontSize: 13 }}>{ev.description}</div>}
                    <div>
                      <button
                        type="button"
                        className={`btn btn-sm ${isReg ? 'btn-success' : 'btn-primary'}`}
                        disabled={ev.registrationOpen === false && !isReg}
                        onClick={() => toggleRegister(ev.id)}
                      >
                        <CheckCircle2 size={13} /> {isReg ? 'Registered (Cancel)' : ev.registrationOpen === false ? 'Registration Closed' : 'Register Now'}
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
            <div className="card-title">Raise Student Grievance / Maintenance / Support Ticket</div>
            <div className="grid-4">
              <div className="field">
                <label>Category</label>
                <select className="select" value={tForm.category} onChange={(e) => setTForm({ ...tForm, category: e.target.value })}>
                  {facOpts.grievanceCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field"><label>Subject *</label><input className="input" placeholder="e.g. Hostel Room Fan / Bus Timing / Exam Issue" value={tForm.subject} onChange={(e) => setTForm({ ...tForm, subject: e.target.value })} required /></div>
              <div className="field"><label>Location (Room / Route / Lab)</label><input className="input" placeholder="e.g. Block A Room 204" value={tForm.location} onChange={(e) => setTForm({ ...tForm, location: e.target.value })} /></div>
              <div className="field">
                <label>Priority</label>
                <select className="select" value={tForm.priority} onChange={(e) => setTForm({ ...tForm, priority: e.target.value })}>
                  <option>Normal</option><option>High</option><option>Urgent</option>
                </select>
              </div>
            </div>
            <textarea className="textarea" placeholder="Explain your issue or request clearly..." value={tForm.description} onChange={(e) => setTForm({ ...tForm, description: e.target.value })} required />
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Submit Ticket</button></div>
          </form>

          <div className="card stack">
            <div className="card-title">My Tickets &amp; Resolution Status ({myTickets.length})</div>
            {myTickets.length === 0 ? (
              <EmptyState title="No Support Tickets Raised" message="Use the form above to report any Academic, Hostel, Mess, Bus, or IT issue." />
            ) : (
              myTickets.map((t) => (
                <div key={t.id} className="ticket-row-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div><code>{t.id}</code> <strong>{t.subject}</strong> <span className="badge badge-info">{t.category}</span></div>
                    <span className={`badge ${t.status === 'Resolved' ? 'badge-success' : 'badge-warning'}`}>{t.status}</span>
                  </div>
                  <div className="card-sub">{t.description}</div>
                  {t.resolutionNotes && (
                    <div className="alert-panel alert-success" style={{ padding: '6px 10px', fontSize: 12.5 }}>
                      <strong>Response ({t.handledBy || 'Admin'}):</strong> {t.resolutionNotes}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'receipts' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <div className="card-title">My Fee Summary &amp; Official Receipts</div>
              <div className="card-sub">
                Total: ₹{(Number(student.feeTotal) || 0).toLocaleString()} • Paid: <strong>₹{(Number(student.feePaid) || 0).toLocaleString()}</strong> • Balance: <span className={`badge ${feeBal <= 0 ? 'badge-success' : 'badge-warning'}`}>₹{feeBal.toLocaleString()}</span>
              </div>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={printFeeStatement}>
              <Printer size={14} /> Print Fee Statement (PDF)
            </button>
          </div>

          {myReceipts.length === 0 ? (
            <EmptyState title="No Individual Receipts Linked Yet" message="Fee receipts recorded by the Accountant with your USN/ID appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Receipt No</th><th>Date</th><th>Mode</th><th>Amount</th><th>Remarks</th></tr></thead>
                <tbody>
                  {myReceipts.map((r) => (
                    <tr key={r.id}>
                      <td><code>{r.receiptNo}</code></td>
                      <td>{r.date}</td>
                      <td><span className="badge badge-info">{r.mode}</span></td>
                      <td><strong>₹{Number(r.amount || 0).toLocaleString()}</strong></td>
                      <td>{r.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'portalReq' && <PortalUpdateRequestDesk mode="submit-to-college" compact />}
    </div>
  );
}
