import React, { useState, useEffect } from 'react';
import {
  User,
  GraduationCap,
  MapPin,
  Camera,
  FileText,
  Award,
  BookOpen,
  Wallet,
  Shield,
  Briefcase,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Copy,
  UserCheck,
  Lock,
} from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getTerminology,
  getAdmissionOptions,
  getCustomSelectOptions,
  buildFullName,
  generateMemberCredentials,
} from '../initialData.js';
import { FileUploadButton, DownloadFileButton } from './UI.jsx';
import { MasterSelect } from './CustomizableSelect.jsx';

function makeDefaultStudent(db) {
  const admOpts = getAdmissionOptions(db);
  const yearOpts = getCustomSelectOptions(db, 'admissionYears');
  const firstDept = db.departments[0]?.code || '';
  const firstSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';
  return {
    // 1. Personal Details (30 fields)
    title: 'MR.',
    lastName: '',
    firstName: '',
    localName: '',
    middleName: '',
    aadharName: '',
    gender: 'MALE',
    phone: '',
    altPhone: '',
    personalEmail: '',
    parentEmail: '',
    email: '',
    dob: '',
    placeOfBirth: '',
    maritalStatus: 'Single',
    motherTongue: '',
    bloodGroup: '',
    identificationMark1: '',
    identificationMark2: '',
    occupation: 'Student',
    nationality: 'Indian',
    aadharNo: '',
    panNo: '',
    stateOfDomicile: '',
    careerGoal: '',
    height: '',
    weight: '',
    distanceFromCollege: '',
    penNumber: '',
    isScholar: 'No',

    // 2. Admission Details (Basic Course, Year / Standard / Sem, Year Selection)
    admissionDate: new Date().toISOString().slice(0, 10),
    academicYear: db.masterSettings.academicYear || '2026-2027',
    dept: firstDept,                                       // Basic Course
    semester: firstSem,                                    // Year / Standard / Sem
    admissionYearSelection: yearOpts[0] || '1st Year',     // Year Selection
    admissionQuota: admOpts.admissionQuotas[0] || 'Govt / CET / NEET',
    admissionType: admOpts.admissionTypes[0] || 'Regular Admission',
    previousInstitution: '',
    parentName: '',
    parentPhone: '',
    parentOccupation: '',
    rfidBiometricNo: '',
    isActive: true,

    // 3. Address Details
    address: '',
    city: '',
    state: '',
    pincode: '',
    sameAsPresent: true,
    permanentAddress: '',
    permanentCity: '',
    permanentState: '',
    permanentPincode: '',

    // 4. Photo & Signature Details
    photoDataUrl: '',
    photoName: '',
    signatureDataUrl: '',
    signatureName: '',

    // 5. Documents Details
    documents: [],

    // 6. Examination Details
    examinations: [],

    // 7. Subject Details
    electiveGroup: '',
    subjectRemarks: '',

    // 8. Fees Details
    feeTotal: 0,
    feePaid: 0,
    scholarship: 'None',
    feeReceiptNo: '',
    feePaymentMode: 'UPI',

    // 9. Insurance Scheme
    insurancePolicyNo: '',
    insuranceProvider: '',
    insuranceNominee: '',
    insuranceRelation: '',
    insuranceValidUpto: '',

    // 10. Experience & Skill Set
    skills: '',
    certifications: '',
    languagesKnown: '',
    internshipsExperience: '',
    achievements: '',

    // Generated Credentials & IDs + Roll Number (auto-assigned alphabetically when admission closes)
    idNumber: '',
    memberCode: '',
    rollNumber: '',
    password: '',
  };
}

function hydrateStudent(db, rec) {
  const base = makeDefaultStudent(db);
  if (!rec) return base;
  const parts = (rec.name || '').trim().split(/\s+/);
  return {
    ...base,
    ...rec,
    firstName: rec.firstName ?? parts[0] ?? '',
    lastName: rec.lastName ?? (parts.length > 1 ? parts[parts.length - 1] : ''),
    middleName: rec.middleName ?? (parts.length > 2 ? parts.slice(1, -1).join(' ') : ''),
    admissionYearSelection: rec.admissionYearSelection || (rec.academicYearLevel ? `${rec.academicYearLevel}${rec.academicYearLevel === 1 ? 'st' : rec.academicYearLevel === 2 ? 'nd' : rec.academicYearLevel === 3 ? 'rd' : 'th'} Year` : base.admissionYearSelection),
    documents: rec.admissionDocs || rec.documents || [],
    examinations: Array.isArray(rec.examinations) ? rec.examinations : [],
    idNumber: rec.idNumber || rec.usn || '',
    memberCode: rec.memberCode || '',
    rollNumber: rec.rollNumber || '',
    isActive: rec.isActive !== false,
  };
}

const TABS = [
  { id: 'personal', label: 'Personal Details', icon: User },
  { id: 'admission', label: 'Admission Details', icon: GraduationCap },
  { id: 'address', label: 'Address Details', icon: MapPin },
  { id: 'photo', label: 'Photo & Signature Details', icon: Camera },
  { id: 'documents', label: 'Documents Details', icon: FileText },
  { id: 'exams', label: 'Examination Details', icon: Award },
  { id: 'subjects', label: 'Subject Details', icon: BookOpen },
  { id: 'fees', label: 'Fees Details', icon: Wallet },
  { id: 'insurance', label: 'Insurance Scheme', icon: Shield },
  { id: 'skills', label: 'Experience & Skill Set', icon: Briefcase },
];

export function StudentAdmissionForm({ editingRecord, onSaved, onCancelEdit }) {
  const { db, showToast } = useCampusStore();
  const terms = getTerminology(db);

  const [activeSection, setActiveSection] = useState('personal');
  const [form, setForm] = useState(() => hydrateStudent(db, editingRecord));
  const [docLabel, setDocLabel] = useState('10th / SSLC Marks Card');
  const [examRow, setExamRow] = useState({ examName: '', board: '', year: '', seatNo: '', totalMarks: '', obtainedMarks: '', percentage: '' });
  const [issuedBanner, setIssuedBanner] = useState(null);

  useEffect(() => {
    setForm(hydrateStudent(db, editingRecord));
    setActiveSection('personal');
  }, [editingRecord]);

  // Check if admission is closed for the selected Basic Course + Year/Standard/Sem + Year Selection
  const closedCycle = (db.masterSettings?.admissionCycles || []).find(
    (c) =>
      c.isClosed &&
      (!c.dept || c.dept === form.dept) &&
      (!c.semester || c.semester === form.semester) &&
      (!c.yearSelection || c.yearSelection === form.admissionYearSelection)
  );

  const handleAutoGenerate = (silent = false) => {
    const gen = generateMemberCredentials(db, 'student', {
      firstName: form.firstName,
      lastName: form.lastName,
      dept: form.dept,
      designation: 'STU',
      phone: form.phone,
      dob: form.dob,
    });
    setForm((p) => ({
      ...p,
      idNumber: editingRecord ? p.idNumber : gen.idNumber,
      memberCode: gen.memberCode,
      email: gen.collegeEmail,
      password: gen.defaultPassword,
    }));
    if (!silent) showToast('Generated Student ID, Code, Official College Email & Default Password!');
  };

  const addExamRow = () => {
    if (!examRow.examName.trim()) {
      showToast('Enter Exam Name (e.g. 10th / 12th / PUC / NEET).', 'error');
      return;
    }
    const tot = Number(examRow.totalMarks);
    const obt = Number(examRow.obtainedMarks);
    const calcPct = examRow.percentage || (tot > 0 && obt >= 0 ? `${((obt / tot) * 100).toFixed(2)}%` : '');
    setForm((p) => ({
      ...p,
      examinations: [...(p.examinations || []), { id: `EXR-${Date.now().toString().slice(-4)}`, ...examRow, percentage: calcPct }],
    }));
    setExamRow({ examName: '', board: '', year: '', seatNo: '', totalMarks: '', obtainedMarks: '', percentage: '' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!editingRecord && closedCycle) {
      showToast('Admissions are CLOSED for this Basic Course / Year / Standard / Sem. Reopen Admission in the Roll Number panel to add more students.', 'error');
      return;
    }
    const fullName = buildFullName(form);
    if (!fullName) {
      setActiveSection('personal');
      showToast('Enter Student First Name & Last Name in Personal Details.', 'error');
      return;
    }

    const gen = generateMemberCredentials(db, 'student', {
      firstName: form.firstName,
      lastName: form.lastName,
      dept: form.dept,
      designation: 'STU',
      phone: form.phone,
      dob: form.dob,
    });

    const finalIdNumber = (form.idNumber || gen.idNumber).trim().toUpperCase();
    const finalCode = (form.memberCode || gen.memberCode).trim().toUpperCase();
    const finalEmail = (form.email || gen.collegeEmail).trim().toLowerCase();
    const finalPassword = (form.password || gen.defaultPassword).trim();

    if (finalPassword.length < 6) {
      showToast('Default Password must be at least 6 characters.', 'error');
      return;
    }

    const currentRefId = editingRecord ? editingRecord.usn : finalIdNumber;
    if (!editingRecord && db.students.some((s) => s.usn.toUpperCase() === finalIdNumber)) {
      showToast(`A student with ${terms.idLabel} "${finalIdNumber}" already exists.`, 'error');
      return;
    }
    const emailConflict = db.users.some(
      (u) => u.email.toLowerCase() === finalEmail && !(u.refId === currentRefId && u.portal === 'student')
    );
    if (emailConflict) {
      showToast(`Official College Email "${finalEmail}" is already registered to another user.`, 'error');
      return;
    }

    const payload = {
      ...form,
      name: fullName,
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim(),
      lastName: form.lastName.trim(),
      dept: (form.dept || 'General').trim(),
      admissionYearSelection: form.admissionYearSelection || '1st Year',
      idNumber: finalIdNumber,
      memberCode: finalCode,
      email: finalEmail,
      password: finalPassword,
      feeTotal: Number(form.feeTotal) || 0,
      feePaid: Number(form.feePaid) || 0,
      permanentAddress: form.sameAsPresent ? form.address : form.permanentAddress,
      permanentCity: form.sameAsPresent ? form.city : form.permanentCity,
      permanentState: form.sameAsPresent ? form.state : form.permanentState,
      permanentPincode: form.sameAsPresent ? form.pincode : form.permanentPincode,
      isActive: form.isActive !== false,
    };

    onSaved(payload);

    setIssuedBanner({
      name: fullName,
      idNumber: finalIdNumber,
      memberCode: finalCode,
      rollNumber: payload.rollNumber || 'Assigned when Admission Closes (A–Z)',
      email: finalEmail,
      password: finalPassword,
      dept: payload.dept,
      semester: payload.semester,
      yearSelection: payload.admissionYearSelection,
    });

    if (!editingRecord) {
      setForm(makeDefaultStudent(db));
      setActiveSection('personal');
    }
  };

  const copyIssued = async () => {
    if (!issuedBanner) return;
    const text = [
      `Student Name: ${issuedBanner.name}`,
      `${terms.idLabel} / ID Number: ${issuedBanner.idNumber}`,
      `Student Code: ${issuedBanner.memberCode}`,
      `Roll Number: ${issuedBanner.rollNumber}`,
      `Basic Course / Year-Std-Sem / Year: ${issuedBanner.dept} (${issuedBanner.semester} • ${issuedBanner.yearSelection})`,
      `Official College Email: ${issuedBanner.email}`,
      `Default Password: ${issuedBanner.password}`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    showToast('Copied Student ID, Code, College Email & Default Password!');
  };

  const activeTabMeta = TABS.find((t) => t.id === activeSection) || TABS[0];
  const matchingSubjects = db.subjects.filter(
    (s) => s.semester === form.semester && (!form.dept || s.dept.toLowerCase() === form.dept.toLowerCase())
  );
  const feeBalance = Math.max(0, (Number(form.feeTotal) || 0) - (Number(form.feePaid) || 0));

  return (
    <div className="stack">
      {issuedBanner && (
        <div className="cred-preview-box">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <div className="row">
              <UserCheck size={17} color="var(--accent)" />
              <strong>Student Admitted &amp; Login Issued — {issuedBanner.name}</strong>
            </div>
            <div className="row">
              <button type="button" className="btn btn-sm btn-primary" onClick={copyIssued}><Copy size={13} /> Copy Credentials</button>
              <button type="button" className="btn btn-sm" onClick={() => setIssuedBanner(null)}>Dismiss</button>
            </div>
          </div>
          <div className="grid-4" style={{ gap: 10, fontSize: 13 }}>
            <div><div className="card-sub">{terms.idLabel} / ID</div><code>{issuedBanner.idNumber}</code></div>
            <div><div className="card-sub">Roll Number</div><code>{issuedBanner.rollNumber}</code></div>
            <div><div className="card-sub">Official College Email</div><strong>{issuedBanner.email}</strong></div>
            <div><div className="card-sub">Default Password</div><code>{issuedBanner.password}</code></div>
          </div>
        </div>
      )}

      {!editingRecord && closedCycle && (
        <div className="alert-panel alert-warning">
          <div className="row">
            <Lock size={16} />
            <div>
              <strong>Admission Closed</strong> for <strong>{closedCycle.dept || 'All Basic Courses'}</strong> &middot; <strong>{closedCycle.semester || 'All Semesters'}</strong> &middot; <strong>{closedCycle.yearSelection || 'All Years'}</strong> (closed on {closedCycle.closedAt}). Reopen Admission in the Roll Number Control card below to admit additional students.
            </div>
          </div>
        </div>
      )}

      <form className="card stack" onSubmit={handleSubmit}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title">
              {editingRecord ? `Edit Student Admission Record (${editingRecord.usn})` : 'Student Information & Complete Admission Form'}
            </div>
            <div className="card-sub">Every selection supports Customize &amp; Remove buttons. Roll Numbers are automatically assigned alphabetically (A–Z) when Admissions Close.</div>
          </div>
          {editingRecord && <button type="button" className="btn btn-sm" onClick={onCancelEdit}>Cancel Edit</button>}
        </div>

        <div className="stu-form-layout">
          <div className="stu-nav-list">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`stu-nav-btn ${activeSection === t.id ? 'active' : ''}`}
                  onClick={() => setActiveSection(t.id)}
                >
                  <Icon size={14} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <div className="stu-pane-header">{activeTabMeta.label}</div>
            <div className="stu-pane-body stack">
              {/* 1. PERSONAL DETAILS */}
              {activeSection === 'personal' && (
                <div className="grid-3">
                  <MasterSelect optionKey="studentTitles" label="Title" value={form.title} onChange={(val) => setForm({ ...form, title: val })} required allowEmpty={false} />
                  <div className="field"><label>Last Name / Surname *</label><input className="input" placeholder="Enter Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required /></div>
                  <div className="field"><label>First Name *</label><input className="input" placeholder="Enter First Name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></div>

                  <div className="field"><label>Complete Name (Local Language)</label><input className="input" placeholder="Enter Complete Name (Local Language)" value={form.localName} onChange={(e) => setForm({ ...form, localName: e.target.value })} /></div>
                  <div className="field"><label>Middle Name</label><input className="input" placeholder="Enter Middle Name" value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} /></div>
                  <div className="field"><label>Name As On Aadhaar Card</label><input className="input" placeholder="Enter Name As On Aadhaar" value={form.aadharName} onChange={(e) => setForm({ ...form, aadharName: e.target.value })} /></div>

                  <MasterSelect optionKey="studentGenders" label="Gender" value={form.gender} onChange={(val) => setForm({ ...form, gender: val })} required allowEmpty={false} />
                  <div className="field"><label>Mobile *</label><input className="input" placeholder="+91 9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
                  <div className="field"><label>Phone</label><input className="input" placeholder="Enter Phone No." value={form.altPhone} onChange={(e) => setForm({ ...form, altPhone: e.target.value })} /></div>

                  <div className="field"><label>Email</label><input type="email" className="input" placeholder="student@gmail.com" value={form.personalEmail} onChange={(e) => setForm({ ...form, personalEmail: e.target.value })} /></div>
                  <div className="field"><label>Parent Email</label><input type="email" className="input" placeholder="Enter Parent Email" value={form.parentEmail} onChange={(e) => setForm({ ...form, parentEmail: e.target.value })} /></div>
                  <div className="field"><label>Official Email (Portal Login)</label><input type="email" className="input" placeholder="Enter Official Email (or auto-generate)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>

                  <div className="field"><label>Date of Birth</label><input type="date" className="input" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
                  <div className="field"><label>Place of Birth</label><input className="input" placeholder="Enter Place of Birth" value={form.placeOfBirth} onChange={(e) => setForm({ ...form, placeOfBirth: e.target.value })} /></div>
                  <MasterSelect optionKey="maritalStatuses" label="Marital Status" value={form.maritalStatus} onChange={(val) => setForm({ ...form, maritalStatus: val })} allowEmpty={false} />

                  <MasterSelect optionKey="motherTongues" label="Mother Tongue" value={form.motherTongue} onChange={(val) => setForm({ ...form, motherTongue: val })} emptyLabel="Please select mother tongue" />
                  <MasterSelect optionKey="bloodGroups" label="Blood Group" value={form.bloodGroup} onChange={(val) => setForm({ ...form, bloodGroup: val })} emptyLabel="Please select blood group" />
                  <div className="field"><label>Identification Mark 1</label><input className="input" placeholder="Enter Identification Mark 1" value={form.identificationMark1} onChange={(e) => setForm({ ...form, identificationMark1: e.target.value })} /></div>

                  <div className="field"><label>Identification Mark 2</label><input className="input" placeholder="Enter Identification Mark 2" value={form.identificationMark2} onChange={(e) => setForm({ ...form, identificationMark2: e.target.value })} /></div>
                  <MasterSelect optionKey="occupations" label="Occupation" value={form.occupation} onChange={(val) => setForm({ ...form, occupation: val })} allowEmpty={false} />
                  <MasterSelect optionKey="nationalities" label="Nationality" value={form.nationality} onChange={(val) => setForm({ ...form, nationality: val })} allowEmpty={false} />

                  <div className="field"><label>Aadhaar No.</label><input className="input" placeholder="Enter Aadhaar No." value={form.aadharNo} onChange={(e) => setForm({ ...form, aadharNo: e.target.value })} /></div>
                  <div className="field"><label>PAN Card No.</label><input className="input" placeholder="Enter PAN Card No." value={form.panNo} onChange={(e) => setForm({ ...form, panNo: e.target.value.toUpperCase() })} /></div>
                  <div className="field"><label>State Of Domicile</label><input className="input" placeholder="e.g. Karnataka / Maharashtra" value={form.stateOfDomicile} onChange={(e) => setForm({ ...form, stateOfDomicile: e.target.value })} /></div>

                  <MasterSelect optionKey="careerGoals" label="Career Goal" value={form.careerGoal} onChange={(val) => setForm({ ...form, careerGoal: val })} emptyLabel="Please select Career Goal" />
                  <div className="field"><label>Height (e.g., 5.8)</label><input className="input" placeholder="Enter Height e.g., 5.8" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} /></div>
                  <div className="field"><label>Weight (kg)</label><input className="input" placeholder="Enter Weight in kg" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></div>

                  <div className="field"><label>Distance From College (km)</label><input type="number" min="0" step="0.1" className="input" placeholder="0" value={form.distanceFromCollege} onChange={(e) => setForm({ ...form, distanceFromCollege: e.target.value })} /></div>
                  <div className="field"><label>PEN Number (11–12 alphanumeric)</label><input className="input" maxLength={12} placeholder="Enter PEN Number (11-12 alphanumeric)" value={form.penNumber} onChange={(e) => setForm({ ...form, penNumber: e.target.value.toUpperCase() })} /></div>
                  <MasterSelect optionKey="scholarOptions" label="Is Scholar" value={form.isScholar} onChange={(val) => setForm({ ...form, isScholar: val })} allowEmpty={false} />
                </div>
              )}

              {/* 2. ADMISSION DETAILS — Renamed Basic Course, Year / Standard / Sem & Year Selection */}
              {activeSection === 'admission' && (
                <div className="grid-3">
                  <div className="field"><label>Admission Date</label><input type="date" className="input" value={form.admissionDate} onChange={(e) => setForm({ ...form, admissionDate: e.target.value })} /></div>
                  <MasterSelect optionKey="academicYears" label="Academic Year" value={form.academicYear} onChange={(val) => setForm({ ...form, academicYear: val })} allowEmpty={false} />

                  <MasterSelect
                    optionKey="departments"
                    label="Basic Course"
                    value={form.dept}
                    onChange={(val) => setForm({ ...form, dept: val })}
                    emptyLabel="Select Basic Course..."
                    required
                  />

                  <MasterSelect
                    optionKey="semesters"
                    label="Year / Standard / Sem"
                    value={form.semester}
                    onChange={(val) => setForm({ ...form, semester: val })}
                    emptyLabel="Select Year / Standard / Sem..."
                    required
                  />

                  <MasterSelect
                    optionKey="admissionYears"
                    label="Year Selection"
                    value={form.admissionYearSelection}
                    onChange={(val) => setForm({ ...form, admissionYearSelection: val })}
                    emptyLabel="Select Year..."
                    required
                  />

                  <MasterSelect
                    optionKey="admissionQuotas"
                    label="Admission Quota"
                    value={form.admissionQuota}
                    onChange={(val) => setForm({ ...form, admissionQuota: val })}
                  />

                  <MasterSelect
                    optionKey="admissionTypes"
                    label="Admission Type"
                    value={form.admissionType}
                    onChange={(val) => setForm({ ...form, admissionType: val })}
                  />

                  <div className="field"><label>Previous School / College</label><input className="input" placeholder="Last attended institution" value={form.previousInstitution} onChange={(e) => setForm({ ...form, previousInstitution: e.target.value })} /></div>
                  <div className="field"><label>Parent / Guardian Name</label><input className="input" placeholder="Father / Mother / Guardian Name" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} /></div>
                  <div className="field"><label>Parent / Guardian Mobile</label><input className="input" placeholder="+91 ..." value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} /></div>
                  <div className="field"><label>Parent Occupation</label><input className="input" placeholder="e.g. Agriculture / Business / Govt Service" value={form.parentOccupation} onChange={(e) => setForm({ ...form, parentOccupation: e.target.value })} /></div>
                  <div className="field"><label>RFID / Biometric Card No.</label><input className="input" placeholder="Student Smart ID / Biometric No." value={form.rfidBiometricNo} onChange={(e) => setForm({ ...form, rfidBiometricNo: e.target.value })} /></div>

                  <div className="field">
                    <label>Roll Number (Auto-Assigned Alphabetically on Admission Close)</label>
                    <input className="input" value={form.rollNumber || 'Pending — Assigned A–Z when Admission Closes'} disabled />
                  </div>

                  <div className="field">
                    <label>Student Portal Status (Activate / Deactivate)</label>
                    <div className="status-bar">
                      <button type="button" className={`status-bar-btn ${form.isActive !== false ? 'active-on' : ''}`} onClick={() => setForm({ ...form, isActive: true })}>
                        <CheckCircle2 size={14} /> Activate
                      </button>
                      <button type="button" className={`status-bar-btn ${form.isActive === false ? 'active-off' : ''}`} onClick={() => setForm({ ...form, isActive: false })}>
                        <XCircle size={14} /> Deactivate
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. ADDRESS DETAILS */}
              {activeSection === 'address' && (
                <div className="stack">
                  <div className="card-title">Present / Local Address</div>
                  <div className="grid-3">
                    <div className="field" style={{ gridColumn: 'span 3' }}><label>Street / House / Hostel Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                    <div className="field"><label>City / Taluk</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                    <div className="field"><label>State</label><input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
                    <div className="field"><label>Pincode</label><input className="input" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} /></div>
                  </div>

                  <label className="row" style={{ fontSize: 13, cursor: 'pointer', marginTop: 4 }}>
                    <input type="checkbox" checked={form.sameAsPresent} onChange={(e) => setForm({ ...form, sameAsPresent: e.target.checked })} />
                    Permanent Address is the same as Present Address
                  </label>

                  {!form.sameAsPresent && (
                    <>
                      <div className="card-title">Permanent Address</div>
                      <div className="grid-3">
                        <div className="field" style={{ gridColumn: 'span 3' }}><label>Permanent Street Address</label><input className="input" value={form.permanentAddress} onChange={(e) => setForm({ ...form, permanentAddress: e.target.value })} /></div>
                        <div className="field"><label>City / Taluk</label><input className="input" value={form.permanentCity} onChange={(e) => setForm({ ...form, permanentCity: e.target.value })} /></div>
                        <div className="field"><label>State</label><input className="input" value={form.permanentState} onChange={(e) => setForm({ ...form, permanentState: e.target.value })} /></div>
                        <div className="field"><label>Pincode</label><input className="input" value={form.permanentPincode} onChange={(e) => setForm({ ...form, permanentPincode: e.target.value })} /></div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* 4. PHOTO & SIGNATURE DETAILS */}
              {activeSection === 'photo' && (
                <div className="grid-2">
                  <div className="emp-section stack">
                    <div className="card-title">Student Passport Photo</div>
                    <div className="photo-preview-box">
                      {form.photoDataUrl ? <img src={form.photoDataUrl} alt="Student" /> : 'No Photo Uploaded'}
                    </div>
                    <div className="row">
                      <FileUploadButton
                        label={form.photoDataUrl ? 'Replace Photo' : 'Upload Photo (JPG/PNG)'}
                        accept="image/png,image/jpeg,image/webp"
                        onUploaded={(f) => setForm((p) => ({ ...p, photoDataUrl: f.dataUrl, photoName: f.name }))}
                        onError={(m) => showToast(m, 'error')}
                      />
                      {form.photoDataUrl && (
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, photoDataUrl: '', photoName: '' }))}>Remove</button>
                      )}
                    </div>
                  </div>

                  <div className="emp-section stack">
                    <div className="card-title">Student Signature</div>
                    <div className="sig-preview-box">
                      {form.signatureDataUrl ? <img src={form.signatureDataUrl} alt="Signature" /> : 'No Signature Uploaded'}
                    </div>
                    <div className="row">
                      <FileUploadButton
                        label={form.signatureDataUrl ? 'Replace Signature' : 'Upload Signature (JPG/PNG)'}
                        accept="image/png,image/jpeg,image/webp"
                        onUploaded={(f) => setForm((p) => ({ ...p, signatureDataUrl: f.dataUrl, signatureName: f.name }))}
                        onError={(m) => showToast(m, 'error')}
                      />
                      {form.signatureDataUrl && (
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, signatureDataUrl: '', signatureName: '' }))}>Remove</button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. DOCUMENTS DETAILS */}
              {activeSection === 'documents' && (
                <div className="stack">
                  <div className="grid-2" style={{ alignItems: 'end' }}>
                    <MasterSelect
                      optionKey="documentTypes"
                      label="Document Type"
                      value={docLabel}
                      onChange={setDocLabel}
                      allowEmpty={false}
                    />
                    <div>
                      <FileUploadButton
                        label="Upload Document (PDF / Image)"
                        onUploaded={(f) => {
                          setForm((p) => ({
                            ...p,
                            documents: [...(p.documents || []), { id: `DOC-${Date.now().toString().slice(-4)}`, docType: docLabel, ...f, uploadedAt: new Date().toISOString().slice(0, 10) }],
                          }));
                          showToast(`Attached ${docLabel}`);
                        }}
                        onError={(m) => showToast(m, 'error')}
                      />
                    </div>
                  </div>
                  {(form.documents || []).length === 0 ? (
                    <div className="empty-box">No admission documents uploaded yet. Select a document type above and click Upload.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Document Type</th><th>File Name</th><th>Download</th><th>Remove</th></tr></thead>
                        <tbody>
                          {form.documents.map((d) => (
                            <tr key={d.id}>
                              <td><strong>{d.docType || 'Admission Document'}</strong></td>
                              <td>{d.name}</td>
                              <td><DownloadFileButton fileName={d.name} dataUrl={d.dataUrl} label="Download" /></td>
                              <td><button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, documents: p.documents.filter((x) => x.id !== d.id) }))}><Trash2 size={13} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 6. EXAMINATION DETAILS */}
              {activeSection === 'exams' && (
                <div className="stack">
                  <div className="grid-3">
                    <input className="input" placeholder="Exam (e.g. 10th / 12th / NEET / CET)" value={examRow.examName} onChange={(e) => setExamRow({ ...examRow, examName: e.target.value })} />
                    <input className="input" placeholder="Board / University" value={examRow.board} onChange={(e) => setExamRow({ ...examRow, board: e.target.value })} />
                    <input className="input" placeholder="Passing Year (e.g. 2025)" value={examRow.year} onChange={(e) => setExamRow({ ...examRow, year: e.target.value })} />
                    <input className="input" placeholder="Seat / Roll No." value={examRow.seatNo} onChange={(e) => setExamRow({ ...examRow, seatNo: e.target.value })} />
                    <input type="number" className="input" placeholder="Total Marks" value={examRow.totalMarks} onChange={(e) => setExamRow({ ...examRow, totalMarks: e.target.value })} />
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <input type="number" className="input" placeholder="Obtained" value={examRow.obtainedMarks} onChange={(e) => setExamRow({ ...examRow, obtainedMarks: e.target.value })} />
                      <button type="button" className="btn btn-sm btn-primary" onClick={addExamRow}><Plus size={14} /> Add</button>
                    </div>
                  </div>
                  {(form.examinations || []).length === 0 ? (
                    <div className="empty-box">No prior qualifying examinations added yet.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Exam</th><th>Board / Univ</th><th>Year</th><th>Seat No.</th><th>Marks</th><th>% / Grade</th><th>Remove</th></tr></thead>
                        <tbody>
                          {form.examinations.map((ex) => (
                            <tr key={ex.id}>
                              <td><strong>{ex.examName}</strong></td>
                              <td>{ex.board || '—'}</td>
                              <td>{ex.year || '—'}</td>
                              <td><code>{ex.seatNo || '—'}</code></td>
                              <td>{ex.obtainedMarks || '—'} / {ex.totalMarks || '—'}</td>
                              <td><span className="badge badge-success">{ex.percentage || '—'}</span></td>
                              <td><button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, examinations: p.examinations.filter((x) => x.id !== ex.id) }))}><Trash2 size={13} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 7. SUBJECT DETAILS */}
              {activeSection === 'subjects' && (
                <div className="stack">
                  <div className="card-sub">
                    Allotted {terms.subjectLabel.toLowerCase()}s for <strong>{form.dept || 'All Basic Courses'}</strong> &middot; <strong>{form.semester}</strong>:
                  </div>
                  {matchingSubjects.length === 0 ? (
                    <div className="empty-box">No {terms.subjectLabel.toLowerCase()}s allotted yet for {form.dept || 'this basic course'} ({form.semester}). Subjects allotted by HOD or Master will automatically appear in the Student Portal.</div>
                  ) : (
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Code</th><th>{terms.subjectLabel} Name</th><th>Type</th><th>Faculty</th></tr></thead>
                        <tbody>
                          {matchingSubjects.map((s) => (
                            <tr key={s.id}><td><code>{s.code}</code></td><td><strong>{s.name}</strong></td><td><span className="badge">{s.type}</span></td><td>{s.facultyName}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <div className="grid-2">
                    <div className="field"><label>Elective / Specialization Group (Optional)</label><input className="input" placeholder="e.g. Cloud Computing / Elective-A" value={form.electiveGroup} onChange={(e) => setForm({ ...form, electiveGroup: e.target.value })} /></div>
                    <div className="field"><label>Subject / Academic Remarks</label><input className="input" placeholder="Any credit transfer or exemption notes" value={form.subjectRemarks} onChange={(e) => setForm({ ...form, subjectRemarks: e.target.value })} /></div>
                  </div>
                </div>
              )}

              {/* 8. FEES DETAILS */}
              {activeSection === 'fees' && (
                <div className="grid-3">
                  <div className="field"><label>Annual Tuition / Admission Fee (₹)</label><input type="number" min="0" className="input" value={form.feeTotal} onChange={(e) => setForm({ ...form, feeTotal: e.target.value })} /></div>
                  <div className="field"><label>Amount Paid at Admission (₹)</label><input type="number" min="0" className="input" value={form.feePaid} onChange={(e) => setForm({ ...form, feePaid: e.target.value })} /></div>
                  <div className="field"><label>Balance Due (Auto-Calculated)</label><input className="input" value={`₹${feeBalance.toLocaleString()}`} disabled /></div>
                  <div className="field"><label>Scholarship Scheme / Status</label><input className="input" placeholder="e.g. SSP / NSP / Merit / None" value={form.scholarship} onChange={(e) => setForm({ ...form, scholarship: e.target.value })} /></div>
                  <div className="field"><label>Fee Receipt Number</label><input className="input" placeholder="e.g. RCPT-2026-001" value={form.feeReceiptNo} onChange={(e) => setForm({ ...form, feeReceiptNo: e.target.value })} /></div>
                  <MasterSelect optionKey="paymentModes" label="Payment Mode" value={form.feePaymentMode} onChange={(val) => setForm({ ...form, feePaymentMode: val })} allowEmpty={false} />
                </div>
              )}

              {/* 9. INSURANCE SCHEME */}
              {activeSection === 'insurance' && (
                <div className="grid-3">
                  <div className="field"><label>Insurance Policy Number</label><input className="input" placeholder="Enter Policy No." value={form.insurancePolicyNo} onChange={(e) => setForm({ ...form, insurancePolicyNo: e.target.value })} /></div>
                  <div className="field"><label>Insurance Provider / Scheme Name</label><input className="input" placeholder="e.g. Student Group Medical / Accident Cover" value={form.insuranceProvider} onChange={(e) => setForm({ ...form, insuranceProvider: e.target.value })} /></div>
                  <div className="field"><label>Valid Upto Date</label><input type="date" className="input" value={form.insuranceValidUpto} onChange={(e) => setForm({ ...form, insuranceValidUpto: e.target.value })} /></div>
                  <div className="field"><label>Nominee Name</label><input className="input" placeholder="Parent / Guardian Name" value={form.insuranceNominee} onChange={(e) => setForm({ ...form, insuranceNominee: e.target.value })} /></div>
                  <div className="field"><label>Relationship with Nominee</label><input className="input" placeholder="e.g. Father / Mother" value={form.insuranceRelation} onChange={(e) => setForm({ ...form, insuranceRelation: e.target.value })} /></div>
                </div>
              )}

              {/* 10. EXPERIENCE & SKILL SET */}
              {activeSection === 'skills' && (
                <div className="stack">
                  <div className="grid-2">
                    <div className="field"><label>Technical / Clinical / Domain Skills</label><input className="input" placeholder="e.g. React, Python, Clinical Diagnostics, Legal Drafting" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} /></div>
                    <div className="field"><label>Languages Known</label><input className="input" placeholder="e.g. English, Kannada, Hindi, Marathi" value={form.languagesKnown} onChange={(e) => setForm({ ...form, languagesKnown: e.target.value })} /></div>
                  </div>
                  <div className="field"><label>Certifications &amp; Workshops</label><input className="input" placeholder="List completed courses or certificates" value={form.certifications} onChange={(e) => setForm({ ...form, certifications: e.target.value })} /></div>
                  <div className="field"><label>Internships / Prior Experience</label><textarea className="textarea" placeholder="Summarize internships, clinical postings, or project work..." value={form.internshipsExperience} onChange={(e) => setForm({ ...form, internshipsExperience: e.target.value })} /></div>
                  <div className="field"><label>Achievements &amp; Extra-Curricular Activities</label><textarea className="textarea" placeholder="Hackathons, sports, NSS, NCC, medals..." value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} /></div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ISSUED STUDENT ID, CODE, COLLEGE EMAIL & DEFAULT PASSWORD */}
        <div className="cred-preview-box stack" style={{ gap: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong style={{ fontSize: 14 }}>Issued Student {terms.idLabel} / ID Number, Code, Official College Email &amp; Default Password</strong>
              <div className="card-sub">Click "Auto-Generate from Details" (or leave blank on save to auto-generate automatically).</div>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAutoGenerate(false)}>
              <RefreshCw size={13} /> Auto-Generate from Details
            </button>
          </div>
          <div className="grid-4">
            <div className="field">
              <label>{terms.idLabel} / ID Number</label>
              <input className="input" placeholder="Auto-generated on save" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value.toUpperCase() })} disabled={Boolean(editingRecord)} />
            </div>
            <div className="field">
              <label>Student Code</label>
              <input className="input" placeholder="Auto-generated code" value={form.memberCode} onChange={(e) => setForm({ ...form, memberCode: e.target.value.toUpperCase() })} />
            </div>
            <div className="field">
              <label>Official College Email (Login)</label>
              <input type="email" className="input" placeholder="Auto-generated college email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label>Default Login Password</label>
              <input className="input" placeholder="Auto-generated default pass" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="row">
          <button className="btn btn-primary" type="submit" disabled={!editingRecord && Boolean(closedCycle)}>
            <Plus size={15} /> {editingRecord ? 'Update Student Admission Record' : 'Complete Student Admission & Issue Login'}
          </button>
          {editingRecord && <button type="button" className="btn" onClick={onCancelEdit}>Cancel</button>}
        </div>
      </form>
    </div>
  );
}
