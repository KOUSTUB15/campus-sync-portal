import React, { useState } from 'react';
import { RefreshCw, Check, X, Send, CheckCircle2, Calendar } from 'lucide-react';
import { useCampusStore, getTerminology, isReplacementActive, PageHeader, EmptyState } from '@campus/shared-core';

export default function ClassReplacementCenter() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('request');

  const mySubjects = db.subjects.filter((s) => s.facultyId === currentUser.refId);
  const otherTeachers = db.teachers.filter((t) => t.id !== currentUser.refId);

  const [form, setForm] = useState({
    subjectId: mySubjects[0]?.id || '',
    replacementFacultyId: '',
    from: new Date().toISOString().slice(0, 10),
    to: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const [noteMap, setNoteMap] = useState({});

  const allReps = db.classReplacements || [];
  const incomingPending = allReps.filter((r) => r.replacementFacultyId === currentUser.refId && r.status === 'Pending Colleague');
  const myCoveringActive = allReps.filter((r) => r.replacementFacultyId === currentUser.refId && isReplacementActive(r));
  const myOutgoing = allReps.filter((r) => r.requestingFacultyId === currentUser.refId);

  const sendReplacementRequest = (e) => {
    e.preventDefault();
    const repFac = db.teachers.find((t) => t.id === form.replacementFacultyId);
    if (!repFac) { showToast('Select a faculty colleague to request replacement.', 'error'); return; }
    const sub = db.subjects.find((s) => s.id === form.subjectId);
    const subjectName = sub ? `${sub.code} ${sub.name}` : `All ${currentUser.dept} Classes`;
    const semester = sub ? sub.semester : db.masterSettings.activeSemester;
    const dept = sub ? sub.dept : currentUser.dept;

    const rec = {
      id: `REP-${Date.now().toString().slice(-4)}`,
      requestingFacultyId: currentUser.refId,
      requestingFacultyName: currentUser.name,
      requestingRole: currentUser.subRole,
      replacementFacultyId: repFac.id,
      replacementFacultyName: repFac.name,
      subjectId: sub ? sub.id : '',
      subjectName,
      semester,
      dept,
      from: form.from,
      to: form.to,
      reason: form.reason.trim(),
      status: 'Pending Colleague',
      colleagueNote: '',
      returnedAt: '',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    updateDb((prev) => ({
      ...prev,
      classReplacements: [rec, ...(prev.classReplacements || [])],
    }), `Class replacement request sent to ${repFac.name}! Once they accept, forward it to HOD.`);
    setForm({ ...form, reason: '' });
    setSubTab('outgoing');
  };

  const respondToRequest = (rep, accepted) => {
    const note = noteMap[rep.id] || '';
    updateDb((prev) => ({
      ...prev,
      classReplacements: (prev.classReplacements || []).map((r) =>
        r.id === rep.id
          ? { ...r, status: accepted ? 'Accepted by Colleague' : 'Declined by Colleague', colleagueNote: note }
          : r
      ),
    }), accepted
      ? `Accepted replacement for ${rep.requestingFacultyName}! They can now forward the leave to HOD.`
      : 'Replacement request declined.');
  };

  const forwardLeaveToHod = (rep) => {
    const isHodSelf = currentUser.subRole === 'HOD';
    const leaveId = `LV-${Date.now().toString().slice(-4)}`;

    updateDb((prev) => {
      const nextStatus = isHodSelf ? 'Active' : 'Pending HOD';
      const nextReps = (prev.classReplacements || []).map((r) =>
        r.id === rep.id ? { ...r, status: nextStatus, leaveId } : r
      );
      const nextLeaves = [{
        id: leaveId,
        applicantType: 'faculty',
        applicantId: currentUser.refId,
        applicantName: currentUser.name,
        dept: currentUser.dept,
        from: rep.from,
        to: rep.to,
        reason: `${rep.reason} (Replacement accepted by ${rep.replacementFacultyName} for ${rep.subjectName})`,
        status: isHodSelf ? 'Approved' : 'Pending',
        replacementId: rep.id,
        replacementFacultyId: rep.replacementFacultyId,
        replacementFacultyName: rep.replacementFacultyName,
      }, ...prev.leaves];

      let nextTimetable = prev.timetable;
      let nextNotifs = prev.studentNotifications || [];
      if (isHodSelf) {
        nextTimetable = {
          ...prev.timetable,
          entries: prev.timetable.entries.map((entry) =>
            (rep.subjectId ? entry.subjectId === rep.subjectId : entry.facultyId === rep.requestingFacultyId)
              ? { ...entry, replacementFacultyId: rep.replacementFacultyId, replacementFacultyName: rep.replacementFacultyName, replacementReason: `Until ${rep.to}`, replacementId: rep.id }
              : entry
          ),
        };
        nextNotifs = [{
          id: `SN-${Date.now().toString().slice(-4)}`,
          type: 'Replacement',
          semester: rep.semester,
          dept: rep.dept,
          title: `Class Replacement Active: ${rep.subjectName}`,
          message: `${rep.replacementFacultyName} will take ${rep.subjectName} in place of ${rep.requestingFacultyName} (${rep.from} to ${rep.to}) until ${rep.requestingFacultyName} returns.`,
          date: new Date().toISOString().slice(0, 10),
        }, ...nextNotifs];
      }

      return { ...prev, classReplacements: nextReps, leaves: nextLeaves, timetable: nextTimetable, studentNotifications: nextNotifs };
    }, isHodSelf
      ? 'Replacement activated & students notified!'
      : 'Leave request with accepted replacement forwarded to HOD for permission!');
  };

  const markReturned = (rep) => {
    const today = new Date().toISOString().slice(0, 10);
    updateDb((prev) => ({
      ...prev,
      classReplacements: (prev.classReplacements || []).map((r) =>
        r.id === rep.id ? { ...r, status: 'Completed', returnedAt: today } : r
      ),
      timetable: {
        ...prev.timetable,
        entries: prev.timetable.entries.map((entry) =>
          entry.replacementId === rep.id || (entry.facultyId === rep.requestingFacultyId && entry.replacementFacultyId === rep.replacementFacultyId)
            ? { ...entry, replacementFacultyId: '', replacementFacultyName: '', replacementReason: '', replacementId: '' }
            : entry
        ),
      },
      studentNotifications: [{
        id: `SN-${Date.now().toString().slice(-4)}`,
        type: 'Returned',
        semester: rep.semester,
        dept: rep.dept,
        title: `Regular Faculty Returned: ${rep.subjectName}`,
        message: `${rep.requestingFacultyName} has returned to duty for ${rep.subjectName}. Temporary replacement by ${rep.replacementFacultyName} has ended.`,
        date: today,
      }, ...(prev.studentNotifications || [])],
    }), 'Marked Returned to Duty! Temporary replacement closed and students notified.');
  };

  return (
    <div className="stack">
      <PageHeader
        title="Class Replacement &amp; Leave Workflow"
        subtitle="1) Request a colleague to cover classes → 2) Colleague accepts → 3) Forward Leave to HOD → 4) Replacement stays active on colleague &amp; student portals until you return."
      />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'request' ? 'active' : ''}`} onClick={() => setSubTab('request')}>1. Request Replacement</button>
        <button className={`tab-btn ${subTab === 'incoming' ? 'active' : ''}`} onClick={() => setSubTab('incoming')}>2. Incoming Requests ({incomingPending.length})</button>
        <button className={`tab-btn ${subTab === 'outgoing' ? 'active' : ''}`} onClick={() => setSubTab('outgoing')}>3. My Requests &amp; Forward to HOD ({myOutgoing.length})</button>
        <button className={`tab-btn ${subTab === 'covering' ? 'active' : ''}`} onClick={() => setSubTab('covering')}>4. Classes I Am Covering ({myCoveringActive.length})</button>
      </div>

      {subTab === 'request' && (
        <form className="card stack" onSubmit={sendReplacementRequest}>
          <div className="row"><RefreshCw size={18} color="var(--accent)" /><span className="card-title">Send Faculty-to-Faculty Class Replacement Request</span></div>
          <div className="grid-2">
            <div className="field">
              <label>{terms.subjectLabel} / Classes to Replace</label>
              <select className="select" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
                <option value="">All My Allotted {terms.subjectLabel}s</option>
                {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name} ({s.semester})</option>)}
              </select>
            </div>
            <div className="field">
              <label>Request Replacement From (Colleague) *</label>
              <select className="select" value={form.replacementFacultyId} onChange={(e) => setForm({ ...form, replacementFacultyId: e.target.value })} required>
                <option value="">Select Faculty / HOD...</option>
                {otherTeachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.designation} • {t.dept})</option>)}
              </select>
            </div>
            <div className="field"><label>Holiday / Leave From *</label><input type="date" className="input" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} required /></div>
            <div className="field"><label>Holiday / Leave To *</label><input type="date" className="input" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} required /></div>
          </div>
          <div className="field"><label>Reason for Holiday / Leave *</label><textarea className="textarea" placeholder="Explain reason for taking leave / holiday..." value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required /></div>
          <div><button className="btn btn-primary" type="submit"><Send size={14} /> Send Request to Colleague</button></div>
        </form>
      )}

      {subTab === 'incoming' && (
        <div className="card stack">
          <div className="card-title">Incoming Class Replacement Requests from Colleagues</div>
          {incomingPending.length === 0 ? (
            <EmptyState title="No Pending Incoming Requests" message="When another faculty member asks you to cover their classes during leave, you can accept or decline here." />
          ) : (
            incomingPending.map((r) => (
              <div key={r.id} style={{ padding: 14, borderRadius: 5, border: '1px solid var(--border)', background: 'var(--surface-elevated)' }} className="stack">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <strong>{r.requestingFacultyName}</strong> requests you to cover <strong>{r.subjectName}</strong>
                    <div className="card-sub">Dates: {r.from} to {r.to} • {r.dept} ({r.semester}) • Reason: {r.reason}</div>
                  </div>
                  <span className="badge badge-warning">{r.status}</span>
                </div>
                <div className="row">
                  <input className="input" style={{ flex: 1 }} placeholder="Optional note (e.g. I can take these periods)" value={noteMap[r.id] || ''} onChange={(e) => setNoteMap({ ...noteMap, [r.id]: e.target.value })} />
                  <button className="btn btn-sm btn-success" onClick={() => respondToRequest(r, true)}><Check size={14} /> Accept Replacement</button>
                  <button className="btn btn-sm btn-danger" onClick={() => respondToRequest(r, false)}><X size={14} /> Decline</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'outgoing' && (
        <div className="card stack">
          <div className="card-title">My Replacement &amp; Leave Requests</div>
          {myOutgoing.length === 0 ? (
            <EmptyState title="No Requests Sent Yet" message="Start in '1. Request Replacement' to ask a colleague to cover your classes." />
          ) : (
            myOutgoing.map((r) => (
              <div key={r.id} style={{ padding: 14, borderRadius: 5, border: '1px solid var(--border)', background: 'var(--surface-elevated)' }} className="stack">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <strong>{r.subjectName}</strong> ({r.from} to {r.to})
                    <div className="card-sub">Replacement Colleague: <strong>{r.replacementFacultyName}</strong> • Reason: {r.reason}</div>
                    {r.colleagueNote && <div className="card-sub">Colleague Note: {r.colleagueNote}</div>}
                  </div>
                  <span className={`badge ${r.status === 'Active' ? 'badge-success' : r.status.includes('Declined') || r.status.includes('Rejected') ? 'badge-danger' : 'badge-info'}`}>{r.status}</span>
                </div>
                <div className="row">
                  {r.status === 'Accepted by Colleague' && (
                    <button className="btn btn-sm btn-primary" onClick={() => forwardLeaveToHod(r)}>
                      <Send size={13} /> {currentUser.subRole === 'HOD' ? 'Activate Replacement Now' : 'Forward Leave + Replacement to HOD'}
                    </button>
                  )}
                  {isReplacementActive(r) && (
                    <button className="btn btn-sm btn-success" onClick={() => markReturned(r)}>
                      <CheckCircle2 size={13} /> I Have Returned to Duty (End Replacement)
                    </button>
                  )}
                  {r.returnedAt && <span className="card-sub">Returned on {r.returnedAt}</span>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'covering' && (
        <div className="card stack">
          <div className="row"><Calendar size={18} color="var(--accent)" /><span className="card-title">Active Replacement Classes Assigned to Me (Until Actual Faculty Returns)</span></div>
          {myCoveringActive.length === 0 ? (
            <EmptyState title="No Active Replacement Classes" message="Once HOD approves a leave where you accepted replacement, those classes stay listed here and unlock in 'My Subjects' until the actual faculty returns." />
          ) : (
            myCoveringActive.map((r) => (
              <div key={r.id} className="alert-panel alert-info">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <strong>Covering {r.subjectName} for {r.requestingFacultyName}</strong>
                    <div className="card-sub">{r.dept} • {r.semester} • Active from {r.from} to {r.to} (until {r.requestingFacultyName} marks Returned)</div>
                  </div>
                  <span className="badge badge-success">Active Coverage</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
