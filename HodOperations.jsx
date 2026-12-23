import React, { useState } from 'react';
import { Plus, Trash2, Check, X, Rocket, FolderGit2, BookOpen, Award, CheckCircle2 } from 'lucide-react';
import { useCampusStore, getTerminology, isReplacementActive, PageHeader, EmptyState } from '@campus/shared-core';

export default function HodOperations() {
  const { db, updateDb } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('leaves');
  const [repPick, setRepPick] = useState({});

  const [pgForm, setPgForm] = useState({ groupName: '', projectTitle: '', dept: '', semester: db.masterSettings.semesters[0] || '1st Sem', studentUsns: [], facultyId: '', maxMarks: 50 });

  const pendingForwardedReps = (db.classReplacements || []).filter((r) => r.status === 'Pending HOD');
  const activeReps = (db.classReplacements || []).filter(isReplacementActive);

  // HOD approves or rejects a faculty-forwarded leave + accepted class replacement
  const decideForwardedReplacement = (rep, approve) => {
    const today = new Date().toISOString().slice(0, 10);
    updateDb((prev) => {
      const nextReps = (prev.classReplacements || []).map((r) =>
        r.id === rep.id ? { ...r, status: approve ? 'Active' : 'Rejected by HOD' } : r
      );
      const nextLeaves = prev.leaves.map((l) =>
        l.id === rep.leaveId || l.replacementId === rep.id
          ? { ...l, status: approve ? 'Approved' : 'Rejected' }
          : l
      );
      const nextTimetable = approve
        ? {
            ...prev.timetable,
            entries: prev.timetable.entries.map((entry) =>
              (rep.subjectId ? entry.subjectId === rep.subjectId : entry.facultyId === rep.requestingFacultyId)
                ? {
                    ...entry,
                    replacementFacultyId: rep.replacementFacultyId,
                    replacementFacultyName: rep.replacementFacultyName,
                    replacementReason: `Until ${rep.to}`,
                    replacementId: rep.id,
                  }
                : entry
            ),
          }
        : prev.timetable;

      const nextNotifs = approve
        ? [{
            id: `SN-${Date.now().toString().slice(-4)}`,
            type: 'Replacement',
            semester: rep.semester,
            dept: rep.dept,
            title: `Class Replacement Active: ${rep.subjectName}`,
            message: `${rep.replacementFacultyName} will take ${rep.subjectName} in place of ${rep.requestingFacultyName} from ${rep.from} to ${rep.to} until ${rep.requestingFacultyName} returns.`,
            date: today,
          }, ...(prev.studentNotifications || [])]
        : (prev.studentNotifications || []);

      return {
        ...prev,
        classReplacements: nextReps,
        leaves: nextLeaves,
        timetable: nextTimetable,
        studentNotifications: nextNotifs,
      };
    }, approve
      ? `Leave approved! ${rep.replacementFacultyName} now sees replacement classes & students have been notified.`
      : 'Forwarded leave & replacement rejected.');
  };

  const endActiveReplacement = (rep) => {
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
        message: `${rep.requestingFacultyName} has returned to duty for ${rep.subjectName}. Regular classes resumed.`,
        date: today,
      }, ...(prev.studentNotifications || [])],
    }), 'Marked actual faculty returned & restored regular schedule.');
  };

  const decideLeave = (leave, status) => {
    const repId = repPick[leave.id] || leave.replacementFacultyId || '';
    const repFac = db.teachers.find((t) => t.id === repId);
    updateDb((prev) => ({
      ...prev,
      leaves: prev.leaves.map((l) =>
        l.id === leave.id
          ? { ...l, status, replacementFacultyId: repId, replacementFacultyName: repFac ? repFac.name : '' }
          : l
      ),
      timetable:
        leave.applicantType === 'faculty' && status === 'Approved' && repFac
          ? {
              ...prev.timetable,
              entries: prev.timetable.entries.map((e) =>
                e.facultyId === leave.applicantId
                  ? { ...e, replacementFacultyId: repFac.id, replacementFacultyName: repFac.name, replacementReason: `Leave (${leave.from} to ${leave.to})` }
                  : e
              ),
            }
          : prev.timetable,
    }), `${leave.applicantType === 'student' ? 'Student' : 'Faculty'} leave ${status}!`);
  };

  const toggleUsnInGroup = (usn) => {
    setPgForm((p) => ({
      ...p,
      studentUsns: p.studentUsns.includes(usn) ? p.studentUsns.filter((u) => u !== usn) : [...p.studentUsns, usn],
    }));
  };

  const addProjectGroup = (e) => {
    e.preventDefault();
    const fac = db.teachers.find((t) => t.id === pgForm.facultyId);
    if (!fac || pgForm.studentUsns.length === 0) { alert('Select a faculty guide and at least one student'); return; }
    updateDb((prev) => ({
      ...prev,
      projectGroups: [{
        id: `PG-${Date.now().toString().slice(-4)}`,
        ...pgForm,
        maxMarks: Number(pgForm.maxMarks) || 50,
        marks: 0,
        facultyName: fac.name,
        meetings: [],
      }, ...prev.projectGroups],
    }), `${terms.projectLabel} group allotted to ${fac.name}!`);
    setPgForm({ groupName: '', projectTitle: '', dept: '', semester: db.masterSettings.semesters[0] || '1st Sem', studentUsns: [], facultyId: '', maxMarks: 50 });
  };

  const allotIncubationFaculty = (startupId, facId) => {
    const fac = db.teachers.find((t) => t.id === facId);
    updateDb((prev) => ({
      ...prev,
      startups: prev.startups.map((st) =>
        st.id === startupId
          ? { ...st, incubationFacultyId: facId, incubationFacultyName: fac ? fac.name : '', status: fac ? 'Allotted to Incubation' : 'Pending HOD' }
          : st
      ),
    }), fac ? `Startup allotted to Incubation Faculty: ${fac.name}` : 'Incubation allotment cleared');
  };

  const standaloneLeaves = db.leaves.filter((l) => !l.replacementId);

  return (
    <div className="stack">
      <PageHeader title={`HOD: Leave Approvals, Class Replacements, ${terms.projectLabel}s & Startups`} subtitle="Approve forwarded faculty leave + class replacement requests, manage student leaves, project groups, startups, and syllabus logs." />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'leaves' ? 'active' : ''}`} onClick={() => setSubTab('leaves')}>
          Leaves &amp; Replacements ({pendingForwardedReps.length + standaloneLeaves.filter((l) => l.status === 'Pending').length})
        </button>
        <button className={`tab-btn ${subTab === 'projects' ? 'active' : ''}`} onClick={() => setSubTab('projects')}>{terms.projectLabel} Groups ({db.projectGroups.length})</button>
        <button className={`tab-btn ${subTab === 'startups' ? 'active' : ''}`} onClick={() => setSubTab('startups')}>Startup &rarr; Incubation ({db.startups.length})</button>
        <button className={`tab-btn ${subTab === 'syllabus' ? 'active' : ''}`} onClick={() => setSubTab('syllabus')}>Syllabus Calendar ({db.syllabusLogs.length})</button>
        <button className={`tab-btn ${subTab === 'research' ? 'active' : ''}`} onClick={() => setSubTab('research')}>Research &amp; Meetings</button>
      </div>

      {subTab === 'leaves' && (
        <div className="stack">
          <div className="card stack">
            <div className="card-title">Forwarded Faculty Leave + Accepted Class Replacement Requests ({pendingForwardedReps.length} Pending)</div>
            {pendingForwardedReps.length === 0 ? (
              <EmptyState title="No Forwarded Replacement Requests Waiting" message="When a faculty member gets colleague acceptance for class replacement and forwards their leave request, it appears here for your permission." />
            ) : (
              pendingForwardedReps.map((r) => (
                <div key={r.id} style={{ padding: 14, borderRadius: 5, border: '1px solid var(--border-strong)', background: 'var(--surface-elevated)' }} className="stack">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <strong>{r.requestingFacultyName}</strong> requests leave ({r.from} to {r.to})
                      <div className="card-sub">Reason: {r.reason}</div>
                      <div className="badge badge-info" style={{ marginTop: 4 }}>
                        Accepted Replacement: {r.replacementFacultyName} for {r.subjectName} ({r.dept} • {r.semester})
                      </div>
                    </div>
                    <span className="badge badge-warning">Pending HOD Permission</span>
                  </div>
                  <div className="row">
                    <button className="btn btn-sm btn-success" onClick={() => decideForwardedReplacement(r, true)}><Check size={14} /> Approve Leave &amp; Activate Replacement</button>
                    <button className="btn btn-sm btn-danger" onClick={() => decideForwardedReplacement(r, false)}><X size={14} /> Reject</button>
                  </div>
                </div>
              ))
            )}
          </div>

          {activeReps.length > 0 && (
            <div className="card stack">
              <div className="card-title">Active Class Replacements Currently Running ({activeReps.length})</div>
              {activeReps.map((r) => (
                <div key={r.id} className="row" style={{ justifyContent: 'space-between', padding: 12, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div>
                    <strong>{r.subjectName}</strong>: <strong>{r.replacementFacultyName}</strong> covering for {r.requestingFacultyName}
                    <div className="card-sub">{r.from} to {r.to} • {r.dept} ({r.semester})</div>
                  </div>
                  <button className="btn btn-sm btn-primary" onClick={() => endActiveReplacement(r)}><CheckCircle2 size={13} /> Mark Faculty Returned</button>
                </div>
              ))}
            </div>
          )}

          <div className="card stack">
            <div className="card-title">Student &amp; Direct Faculty Leave Requests</div>
            {standaloneLeaves.length === 0 ? (
              <EmptyState title="No Direct Leave Requests" message="Student leave applications and direct leave requests appear here." />
            ) : (
              standaloneLeaves.map((l) => (
                <div key={l.id} style={{ padding: 14, borderRadius: 5, border: '1px solid var(--border)', background: 'var(--surface-elevated)' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <strong>{l.applicantName}</strong> <span className="badge">{l.applicantType.toUpperCase()}</span>
                      <div className="card-sub">{l.from} to {l.to} • Reason: {l.reason}</div>
                      {l.replacementFacultyName && <div className="badge badge-info" style={{ marginTop: 4 }}>Replacement: {l.replacementFacultyName}</div>}
                    </div>
                    <span className={`badge ${l.status === 'Approved' ? 'badge-success' : l.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}`}>{l.status}</span>
                  </div>
                  <div className="row" style={{ marginTop: 10 }}>
                    {l.applicantType === 'faculty' && (
                      <select className="select" style={{ width: 220 }} value={repPick[l.id] || l.replacementFacultyId || ''} onChange={(e) => setRepPick({ ...repPick, [l.id]: e.target.value })}>
                        <option value="">Assign Replacement Faculty...</option>
                        {db.teachers.filter((t) => t.id !== l.applicantId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    )}
                    <button className="btn btn-sm btn-success" onClick={() => decideLeave(l, 'Approved')}><Check size={13} /> Approve</button>
                    <button className="btn btn-sm btn-danger" onClick={() => decideLeave(l, 'Rejected')}><X size={13} /> Reject</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'projects' && (
        <div className="stack">
          <form className="card stack" onSubmit={addProjectGroup}>
            <div className="row"><FolderGit2 size={18} color="var(--accent)" /><span className="card-title">Allot {terms.projectLabel} Group to Faculty Guide</span></div>
            <div className="grid-3">
              <input className="input" placeholder="Group Name (e.g. Group 01)" value={pgForm.groupName} onChange={(e) => setPgForm({ ...pgForm, groupName: e.target.value })} required />
              <input className="input" placeholder={`${terms.projectLabel} Title`} value={pgForm.projectTitle} onChange={(e) => setPgForm({ ...pgForm, projectTitle: e.target.value })} required />
              <select className="select" value={pgForm.facultyId} onChange={(e) => setPgForm({ ...pgForm, facultyId: e.target.value })} required>
                <option value="">Allot Faculty Guide...</option>
                {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.designation})</option>)}
              </select>
            </div>
            <div className="field">
              <label>Select Students:</label>
              <div className="row">
                {db.students.length === 0 ? <span className="card-sub">No students registered yet.</span> : db.students.map((s) => (
                  <button type="button" key={s.usn} className={`btn btn-sm ${pgForm.studentUsns.includes(s.usn) ? 'btn-primary' : ''}`} onClick={() => toggleUsnInGroup(s.usn)}>
                    {pgForm.studentUsns.includes(s.usn) ? '✓ ' : '+ '}{s.name} ({s.usn})
                  </button>
                ))}
              </div>
            </div>
            <div><button className="btn btn-primary" type="submit"><Plus size={15} /> Allot Group</button></div>
          </form>

          <div className="card">
            {db.projectGroups.length === 0 ? (
              <EmptyState title={`No ${terms.projectLabel} Groups Allotted`} message="Create a group and allot a guide above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Group &amp; Title</th><th>Students</th><th>Allotted Faculty</th><th>Meetings / Marks</th><th>Action</th></tr></thead>
                  <tbody>
                    {db.projectGroups.map((g) => (
                      <tr key={g.id}>
                        <td><strong>{g.groupName}</strong><div className="card-sub">{g.projectTitle}</div></td>
                        <td>{g.studentUsns.join(', ')}</td>
                        <td><strong>{g.facultyName}</strong></td>
                        <td>{g.meetings.length} meeting(s) • Marks: {g.marks}/{g.maxMarks}</td>
                        <td><button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, projectGroups: prev.projectGroups.filter((x) => x.id !== g.id) }), 'Removed')}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'startups' && (
        <div className="card stack">
          <div className="row"><Rocket size={18} color="var(--accent)" /><span className="card-title">Student Startup Requests &rarr; Allot to Incubation Faculty</span></div>
          {db.startups.length === 0 ? (
            <EmptyState title="No Startup Requests" message="Student startup requests appear here for Incubation Faculty allotment." />
          ) : (
            db.startups.map((st) => (
              <div key={st.id} style={{ padding: 14, borderRadius: 5, border: '1px solid var(--border)', background: 'var(--surface-elevated)' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div><strong>{st.title}</strong> ({st.domain})<div className="card-sub">By {st.studentName} ({st.usn}) • {st.description}</div></div>
                  <span className="badge badge-info">{st.status}</span>
                </div>
                <div className="row" style={{ marginTop: 10 }}>
                  <label className="card-sub">Allot Incubation Faculty:</label>
                  <select className="select" style={{ width: 240 }} value={st.incubationFacultyId || ''} onChange={(e) => allotIncubationFaculty(st.id, e.target.value)}>
                    <option value="">Select Incubation Faculty...</option>
                    {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.dept})</option>)}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'syllabus' && (
        <div className="card">
          <div className="row" style={{ marginBottom: 12 }}><BookOpen size={18} color="var(--accent)" /><span className="card-title">Faculty Calendar-wise Syllabus Covered Log</span></div>
          {db.syllabusLogs.length === 0 ? (
            <EmptyState title="No Syllabus Logs Yet" message="When Faculty log calendar-wise topics covered, every entry displays here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Faculty</th><th>{terms.subjectLabel}</th><th>Topic Covered</th><th>Completion</th></tr></thead>
                <tbody>
                  {db.syllabusLogs.map((l) => (
                    <tr key={l.id}>
                      <td><strong>{l.date}</strong></td>
                      <td>{l.facultyName}</td>
                      <td>{l.subjectName}</td>
                      <td>Unit {l.moduleNo}: {l.topic} ({l.hours} hr)</td>
                      <td><span className="badge badge-success">{l.completionPercent}%</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'research' && (
        <div className="grid-2">
          <div className="card">
            <div className="row" style={{ marginBottom: 10 }}><Award size={18} color="var(--accent)" /><span className="card-title">Faculty Research Publications</span></div>
            {db.researchPapers.length === 0 ? <EmptyState title="No Publications Yet" message="Publications logged by Faculty appear here." /> : (
              db.researchPapers.map((r) => (
                <div key={r.id} style={{ padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)', marginBottom: 8 }}>
                  <strong>{r.title}</strong> <span className="badge">{r.type}</span>
                  <div className="card-sub">{r.facultyName} • {r.venue} ({r.year})</div>
                </div>
              ))
            )}
          </div>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>College Faculty Meetings</div>
            {db.facultyMeetings.length === 0 ? <EmptyState title="No Meetings Scheduled" message="Meetings scheduled in College Portal appear here." /> : (
              db.facultyMeetings.map((m) => (
                <div key={m.id} style={{ padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)', marginBottom: 8 }}>
                  <strong>{m.title}</strong><div className="card-sub">{m.date} • {m.time} • {m.venue} — {m.agenda}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
