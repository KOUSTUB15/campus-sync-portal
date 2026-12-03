import React, { useState } from 'react';
import { User, Save, Lock, FileText, Trash2, Briefcase, Landmark, Wallet } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getTerminology,
  getWorkerEffectiveModules,
  getTeacherEffectiveModules,
  getStudentBatches,
  buildFullName,
  OFFICE_MODULES,
  TEACHER_MODULES,
} from '../initialData.js';
import { PageHeader, FileUploadButton, DownloadFileButton, EmptyState } from './UI.jsx';

export function ProfileSection() {
  const { db, updateDb, currentUser, portalRole, showToast } = useCampusStore();
  const terms = getTerminology(db);

  const studentRec = portalRole === 'student' ? db.students.find((s) => s.usn === currentUser?.refId) : null;
  const teacherRec = portalRole === 'teacher' ? db.teachers.find((t) => t.id === currentUser?.refId) : null;
  const workerRec = portalRole === 'college' ? db.officeWorkers.find((w) => w.id === currentUser?.refId) : null;
  const masterMeta = portalRole === 'master' ? (db.masterSettings.masterProfile || {}) : null;

  const rec = studentRec || teacherRec || workerRec || masterMeta || {};

  const [form, setForm] = useState({
    firstName: rec.firstName || (currentUser?.name || '').split(' ')[0] || '',
    middleName: rec.middleName || '',
    lastName: rec.lastName || (currentUser?.name || '').split(' ').slice(1).join(' ') || '',
    phone: rec.phone || currentUser?.phone || '',
    personalEmail: rec.personalEmail || '',
    dob: rec.dob || '',
    gender: rec.gender || '',
    bloodGroup: rec.bloodGroup || '',
    address: rec.address || '',
    qualification: rec.qualification || rec.prevQualification || '',
    experience: rec.experience || rec.experienceYears || '',
    specification: rec.specification || rec.specialization || '',
  });

  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });

  const docs = studentRec
    ? (studentRec.admissionDocs || studentRec.documents || [])
    : teacherRec
      ? (teacherRec.documents || [])
      : workerRec
        ? (workerRec.documents || [])
        : (masterMeta?.documents || []);

  const savePersonal = (e) => {
    e.preventDefault();
    const fullName = buildFullName(form) || currentUser.name;
    updateDb((prev) => {
      const users = prev.users.map((u) => (u.id === currentUser.id ? { ...u, name: fullName, phone: form.phone } : u));
      const patch = {
        name: fullName,
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone,
        personalEmail: form.personalEmail,
        dob: form.dob,
        gender: form.gender,
        bloodGroup: form.bloodGroup,
        address: form.address,
        qualification: form.qualification,
        experience: form.experience,
        specification: form.specification,
      };
      if (portalRole === 'student' && studentRec) {
        return { ...prev, users, students: prev.students.map((s) => (s.usn === studentRec.usn ? { ...s, ...patch } : s)) };
      }
      if (portalRole === 'teacher' && teacherRec) {
        return { ...prev, users, teachers: prev.teachers.map((t) => (t.id === teacherRec.id ? { ...t, ...patch } : t)) };
      }
      if (portalRole === 'college' && workerRec) {
        return { ...prev, users, officeWorkers: prev.officeWorkers.map((w) => (w.id === workerRec.id ? { ...w, ...patch } : w)) };
      }
      return {
        ...prev,
        users,
        masterSettings: { ...prev.masterSettings, masterProfile: { ...(prev.masterSettings.masterProfile || {}), ...patch } },
      };
    }, 'Personal details updated!');
  };

  const addDocument = (fileRes) => {
    const newDoc = { id: `DOC-${Date.now().toString().slice(-4)}`, ...fileRes, uploadedAt: new Date().toISOString().slice(0, 10) };
    updateDb((prev) => {
      if (portalRole === 'student' && studentRec) {
        return { ...prev, students: prev.students.map((s) => (s.usn === studentRec.usn ? { ...s, admissionDocs: [...(s.admissionDocs || []), newDoc] } : s)) };
      }
      if (portalRole === 'teacher' && teacherRec) {
        return { ...prev, teachers: prev.teachers.map((t) => (t.id === teacherRec.id ? { ...t, documents: [...(t.documents || []), newDoc] } : t)) };
      }
      if (portalRole === 'college' && workerRec) {
        return { ...prev, officeWorkers: prev.officeWorkers.map((w) => (w.id === workerRec.id ? { ...w, documents: [...(w.documents || []), newDoc] } : w)) };
      }
      return {
        ...prev,
        masterSettings: { ...prev.masterSettings, masterProfile: { ...(prev.masterSettings.masterProfile || {}), documents: [...(prev.masterSettings.masterProfile?.documents || []), newDoc] } },
      };
    }, `Uploaded ${fileRes.name} to your profile.`);
  };

  const removeDocument = (docId) => {
    updateDb((prev) => {
      if (portalRole === 'student' && studentRec) {
        return { ...prev, students: prev.students.map((s) => (s.usn === studentRec.usn ? { ...s, admissionDocs: (s.admissionDocs || []).filter((d) => d.id !== docId) } : s)) };
      }
      if (portalRole === 'teacher' && teacherRec) {
        return { ...prev, teachers: prev.teachers.map((t) => (t.id === teacherRec.id ? { ...t, documents: (t.documents || []).filter((d) => d.id !== docId) } : t)) };
      }
      if (portalRole === 'college' && workerRec) {
        return { ...prev, officeWorkers: prev.officeWorkers.map((w) => (w.id === workerRec.id ? { ...w, documents: (w.documents || []).filter((d) => d.id !== docId) } : w)) };
      }
      return {
        ...prev,
        masterSettings: { ...prev.masterSettings, masterProfile: { ...(prev.masterSettings.masterProfile || {}), documents: (prev.masterSettings.masterProfile?.documents || []).filter((d) => d.id !== docId) } },
      };
    }, 'Document removed.');
  };

  const changePassword = (e) => {
    e.preventDefault();
    const acct = db.users.find((u) => u.id === currentUser.id);
    if (!acct || acct.password !== pwdForm.current) { showToast('Current password is incorrect.', 'error'); return; }
    if (pwdForm.next.length < 6) { showToast('New password must be at least 6 characters.', 'error'); return; }
    if (pwdForm.next !== pwdForm.confirm) { showToast('New passwords do not match.', 'error'); return; }
    const email = acct.email.toLowerCase();
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, password: pwdForm.next } : u)),
      teachers: prev.teachers.map((t) => (t.email.toLowerCase() === email ? { ...t, password: pwdForm.next } : t)),
      students: prev.students.map((s) => (s.email.toLowerCase() === email ? { ...s, password: pwdForm.next } : s)),
      officeWorkers: prev.officeWorkers.map((w) => (w.email.toLowerCase() === email ? { ...w, password: pwdForm.next } : w)),
    }), 'Password updated successfully!');
    setPwdForm({ current: '', next: '', confirm: '' });
  };

  const effectiveOfficeMods = workerRec ? getWorkerEffectiveModules(db, workerRec) : [];
  const allottedSubjects = teacherRec ? db.subjects.filter((s) => s.facultyId === teacherRec.id) : [];
  const teacherModules = teacherRec ? getTeacherEffectiveModules(db, teacherRec) : [];
  const studentBatches = studentRec ? getStudentBatches(db, studentRec) : { classBatches: [], practicalBatches: [] };

  return (
    <div className="stack">
      <PageHeader
        title="My Employee / Member Profile"
        subtitle={`${currentUser?.name} • ID: ${rec.idNumber || currentUser?.refId} • Code: ${rec.memberCode || '—'} • ${db.masterSettings.institutionName || 'Campus Portal'}`}
      />

      {/* 1. PERSONAL DETAILS & IDENTITY */}
      <div className="grid-2">
        <div className="card stack">
          <div className="row"><User size={17} color="var(--accent)" /><span className="card-title">1. Identity, RFID &amp; Account Credentials</span></div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th>Full Name</th><td><strong>{currentUser?.name}</strong></td></tr>
                <tr><th>ID Number</th><td><code>{rec.idNumber || currentUser?.refId}</code></td></tr>
                <tr><th>Employee / Member Code</th><td><code>{rec.memberCode || '—'}</code></td></tr>
                <tr><th>College Login Email</th><td><strong>{currentUser?.email}</strong></td></tr>
                <tr><th>Personal Email</th><td>{rec.personalEmail || '—'}</td></tr>
                <tr><th>RFID / Biometric No.</th><td><code>{rec.rfidBiometricNo || '—'}</code></td></tr>
                <tr><th>Aadhaar Number</th><td><code>{rec.aadharNo || '—'}</code></td></tr>
                <tr><th>Account Status</th><td><span className={`badge ${rec.isActive === false ? 'badge-danger' : 'badge-success'}`}>{rec.isActive === false ? 'Deactivated' : 'Active'}</span></td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <form className="card stack" onSubmit={savePersonal}>
          <div className="card-title">Edit Personal Details</div>
          <div className="grid-3">
            <div className="field"><label>First Name</label><input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></div>
            <div className="field"><label>Middle Name</label><input className="input" value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} /></div>
            <div className="field"><label>Last Name</label><input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
            <div className="field"><label>Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="field"><label>Personal Email</label><input type="email" className="input" value={form.personalEmail} onChange={(e) => setForm({ ...form, personalEmail: e.target.value })} /></div>
            <div className="field"><label>Blood Group</label><input className="input" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} /></div>
            <div className="field"><label>Date of Birth</label><input type="date" className="input" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
            <div className="field">
              <label>Gender</label>
              <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select...</option><option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
            <div className="field"><label>Qualification</label><input className="input" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
            <div className="field"><label>Experience</label><input className="input" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: 'span 2' }}><label>Specification</label><input className="input" value={form.specification} onChange={(e) => setForm({ ...form, specification: e.target.value })} /></div>
          </div>
          <div className="field"><label>Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><button className="btn btn-primary" type="submit"><Save size={14} /> Save Personal Details</button></div>
        </form>
      </div>

      {/* 2. SERVICE DETAILS, 3. BANK DETAILS, 4. PAY SCALE DETAILS */}
      <div className="grid-3">
        <div className="card stack">
          <div className="row"><Briefcase size={17} color="var(--accent)" /><span className="card-title">2. Service Details</span></div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th>Staff Category</th><td>{rec.staffCategory || (portalRole === 'master' ? 'Master Admin' : '—')}</td></tr>
                <tr><th>Appointment Type</th><td>{rec.appointmentType || '—'}</td></tr>
                <tr><th>{terms.deptLabel}</th><td>{rec.dept || currentUser?.dept || '—'}</td></tr>
                <tr><th>Designation</th><td>{rec.designation || currentUser?.subRole || '—'}</td></tr>
                <tr><th>User Type</th><td><span className="badge badge-info">{rec.userType || currentUser?.subRole || '—'}</span></td></tr>
                {studentRec && (
                  <>
                    <tr><th>{terms.termLabel}</th><td>{studentRec.semester} (Year {studentRec.academicYearLevel})</td></tr>
                    <tr><th>Class Batch</th><td>{studentBatches.classBatches.map((b) => b.name).join(', ') || 'Not assigned'}</td></tr>
                    <tr><th>{terms.practicalLabel} Batch</th><td>{studentBatches.practicalBatches.map((b) => b.name).join(', ') || 'Not assigned'}</td></tr>
                  </>
                )}
                {teacherRec && (
                  <>
                    <tr><th>Allotted {terms.subjectLabel}s</th><td>{allottedSubjects.map((s) => s.code).join(', ') || 'None'}</td></tr>
                    <tr><th>Portal Modules</th><td>{teacherModules.length} authorized</td></tr>
                  </>
                )}
                {workerRec && (
                  <tr><th>Office Modules</th><td>{effectiveOfficeMods.map((m) => OFFICE_MODULES.find((x) => x.id === m)?.id || m).join(', ') || 'None'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card stack">
          <div className="row"><Landmark size={17} color="var(--accent)" /><span className="card-title">3. Bank Details</span></div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th>Bank Name</th><td>{rec.bankName || '—'}</td></tr>
                <tr><th>Account Name</th><td>{rec.accountName || '—'}</td></tr>
                <tr><th>Account Number</th><td><code>{rec.accountNo || '—'}</code></td></tr>
                <tr><th>IFSC No</th><td><code>{rec.ifscNo || '—'}</code></td></tr>
                <tr><th>PF No</th><td><code>{rec.pfNo || '—'}</code></td></tr>
                <tr><th>PAN No</th><td><code>{rec.panNo || '—'}</code></td></tr>
                <tr><th>ESIC / ESCI</th><td><code>{rec.esicNo || '—'}</code></td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card stack">
          <div className="row"><Wallet size={17} color="var(--accent)" /><span className="card-title">4. Pay Scale &amp; Status</span></div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th>Basic Pay</th><td><strong>{rec.basicPay !== '' && rec.basicPay !== undefined ? `₹${Number(rec.basicPay).toLocaleString()}` : '—'}</strong></td></tr>
                <tr><th>Actual Pay</th><td><strong>{rec.actualPay !== '' && rec.actualPay !== undefined ? `₹${Number(rec.actualPay).toLocaleString()}` : '—'}</strong></td></tr>
                <tr><th>Portal Status</th><td><span className={`badge ${rec.isActive === false ? 'badge-danger' : 'badge-success'}`}>{rec.isActive === false ? 'Deactivated' : 'Active'}</span></td></tr>
                {studentRec && (
                  <>
                    <tr><th>Annual Fee</th><td>₹{(Number(studentRec.feeTotal) || 0).toLocaleString()}</td></tr>
                    <tr><th>Fee Paid</th><td>₹{(Number(studentRec.feePaid) || 0).toLocaleString()}</td></tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* DOCUMENTS & PASSWORD */}
      <div className="grid-2">
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="row"><FileText size={17} color="var(--accent)" /><span className="card-title">Uploaded Documents ({docs.length})</span></div>
            <FileUploadButton label="Upload Document" onUploaded={addDocument} onError={(m) => showToast(m, 'error')} />
          </div>
          {docs.length === 0 ? (
            <EmptyState title="No Documents Uploaded" message="ID proofs, qualification certificates, or admission files attached to your record appear here." />
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {docs.map((d) => (
                <div key={d.id} className="row" style={{ justifyContent: 'space-between', padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div><strong>{d.name}</strong><div className="card-sub">Uploaded: {d.uploadedAt || '—'}</div></div>
                  <div className="row">
                    <DownloadFileButton fileName={d.name} dataUrl={d.dataUrl} label="Download" />
                    <button className="btn btn-sm btn-danger" onClick={() => removeDocument(d.id)}><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form className="card stack" onSubmit={changePassword}>
          <div className="row"><Lock size={17} color="var(--accent)" /><span className="card-title">Change My Password</span></div>
          <div className="field"><label>Current Password</label><input type="password" className="input" value={pwdForm.current} onChange={(e) => setPwdForm({ ...pwdForm, current: e.target.value })} required /></div>
          <div className="field"><label>New Password (min 6 characters)</label><input type="password" className="input" value={pwdForm.next} onChange={(e) => setPwdForm({ ...pwdForm, next: e.target.value })} required /></div>
          <div className="field"><label>Confirm New Password</label><input type="password" className="input" value={pwdForm.confirm} onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })} required /></div>
          <div><button className="btn btn-primary" type="submit">Update Password</button></div>
        </form>
      </div>
    </div>
  );
}
