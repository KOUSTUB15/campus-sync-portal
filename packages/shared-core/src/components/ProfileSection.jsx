import React, { useState } from 'react';
import { User, Save, Lock, FileText, Trash2 } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import { getTerminology, getWorkerEffectiveModules, getTeacherEffectiveModules, getStudentBatches, OFFICE_MODULES, TEACHER_MODULES } from '../initialData.js';
import { PageHeader, FileUploadButton, DownloadFileButton, EmptyState } from './UI.jsx';

export function ProfileSection() {
  const { db, updateDb, currentUser, portalRole, showToast } = useCampusStore();
  const terms = getTerminology(db);

  // Locate full entity record for the currently logged-in user
  const studentRec = portalRole === 'student' ? db.students.find((s) => s.usn === currentUser?.refId) : null;
  const teacherRec = portalRole === 'teacher' ? db.teachers.find((t) => t.id === currentUser?.refId) : null;
  const workerRec = portalRole === 'college' ? db.officeWorkers.find((w) => w.id === currentUser?.refId) : null;
  const masterMeta = portalRole === 'master' ? (db.masterSettings.masterProfile || {}) : null;

  const baseRecord = studentRec || teacherRec || workerRec || masterMeta || {};

  const [form, setForm] = useState({
    name: currentUser?.name || '',
    phone: baseRecord.phone || currentUser?.phone || '',
    dob: baseRecord.dob || '',
    gender: baseRecord.gender || '',
    bloodGroup: baseRecord.bloodGroup || '',
    address: baseRecord.address || '',
    qualification: baseRecord.qualification || baseRecord.prevQualification || '',
    specialization: baseRecord.specialization || '',
    upi: baseRecord.upi || '',
    parentName: baseRecord.parentName || '',
    parentPhone: baseRecord.parentPhone || '',
  });

  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });

  const docs = studentRec
    ? (studentRec.admissionDocs || [])
    : teacherRec
      ? (teacherRec.documents || [])
      : workerRec
        ? (workerRec.documents || [])
        : (masterMeta?.documents || []);

  const saveProfile = (e) => {
    e.preventDefault();
    updateDb((prev) => {
      const users = prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, name: form.name.trim() || u.name, phone: form.phone } : u
      );
      if (portalRole === 'student' && studentRec) {
        return {
          ...prev,
          users,
          students: prev.students.map((s) =>
            s.usn === studentRec.usn
              ? { ...s, name: form.name.trim() || s.name, phone: form.phone, dob: form.dob, gender: form.gender, bloodGroup: form.bloodGroup, address: form.address, parentName: form.parentName, parentPhone: form.parentPhone }
              : s
          ),
        };
      }
      if (portalRole === 'teacher' && teacherRec) {
        return {
          ...prev,
          users,
          teachers: prev.teachers.map((t) =>
            t.id === teacherRec.id
              ? { ...t, name: form.name.trim() || t.name, phone: form.phone, dob: form.dob, gender: form.gender, bloodGroup: form.bloodGroup, address: form.address, qualification: form.qualification, specialization: form.specialization, upi: form.upi }
              : t
          ),
        };
      }
      if (portalRole === 'college' && workerRec) {
        return {
          ...prev,
          users,
          officeWorkers: prev.officeWorkers.map((w) =>
            w.id === workerRec.id
              ? { ...w, name: form.name.trim() || w.name, phone: form.phone, dob: form.dob, gender: form.gender, bloodGroup: form.bloodGroup, address: form.address, qualification: form.qualification, upi: form.upi }
              : w
          ),
        };
      }
      return {
        ...prev,
        users,
        masterSettings: {
          ...prev.masterSettings,
          masterProfile: {
            ...(prev.masterSettings.masterProfile || {}),
            phone: form.phone,
            dob: form.dob,
            gender: form.gender,
            bloodGroup: form.bloodGroup,
            address: form.address,
          },
        },
      };
    }, 'Profile updated successfully!');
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
        masterSettings: {
          ...prev.masterSettings,
          masterProfile: {
            ...(prev.masterSettings.masterProfile || {}),
            documents: [...(prev.masterSettings.masterProfile?.documents || []), newDoc],
          },
        },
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
        masterSettings: {
          ...prev.masterSettings,
          masterProfile: {
            ...(prev.masterSettings.masterProfile || {}),
            documents: (prev.masterSettings.masterProfile?.documents || []).filter((d) => d.id !== docId),
          },
        },
      };
    }, 'Document removed.');
  };

  const changePassword = (e) => {
    e.preventDefault();
    const acct = db.users.find((u) => u.id === currentUser.id);
    if (!acct || acct.password !== pwdForm.current) {
      showToast('Current password is incorrect.', 'error');
      return;
    }
    if (pwdForm.next.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (pwdForm.next !== pwdForm.confirm) {
      showToast('New passwords do not match.', 'error');
      return;
    }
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

  const effectiveModules = workerRec ? getWorkerEffectiveModules(db, workerRec) : [];
  const allottedSubjects = teacherRec ? db.subjects.filter((s) => s.facultyId === teacherRec.id) : [];
  const teacherModules = teacherRec ? getTeacherEffectiveModules(db, teacherRec) : [];
  const teacherBatches = teacherRec ? (db.batches || []).filter((b) => b.facultyId === teacherRec.id) : [];
  const studentBatches = studentRec ? getStudentBatches(db, studentRec) : { classBatches: [], practicalBatches: [] };

  return (
    <div className="stack">
      <PageHeader
        title="My Profile & Account Information"
        subtitle={`${currentUser?.name} • ${currentUser?.subRole} • ${db.masterSettings.institutionName || 'Campus Portal'}`}
      />

      <div className="grid-2">
        <div className="card stack">
          <div className="row"><User size={18} color="var(--accent)" /><span className="card-title">Institutional Identity</span></div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th>Full Name</th><td><strong>{currentUser?.name}</strong></td></tr>
                <tr><th>Login Email</th><td>{currentUser?.email}</td></tr>
                <tr><th>Portal &amp; Role</th><td><span className="badge">{portalRole.toUpperCase()}</span> <span className="badge badge-info">{currentUser?.subRole}</span></td></tr>
                <tr><th>{portalRole === 'student' ? terms.idLabel : 'Staff ID'}</th><td><code>{currentUser?.refId}</code></td></tr>
                <tr><th>{terms.deptLabel}</th><td>{currentUser?.dept || 'Administration'}</td></tr>
                {studentRec && (
                  <>
                    <tr><th>{terms.termLabel} / Year</th><td>{studentRec.semester} (Year {studentRec.academicYearLevel})</td></tr>
                    <tr>
                      <th>Allotted Class Batch</th>
                      <td>{studentBatches.classBatches.length ? studentBatches.classBatches.map((b) => <span key={b.id} className="badge" style={{ marginRight: 4 }}>{b.name}{b.room ? ` (${b.room})` : ''}</span>) : 'Not allotted by HOD yet'}</td>
                    </tr>
                    <tr>
                      <th>Allotted {terms.practicalLabel} Batch</th>
                      <td>{studentBatches.practicalBatches.length ? studentBatches.practicalBatches.map((b) => <span key={b.id} className="badge badge-info" style={{ marginRight: 4 }}>{b.name}{b.room ? ` (${b.room})` : ''}</span>) : 'Not allotted by HOD yet'}</td>
                    </tr>
                    <tr><th>Eligibility Status</th><td><span className={`badge ${studentRec.eligibilityStatus === 'Year Back' ? 'badge-danger' : 'badge-success'}`}>{studentRec.eligibilityStatus}</span></td></tr>
                    <tr><th>Admission Quota</th><td>{studentRec.admissionQuota || 'General'}</td></tr>
                    <tr><th>Fee Summary</th><td>Paid ₹{(Number(studentRec.feePaid) || 0).toLocaleString()} / Total ₹{(Number(studentRec.feeTotal) || 0).toLocaleString()}</td></tr>
                  </>
                )}
                {teacherRec && (
                  <>
                    <tr>
                      <th>Customizable Teacher Role(s)</th>
                      <td>{(teacherRec.roles?.length ? teacherRec.roles : [teacherRec.designation]).map((r) => <span key={r} className="badge badge-info" style={{ marginRight: 4 }}>{r}</span>)}</td>
                    </tr>
                    <tr><th>Authorized Modules</th><td>{teacherModules.map((m) => TEACHER_MODULES.find((x) => x.id === m)?.label || m).join(' • ')}</td></tr>
                    <tr><th>Allotted {terms.subjectLabel}s</th><td>{allottedSubjects.length ? allottedSubjects.map((s) => `${s.code} ${s.name}`).join(', ') : 'None allotted yet'}</td></tr>
                    <tr><th>Assigned Batches</th><td>{teacherBatches.length ? teacherBatches.map((b) => `${b.name} (${b.batchType === 'Practical' ? terms.practicalLabel : 'Class'})`).join(', ') : 'None assigned'}</td></tr>
                    <tr><th>Joined Date</th><td>{teacherRec.joinedDate || '—'}</td></tr>
                  </>
                )}
                {workerRec && (
                  <>
                    <tr>
                      <th>Allotted Roles</th>
                      <td>{(workerRec.roles?.length ? workerRec.roles : [workerRec.role]).map((r) => <span key={r} className="badge" style={{ marginRight: 4 }}>{r}</span>)}</td>
                    </tr>
                    <tr>
                      <th>Authorized Work Modules</th>
                      <td>{effectiveModules.map((m) => OFFICE_MODULES.find((x) => x.id === m)?.label || m).join(' • ') || 'None assigned'}</td>
                    </tr>
                    <tr><th>Duty Notes</th><td>{workerRec.dutyNotes || '—'}</td></tr>
                  </>
                )}
                {portalRole === 'master' && (
                  <>
                    <tr><th>Institution</th><td>{db.masterSettings.institutionName} ({db.masterSettings.institutionCode})</td></tr>
                    <tr><th>Education Field</th><td>{db.masterSettings.educationField}</td></tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <form className="card stack" onSubmit={saveProfile}>
          <div className="card-title">Personal Details</div>
          <div className="grid-2">
            <div className="field"><label>Full Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="field"><label>Phone Number</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="field"><label>Date of Birth</label><input type="date" className="input" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
            <div className="field">
              <label>Gender</label>
              <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select...</option><option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
            <div className="field"><label>Blood Group</label><input className="input" placeholder="e.g. O+" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} /></div>
            {portalRole !== 'master' && portalRole !== 'student' && (
              <div className="field"><label>Qualification</label><input className="input" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
            )}
            {portalRole === 'teacher' && (
              <>
                <div className="field"><label>Specialization</label><input className="input" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
                <div className="field"><label>UPI / Bank Ref</label><input className="input" value={form.upi} onChange={(e) => setForm({ ...form, upi: e.target.value })} /></div>
              </>
            )}
            {portalRole === 'student' && (
              <>
                <div className="field"><label>Parent / Guardian Name</label><input className="input" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} /></div>
                <div className="field"><label>Parent Phone</label><input className="input" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} /></div>
              </>
            )}
          </div>
          <div className="field"><label>Residential Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><button className="btn btn-primary" type="submit"><Save size={15} /> Save Profile</button></div>
        </form>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="row"><FileText size={18} color="var(--accent)" /><span className="card-title">My Uploaded Documents ({docs.length})</span></div>
            <FileUploadButton label="Upload Document" onUploaded={addDocument} onError={(m) => showToast(m, 'error')} />
          </div>
          {docs.length === 0 ? (
            <EmptyState title="No Documents Uploaded" message="ID proofs, qualification certificates, or admission files attached to your profile appear here." />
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
          <div className="row"><Lock size={18} color="var(--accent)" /><span className="card-title">Change My Password</span></div>
          <div className="field"><label>Current Password</label><input type="password" className="input" value={pwdForm.current} onChange={(e) => setPwdForm({ ...pwdForm, current: e.target.value })} required /></div>
          <div className="field"><label>New Password (min 6 characters)</label><input type="password" className="input" value={pwdForm.next} onChange={(e) => setPwdForm({ ...pwdForm, next: e.target.value })} required /></div>
          <div className="field"><label>Confirm New Password</label><input type="password" className="input" value={pwdForm.confirm} onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })} required /></div>
          <div><button className="btn btn-primary" type="submit">Update Password</button></div>
        </form>
      </div>
    </div>
  );
}
