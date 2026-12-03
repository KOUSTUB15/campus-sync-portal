import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Search } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  getTeacherRoleNames,
  semesterToYearLevel,
  PageHeader,
  EmptyState,
  FileUploadButton,
  DownloadFileButton,
} from '@campus/shared-core';

export default function PeopleManager() {
  const { db, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('teachers');
  const [search, setSearch] = useState('');

  const availableRoles = (db.officeRoles && db.officeRoles.length)
    ? db.officeRoles.map((r) => r.name)
    : ['College Admin', 'Accountant', 'Peon', 'Clerk', 'Librarian'];
  const availableTeacherRoles = getTeacherRoleNames(db);

  // Full Teacher Form (customizable roles + personal details, specialization, UPI, documents)
  const emptyTeacher = {
    id: '', name: '', designation: 'Faculty', roles: ['Faculty'], extraModules: [], dept: '', email: '', password: '', phone: '',
    dob: '', gender: 'Male', bloodGroup: '', address: '', qualification: '', specialization: '',
    experienceYears: '', salary: '', upi: '', documents: [],
  };
  const [tForm, setTForm] = useState(emptyTeacher);
  const [customTeacherRole, setCustomTeacherRole] = useState('');
  const [editTeacherId, setEditTeacherId] = useState(null);

  // Full Student Form (complete admission info + documents)
  const emptyStudent = {
    usn: '', name: '', dept: '', semester: db.masterSettings.semesters[0] || '1st Sem', eligibilityStatus: 'Eligible',
    email: '', password: '', phone: '', dob: '', gender: 'Male', bloodGroup: '', address: '',
    parentName: '', parentPhone: '', prevQualification: '', admissionQuota: 'Govt',
    feeTotal: 0, feePaid: 0, scholarship: 'None', admissionDocs: [],
  };
  const [sForm, setSForm] = useState(emptyStudent);
  const [editStudentUsn, setEditStudentUsn] = useState(null);

  // Full Office Worker Form (supports multi-role + personal details + documents)
  const emptyWorker = {
    id: '', name: '', roles: [availableRoles[0] || 'College Admin'], email: '', password: '', phone: '',
    dob: '', gender: 'Male', bloodGroup: '', address: '', qualification: '', salary: '', upi: '',
    dutyNotes: '', extraModules: [], documents: [],
  };
  const [wForm, setWForm] = useState(emptyWorker);
  const [editWorkerId, setEditWorkerId] = useState(null);

  const checkEmailConflict = (email, currentRefId, portal) => {
    const clean = email.trim().toLowerCase();
    return db.users.some((u) => u.email.toLowerCase() === clean && !(u.refId === currentRefId && u.portal === portal));
  };

  const attachDoc = (setter, field) => (fileRes) => {
    setter((prev) => ({
      ...prev,
      [field]: [...(prev[field] || []), { id: `DOC-${Date.now().toString().slice(-4)}`, ...fileRes, uploadedAt: new Date().toISOString().slice(0, 10) }],
    }));
    showToast(`Attached ${fileRes.name}`);
  };

  const toggleTeacherFormRole = (roleName) => {
    setTForm((p) => {
      const curr = Array.isArray(p.roles) ? p.roles : [];
      const next = curr.includes(roleName) ? curr.filter((r) => r !== roleName) : [...curr, roleName];
      return { ...p, roles: next, designation: next[0] || '' };
    });
  };

  const addCustomTeacherRoleInline = () => {
    const clean = customTeacherRole.trim();
    if (!clean) return;
    if (!availableTeacherRoles.some((r) => r.toLowerCase() === clean.toLowerCase())) {
      updateDb((prev) => ({
        ...prev,
        teacherRoles: [
          ...(prev.teacherRoles || []),
          { id: `TROLE-${Date.now().toString().slice(-4)}`, name: clean, description: 'Custom Teacher Role', modules: ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'] },
        ],
      }), `Created custom Teacher Role "${clean}"!`);
    }
    setTForm((p) => {
      const curr = Array.isArray(p.roles) ? p.roles : [];
      const next = curr.includes(clean) ? curr : [...curr, clean];
      return { ...p, roles: next, designation: next[0] || clean };
    });
    setCustomTeacherRole('');
  };

  const saveTeacher = (e) => {
    e.preventDefault();
    const id = editTeacherId || `FAC-${Date.now().toString().slice(-4)}`;
    const selectedRoles = Array.isArray(tForm.roles) && tForm.roles.length ? tForm.roles : (tForm.designation ? [tForm.designation] : []);
    if (selectedRoles.length === 0) {
      showToast('Select or add at least one Teacher Role.', 'error');
      return;
    }
    if (checkEmailConflict(tForm.email, id, 'teacher')) {
      showToast('This email is already registered to another user.', 'error');
      return;
    }
    const subRoleLabel = selectedRoles.join(' + ');
    const record = {
      ...tForm,
      id,
      roles: selectedRoles,
      designation: selectedRoles[0],
      email: tForm.email.trim().toLowerCase(),
      dept: tForm.dept.trim() || 'General',
      joinedDate: tForm.joinedDate || new Date().toISOString().slice(0, 10),
    };
    const userAccount = { id: `USR-${id}`, refId: id, portal: 'teacher', subRole: subRoleLabel, name: record.name, email: record.email, password: record.password, phone: record.phone, dept: record.dept };

    updateDb((prev) => ({
      ...prev,
      teachers: editTeacherId ? prev.teachers.map((t) => (t.id === editTeacherId ? record : t)) : [record, ...prev.teachers],
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'teacher')), userAccount],
    }), editTeacherId ? 'Teacher profile & roles updated!' : `${record.name} (${subRoleLabel}) added with full details & login!`);
    setTForm(emptyTeacher);
    setEditTeacherId(null);
  };

  const deleteTeacher = (id) => {
    updateDb((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
      users: prev.users.filter((u) => !(u.refId === id && u.portal === 'teacher')),
    }), 'Teacher deleted');
  };

  const saveStudent = (e) => {
    e.preventDefault();
    const usn = (editStudentUsn || sForm.usn).trim().toUpperCase();
    if (!editStudentUsn && db.students.some((s) => s.usn.toUpperCase() === usn)) {
      showToast(`A student with ${terms.idLabel} ${usn} already exists.`, 'error');
      return;
    }
    if (checkEmailConflict(sForm.email, usn, 'student')) {
      showToast('This email is already registered to another user.', 'error');
      return;
    }
    const record = {
      ...sForm,
      usn,
      email: sForm.email.trim().toLowerCase(),
      dept: sForm.dept.trim() || 'General',
      academicYearLevel: semesterToYearLevel(sForm.semester, db.masterSettings.semesters),
      feeTotal: Number(sForm.feeTotal) || 0,
      feePaid: Number(sForm.feePaid) || 0,
    };
    const userAccount = { id: `USR-${usn}`, refId: usn, portal: 'student', subRole: 'Student', name: record.name, email: record.email, password: record.password, phone: record.phone, dept: record.dept };

    updateDb((prev) => ({
      ...prev,
      students: editStudentUsn ? prev.students.map((s) => (s.usn === editStudentUsn ? record : s)) : [record, ...prev.students],
      users: [...prev.users.filter((u) => !(u.refId === usn && u.portal === 'student')), userAccount],
    }), editStudentUsn ? 'Student profile & documents updated!' : `Student ${record.name} added with full details & login!`);
    setSForm(emptyStudent);
    setEditStudentUsn(null);
  };

  const deleteStudent = (usn) => {
    updateDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.usn !== usn),
      users: prev.users.filter((u) => !(u.refId === usn && u.portal === 'student')),
    }), 'Student deleted');
  };

  const toggleWorkerFormRole = (roleName) => {
    setWForm((p) => {
      const curr = p.roles || [];
      const next = curr.includes(roleName) ? curr.filter((r) => r !== roleName) : [...curr, roleName];
      return { ...p, roles: next };
    });
  };

  const saveWorker = (e) => {
    e.preventDefault();
    const id = editWorkerId || `OFF-${Date.now().toString().slice(-4)}`;
    if (!wForm.roles || wForm.roles.length === 0) {
      showToast('Select at least one Office Role for this worker.', 'error');
      return;
    }
    if (checkEmailConflict(wForm.email, id, 'college')) {
      showToast('This email is already registered to another user.', 'error');
      return;
    }
    const subRoleLabel = wForm.roles.join(' + ');
    const record = {
      ...wForm,
      id,
      role: wForm.roles[0],
      roles: wForm.roles,
      email: wForm.email.trim().toLowerCase(),
      joinedDate: wForm.joinedDate || new Date().toISOString().slice(0, 10),
    };
    const userAccount = { id: `USR-${id}`, refId: id, portal: 'college', subRole: subRoleLabel, name: record.name, email: record.email, password: record.password, phone: record.phone, dept: 'College Office' };

    updateDb((prev) => ({
      ...prev,
      officeWorkers: editWorkerId ? prev.officeWorkers.map((w) => (w.id === editWorkerId ? record : w)) : [record, ...prev.officeWorkers],
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'college')), userAccount],
    }), editWorkerId ? 'Office worker updated!' : `${record.name} (${subRoleLabel}) added with full details & login!`);
    setWForm(emptyWorker);
    setEditWorkerId(null);
  };

  const deleteWorker = (id) => {
    updateDb((prev) => ({
      ...prev,
      officeWorkers: prev.officeWorkers.filter((w) => w.id !== id),
      users: prev.users.filter((u) => !(u.refId === id && u.portal === 'college')),
    }), 'Office Worker deleted');
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="stack">
      <PageHeader
        title="People, Full Profiles &amp; Documents Directory"
        subtitle="Add, edit, or delete Teachers (HOD/Faculty), Students, and Office Workers with complete details, uploaded documents, and portal logins."
        actions={
          <div className="row">
            <Search size={15} color="var(--text-muted)" />
            <input className="input" style={{ width: 220 }} placeholder={`Search name, ${terms.idLabel}, email...`} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        }
      />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'teachers' ? 'active' : ''}`} onClick={() => setSubTab('teachers')}>Teachers &amp; HOD ({db.teachers.length})</button>
        <button className={`tab-btn ${subTab === 'students' ? 'active' : ''}`} onClick={() => setSubTab('students')}>Students ({db.students.length})</button>
        <button className={`tab-btn ${subTab === 'workers' ? 'active' : ''}`} onClick={() => setSubTab('workers')}>Office Workers ({db.officeWorkers.length})</button>
      </div>

      {subTab === 'teachers' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveTeacher}>
            <div className="card-title">{editTeacherId ? 'Edit Teacher / HOD (Complete Record)' : 'Add New Teacher / HOD (All Details & Documents)'}</div>
            <div className="grid-3">
              <div className="field"><label>Full Name *</label><input className="input" value={tForm.name} onChange={(e) => setTForm({ ...tForm, name: e.target.value })} required /></div>
              <div className="field">
                <label>Primary Role (Quick Pick)</label>
                <select className="select" value={tForm.roles?.[0] || tForm.designation || ''} onChange={(e) => {
                  const val = e.target.value;
                  setTForm((p) => ({ ...p, designation: val, roles: val ? [val, ...(p.roles || []).filter((r) => r !== val && r !== p.designation)] : [] }));
                }}>
                  {availableTeacherRoles.map((rn) => <option key={rn} value={rn}>{rn}</option>)}
                </select>
              </div>
              <div className="field"><label>{terms.deptLabel} *</label><input className="input" list="dept-list" value={tForm.dept} onChange={(e) => setTForm({ ...tForm, dept: e.target.value })} required /></div>
              <div className="field"><label>Qualification</label><input className="input" placeholder="M.Tech / MD / Ph.D / LLM" value={tForm.qualification} onChange={(e) => setTForm({ ...tForm, qualification: e.target.value })} /></div>
              <div className="field"><label>Specialization</label><input className="input" placeholder="e.g. AI, Cardiology, Corporate Law" value={tForm.specialization} onChange={(e) => setTForm({ ...tForm, specialization: e.target.value })} /></div>
              <div className="field"><label>Experience (Years)</label><input className="input" placeholder="e.g. 6 Years" value={tForm.experienceYears} onChange={(e) => setTForm({ ...tForm, experienceYears: e.target.value })} /></div>
              <div className="field"><label>Date of Birth</label><input type="date" className="input" value={tForm.dob} onChange={(e) => setTForm({ ...tForm, dob: e.target.value })} /></div>
              <div className="field">
                <label>Gender</label>
                <select className="select" value={tForm.gender} onChange={(e) => setTForm({ ...tForm, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div className="field"><label>Blood Group</label><input className="input" placeholder="e.g. B+" value={tForm.bloodGroup} onChange={(e) => setTForm({ ...tForm, bloodGroup: e.target.value })} /></div>
              <div className="field"><label>Phone</label><input className="input" value={tForm.phone} onChange={(e) => setTForm({ ...tForm, phone: e.target.value })} /></div>
              <div className="field"><label>Monthly Salary / Pay Scale</label><input className="input" placeholder="e.g. ₹65,000" value={tForm.salary} onChange={(e) => setTForm({ ...tForm, salary: e.target.value })} /></div>
              <div className="field"><label>UPI / Bank Ref</label><input className="input" value={tForm.upi} onChange={(e) => setTForm({ ...tForm, upi: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: 'span 3' }}><label>Residential Address</label><input className="input" value={tForm.address} onChange={(e) => setTForm({ ...tForm, address: e.target.value })} /></div>
              <div className="field"><label>Portal Login Email *</label><input type="email" className="input" value={tForm.email} onChange={(e) => setTForm({ ...tForm, email: e.target.value })} required /></div>
              <div className="field"><label>Portal Login Password *</label><input className="input" value={tForm.password} onChange={(e) => setTForm({ ...tForm, password: e.target.value })} required /></div>
              <div className="field">
                <label>Upload Documents (ID Proof, Degree, Resume)</label>
                <FileUploadButton label="Attach Document (PDF/Img)" onUploaded={attachDoc(setTForm, 'documents')} onError={(m) => showToast(m, 'error')} />
              </div>
            </div>
            <div className="field">
              <label>Customizable Teacher Role(s) — Select One or Multiple, or Add a New Role:</label>
              <div className="row">
                {availableTeacherRoles.map((rn) => {
                  const active = (tForm.roles || []).includes(rn);
                  return (
                    <button key={rn} type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => toggleTeacherFormRole(rn)}>
                      {active ? '✓ ' : '+ '}{rn}
                    </button>
                  );
                })}
              </div>
              <div className="row" style={{ marginTop: 6 }}>
                <input className="input" style={{ maxWidth: 280 }} placeholder={`Add custom role (e.g. ${terms.practicalLabel} Tutor, Clinical Head)`} value={customTeacherRole} onChange={(e) => setCustomTeacherRole(e.target.value)} />
                <button type="button" className="btn btn-sm" onClick={addCustomTeacherRoleInline}><Plus size={13} /> Add Custom Role</button>
              </div>
            </div>

            {(tForm.documents || []).length > 0 && (
              <div className="row">
                {tForm.documents.map((d) => (
                  <span key={d.id} className="badge badge-info">
                    {d.name}
                    <button type="button" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: 4 }} onClick={() => setTForm((p) => ({ ...p, documents: p.documents.filter((x) => x.id !== d.id) }))}>×</button>
                  </span>
                ))}
              </div>
            )}
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editTeacherId ? 'Update Teacher' : 'Add Teacher'}</button>
              {editTeacherId && <button type="button" className="btn" onClick={() => { setEditTeacherId(null); setTForm(emptyTeacher); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {db.teachers.length === 0 ? (
              <EmptyState title="No Teachers Added" message="Add an HOD or Faculty member above with complete details and documents." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>ID</th><th>Name &amp; Qualification</th><th>Role / {terms.deptLabel}</th><th>Documents</th><th>Login</th><th>Actions</th></tr></thead>
                  <tbody>
                    {db.teachers.filter((t) => `${t.name} ${t.email} ${t.dept} ${t.designation}`.toLowerCase().includes(q)).map((t) => (
                      <tr key={t.id}>
                        <td><code>{t.id}</code></td>
                        <td><strong>{t.name}</strong><div className="card-sub">{t.qualification || '—'} {t.specialization ? `• ${t.specialization}` : ''} • {t.phone}</div></td>
                        <td>{(t.roles?.length ? t.roles : [t.designation]).map((rn) => <span key={rn} className={`badge ${rn === 'HOD' ? 'badge-warning' : 'badge-info'}`} style={{ marginRight: 4 }}>{rn}</span>)}<div className="card-sub">{t.dept}</div></td>
                        <td>
                          {(t.documents || []).length === 0 ? <span className="card-sub">None</span> : (
                            <div className="row">{t.documents.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={d.name.slice(0, 12)} />)}</div>
                          )}
                        </td>
                        <td>{t.email}<div className="card-sub">Pass: <code>{t.password}</code></div></td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditTeacherId(t.id); setTForm({ ...emptyTeacher, ...t, roles: t.roles?.length ? t.roles : [t.designation || 'Faculty'] }); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => deleteTeacher(t.id)}><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'students' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveStudent}>
            <div className="card-title">{editStudentUsn ? `Edit Student (${editStudentUsn})` : 'Add New Student (Complete Admission Details & Documents)'}</div>
            <div className="grid-3">
              <div className="field"><label>{terms.idLabel} *</label><input className="input" value={sForm.usn} onChange={(e) => setSForm({ ...sForm, usn: e.target.value })} disabled={Boolean(editStudentUsn)} required /></div>
              <div className="field"><label>Full Name *</label><input className="input" value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} required /></div>
              <div className="field"><label>{terms.deptLabel} *</label><input className="input" list="dept-list" value={sForm.dept} onChange={(e) => setSForm({ ...sForm, dept: e.target.value })} required /></div>
              <div className="field">
                <label>{terms.termLabel} *</label>
                <select className="select" value={sForm.semester} onChange={(e) => setSForm({ ...sForm, semester: e.target.value })}>
                  {db.masterSettings.semesters.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="field"><label>Date of Birth</label><input type="date" className="input" value={sForm.dob} onChange={(e) => setSForm({ ...sForm, dob: e.target.value })} /></div>
              <div className="field">
                <label>Gender</label>
                <select className="select" value={sForm.gender} onChange={(e) => setSForm({ ...sForm, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div className="field"><label>Blood Group</label><input className="input" placeholder="e.g. O+" value={sForm.bloodGroup} onChange={(e) => setSForm({ ...sForm, bloodGroup: e.target.value })} /></div>
              <div className="field"><label>Student Phone</label><input className="input" value={sForm.phone} onChange={(e) => setSForm({ ...sForm, phone: e.target.value })} /></div>
              <div className="field"><label>Parent / Guardian Name</label><input className="input" value={sForm.parentName} onChange={(e) => setSForm({ ...sForm, parentName: e.target.value })} /></div>
              <div className="field"><label>Parent Phone</label><input className="input" value={sForm.parentPhone} onChange={(e) => setSForm({ ...sForm, parentPhone: e.target.value })} /></div>
              <div className="field"><label>Previous Qualification &amp; %</label><input className="input" placeholder="e.g. 12th / NEET / CET / Degree" value={sForm.prevQualification} onChange={(e) => setSForm({ ...sForm, prevQualification: e.target.value })} /></div>
              <div className="field">
                <label>Admission Quota</label>
                <select className="select" value={sForm.admissionQuota} onChange={(e) => setSForm({ ...sForm, admissionQuota: e.target.value })}>
                  <option>Govt</option><option>Management</option><option>NRI</option><option>Scholarship</option>
                </select>
              </div>
              <div className="field"><label>Total Annual Fee (₹)</label><input type="number" className="input" value={sForm.feeTotal} onChange={(e) => setSForm({ ...sForm, feeTotal: e.target.value })} /></div>
              <div className="field"><label>Fee Paid (₹)</label><input type="number" className="input" value={sForm.feePaid} onChange={(e) => setSForm({ ...sForm, feePaid: e.target.value })} /></div>
              <div className="field"><label>Scholarship</label><input className="input" value={sForm.scholarship} onChange={(e) => setSForm({ ...sForm, scholarship: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: 'span 3' }}><label>Residential Address</label><input className="input" value={sForm.address} onChange={(e) => setSForm({ ...sForm, address: e.target.value })} /></div>
              <div className="field"><label>Portal Login Email *</label><input type="email" className="input" value={sForm.email} onChange={(e) => setSForm({ ...sForm, email: e.target.value })} required /></div>
              <div className="field"><label>Portal Login Password *</label><input className="input" value={sForm.password} onChange={(e) => setSForm({ ...sForm, password: e.target.value })} required /></div>
              <div className="field">
                <label>Upload Admission Documents (Marks Card, ID, TC)</label>
                <FileUploadButton label="Attach Document (PDF/Img)" onUploaded={attachDoc(setSForm, 'admissionDocs')} onError={(m) => showToast(m, 'error')} />
              </div>
            </div>
            {(sForm.admissionDocs || []).length > 0 && (
              <div className="row">
                {sForm.admissionDocs.map((d) => (
                  <span key={d.id} className="badge badge-info">
                    {d.name}
                    <button type="button" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: 4 }} onClick={() => setSForm((p) => ({ ...p, admissionDocs: p.admissionDocs.filter((x) => x.id !== d.id) }))}>×</button>
                  </span>
                ))}
              </div>
            )}
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editStudentUsn ? 'Update Student' : 'Add Student'}</button>
              {editStudentUsn && <button type="button" className="btn" onClick={() => { setEditStudentUsn(null); setSForm(emptyStudent); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {db.students.length === 0 ? (
              <EmptyState title="No Students Added" message="Add students above with all details and admission documents." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>{terms.idLabel}</th><th>Name</th><th>{terms.deptLabel} / {terms.termLabel}</th><th>Documents</th><th>Login</th><th>Actions</th></tr></thead>
                  <tbody>
                    {db.students.filter((s) => `${s.usn} ${s.name} ${s.email} ${s.dept}`.toLowerCase().includes(q)).map((s) => (
                      <tr key={s.usn}>
                        <td><code>{s.usn}</code></td>
                        <td><strong>{s.name}</strong><div className="card-sub">Parent: {s.parentName || '—'} ({s.parentPhone || '—'})</div></td>
                        <td>{s.dept} • {s.semester} (Yr {s.academicYearLevel}) <span className={`badge ${s.eligibilityStatus === 'Year Back' ? 'badge-danger' : 'badge-success'}`}>{s.eligibilityStatus}</span></td>
                        <td>
                          {(s.admissionDocs || []).length === 0 ? <span className="card-sub">None</span> : (
                            <div className="row">{s.admissionDocs.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={d.name.slice(0, 12)} />)}</div>
                          )}
                        </td>
                        <td>{s.email}<div className="card-sub">Pass: <code>{s.password}</code></div></td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditStudentUsn(s.usn); setSForm({ ...emptyStudent, ...s }); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => deleteStudent(s.usn)}><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'workers' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveWorker}>
            <div className="card-title">{editWorkerId ? 'Edit Office Worker' : 'Add Office Worker (All Details, Documents & Multi-Role Allotment)'}</div>
            <div className="grid-3">
              <div className="field"><label>Full Name *</label><input className="input" value={wForm.name} onChange={(e) => setWForm({ ...wForm, name: e.target.value })} required /></div>
              <div className="field"><label>Phone</label><input className="input" value={wForm.phone} onChange={(e) => setWForm({ ...wForm, phone: e.target.value })} /></div>
              <div className="field"><label>Qualification</label><input className="input" placeholder="B.Com / MBA / SSLC / Graduate" value={wForm.qualification} onChange={(e) => setWForm({ ...wForm, qualification: e.target.value })} /></div>
              <div className="field"><label>Date of Birth</label><input type="date" className="input" value={wForm.dob} onChange={(e) => setWForm({ ...wForm, dob: e.target.value })} /></div>
              <div className="field">
                <label>Gender</label>
                <select className="select" value={wForm.gender} onChange={(e) => setWForm({ ...wForm, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div className="field"><label>Blood Group</label><input className="input" value={wForm.bloodGroup} onChange={(e) => setWForm({ ...wForm, bloodGroup: e.target.value })} /></div>
              <div className="field"><label>Monthly Salary</label><input className="input" placeholder="e.g. ₹28,000" value={wForm.salary} onChange={(e) => setWForm({ ...wForm, salary: e.target.value })} /></div>
              <div className="field"><label>UPI / Bank Ref</label><input className="input" value={wForm.upi} onChange={(e) => setWForm({ ...wForm, upi: e.target.value })} /></div>
              <div className="field"><label>Duty Notes</label><input className="input" placeholder="Desk / Office Block" value={wForm.dutyNotes} onChange={(e) => setWForm({ ...wForm, dutyNotes: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: 'span 3' }}><label>Residential Address</label><input className="input" value={wForm.address} onChange={(e) => setWForm({ ...wForm, address: e.target.value })} /></div>
              <div className="field"><label>Portal Login Email *</label><input type="email" className="input" value={wForm.email} onChange={(e) => setWForm({ ...wForm, email: e.target.value })} required /></div>
              <div className="field"><label>Portal Login Password *</label><input className="input" value={wForm.password} onChange={(e) => setWForm({ ...wForm, password: e.target.value })} required /></div>
              <div className="field">
                <label>Upload Documents (ID Proof, Joining Letter)</label>
                <FileUploadButton label="Attach Document (PDF/Img)" onUploaded={attachDoc(setWForm, 'documents')} onError={(m) => showToast(m, 'error')} />
              </div>
            </div>

            <div className="field">
              <label>Allot One or Multiple Office Roles (select as many as needed — e.g. Accountant + Peon):</label>
              <div className="row">
                {availableRoles.map((rn) => {
                  const active = (wForm.roles || []).includes(rn);
                  return (
                    <button key={rn} type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => toggleWorkerFormRole(rn)}>
                      {active ? '✓ ' : '+ '}{rn}
                    </button>
                  );
                })}
              </div>
            </div>

            {(wForm.documents || []).length > 0 && (
              <div className="row">
                {wForm.documents.map((d) => (
                  <span key={d.id} className="badge badge-info">
                    {d.name}
                    <button type="button" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: 4 }} onClick={() => setWForm((p) => ({ ...p, documents: p.documents.filter((x) => x.id !== d.id) }))}>×</button>
                  </span>
                ))}
              </div>
            )}

            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editWorkerId ? 'Update Office Worker' : 'Add Office Worker'}</button>
              {editWorkerId && <button type="button" className="btn" onClick={() => { setEditWorkerId(null); setWForm(emptyWorker); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {db.officeWorkers.length === 0 ? (
              <EmptyState title="No Office Workers Added" message="Add office workers above and allot one or multiple roles." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>ID</th><th>Name</th><th>Allotted Roles</th><th>Documents</th><th>Login</th><th>Actions</th></tr></thead>
                  <tbody>
                    {db.officeWorkers.filter((w) => `${w.name} ${w.role} ${(w.roles || []).join(' ')} ${w.email}`.toLowerCase().includes(q)).map((w) => (
                      <tr key={w.id}>
                        <td><code>{w.id}</code></td>
                        <td><strong>{w.name}</strong><div className="card-sub">{w.phone} • {w.dutyNotes || '—'}</div></td>
                        <td>{(w.roles?.length ? w.roles : [w.role]).map((rn) => <span key={rn} className="badge badge-info" style={{ marginRight: 4 }}>{rn}</span>)}</td>
                        <td>
                          {(w.documents || []).length === 0 ? <span className="card-sub">None</span> : (
                            <div className="row">{w.documents.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={d.name.slice(0, 12)} />)}</div>
                          )}
                        </td>
                        <td>{w.email}<div className="card-sub">Pass: <code>{w.password}</code></div></td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditWorkerId(w.id); setWForm({ ...emptyWorker, ...w, roles: w.roles?.length ? w.roles : [w.role] }); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => deleteWorker(w.id)}><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <datalist id="dept-list">
        {db.departments.map((d) => <option key={d.id} value={d.code}>{d.name}</option>)}
      </datalist>
    </div>
  );
}
