import React, { useState } from 'react';
import { User, Save, Lock, FileText, Trash2, Briefcase, Landmark, Wallet, GraduationCap, MapPin, Shield, Award } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getTerminology,
  getWorkerEffectiveModules,
  getTeacherEffectiveModules,
  getCollegeWorkerEffectiveModules,
  COLLEGE_WORKER_MODULES,
  getStudentBatches,
  buildFullName,
  OFFICE_MODULES,
} from '../initialData.js';
import { PageHeader, FileUploadButton, DownloadFileButton, EmptyState } from './UI.jsx';

export function ProfileSection() {
  const { db, updateDb, currentUser, portalRole, showToast } = useCampusStore();
  const terms = getTerminology(db);

  const studentRec = portalRole === 'student' ? db.students.find((s) => s.usn === currentUser?.refId) : null;
  const teacherRec = portalRole === 'teacher' ? db.teachers.find((t) => t.id === currentUser?.refId) : null;
  const workerRec = portalRole === 'college' ? db.officeWorkers.find((w) => w.id === currentUser?.refId) : null;
  const collegeWorkerRec = portalRole === 'worker' ? (db.collegeWorkers || []).find((w) => w.id === currentUser?.refId) : null;
  const masterMeta = portalRole === 'master' ? (db.masterSettings.masterProfile || {}) : null;

  const rec = studentRec || teacherRec || workerRec || collegeWorkerRec || masterMeta || {};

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
    skills: rec.skills || '',
    careerGoal: rec.careerGoal || '',
  });

  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });

  const docs = studentRec
    ? (studentRec.admissionDocs || studentRec.documents || [])
    : teacherRec
      ? (teacherRec.documents || [])
      : workerRec
        ? (workerRec.documents || [])
        : collegeWorkerRec
          ? (collegeWorkerRec.documents || [])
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
        skills: form.skills,
        careerGoal: form.careerGoal,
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
      if (portalRole === 'worker' && collegeWorkerRec) {
        return { ...prev, users, collegeWorkers: (prev.collegeWorkers || []).map((w) => (w.id === collegeWorkerRec.id ? { ...w, ...patch } : w)) };
      }
      return {
        ...prev,
        users,
        masterSettings: { ...prev.masterSettings, masterProfile: { ...(prev.masterSettings.masterProfile || {}), ...patch } },
      };
    }, 'Personal profile updated!');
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
      if (portalRole === 'worker' && collegeWorkerRec) {
        return { ...prev, collegeWorkers: (prev.collegeWorkers || []).map((w) => (w.id === collegeWorkerRec.id ? { ...w, documents: [...(w.documents || []), newDoc] } : w)) };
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
      if (portalRole === 'worker' && collegeWorkerRec) {
        return { ...prev, collegeWorkers: (prev.collegeWorkers || []).map((w) => (w.id === collegeWorkerRec.id ? { ...w, documents: (w.documents || []).filter((d) => d.id !== docId) } : w)) };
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
      collegeWorkers: (prev.collegeWorkers || []).map((w) => (w.email.toLowerCase() === email ? { ...w, password: pwdForm.next } : w)),
    }), 'Password updated successfully!');
    setPwdForm({ current: '', next: '', confirm: '' });
  };

  // ==================== DEDICATED STUDENT PROFILE (NO SERVICE DETAILS, NO PAY SCALE DETAILS) ====================
  if (portalRole === 'student' && studentRec) {
    const studentBatches = getStudentBatches(db, studentRec);
    const feeBal = Math.max(0, (Number(studentRec.feeTotal) || 0) - (Number(studentRec.feePaid) || 0));
    return (
      <div className="stack">
        <PageHeader
          title="My Student Profile &amp; Admission Record"
          subtitle={`${studentRec.title ? `${studentRec.title} ` : ''}${studentRec.name} • ${terms.idLabel}: ${studentRec.idNumber || studentRec.usn} • Code: ${studentRec.memberCode || '—'}`}
        />

        <div className="grid-2">
          <div className="card stack">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row"><User size={17} color="var(--accent)" /><span className="card-title">Personal Information</span></div>
              <span className={`badge ${studentRec.isActive === false ? 'badge-danger' : 'badge-success'}`}>{studentRec.isActive === false ? 'Deactivated' : 'Active'}</span>
            </div>
            {(studentRec.photoDataUrl || studentRec.signatureDataUrl) && (
              <div className="row" style={{ gap: 16 }}>
                {studentRec.photoDataUrl && <div className="photo-preview-box" style={{ width: 96, height: 112 }}><img src={studentRec.photoDataUrl} alt="Student" /></div>}
                {studentRec.signatureDataUrl && <div className="sig-preview-box" style={{ width: 170, height: 60 }}><img src={studentRec.signatureDataUrl} alt="Signature" /></div>}
              </div>
            )}
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr><th>Full Name</th><td><strong>{studentRec.title ? `${studentRec.title} ` : ''}{studentRec.name}</strong></td></tr>
                  {studentRec.localName && <tr><th>Local Language Name</th><td>{studentRec.localName}</td></tr>}
                  {studentRec.aadharName && <tr><th>Name As On Aadhaar</th><td>{studentRec.aadharName}</td></tr>}
                  <tr><th>{terms.idLabel} / ID Number</th><td><code>{studentRec.idNumber || studentRec.usn}</code></td></tr>
                  <tr><th>Student Code</th><td><code>{studentRec.memberCode || '—'}</code></td></tr>
                  <tr><th>Official College Email</th><td><strong>{studentRec.email}</strong></td></tr>
                  <tr><th>Personal / Parent Email</th><td>{studentRec.personalEmail || '—'} / {studentRec.parentEmail || '—'}</td></tr>
                  <tr><th>Mobile / Alt Phone</th><td>{studentRec.phone || '—'} / {studentRec.altPhone || '—'}</td></tr>
                  <tr><th>DOB / Place of Birth</th><td>{studentRec.dob || '—'} • {studentRec.placeOfBirth || '—'}</td></tr>
                  <tr><th>Gender / Blood / Tongue</th><td>{studentRec.gender || '—'} • {studentRec.bloodGroup || '—'} • {studentRec.motherTongue || '—'}</td></tr>
                  <tr><th>Aadhaar / PAN / PEN No.</th><td><code>{studentRec.aadharNo || '—'}</code> • <code>{studentRec.panNo || '—'}</code> • <code>{studentRec.penNumber || '—'}</code></td></tr>
                  <tr><th>Domicile / Nationality</th><td>{studentRec.stateOfDomicile || '—'} • {studentRec.nationality || 'Indian'}</td></tr>
                  <tr><th>Height / Weight / Dist.</th><td>{studentRec.height || '—'} • {studentRec.weight ? `${studentRec.weight} kg` : '—'} • {studentRec.distanceFromCollege ? `${studentRec.distanceFromCollege} km` : '—'}</td></tr>
                  <tr><th>Career Goal / Is Scholar</th><td>{studentRec.careerGoal || '—'} • Scholar: <strong>{studentRec.isScholar || 'No'}</strong></td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="stack">
            <div className="card stack">
              <div className="row"><GraduationCap size={17} color="var(--accent)" /><span className="card-title">Admission Details</span></div>
              <div className="table-wrap">
                <table>
                  <tbody>
                    <tr><th>Admission Date &amp; Year</th><td>{studentRec.admissionDate || '—'} • {studentRec.academicYear || db.masterSettings.academicYear}</td></tr>
                    <tr><th>{terms.deptLabel} / {terms.termLabel}</th><td><strong>{studentRec.dept}</strong> • {studentRec.semester} (Year {studentRec.academicYearLevel})</td></tr>
                    <tr><th>Quota &amp; Admission Type</th><td>{studentRec.admissionQuota || '—'} • {studentRec.admissionType || 'Regular'}</td></tr>
                    <tr><th>Eligibility Status</th><td><span className={`badge ${studentRec.eligibilityStatus === 'Year Back' ? 'badge-danger' : 'badge-success'}`}>{studentRec.eligibilityStatus}</span></td></tr>
                    <tr><th>Class Batch</th><td>{studentBatches.classBatches.map((b) => b.name).join(', ') || 'Not assigned by HOD yet'}</td></tr>
                    <tr><th>{terms.practicalLabel} Batch</th><td>{studentBatches.practicalBatches.map((b) => b.name).join(', ') || 'Not assigned by HOD yet'}</td></tr>
                    <tr><th>Parent / Guardian</th><td>{studentRec.parentName || '—'} ({studentRec.parentPhone || '—'}) {studentRec.parentOccupation ? `• ${studentRec.parentOccupation}` : ''}</td></tr>
                    <tr><th>RFID / Biometric No.</th><td><code>{studentRec.rfidBiometricNo || '—'}</code></td></tr>
                    <tr><th>Campus Facilities</th><td>
                      <div className="row" style={{ gap: 6 }}>
                        <span className={`badge ${studentRec.requiresHostel ? 'badge-success' : ''}`}>Hostel: {studentRec.requiresHostel ? `${studentRec.hostelBlock || 'Allotted'} ${studentRec.hostelRoomNo ? `(${studentRec.hostelRoomNo})` : ''}` : 'No'}</span>
                        <span className={`badge ${studentRec.requiresMess ? 'badge-success' : ''}`}>Mess: {studentRec.requiresMess ? `${studentRec.messUnit || 'Allotted'} (${studentRec.mealPreference || 'Std'})` : 'No'}</span>
                        <span className={`badge ${studentRec.requiresBus ? 'badge-success' : ''}`}>Bus: {studentRec.requiresBus ? `${studentRec.busRoute || 'Allotted'} ${studentRec.busVehicle ? `(${studentRec.busVehicle})` : ''}` : 'No'}</span>
                      </div>
                    </td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card stack">
              <div className="row"><Wallet size={17} color="var(--accent)" /><span className="card-title">Fees &amp; Insurance Details</span></div>
              <div className="table-wrap">
                <table>
                  <tbody>
                    <tr><th>Annual Fee / Paid / Balance</th><td>₹{(Number(studentRec.feeTotal) || 0).toLocaleString()} / <strong>₹{(Number(studentRec.feePaid) || 0).toLocaleString()}</strong> / <span className={`badge ${feeBal <= 0 ? 'badge-success' : 'badge-warning'}`}>₹{feeBal.toLocaleString()}</span></td></tr>
                    <tr><th>Scholarship &amp; Receipt</th><td>{studentRec.scholarship || 'None'} • Receipt: <code>{studentRec.feeReceiptNo || '—'}</code></td></tr>
                    <tr><th>Insurance Scheme</th><td>{studentRec.insuranceProvider || '—'} • Policy: <code>{studentRec.insurancePolicyNo || '—'}</code> {studentRec.insuranceValidUpto ? `(Valid: ${studentRec.insuranceValidUpto})` : ''}</td></tr>
                    <tr><th>Nominee</th><td>{studentRec.insuranceNominee || '—'} {studentRec.insuranceRelation ? `(${studentRec.insuranceRelation})` : ''}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="card stack">
            <div className="row"><MapPin size={17} color="var(--accent)" /><span className="card-title">Address &amp; Experience / Skill Set</span></div>
            <div className="card-sub"><strong>Present Address:</strong> {[studentRec.address, studentRec.city, studentRec.state, studentRec.pincode].filter(Boolean).join(', ') || '—'}</div>
            <div className="card-sub"><strong>Permanent Address:</strong> {[studentRec.permanentAddress, studentRec.permanentCity, studentRec.permanentState, studentRec.permanentPincode].filter(Boolean).join(', ') || '—'}</div>
            <div className="divider" />
            <div className="card-sub"><strong>Skills:</strong> {studentRec.skills || '—'}</div>
            <div className="card-sub"><strong>Languages:</strong> {studentRec.languagesKnown || '—'}</div>
            <div className="card-sub"><strong>Certifications:</strong> {studentRec.certifications || '—'}</div>
            <div className="card-sub"><strong>Internships / Experience:</strong> {studentRec.internshipsExperience || '—'}</div>
            <div className="card-sub"><strong>Achievements:</strong> {studentRec.achievements || '—'}</div>
          </div>

          <div className="card stack">
            <div className="row"><Award size={17} color="var(--accent)" /><span className="card-title">Prior Qualifying Examinations ({(studentRec.examinations || []).length})</span></div>
            {(studentRec.examinations || []).length === 0 ? (
              <EmptyState title="No Prior Examinations Recorded" message="Prior qualifying exam records entered during admission appear here." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Exam</th><th>Board</th><th>Year</th><th>Marks</th><th>%</th></tr></thead>
                  <tbody>
                    {studentRec.examinations.map((ex) => (
                      <tr key={ex.id}><td><strong>{ex.examName}</strong></td><td>{ex.board || '—'}</td><td>{ex.year || '—'}</td><td>{ex.obtainedMarks}/{ex.totalMarks}</td><td><span className="badge badge-success">{ex.percentage || '—'}</span></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="grid-2">
          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row"><FileText size={17} color="var(--accent)" /><span className="card-title">My Admission Documents ({docs.length})</span></div>
              <FileUploadButton label="Upload Document" onUploaded={addDocument} onError={(m) => showToast(m, 'error')} />
            </div>
            {docs.length === 0 ? (
              <EmptyState title="No Documents Uploaded" message="Upload marks cards or ID proofs here." />
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {docs.map((d) => (
                  <div key={d.id} className="row" style={{ justifyContent: 'space-between', padding: 10, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                    <div><strong>{d.docType || d.name}</strong><div className="card-sub">{d.name} • {d.uploadedAt || '—'}</div></div>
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

  // ==================== EMPLOYEE PROFILE (MASTER, COLLEGE STAFF, HOD, FACULTY) ====================
  const effectiveOfficeMods = workerRec ? getWorkerEffectiveModules(db, workerRec) : [];
  const allottedSubjects = teacherRec ? db.subjects.filter((s) => s.facultyId === teacherRec.id) : [];
  const teacherModules = teacherRec ? getTeacherEffectiveModules(db, teacherRec) : [];

  return (
    <div className="stack">
      <PageHeader
        title="My Employee Profile"
        subtitle={`${currentUser?.name} • ID: ${rec.idNumber || currentUser?.refId} • Code: ${rec.memberCode || '—'} • ${db.masterSettings.institutionName || 'Campus Portal'}`}
      />

      <div className="grid-2">
        <div className="card stack">
          <div className="row"><User size={17} color="var(--accent)" /><span className="card-title">1. Identity, RFID &amp; Account Credentials</span></div>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th>Full Name</th><td><strong>{currentUser?.name}</strong></td></tr>
                <tr><th>ID Number</th><td><code>{rec.idNumber || currentUser?.refId}</code></td></tr>
                <tr><th>Employee Code</th><td><code>{rec.memberCode || '—'}</code></td></tr>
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
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="row"><FileText size={17} color="var(--accent)" /><span className="card-title">Uploaded Documents ({docs.length})</span></div>
            <FileUploadButton label="Upload Document" onUploaded={addDocument} onError={(m) => showToast(m, 'error')} />
          </div>
          {docs.length === 0 ? (
            <EmptyState title="No Documents Uploaded" message="ID proofs or qualification documents attached to your record appear here." />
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
