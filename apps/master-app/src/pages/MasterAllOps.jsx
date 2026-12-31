import React, { useState } from 'react';
import { Plus, Trash2, Check, X, Upload, RefreshCw } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  isReplacementActive,
  PageHeader,
  EmptyState,
  FileUploadButton,
  DownloadFileButton,
  CustomizableSelect,
  UniversalExcelBar,
  getFacilityOptions,
} from '@campus/shared-core';

export default function MasterAllOps() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('subjects');

  // Subjects
  const facOpts = getFacilityOptions(db);
  const [sForm, setSForm] = useState({ catalogId: '', code: '', name: '', dept: db.departments[0]?.code || '', semester: db.masterSettings.semesters[0] || '1st Sem', type: facOpts.subjectTypes[0] || 'Theory', credits: facOpts.creditOptions[3] || '4', facultyId: '' });
  // Batches (Class & Practical/Lab)
  const [bForm, setBForm] = useState({ name: '', batchType: 'Practical', dept: db.departments[0]?.code || '', semester: db.masterSettings.semesters[0] || '1st Sem', facultyId: '', room: '', studentUsns: [] });
  // Timetable
  const [ttDept, setTtDept] = useState(db.departments[0]?.code || 'CSE');
  const [ttSem, setTtSem] = useState(db.masterSettings.semesters[0] || '1st Sem');
  const [cellForm, setCellForm] = useState({ day: db.timetable.days[0] || 'Monday', slot: db.timetable.slots[0] || '', subjectId: '', room: '', replacementFacultyId: '' });
  // Exams & Hall Tickets
  const [exForm, setExForm] = useState({ examName: '', subjectId: '', date: '', time: '', room: '', invigilatorId: '' });
  const [htForm, setHtForm] = useState({ usn: '', semester: db.masterSettings.semesters[0] || '1st Sem', examTitle: '', fileName: '', fileDataUrl: '' });
  // Projects & Meetings
  const [pgForm, setPgForm] = useState({ groupName: '', projectTitle: '', facultyId: '', studentUsns: [], maxMarks: 50 });
  const [mForm, setMForm] = useState({ title: '', date: '', time: '', venue: '', agenda: '' });
  // Calendar, Certificates & Finance
  const [cForm, setCForm] = useState({ date: '', endDate: '', title: '', category: 'Academic', description: '' });
  const [certForm, setCertForm] = useState({ usn: '', type: 'Bonafide Certificate', remarks: '', fileName: '', fileDataUrl: '' });
  const [finForm, setFinForm] = useState({ type: 'Fee Receipt', refName: '', usnOrId: '', amount: '', date: new Date().toISOString().slice(0, 10), mode: 'UPI' });

  const pickCatalogSubject = (catalogId) => {
    const picked = (db.subjectCatalog || []).find((c) => c.id === catalogId);
    if (!picked) { setSForm((p) => ({ ...p, catalogId: '', code: '', name: '' })); return; }
    setSForm((p) => ({
      ...p,
      catalogId: picked.id,
      code: picked.code,
      name: picked.name,
      dept: picked.dept || p.dept,
      semester: picked.semester || p.semester,
      type: picked.type || p.type,
      credits: String(picked.credits || p.credits),
    }));
  };

  const addSubject = (e) => {
    e.preventDefault();
    if (!sForm.code.trim() || !sForm.name.trim()) {
      showToast(`Select a ${terms.subjectLabel} from Master Subject Catalog first.`, 'error');
      return;
    }
    const fac = db.teachers.find((t) => t.id === sForm.facultyId);
    updateDb((prev) => ({
      ...prev,
      subjects: [{
        id: `SUB-${Date.now().toString().slice(-4)}`,
        ...sForm,
        code: sForm.code.trim().toUpperCase(),
        credits: Number(String(sForm.credits || '4').replace(/[^0-9.]/g, '')) || 3,
        facultyName: fac ? fac.name : 'Unassigned',
      }, ...prev.subjects],
    }), `${terms.subjectLabel} allotted by Master!`);
    setSForm((p) => ({ ...p, catalogId: '', code: '', name: '' }));
  };

  const replaceSubFaculty = (subId, facId) => {
    const fac = db.teachers.find((t) => t.id === facId);
    updateDb((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === subId ? { ...s, facultyId: facId, facultyName: fac ? fac.name : 'Unassigned' } : s)),
    }), 'Faculty allotment updated!');
  };

  const saveCell = (e) => {
    e.preventDefault();
    const sub = db.subjects.find((s) => s.id === cellForm.subjectId);
    const rep = db.teachers.find((t) => t.id === cellForm.replacementFacultyId);
    if (!sub) return;
    const entry = {
      id: `TT-${Date.now().toString().slice(-4)}`,
      dept: ttDept,
      semester: ttSem,
      day: cellForm.day,
      slot: cellForm.slot,
      subjectId: sub.id,
      subjectName: `${sub.code} ${sub.name}`,
      facultyId: sub.facultyId,
      facultyName: sub.facultyName,
      room: cellForm.room,
      replacementFacultyId: rep ? rep.id : '',
      replacementFacultyName: rep ? rep.name : '',
    };
    updateDb((prev) => ({
      ...prev,
      timetable: {
        ...prev.timetable,
        entries: [...prev.timetable.entries.filter((x) => !(x.dept === ttDept && x.semester === ttSem && x.day === cellForm.day && x.slot === cellForm.slot)), entry],
      },
    }), 'Timetable updated by Master!');
  };

  const setEligibility = (usn, status) => {
    updateDb((prev) => ({
      ...prev,
      students: prev.students.map((s) => {
        if (s.usn !== usn) return s;
        if (status === 'Promote') {
          const sems = prev.masterSettings.semesters;
          const idx = sems.indexOf(s.semester);
          const nextSem = idx >= 0 && idx < sems.length - 1 ? sems[idx + 1] : s.semester;
          return { ...s, eligibilityStatus: 'Eligible', semester: nextSem, academicYearLevel: (Number(s.academicYearLevel) || 1) + 1 };
        }
        return { ...s, eligibilityStatus: status };
      }),
    }), `Student ${usn} updated (${status})`);
  };

  const approveReplacementAndLeave = (rep, approve) => {
    updateDb((prev) => {
      const nextReps = (prev.classReplacements || []).map((r) =>
        r.id === rep.id ? { ...r, status: approve ? 'Active' : 'Rejected by Master' } : r
      );
      const nextNotifs = approve
        ? [{
            id: `SN-${Date.now().toString().slice(-4)}`,
            type: 'Replacement',
            semester: rep.semester,
            dept: rep.dept,
            title: `Class Replacement Active: ${rep.subjectName}`,
            message: `${rep.replacementFacultyName} will take ${rep.subjectName} in place of ${rep.requestingFacultyName} from ${rep.from} to ${rep.to} until ${rep.requestingFacultyName} returns.`,
            date: new Date().toISOString().slice(0, 10),
          }, ...(prev.studentNotifications || [])]
        : (prev.studentNotifications || []);
      return { ...prev, classReplacements: nextReps, studentNotifications: nextNotifs };
    }, approve ? 'Class replacement activated across Faculty & Student portals!' : 'Replacement rejected.');
  };

  const markFacultyReturned = (rep) => {
    updateDb((prev) => ({
      ...prev,
      classReplacements: (prev.classReplacements || []).map((r) =>
        r.id === rep.id ? { ...r, status: 'Completed', returnedAt: new Date().toISOString().slice(0, 10) } : r
      ),
      studentNotifications: [{
        id: `SN-${Date.now().toString().slice(-4)}`,
        type: 'Returned',
        semester: rep.semester,
        dept: rep.dept,
        title: `Faculty Returned: ${rep.subjectName}`,
        message: `${rep.requestingFacultyName} has returned to duty for ${rep.subjectName}. Regular schedule resumed.`,
        date: new Date().toISOString().slice(0, 10),
      }, ...(prev.studentNotifications || [])],
    }), 'Marked faculty returned & ended temporary replacement.');
  };

  return (
    <div className="stack">
      <PageHeader
        title="Master All-Portal Control Center"
        subtitle="Full administrative authority: change, allot, override, or manage any module from College, HOD, Faculty, and Student portals in one place."
      />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'subjects' ? 'active' : ''}`} onClick={() => setSubTab('subjects')}>{terms.subjectLabel}s &amp; Timetable</button>
        <button className={`tab-btn ${subTab === 'batches' ? 'active' : ''}`} onClick={() => setSubTab('batches')}>Class &amp; {terms.practicalLabel} Batches ({(db.batches || []).length})</button>
        <button className={`tab-btn ${subTab === 'exams' ? 'active' : ''}`} onClick={() => setSubTab('exams')}>Exams &amp; Hall Tickets</button>
        <button className={`tab-btn ${subTab === 'eligibility' ? 'active' : ''}`} onClick={() => setSubTab('eligibility')}>Eligibility &amp; Outcomes</button>
        <button className={`tab-btn ${subTab === 'leaves' ? 'active' : ''}`} onClick={() => setSubTab('leaves')}>Leaves &amp; Replacements</button>
        <button className={`tab-btn ${subTab === 'projects' ? 'active' : ''}`} onClick={() => setSubTab('projects')}>{terms.projectLabel}s, Startups &amp; Meetings</button>
        <button className={`tab-btn ${subTab === 'office' ? 'active' : ''}`} onClick={() => setSubTab('office')}>Calendar, Certs &amp; Finance</button>
      </div>

      {subTab === 'subjects' && (
        <div className="stack">
          <form className="card stack" onSubmit={addSubject}>
            <div className="card-title">Allot {terms.subjectLabel} to Faculty (Select from Master Subject Catalog)</div>
            <div className="grid-3">
              <CustomizableSelect label={terms.deptLabel} group="departments" value={sForm.dept} onChange={(val) => setSForm((p) => ({ ...p, dept: val, catalogId: '', code: '', name: '' }))} required allowEmpty />
              <CustomizableSelect label={terms.termLabel} group="semesters" value={sForm.semester} onChange={(val) => setSForm((p) => ({ ...p, semester: val, catalogId: '', code: '', name: '' }))} required />
              <div className="field">
                <label>Select {terms.subjectLabel} (Master Catalog) *</label>
                <select className="select" value={sForm.catalogId} onChange={(e) => pickCatalogSubject(e.target.value)} required>
                  <option value="">Select {terms.subjectLabel}...</option>
                  {(db.subjectCatalog || [])
                    .filter((c) => (!sForm.dept || c.dept === sForm.dept) && (!sForm.semester || c.semester === sForm.semester))
                    .map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.type})</option>)}
                  {(db.subjectCatalog || []).some((c) => (sForm.dept && c.dept !== sForm.dept) || (sForm.semester && c.semester !== sForm.semester)) && (
                    <optgroup label="All Other Catalog Subjects">
                      {(db.subjectCatalog || [])
                        .filter((c) => (sForm.dept && c.dept !== sForm.dept) || (sForm.semester && c.semester !== sForm.semester))
                        .map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.dept} • {c.semester})</option>)}
                    </optgroup>
                  )}
                </select>
              </div>
              <CustomizableSelect label={`${terms.subjectLabel} Type`} group="facility" listKey="subjectTypes" value={sForm.type} onChange={(val) => setSForm((p) => ({ ...p, type: val }))} />
              <CustomizableSelect label="Credits" group="facility" listKey="creditOptions" value={String(sForm.credits)} onChange={(val) => setSForm((p) => ({ ...p, credits: val }))} />
              <div className="field">
                <label>Allot Faculty *</label>
                <select className="select" value={sForm.facultyId} onChange={(e) => setSForm({ ...sForm, facultyId: e.target.value })} required>
                  <option value="">Select Faculty...</option>
                  {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.designation} • {t.dept})</option>)}
                </select>
              </div>
            </div>
            <div><button className="btn btn-primary" type="submit"><Plus size={15} /> Allot {terms.subjectLabel}</button></div>
          </form>

          <div className="card">
            {db.subjects.length === 0 ? <EmptyState title={`No ${terms.subjectLabel}s Yet`} message="Add and allot above." /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Code</th><th>Name</th><th>{terms.deptLabel} / {terms.termLabel}</th><th>Allotted Faculty</th><th>Delete</th></tr></thead>
                  <tbody>
                    {db.subjects.map((s) => (
                      <tr key={s.id}>
                        <td><code>{s.code}</code></td>
                        <td><strong>{s.name}</strong> ({s.type})</td>
                        <td>{s.dept} • {s.semester}</td>
                        <td>
                          <select className="select" value={s.facultyId} onChange={(e) => replaceSubFaculty(s.id, e.target.value)}>
                            <option value="">Unassigned</option>
                            {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </td>
                        <td><button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, subjects: prev.subjects.filter((x) => x.id !== s.id) }), 'Deleted')}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <form className="card stack" onSubmit={saveCell}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="card-title">Quick Timetable Slot Control</span>
              <div className="row">
                <select className="select" style={{ width: 140 }} value={ttDept} onChange={(e) => setTtDept(e.target.value)}><option value="">All</option>{(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}</select>
                <select className="select" style={{ width: 140 }} value={ttSem} onChange={(e) => setTtSem(e.target.value)}>
                  {db.masterSettings.semesters.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="grid-3">
              <select className="select" value={cellForm.day} onChange={(e) => setCellForm({ ...cellForm, day: e.target.value })}>{db.timetable.days.map((d) => <option key={d}>{d}</option>)}</select>
              <select className="select" value={cellForm.slot} onChange={(e) => setCellForm({ ...cellForm, slot: e.target.value })}>{db.timetable.slots.map((s) => <option key={s}>{s}</option>)}</select>
              <select className="select" value={cellForm.subjectId} onChange={(e) => setCellForm({ ...cellForm, subjectId: e.target.value })} required>
                <option value="">Select {terms.subjectLabel}...</option>
                {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} {s.name}</option>)}
              </select>
              <input className="input" placeholder="Room / Ward / Lab" value={cellForm.room} onChange={(e) => setCellForm({ ...cellForm, room: e.target.value })} />
              <select className="select" value={cellForm.replacementFacultyId} onChange={(e) => setCellForm({ ...cellForm, replacementFacultyId: e.target.value })}>
                <option value="">No Replacement</option>
                {db.teachers.map((t) => <option key={t.id} value={t.id}>Replace with: {t.name}</option>)}
              </select>
              <button className="btn btn-primary" type="submit"><RefreshCw size={14} /> Update Timetable</button>
            </div>
          </form>
        </div>
      )}


      {subTab === 'batches' && (
        <div className="stack">
          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            const fac = db.teachers.find((t) => t.id === bForm.facultyId);
            updateDb((prev) => ({
              ...prev,
              batches: [{
                id: `BAT-${Date.now().toString().slice(-4)}`,
                ...bForm,
                facultyName: fac ? fac.name : 'Unassigned',
                createdBy: `${currentUser.name} (Master)`,
                createdAt: new Date().toISOString().slice(0, 10),
              }, ...(prev.batches || [])],
            }), `${bForm.batchType === 'Practical' ? terms.practicalLabel : 'Class'} Batch "${bForm.name}" created!`);
            setBForm({ ...bForm, name: '', room: '', studentUsns: [] });
          }}>
            <div className="card-title">Create Class or {terms.practicalLabel} Batch (Master Control)</div>
            <div className="grid-3">
              <input className="input" placeholder={`Batch Name (e.g. Section A / ${terms.practicalLabel} B1)`} value={bForm.name} onChange={(e) => setBForm({ ...bForm, name: e.target.value })} required />
              <select className="select" value={bForm.batchType} onChange={(e) => setBForm({ ...bForm, batchType: e.target.value })}>
                <option value="Class">Class Batch (Theory / Section)</option>
                <option value="Practical">{terms.practicalLabel} Batch</option>
              </select>
              <input className="input" placeholder={terms.deptLabel} value={bForm.dept} onChange={(e) => setBForm({ ...bForm, dept: e.target.value })} required />
              <select className="select" value={bForm.semester} onChange={(e) => setBForm({ ...bForm, semester: e.target.value })}>
                {db.masterSettings.semesters.map((s) => <option key={s}>{s}</option>)}
              </select>
              <select className="select" value={bForm.facultyId} onChange={(e) => setBForm({ ...bForm, facultyId: e.target.value })}>
                <option value="">Assign In-Charge Faculty...</option>
                {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <input className="input" placeholder="Room / Lab / Ward No." value={bForm.room} onChange={(e) => setBForm({ ...bForm, room: e.target.value })} />
            </div>
            <div className="field">
              <label>Select Students for This Batch ({bForm.studentUsns.length} selected):</label>
              <div className="row">
                {db.students.filter((s) => s.semester === bForm.semester && (!bForm.dept || s.dept.toLowerCase() === bForm.dept.toLowerCase())).map((s) => (
                  <button type="button" key={s.usn} className={`btn btn-sm ${bForm.studentUsns.includes(s.usn) ? 'btn-primary' : ''}`} onClick={() => setBForm((p) => ({ ...p, studentUsns: p.studentUsns.includes(s.usn) ? p.studentUsns.filter((u) => u !== s.usn) : [...p.studentUsns, s.usn] }))}>
                    {bForm.studentUsns.includes(s.usn) ? '✓ ' : '+ '}{s.name} ({s.usn})
                  </button>
                ))}
              </div>
            </div>
            <div><button className="btn btn-primary" type="submit"><Plus size={14} /> Create Batch</button></div>
          </form>

          <div className="card">
            {(db.batches || []).length === 0 ? <EmptyState title="No Batches Created Yet" message={`Create Class or ${terms.practicalLabel} batches above or in HOD Portal.`} /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Batch Name</th><th>Type</th><th>{terms.deptLabel} / {terms.termLabel}</th><th>Faculty &amp; Room</th><th>Students</th><th>Delete</th></tr></thead>
                  <tbody>
                    {(db.batches || []).map((b) => (
                      <tr key={b.id}>
                        <td><strong>{b.name}</strong></td>
                        <td><span className={`badge ${b.batchType === 'Practical' ? 'badge-info' : ''}`}>{b.batchType === 'Practical' ? terms.practicalLabel : 'Class'}</span></td>
                        <td>{b.dept} • {b.semester}</td>
                        <td>{b.facultyName} {b.room ? `(${b.room})` : ''}</td>
                        <td>{(b.studentUsns || []).length} student(s)</td>
                        <td><button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, batches: (prev.batches || []).filter((x) => x.id !== b.id) }), 'Batch deleted')}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'exams' && (
        <div className="grid-2">
          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            const sub = db.subjects.find((s) => s.id === exForm.subjectId);
            const inv = db.teachers.find((t) => t.id === exForm.invigilatorId);
            if (!sub) return;
            updateDb((prev) => ({
              ...prev,
              exams: [{ id: `EXM-${Date.now().toString().slice(-4)}`, examName: exForm.examName, subjectId: sub.id, subjectName: `${sub.code} ${sub.name}`, semester: sub.semester, dept: sub.dept, date: exForm.date, time: exForm.time, room: exForm.room, invigilatorId: inv?.id || '', invigilatorName: inv?.name || 'TBD' }, ...prev.exams],
            }), 'Exam scheduled!');
            setExForm({ examName: '', subjectId: '', date: '', time: '', room: '', invigilatorId: '' });
          }}>
            <div className="card-title">Schedule Exam ({db.exams.length})</div>
            <input className="input" placeholder="Exam Title" value={exForm.examName} onChange={(e) => setExForm({ ...exForm, examName: e.target.value })} required />
            <select className="select" value={exForm.subjectId} onChange={(e) => setExForm({ ...exForm, subjectId: e.target.value })} required>
              <option value="">Select {terms.subjectLabel}...</option>
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} {s.name} ({s.semester})</option>)}
            </select>
            <div className="grid-2">
              <input type="date" className="input" value={exForm.date} onChange={(e) => setExForm({ ...exForm, date: e.target.value })} required />
              <input className="input" placeholder="Time" value={exForm.time} onChange={(e) => setExForm({ ...exForm, time: e.target.value })} required />
            </div>
            <input className="input" placeholder="Hall / Room" value={exForm.room} onChange={(e) => setExForm({ ...exForm, room: e.target.value })} required />
            <button className="btn btn-primary" type="submit"><Plus size={14} /> Add Exam</button>
          </form>

          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            const st = db.students.find((s) => s.usn === htForm.usn);
            if (!st) return;
            updateDb((prev) => ({
              ...prev,
              hallTickets: [{ id: `HT-${Date.now().toString().slice(-4)}`, usn: st.usn, studentName: st.name, semester: htForm.semester, examTitle: htForm.examTitle, fileName: htForm.fileName, fileDataUrl: htForm.fileDataUrl, uploadedBy: `${currentUser.name} (Master)`, uploadedAt: new Date().toISOString().slice(0, 10) }, ...prev.hallTickets],
            }), 'Hall Ticket uploaded!');
            setHtForm({ usn: '', semester: db.masterSettings.semesters[0] || '1st Sem', examTitle: '', fileName: '', fileDataUrl: '' });
          }}>
            <div className="card-title">Upload Hall Ticket ({db.hallTickets.length})</div>
            <select className="select" value={htForm.usn} onChange={(e) => setHtForm({ ...htForm, usn: e.target.value })} required>
              <option value="">Select Student...</option>
              {db.students.map((s) => <option key={s.usn} value={s.usn}>{s.name} ({s.usn})</option>)}
            </select>
            <input className="input" placeholder="Exam Title" value={htForm.examTitle} onChange={(e) => setHtForm({ ...htForm, examTitle: e.target.value })} required />
            <div className="row">
              <FileUploadButton label={htForm.fileName || 'Attach Hall Ticket PDF/Img'} onUploaded={(f) => setHtForm((p) => ({ ...p, fileName: f.name, fileDataUrl: f.dataUrl }))} onError={(m) => showToast(m, 'error')} />
              <button className="btn btn-primary" type="submit"><Upload size={14} /> Upload</button>
            </div>
          </form>
        </div>
      )}

      {subTab === 'eligibility' && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 12 }}>Master Override: Student Eligibility, Promotion &amp; Year Back</div>
          {db.students.length === 0 ? <EmptyState title="No Students" message="Add students first." /> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>{terms.idLabel} &amp; Name</th><th>{terms.termLabel} / Year</th><th>Status</th><th>Master Override</th></tr></thead>
                <tbody>
                  {db.students.map((s) => (
                    <tr key={s.usn}>
                      <td><strong>{s.name}</strong> ({s.usn})</td>
                      <td>{s.semester} • Year {s.academicYearLevel}</td>
                      <td><span className={`badge ${s.eligibilityStatus === 'Year Back' ? 'badge-danger' : 'badge-success'}`}>{s.eligibilityStatus}</span></td>
                      <td className="row">
                        <button className="btn btn-sm btn-success" onClick={() => setEligibility(s.usn, 'Eligible')}>Eligible</button>
                        <button className="btn btn-sm btn-primary" onClick={() => setEligibility(s.usn, 'Promote')}>Promote Next</button>
                        <button className="btn btn-sm btn-danger" onClick={() => setEligibility(s.usn, 'Year Back')}>Year Back</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'leaves' && (
        <div className="stack">
          <div className="card stack">
            <div className="card-title">Faculty-to-Faculty Class Replacements ({(db.classReplacements || []).length})</div>
            {(db.classReplacements || []).length === 0 ? <EmptyState title="No Class Replacement Requests" message="Replacement requests between faculty appear here for Master oversight." /> : (
              (db.classReplacements || []).map((r) => (
                <div key={r.id} style={{ padding: 12, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div><strong>{r.subjectName}</strong> ({r.from} to {r.to})<div className="card-sub">From: {r.requestingFacultyName} &rarr; Replacement: <strong>{r.replacementFacultyName}</strong> • Reason: {r.reason}</div></div>
                    <span className={`badge ${isReplacementActive(r) ? 'badge-success' : 'badge-warning'}`}>{r.status}</span>
                  </div>
                  <div className="row" style={{ marginTop: 8 }}>
                    {r.status !== 'Active' && r.status !== 'Completed' && (
                      <>
                        <button className="btn btn-sm btn-success" onClick={() => approveReplacementAndLeave(r, true)}><Check size={13} /> Master Approve &amp; Activate</button>
                        <button className="btn btn-sm btn-danger" onClick={() => approveReplacementAndLeave(r, false)}><X size={13} /> Reject</button>
                      </>
                    )}
                    {isReplacementActive(r) && (
                      <button className="btn btn-sm btn-primary" onClick={() => markFacultyReturned(r)}>Mark Actual Faculty Returned</button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="card stack">
            <div className="card-title">All Student &amp; Faculty Leaves ({db.leaves.length})</div>
            {db.leaves.length === 0 ? <EmptyState title="No Leaves" message="Leave requests appear here." /> : db.leaves.map((l) => (
              <div key={l.id} className="row" style={{ justifyContent: 'space-between', padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                <div><strong>{l.applicantName}</strong> ({l.applicantType}) • {l.from} to {l.to} — {l.reason}</div>
                <div className="row">
                  <span className="badge">{l.status}</span>
                  <button className="btn btn-sm btn-success" onClick={() => updateDb((p) => ({ ...p, leaves: p.leaves.map((x) => (x.id === l.id ? { ...x, status: 'Approved' } : x)) }), 'Approved')}>Approve</button>
                  <button className="btn btn-sm btn-danger" onClick={() => updateDb((p) => ({ ...p, leaves: p.leaves.map((x) => (x.id === l.id ? { ...x, status: 'Rejected' } : x)) }), 'Rejected')}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'projects' && (
        <div className="grid-2">
          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            const fac = db.teachers.find((t) => t.id === pgForm.facultyId);
            if (!fac || !pgForm.studentUsns.length) return;
            updateDb((p) => ({ ...p, projectGroups: [{ id: `PG-${Date.now().toString().slice(-4)}`, ...pgForm, facultyName: fac.name, marks: 0, meetings: [] }, ...p.projectGroups] }), `${terms.projectLabel} group allotted!`);
            setPgForm({ groupName: '', projectTitle: '', facultyId: '', studentUsns: [], maxMarks: 50 });
          }}>
            <div className="card-title">Allot {terms.projectLabel} Group ({db.projectGroups.length})</div>
            <input className="input" placeholder="Group Name" value={pgForm.groupName} onChange={(e) => setPgForm({ ...pgForm, groupName: e.target.value })} required />
            <input className="input" placeholder={`${terms.projectLabel} Title`} value={pgForm.projectTitle} onChange={(e) => setPgForm({ ...pgForm, projectTitle: e.target.value })} required />
            <select className="select" value={pgForm.facultyId} onChange={(e) => setPgForm({ ...pgForm, facultyId: e.target.value })} required>
              <option value="">Allot Guide...</option>
              {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <div className="row">
              {db.students.map((s) => (
                <button type="button" key={s.usn} className={`btn btn-sm ${pgForm.studentUsns.includes(s.usn) ? 'btn-primary' : ''}`} onClick={() => setPgForm((p) => ({ ...p, studentUsns: p.studentUsns.includes(s.usn) ? p.studentUsns.filter((u) => u !== s.usn) : [...p.studentUsns, s.usn] }))}>
                  {s.name} ({s.usn})
                </button>
              ))}
            </div>
            <button className="btn btn-primary" type="submit"><Plus size={14} /> Allot Group</button>
          </form>

          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            updateDb((p) => ({ ...p, facultyMeetings: [{ id: `MTG-${Date.now().toString().slice(-4)}`, ...mForm, createdBy: `${currentUser.name} (Master)` }, ...p.facultyMeetings] }), 'Faculty meeting scheduled!');
            setMForm({ title: '', date: '', time: '', venue: '', agenda: '' });
          }}>
            <div className="card-title">Schedule Faculty Meeting ({db.facultyMeetings.length})</div>
            <input className="input" placeholder="Meeting Title" value={mForm.title} onChange={(e) => setMForm({ ...mForm, title: e.target.value })} required />
            <div className="grid-2">
              <input type="date" className="input" value={mForm.date} onChange={(e) => setMForm({ ...mForm, date: e.target.value })} required />
              <input className="input" placeholder="Time" value={mForm.time} onChange={(e) => setMForm({ ...mForm, time: e.target.value })} required />
            </div>
            <input className="input" placeholder="Venue" value={mForm.venue} onChange={(e) => setMForm({ ...mForm, venue: e.target.value })} required />
            <input className="input" placeholder="Agenda" value={mForm.agenda} onChange={(e) => setMForm({ ...mForm, agenda: e.target.value })} required />
            <button className="btn btn-primary" type="submit"><Plus size={14} /> Schedule</button>
          </form>
        </div>
      )}

      {subTab === 'office' && (
        <div className="grid-3">
          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            updateDb((p) => ({ ...p, semesterCalendar: [...p.semesterCalendar, { id: `CAL-${Date.now().toString().slice(-4)}`, ...cForm }].sort((a, b) => a.date.localeCompare(b.date)) }), 'Calendar event added!');
            setCForm({ date: '', endDate: '', title: '', category: 'Academic', description: '' });
          }}>
            <div className="card-title">Add {terms.termLabel} Calendar ({db.semesterCalendar.length})</div>
            <input type="date" className="input" value={cForm.date} onChange={(e) => setCForm({ ...cForm, date: e.target.value })} required />
            <input className="input" placeholder="Event Title" value={cForm.title} onChange={(e) => setCForm({ ...cForm, title: e.target.value })} required />
            <input className="input" placeholder="Description" value={cForm.description} onChange={(e) => setCForm({ ...cForm, description: e.target.value })} />
            <button className="btn btn-primary" type="submit"><Plus size={14} /> Add Event</button>
          </form>

          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            const st = db.students.find((s) => s.usn === certForm.usn);
            if (!st) return;
            updateDb((p) => ({ ...p, certificates: [{ id: `CERT-${Date.now().toString().slice(-4)}`, usn: st.usn, studentName: st.name, type: certForm.type, remarks: certForm.remarks, fileName: certForm.fileName, fileDataUrl: certForm.fileDataUrl, uploadedBy: `${currentUser.name} (Master)`, uploadedAt: new Date().toISOString().slice(0, 10) }, ...p.certificates] }), 'Certificate uploaded!');
            setCertForm({ usn: '', type: 'Bonafide Certificate', remarks: '', fileName: '', fileDataUrl: '' });
          }}>
            <div className="card-title">Upload Certificate ({db.certificates.length})</div>
            <select className="select" value={certForm.usn} onChange={(e) => setCertForm({ ...certForm, usn: e.target.value })} required>
              <option value="">Select Student...</option>
              {db.students.map((s) => <option key={s.usn} value={s.usn}>{s.name} ({s.usn})</option>)}
            </select>
            <input className="input" placeholder="Certificate Type" value={certForm.type} onChange={(e) => setCertForm({ ...certForm, type: e.target.value })} required />
            <FileUploadButton label={certForm.fileName || 'Attach File'} onUploaded={(f) => setCertForm((p) => ({ ...p, fileName: f.name, fileDataUrl: f.dataUrl }))} onError={(m) => showToast(m, 'error')} />
            <button className="btn btn-primary" type="submit"><Upload size={14} /> Upload</button>
          </form>

          <form className="card stack" onSubmit={(e) => {
            e.preventDefault();
            const amt = Number(finForm.amount);
            updateDb((p) => ({
              ...p,
              financeRecords: [{ id: `FIN-${Date.now().toString().slice(-4)}`, ...finForm, amount: amt, receiptNo: `RCPT-${Date.now().toString().slice(-5)}`, createdBy: `${currentUser.name} (Master)` }, ...p.financeRecords],
              students: finForm.type === 'Fee Receipt' && finForm.usnOrId ? p.students.map((s) => (s.usn.toUpperCase() === finForm.usnOrId.trim().toUpperCase() ? { ...s, feePaid: (Number(s.feePaid) || 0) + amt } : s)) : p.students,
            }), 'Finance entry recorded!');
            setFinForm({ ...finForm, refName: '', usnOrId: '', amount: '' });
          }}>
            <div className="card-title">Record Finance Entry ({db.financeRecords.length})</div>
            <select className="select" value={finForm.type} onChange={(e) => setFinForm({ ...finForm, type: e.target.value })}>
              <option>Fee Receipt</option><option>Salary</option><option>Scholarship</option><option>Expense</option>
            </select>
            <input className="input" placeholder="Name" value={finForm.refName} onChange={(e) => setFinForm({ ...finForm, refName: e.target.value })} required />
            <input className="input" placeholder={`${terms.idLabel} (optional)`} value={finForm.usnOrId} onChange={(e) => setFinForm({ ...finForm, usnOrId: e.target.value })} />
            <input type="number" className="input" placeholder="Amount (₹)" value={finForm.amount} onChange={(e) => setFinForm({ ...finForm, amount: e.target.value })} required />
            <button className="btn btn-primary" type="submit"><Plus size={14} /> Save</button>
          </form>
        </div>
      )}
    </div>
  );
}
