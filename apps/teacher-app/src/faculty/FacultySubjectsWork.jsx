import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, FileText, ExternalLink, AlertTriangle, Download } from 'lucide-react';
import { useCampusStore, getTerminology, isReplacementActive, PageHeader, EmptyState, FileUploadButton, DownloadFileButton, exportToCSV } from '@campus/shared-core';

export default function FacultySubjectsWork() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('syllabus');

  const ownSubjects = db.subjects.filter((s) => s.facultyId === currentUser.refId);
  const activeCoverages = (db.classReplacements || []).filter(
    (r) => r.replacementFacultyId === currentUser.refId && isReplacementActive(r)
  );
  const coveredSubjects = db.subjects
    .filter((s) =>
      activeCoverages.some((r) => (r.subjectId ? r.subjectId === s.id : s.facultyId === r.requestingFacultyId)) &&
      !ownSubjects.some((own) => own.id === s.id)
    )
    .map((s) => {
      const rep = activeCoverages.find((r) => (r.subjectId ? r.subjectId === s.id : s.facultyId === r.requestingFacultyId));
      return { ...s, _coveringFor: rep?.requestingFacultyName, _coverUntil: rep?.to };
    });

  const accessibleSubjects = [...ownSubjects, ...coveredSubjects];

  const [selectedSubId, setSelectedSubId] = useState(accessibleSubjects[0]?.id || '');
  const activeSub = accessibleSubjects.find((s) => s.id === selectedSubId) || accessibleSubjects[0];

  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [sylForm, setSylForm] = useState({ date: new Date().toISOString().slice(0, 10), moduleNo: '1', topic: '', hours: 1, completionPercent: 20 });

  const [matForm, setMatForm] = useState({ title: '', unit: 'Module 1', type: 'Lecture Notes', linkUrl: '', fileName: '', fileDataUrl: '' });

  const addStudyMaterial = (e) => {
    e.preventDefault();
    if (!activeSub || !matForm.title.trim()) return;
    const rec = {
      id: `MAT-${Date.now().toString().slice(-4)}`,
      subjectId: activeSub.id,
      subjectCode: activeSub.code,
      subjectName: activeSub.name,
      dept: activeSub.dept,
      semester: activeSub.semester,
      ...matForm,
      uploadedBy: currentUser.name,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      studyMaterials: [rec, ...(prev.studyMaterials || [])],
    }), `Shared "${rec.title}" with ${activeSub.semester} students!`);
    setMatForm({ title: '', unit: 'Module 1', type: 'Lecture Notes', linkUrl: '', fileName: '', fileDataUrl: '' });
  };

  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attType, setAttType] = useState('Class');
  const [attTopic, setAttTopic] = useState('');
  const [attMap, setAttMap] = useState({});
  const [marksDraft, setMarksDraft] = useState({});

  if (accessibleSubjects.length === 0) {
    return (
      <div className="stack">
        <PageHeader title={`My Allotted ${terms.subjectLabel}s Workspace`} subtitle={`Job-scoped Faculty Portal — displays ONLY ${terms.subjectLabel.toLowerCase()}s allotted to you (or active replacement coverage).`} />
        <EmptyState title={`No ${terms.subjectLabel}s Allotted Yet`} message={`Once your HOD or College Admin allots ${terms.subjectLabel.toLowerCase()}s to you (or you cover an approved replacement), your syllabus, batch attendance, and marks tools unlock here.`} />
      </div>
    );
  }

  // Batches created by HOD for this subject's dept & semester
  const relevantBatches = (db.batches || []).filter(
    (b) => b.semester === activeSub.semester && (!activeSub.dept || (b.dept || '').toLowerCase() === activeSu(b.dept || '').toLowerCase())
  );
  const selectedBatch = relevantBatches.find((b) => b.id === selectedBatchId) || null;

  const allTermStudents = db.students.filter((s) => s.semester === activeSub.semester && (!activeSub.dept || s.dept === activeSub.dept));
  const subStudents = selectedBatch
    ? allTermStudents.filter((s) => (selectedBatch.studentUsns || []).includes(s.usn))
    : allTermStudents;

  const addSyllabusLog = (e) => {
    e.preventDefault();
    updateDb((prev) => ({
      ...prev,
      syllabusLogs: [{
        id: `SYL-${Date.now().toString().slice(-4)}`,
        subjectId: activeSub.id,
        subjectName: `${activeSub.code} ${activeSub.name}`,
        facultyId: currentUser.refId,
        facultyName: activeSub._coveringFor ? `${currentUser.name} (Replacing ${activeSub._coveringFor})` : currentUser.name,
        ...sylForm,
        hours: Number(sylForm.hours) || 1,
        completionPercent: Number(sylForm.completionPercent) || 0,
      }, ...prev.syllabusLogs],
    }), 'Calendar-wise syllabus log saved & displayed to HOD!');
    setSylForm({ ...sylForm, topic: '' });
  };

  const saveAttendance = (e) => {
    e.preventDefault();
    const records = {};
    subStudents.forEach((s) => { records[s.usn] = attMap[s.usn] || 'Present'; });
    updateDb((prev) => ({
      ...prev,
      attendanceLogs: [{
        id: `ATT-${Date.now().toString().slice(-4)}`,
        subjectId: activeSub.id,
        subjectName: `${activeSub.code} ${activeSub.name}`,
        facultyId: currentUser.refId,
        takenBy: activeSub._coveringFor ? `${currentUser.name} (Replacement)` : currentUser.name,
        batchId: selectedBatch ? selectedBatch.id : '',
        batchName: selectedBatch ? `${selectedBatch.name} (${selectedBatch.batchType === 'Practical' ? terms.practicalLabel : 'Class'})` : 'All Students',
        date: attDate,
        sessionType: attType,
        topic: attTopic,
        records,
      }, ...prev.attendanceLogs],
    }), `${attType} attendance saved for ${selectedBatch ? selectedBatch.name : activeSub.code}!`);
    setAttTopic('');
  };

  const saveStudentMarks = (st) => {
    const d = marksDraft[st.usn] || {};
    const existing = db.subjectMarks.find((m) => m.subjectId === activeSub.id && m.usn === st.usn);
    const ia = Number(d.iaMarks ?? existing?.iaMarks ?? 0);
    const lab = Number(d.labMarks ?? existing?.labMarks ?? 0);
    const total = ia + lab;
    const maxMarks = Number(db.masterSettings.maxMarks) || 100;
    const status = (total / maxMarks) * 100 >= (Number(db.masterSettings.passPercent) || 40) ? 'Pass' : 'Fail';
    const rec = {
      id: existing?.id || `MRK-${Date.now().toString().slice(-4)}`,
      subjectId: activeSub.id,
      subjectName: `${activeSub.code} ${activeSub.name}`,
      semester: activeSub.semester,
      usn: st.usn,
      studentName: st.name,
      facultyId: currentUser.refId,
      iaMarks: ia,
      labMarks: lab,
      totalMarks: total,
      maxMarks,
      status,
    };
    updateDb((prev) => ({
      ...prev,
      subjectMarks: [...prev.subjectMarks.filter((m) => !(m.subjectId === activeSub.id && m.usn === st.usn)), rec],
    }), `Marks allotted for ${st.name} (reflected live on Student Result)!`);
  };

  const mySylLogs = db.syllabusLogs.filter((l) => l.subjectId === activeSub.id);
  const myAttLogs = db.attendanceLogs.filter((l) => l.subjectId === activeSub.id);

  return (
    <div className="stack">
      <PageHeader
        title={`My ${terms.subjectLabel}s — Syllabus, Batch Attendance & Marks`}
        subtitle={`Shows your allotted ${terms.subjectLabel.toLowerCase()}s plus any active replacement classes. Filter students by HOD-created Class or ${terms.practicalLabel} batches.`}
        actions={
          <div className="row">
            <select className="select" style={{ width: 290 }} value={activeSub.id} onChange={(e) => { setSelectedSubId(e.target.value); setSelectedBatchId(''); }}>
              {accessibleSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name} ({s.semester}){s._coveringFor ? ` [Covering for ${s._coveringFor}]` : ''}
                </option>
              ))}
            </select>
            {relevantBatches.length > 0 && (
              <select className="select" style={{ width: 210 }} value={selectedBatchId} onChange={(e) => setSelectedBatchId(e.target.value)}>
                <option value="">All Students ({allTermStudents.length})</option>
                {relevantBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.batchType === 'Practical' ? terms.practicalLabel : 'Class'} • {(b.studentUsns || []).length})
                  </option>
                ))}
              </select>
            )}
          </div>
        }
      />

      {activeSub._coveringFor && (
        <div className="alert-panel alert-info">
          <strong>Temporary Replacement Access Active:</strong> You are covering <strong>{activeSub.code} {activeSub.name}</strong> for <strong>{activeSub._coveringFor}</strong> until <strong>{activeSub._coverUntil}</strong>.
        </div>
      )}

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'syllabus' ? 'active' : ''}`} onClick={() => setSubTab('syllabus')}>Calendar-wise Syllabus Covered</button>
        <button className={`tab-btn ${subTab === 'attendance' ? 'active' : ''}`} onClick={() => setSubTab('attendance')}>Class &amp; {terms.practicalLabel} Attendance</button>
        <button className={`tab-btn ${subTab === 'marks' ? 'active' : ''}`} onClick={() => setSubTab('marks')}>{terms.subjectLabel} &amp; {terms.practicalLabel} Marks</button>
        <button className={`tab-btn ${subTab === 'materials' ? 'active' : ''}`} onClick={() => setSubTab('materials')}>Notes, Question Bank &amp; Links ({(db.studyMaterials || []).filter((m) => m.subjectId === activeSub.id).length})</button>
      </div>

      {subTab === 'syllabus' && (
        <div className="stack">
          <form className="card stack" onSubmit={addSyllabusLog}>
            <div className="card-title">Log Syllabus Covered (Displayed Calendar-wise to HOD)</div>
            <div className="grid-4">
              <div className="field"><label>Date</label><input type="date" className="input" value={sylForm.date} onChange={(e) => setSylForm({ ...sylForm, date: e.target.value })} required /></div>
              <div className="field"><label>Unit / Module</label><input className="input" value={sylForm.moduleNo} onChange={(e) => setSylForm({ ...sylForm, moduleNo: e.target.value })} required /></div>
              <div className="field"><label>Hours</label><input type="number" min="1" className="input" value={sylForm.hours} onChange={(e) => setSylForm({ ...sylForm, hours: e.target.value })} /></div>
              <div className="field"><label>Completion %</label><input type="number" min="0" max="100" className="input" value={sylForm.completionPercent} onChange={(e) => setSylForm({ ...sylForm, completionPercent: e.target.value })} /></div>
            </div>
            <input className="input" placeholder="Topic covered..." value={sylForm.topic} onChange={(e) => setSylForm({ ...sylForm, topic: e.target.value })} required />
            <div><button className="btn btn-primary" type="submit"><Plus size={15} /> Add Calendar Entry</button></div>
          </form>

          <div className="card">
            {mySylLogs.length === 0 ? <EmptyState title="No Syllabus Entries Yet" message="Log today's covered topic above." /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date</th><th>Unit</th><th>Topic Covered</th><th>Logged By</th><th>Completion</th><th>Delete</th></tr></thead>
                  <tbody>
                    {mySylLogs.map((l) => (
                      <tr key={l.id}>
                        <td><strong>{l.date}</strong></td>
                        <td>Unit {l.moduleNo}</td>
                        <td>{l.topic} ({l.hours}h)</td>
                        <td>{l.facultyName}</td>
                        <td><span className="badge badge-success">{l.completionPercent}%</span></td>
                        <td><button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, syllabusLogs: prev.syllabusLogs.filter((x) => x.id !== l.id) }), 'Log deleted')}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'attendance' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveAttendance}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="card-title">Mark Class / {terms.practicalLabel} Attendance — {activeSub.code} ({selectedBatch ? selectedBatch.name : 'All Students'})</div>
              {selectedBatch && <span className="badge badge-info">Batch: {selectedBatch.name} ({selectedBatch.batchType === 'Practical' ? terms.practicalLabel : 'Class'})</span>}
            </div>
            <div className="grid-3">
              <input type="date" className="input" value={attDate} onChange={(e) => setAttDate(e.target.value)} required />
              <select className="select" value={attType} onChange={(e) => setAttType(e.target.value)}>
                <option value="Class">Theory Class</option>
                <option value={terms.practicalLabel}>{terms.practicalLabel} Session</option>
              </select>
              <input className="input" placeholder="Topic / Practical Name" value={attTopic} onChange={(e) => setAttTopic(e.target.value)} />
            </div>
            {subStudents.length === 0 ? (
              <EmptyState title="No Students in Selected Filter" message={selectedBatch ? `No students mapped to batch "${selectedBatch.name}" yet.` : `No students in ${activeSub.dept} ${activeSub.semester}.`} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>{terms.idLabel}</th><th>Student</th><th>Status</th></tr></thead>
                  <tbody>
                    {subStudents.map((s) => {
                      const val = attMap[s.usn] || 'Present';
                      return (
                        <tr key={s.usn}>
                          <td><code>{s.usn}</code></td>
                          <td><strong>{s.name}</strong></td>
                          <td className="row">
                            <button type="button" className={`btn btn-sm ${val === 'Present' ? 'btn-success' : ''}`} onClick={() => setAttMap({ ...attMap, [s.usn]: 'Present' })}>Present</button>
                            <button type="button" className={`btn btn-sm ${val === 'Absent' ? 'btn-danger' : ''}`} onClick={() => setAttMap({ ...attMap, [s.usn]: 'Absent' })}>Absent</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {subStudents.length > 0 && <div><button className="btn btn-primary" type="submit"><CheckCircle2 size={15} /> Save Attendance</button></div>}
          </form>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>Past Attendance Sessions ({myAttLogs.length})</div>
            {myAttLogs.map((log) => {
              const vals = Object.values(log.records);
              const pres = vals.filter((v) => v === 'Present').length;
              return (
                <div key={log.id} className="row" style={{ justifyContent: 'space-between', padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)', marginBottom: 8 }}>
                  <div>
                    <strong>{log.date} — {log.sessionType}</strong> {log.batchName ? <span className="badge badge-info" style={{ marginLeft: 4 }}>{log.batchName}</span> : ''} {log.topic ? `(${log.topic})` : ''} {log.takenBy ? `• By ${log.takenBy}` : ''}
                  </div>
                  <div className="row">
                    <span className="badge badge-success">{pres}/{vals.length} Present</span>
                    <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, attendanceLogs: prev.attendanceLogs.filter((x) => x.id !== log.id) }), 'Deleted')}><Trash2 size={13} /></button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* SMART ATTENDANCE SHORTAGE ANALYTICS FOR ACTIVE SUBJECT */}
          {(() => {
            const subAttLogs = db.attendanceLogs.filter((l) => l.subjectId === activeSub.id);
            const minPct = Number(db.masterSettings.minAttendancePercent) || 75;
            if (!subAttLogs.length || !subStudents.length) return null;
            const summaryRows = subStudents.map((st) => {
              const stLogs = subAttLogs.filter((l) => l.records && l.records[st.usn]);
              const present = stLogs.filter((l) => l.records[st.usn] === 'Present').length;
              const pct = stLogs.length ? Math.round((present / stLogs.length) * 100) : 100;
              return { usn: st.usn, name: st.name, present, total: stLogs.length, pct, short: stLogs.length > 0 && pct < minPct };
            });
            const shortageList = summaryRows.filter((r) => r.short);
            return (
              <div className="card stack">
                <div className="card-header" style={{ marginBottom: 0 }}>
                  <div className="row">
                    <AlertTriangle size={16} color={shortageList.length ? 'var(--danger)' : 'var(--success)'} />
                    <div>
                      <div className="card-title">Attendance Shortage Monitor ({activeSub.code} • Min {minPct}%)</div>
                      <div className="card-sub">{shortageList.length} student(s) currently below {minPct}% across {subAttLogs.length} session(s).</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => exportToCSV(`${activeSub.code}-attendance-summary.csv`, summaryRows.map((r) => ({ USN: r.usn, Name: r.name, Present: r.present, Total_Classes: r.total, Percentage: `${r.pct}%`, Status: r.short ? 'Shortage' : 'Safe' })))}
                  >
                    <Download size={13} /> Export Attendance CSV
                  </button>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Student</th><th>Attended / Total</th><th>Attendance %</th><th>Status</th></tr></thead>
                    <tbody>
                      {summaryRows.map((r) => (
                        <tr key={`sum-${r.usn}`}>
                          <td><strong>{r.name}</strong> <code style={{ marginLeft: 4 }}>{r.usn}</code></td>
                          <td>{r.present} / {r.total}</td>
                          <td><strong>{r.pct}%</strong></td>
                          <td><span className={`badge ${r.short ? 'badge-danger' : 'badge-success'}`}>{r.short ? 'Shortage' : 'Eligible'}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {subTab === 'marks' && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 12 }}>{terms.subjectLabel} &amp; {terms.practicalLabel} Marks — {activeSub.code} {activeSub.name} ({selectedBatch ? selectedBatch.name : 'All Students'})</div>
          {subStudents.length === 0 ? (
            <EmptyState title="No Students in Selected Filter" message="Students enrolled in this term/batch appear here for marks entry." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>{terms.idLabel} &amp; Name</th><th>Theory / IA Marks</th><th>{terms.practicalLabel} Marks</th><th>Total</th><th>Action</th></tr></thead>
                <tbody>
                  {subStudents.map((st) => {
                    const existing = db.subjectMarks.find((m) => m.subjectId === activeSub.id && m.usn === st.usn);
                    const draft = marksDraft[st.usn] || {};
                    const ia = draft.iaMarks ?? existing?.iaMarks ?? '';
                    const lab = draft.labMarks ?? existing?.labMarks ?? '';
                    return (
                      <tr key={st.usn}>
                        <td><strong>{st.name}</strong><div className="card-sub">{st.usn}</div></td>
                        <td><input type="number" className="input" style={{ width: 90 }} value={ia} onChange={(e) => setMarksDraft({ ...marksDraft, [st.usn]: { ...draft, iaMarks: e.target.value } })} placeholder="0" /></td>
                        <td><input type="number" className="input" style={{ width: 90 }} value={lab} onChange={(e) => setMarksDraft({ ...marksDraft, [st.usn]: { ...draft, labMarks: e.target.value } })} placeholder="0" /></td>
                        <td><strong>{(Number(ia) || 0) + (Number(lab) || 0)}/{db.masterSettings.maxMarks}</strong></td>
                        <td><button className="btn btn-sm btn-primary" onClick={() => saveStudentMarks(st)}>Save Marks</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'materials' && (
        <div className="stack">
          <form className="card stack" onSubmit={addStudyMaterial}>
            <div className="row"><FileText size={16} color="var(--accent)" /><span className="card-title">Share Lecture Notes, Question Bank or Video/Reference Link ({activeSub.code})</span></div>
            <div className="grid-3">
              <div className="field"><label>Title *</label><input className="input" placeholder="e.g. Module 2 Notes / Expected Questions" value={matForm.title} onChange={(e) => setMatForm({ ...matForm, title: e.target.value })} required /></div>
              <div className="field"><label>Module / Unit</label><input className="input" placeholder="e.g. Module 1 / Unit 2" value={matForm.unit} onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })} /></div>
              <div className="field">
                <label>Material Type</label>
                <select className="select" value={matForm.type} onChange={(e) => setMatForm({ ...matForm, type: e.target.value })}>
                  <option>Lecture Notes</option><option>Question Bank</option><option>Lab Manual</option><option>Reference Video / Link</option><option>Model Paper</option>
                </select>
              </div>
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>External Resource Link (YouTube / Google Drive / Web — Optional)</label>
                <input className="input" placeholder="https://..." value={matForm.linkUrl} onChange={(e) => setMatForm({ ...matForm, linkUrl: e.target.value })} />
              </div>
              <div className="field">
                <label>Attach PDF / Image (Optional)</label>
                <FileUploadButton
                  label={matForm.fileName ? `Attached: ${matForm.fileName.slice(0, 18)}` : 'Upload PDF / Image'}
                  onUploaded={(f) => setMatForm((p) => ({ ...p, fileName: f.name, fileDataUrl: f.dataUrl }))}
                  onError={(m) => showToast(m, 'error')}
                />
              </div>
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Publish to Student Portal</button></div>
          </form>

          <div className="card stack">
            <div className="card-title">Published Study Materials for {activeSub.code} ({(db.studyMaterials || []).filter((m) => m.subjectId === activeSub.id).length})</div>
            {(db.studyMaterials || []).filter((m) => m.subjectId === activeSub.id).length === 0 ? (
              <EmptyState title="No Materials Shared Yet" message="Upload notes, lab manuals, question banks, or YouTube/Drive links above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Unit &amp; Type</th><th>Title</th><th>Uploaded</th><th>Resources</th><th>Action</th></tr></thead>
                  <tbody>
                    {(db.studyMaterials || []).filter((m) => m.subjectId === activeSub.id).map((m) => (
                      <tr key={m.id}>
                        <td><span className="badge badge-info">{m.unit}</span> <span className="badge">{m.type}</span></td>
                        <td><strong>{m.title}</strong></td>
                        <td>{m.uploadedAt}<div className="card-sub">{m.uploadedBy}</div></td>
                        <td className="row">
                          {m.fileDataUrl && <DownloadFileButton fileName={m.fileName} dataUrl={m.fileDataUrl} label="PDF/File" />}
                          {m.linkUrl && (
                            <a className="btn btn-sm" href={m.linkUrl.startsWith('http') ? m.linkUrl : `https://${m.linkUrl}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                              Open Link <ExternalLink size={12} />
                            </a>
                          )}
                        </td>
                        <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, studyMaterials: (prev.studyMaterials || []).filter((x) => x.id !== m.id) }), 'Material deleted')}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
