import React from 'react';
import { GraduationCap, AlertTriangle, BookOpen, FileCheck2, Bell, RefreshCw, Layers, ExternalLink } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  getStudentBatches,
  isReplacementActive,
  StatCard,
  PageHeader,
  EmptyState,
  DownloadFileButton,
} from '@campus/shared-core';

export default function SemesterHub({ onNavigate }) {
  const { db, currentUser } = useCampusStore();
  const terms = getTerminology(db);
  const student = db.students.find((s) => s.usn === currentUser.refId);

  if (!student) {
    return <EmptyState title="Student Profile Not Found" message={`Contact College Office to verify your ${terms.idLabel} record.`} />;
  }

  const isYearBack = student.eligibilityStatus === 'Year Back';
  const semSubjects = db.subjects.filter((s) => s.semester === student.semester && (!s.dept || s.dept === student.dept));
  const myHallTickets = db.hallTickets.filter((h) => h.usn === student.usn);
  const myCerts = db.certificates.filter((c) => c.usn === student.usn);
  const myMaterials = (db.studyMaterials || []).filter(
    (m) => (!m.semester || m.semester === student.semester) && (!m.dept || m.dept === student.dept)
  );
  const myBroadcasts = (db.studentNotifications || []).filter(
    (n) => (!n.semester || n.semester === student.semester) && (!n.dept || n.dept === student.dept)
  );
  const { classBatches, practicalBatches } = getStudentBatches(db, student);
  const myBatchIds = new Set([...classBatches, ...practicalBatches].map((b) => b.id));

  const activeReplacements = (db.classReplacements || []).filter(
    (r) => isReplacementActive(r) && (!r.semester || r.semester === student.semester) && (!r.dept || r.dept === student.dept)
  );

  const myNotifications = (db.studentNotifications || []).filter(
    (n) => (!n.semester || n.semester === student.semester) && (!n.dept || n.dept === student.dept)
  );

  const myTimetableEntries = db.timetable.entries.filter(
    (e) =>
      e.semester === student.semester &&
      (!e.dept || e.dept === student.dept) &&
      (!e.batchId || myBatchIds.has(e.batchId))
  );

  const allMyAttLogs = db.attendanceLogs.filter((l) => l.records && l.records[student.usn]);
  const totalClasses = allMyAttLogs.length;
  const attendedClasses = allMyAttLogs.filter((l) => l.records[student.usn] === 'Present').length;
  const overallAttPct = totalClasses ? Math.round((attendedClasses / totalClasses) * 100) : null;
  const minReq = Number(db.masterSettings.minAttendancePercent) || 75;
  let attGuidance = 'Attendance logs will appear once faculty records classes.';
  if (totalClasses > 0) {
    if (overallAttPct < minReq) {
      const targetRatio = minReq / 100;
      const needed = targetRatio < 1 ? Math.ceil((targetRatio * totalClasses - attendedClasses) / (1 - targetRatio)) : 0;
      attGuidance = `Need ${Math.max(1, needed)} consecutive present class(es) to reach ${minReq}%.`;
    } else {
      const targetRatio = minReq / 100;
      const canMiss = targetRatio > 0 ? Math.floor(attendedClasses / targetRatio - totalClasses) : 0;
      attGuidance = `Above ${minReq}% target — you can safely miss up to ${Math.max(0, canMiss)} class(es).`;
    }
  }

  const getAttendancePct = (subId) => {
    const logs = db.attendanceLogs.filter((l) => l.subjectId === subId && l.records[student.usn]);
    if (!logs.length) return null;
    const pres = logs.filter((l) => l.records[student.usn] === 'Present').length;
    return Math.round((pres / logs.length) * 100);
  };

  return (
    <div className="stack">
      <PageHeader
        title={`${student.name} — ${student.semester} (Year ${student.academicYearLevel})`}
        subtitle={`${terms.idLabel}: ${student.usn} • ${terms.deptLabel}: ${student.dept} • Eligibility: ${student.eligibilityStatus}`}
        actions={
          onNavigate && (
            <div className="row">
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('facilities')}>Hostel, Mess &amp; Bus</button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => onNavigate('certificates')}>
                <FileCheck2 size={14} /> Request Certificate
              </button>
            </div>
          )
        }
      />

      {totalClasses > 0 && (
        <div className={`alert-panel ${overallAttPct < minReq ? 'alert-warning' : 'alert-success'}`}>
          <strong>Smart Attendance Advisor:</strong> Overall Attendance is <strong>{overallAttPct}%</strong> ({attendedClasses}/{totalClasses} classes) &mdash; {attGuidance}
        </div>
      )}

      {isYearBack && (
        <div className="alert-panel alert-danger">
          <div className="row">
            <AlertTriangle size={20} color="var(--danger)" />
            <div>
              <strong>YEAR BACK STATUS — SAME ACADEMIC YEAR PORTAL ACTIVE</strong>
              <div className="card-sub">
                Your HOD has marked your status as <strong>Year Back</strong>. Your portal remains locked to <strong>Year {student.academicYearLevel} ({student.semester})</strong> until you clear backlogs and HOD grants next-year eligibility.
              </div>
            </div>
          </div>
        </div>
      )}

      {(classBatches.length > 0 || practicalBatches.length > 0) && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <Layers size={17} color="var(--accent)" />
              <strong>My Allotted Batches (Assigned by HOD):</strong>
            </div>
            <div className="row">
              {classBatches.map((b) => (
                <span key={b.id} className="badge">Class: {b.name}{b.room ? ` (${b.room})` : ''}</span>
              ))}
              {practicalBatches.map((b) => (
                <span key={b.id} className="badge badge-info">{terms.practicalLabel}: {b.name}{b.room ? ` (${b.room})` : ''}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeReplacements.length > 0 && (
        <div className="alert-panel alert-warning stack" style={{ gap: 8 }}>
          <div className="row">
            <RefreshCw size={18} />
            <strong>Active Class Replacement Notice ({activeReplacements.length})</strong>
          </div>
          {activeReplacements.map((r) => (
            <div key={r.id} style={{ fontSize: 13 }}>
              &bull; <strong>{r.subjectName}</strong>: <strong>{r.replacementFacultyName}</strong> is taking class in place of <strong>{r.requestingFacultyName}</strong> ({r.from} to {r.to}) until {r.requestingFacultyName} returns.
            </div>
          ))}
        </div>
      )}

      <div className="grid-4">
        <StatCard label={`Current ${terms.termLabel}`} value={student.semester} hint={`Academic Year ${student.academicYearLevel}`} icon={GraduationCap} />
        <StatCard label={`${terms.termLabel} ${terms.subjectLabel}s`} value={semSubjects.length} hint={`${terms.deptLabel}: ${student.dept}`} icon={BookOpen} />
        <StatCard label="Hall Tickets" value={myHallTickets.length} hint="Uploaded by HOD / Master" icon={FileCheck2} />
        <StatCard label="Active Updates" value={activeReplacements.length + myNotifications.length} hint={`${myCerts.length} certificate(s) ready`} icon={Bell} />
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>My {student.semester} {terms.subjectLabel}s, Attendance &amp; Faculty Marks</div>
        {semSubjects.length === 0 ? (
          <EmptyState title={`No ${terms.subjectLabel}s Listed for ${student.dept} ${student.semester}`} message={`${terms.subjectLabel}s allotted by HOD / College for this term appear here.`} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>{terms.subjectLabel}</th><th>Type</th><th>Faculty</th><th>Attendance</th><th>Marks</th></tr></thead>
              <tbody>
                {semSubjects.map((s) => {
                  const pct = getAttendancePct(s.id);
                  const mk = db.subjectMarks.find((m) => m.subjectId === s.id && m.usn === student.usn);
                  const activeRep = activeReplacements.find((r) => (r.subjectId ? r.subjectId === s.id : r.requestingFacultyId === s.facultyId));
                  return (
                    <tr key={s.id}>
                      <td><code>{s.code}</code></td>
                      <td><strong>{s.name}</strong></td>
                      <td><span className="badge">{s.type}</span></td>
                      <td>
                        {s.facultyName}
                        {activeRep && <div className="badge badge-warning" style={{ marginTop: 3 }}>Replaced by: {activeRep.replacementFacultyName} (until {activeRep.to})</div>}
                      </td>
                      <td>{pct === null ? 'No sessions yet' : <span className={`badge ${pct < db.masterSettings.minAttendancePercent ? 'badge-danger' : 'badge-success'}`}>{pct}%</span>}</td>
                      <td>{mk ? <strong>Theory: {mk.iaMarks} | {terms.practicalLabel}: {mk.labMarks} | Total: {mk.totalMarks}/{mk.maxMarks}</strong> : 'Pending'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card stack">
          <div className="card-title">Timetable, Batches &amp; Faculty Replacement ({student.semester})</div>
          {myTimetableEntries.length === 0 ? (
            <EmptyState title="Timetable Not Published Yet" message="Once HOD updates the timetable grid, your class & practical batch periods display here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Day</th><th>Slot</th><th>{terms.subjectLabel} / Batch</th><th>Faculty / Replacement</th></tr></thead>
                <tbody>
                  {myTimetableEntries.map((e) => {
                    const liveRep = activeReplacements.find((r) => (r.subjectId ? r.subjectId === e.subjectId : r.requestingFacultyId === e.facultyId));
                    const repName = liveRep?.replacementFacultyName || e.replacementFacultyName;
                    return (
                      <tr key={e.id}>
                        <td><strong>{e.day}</strong></td>
                        <td>{e.slot}</td>
                        <td>
                          {e.subjectName}
                          <div className="card-sub">{e.room}</div>
                          {e.batchName && <span className="badge badge-info" style={{ marginTop: 3 }}>{e.batchName}</span>}
                        </td>
                        <td>
                          {e.facultyName}
                          {repName && <div className="badge badge-warning" style={{ marginTop: 3 }}>Replaced by: {repName}</div>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card stack">
          <div className="row"><Bell size={16} color="var(--accent)" /><span className="card-title">Campus &amp; Class Replacement Notifications</span></div>
          {myNotifications.length === 0 && db.globalNotices.length === 0 ? (
            <EmptyState title="No Notifications Yet" message="Class replacement notices, faculty return updates, and campus circulars appear here live." />
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {myNotifications.slice(0, 6).map((n) => (
                <div key={n.id} style={{ padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{n.title}</strong>
                    <span className={`badge ${n.type === 'Replacement' ? 'badge-warning' : 'badge-success'}`}>{n.type}</span>
                  </div>
                  <div className="card-sub" style={{ marginTop: 3 }}>{n.message} ({n.date})</div>
                </div>
              ))}
              {db.globalNotices.slice(0, 3).map((g) => (
                <div key={g.id} style={{ padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{g.title}</strong>
                    <span className="badge badge-info">Circular</span>
                  </div>
                  <div className="card-sub" style={{ marginTop: 3 }}>{g.body} ({g.date})</div>
                </div>
              ))}
            </div>
          )}

          <div className="divider" />
          <div className="card-title">Hall Tickets &amp; Certificates</div>
          {myHallTickets.length === 0 && myCerts.length === 0 ? (
            <div className="card-sub">No Hall Tickets or Certificates uploaded for you yet.</div>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {myHallTickets.map((h) => (
                <div key={h.id} className="row" style={{ justifyContent: 'space-between', padding: 9, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div><strong>Hall Ticket: {h.examTitle}</strong><div className="card-sub">{h.semester} • By {h.uploadedBy}</div></div>
                  <DownloadFileButton fileName={h.fileName} dataUrl={h.fileDataUrl} label="Download" />
                </div>
              ))}
              {myCerts.map((c) => (
                <div key={c.id} className="row" style={{ justifyContent: 'space-between', padding: 9, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div><strong>{c.type}</strong><div className="card-sub">{c.remarks || c.uploadedAt}</div></div>
                  <DownloadFileButton fileName={c.fileName} dataUrl={c.fileDataUrl} label="Download" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* STUDY MATERIALS, NOTES, QUESTION BANKS & FACULTY BROADCASTS */}
      <div className="grid-2">
        <div className="card stack">
          <div className="row"><BookOpen size={17} color="var(--accent)" /><span className="card-title">Study Materials, Notes &amp; Question Banks ({myMaterials.length})</span></div>
          {myMaterials.length === 0 ? (
            <EmptyState title="No Study Materials Yet" message="Lecture notes, question banks, lab manuals & reference links uploaded by your Faculty appear here." />
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {myMaterials.map((m) => (
                <div key={m.id} className="row" style={{ justifyContent: 'space-between', padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div>
                    <strong>{m.title}</strong> <span className="badge badge-info">{m.subjectCode}</span> <span className="badge">{m.type}</span>
                    <div className="card-sub">{m.unit} • By {m.uploadedBy} ({m.uploadedAt})</div>
                  </div>
                  <div className="row">
                    {m.fileDataUrl && <DownloadFileButton fileName={m.fileName} dataUrl={m.fileDataUrl} label="Download" />}
                    {m.linkUrl && (
                      <a className="btn btn-sm btn-primary" href={m.linkUrl.startsWith('http') ? m.linkUrl : `https://${m.linkUrl}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                        Open <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card stack">
          <div className="row"><Bell size={17} color="var(--accent)" /><span className="card-title">Department &amp; Faculty Class Announcements ({myBroadcasts.length})</span></div>
          {myBroadcasts.length === 0 ? (
            <EmptyState title="No Class Announcements" message="Direct announcements sent by your Teachers or HOD appear here." />
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {myBroadcasts.slice(0, 8).map((n) => (
                <div key={n.id} className="emp-section">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{n.title}</strong>
                    <span className="card-sub">{n.date}</span>
                  </div>
                  <div className="card-sub" style={{ marginTop: 3 }}>{n.body || n.message}</div>
                  <div className="card-sub" style={{ fontSize: 11, marginTop: 3 }}>— {n.postedBy}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
