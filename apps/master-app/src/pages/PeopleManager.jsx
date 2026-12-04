import React, { useState, useMemo } from 'react';
import {
  Edit3,
  Trash2,
  Search,
  Download,
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  ListOrdered,
  Eye,
} from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  semesterToYearLevel,
  buildTitledName,
  PageHeader,
  EmptyState,
  EmployeeDetailsForm,
  StudentAdmissionForm,
  MasterSelect,
  DownloadFileButton,
  exportToCSV,
} from '@campus/shared-core';

export default function PeopleManager() {
  const { db, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('students');
  const [search, setSearch] = useState('');
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editingWorker, setEditingWorker] = useState(null);

  // Admission Close & Alphabetical Roll Number Allotment State
  const [rollCfg, setRollCfg] = useState({
    dept: '',
    semester: '',
    yearSelection: '',
    prefix: '',
    padDigits: 3,
    startFrom: 1,
  });
  const [showRollPreview, setShowRollPreview] = useState(false);

  const admissionCycles = db.masterSettings?.admissionCycles || [];

  const matchingCohortStudents = useMemo(() => {
    return (db.students || [])
      .filter((s) =>
        (!rollCfg.dept || s.dept === rollCfg.dept) &&
        (!rollCfg.semester || s.semester === rollCfg.semester) &&
        (!rollCfg.yearSelection || (s.admissionYearSelection || '') === rollCfg.yearSelection)
      )
      .sort((a, b) =>
        (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }) ||
        (a.firstName || '').localeCompare(b.firstName || '', undefined, { sensitivity: 'base' }) ||
        (a.usn || '').localeCompare(b.usn || '')
      );
  }, [db.students, rollCfg.dept, rollCfg.semester, rollCfg.yearSelection]);

  const currentCohortCycle = admissionCycles.find(
    (c) =>
      (c.dept || '') === (rollCfg.dept || '') &&
      (c.semester || '') === (rollCfg.semester || '') &&
      (c.yearSelection || '') === (rollCfg.yearSelection || '')
  );

  const buildRollNo = (index) => {
    const num = (Number(rollCfg.startFrom) || 1) + index;
    const pad = Math.max(1, Math.min(6, Number(rollCfg.padDigits) || 3));
    const seq = String(num).padStart(pad, '0');
    const cleanPrefix = (rollCfg.prefix || '').trim().toUpperCase();
    return cleanPrefix ? `${cleanPrefix}${seq}` : seq;
  };

  const closeAdmissionAndAssignRolls = () => {
    if (matchingCohortStudents.length === 0) {
      showToast('No students found in the selected Basic Course / Year / Standard / Sem / Year Selection.', 'error');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const rollMap = {};
    matchingCohortStudents.forEach((s, idx) => {
      rollMap[s.usn] = buildRollNo(idx);
    });

    const cycleKey = `${rollCfg.dept || 'ALL'}|${rollCfg.semester || 'ALL'}|${rollCfg.yearSelection || 'ALL'}`;
    const cycleRecord = {
      id: currentCohortCycle?.id || `CYC-${Date.now().toString().slice(-4)}`,
      key: cycleKey,
      dept: rollCfg.dept || '',
      semester: rollCfg.semester || '',
      yearSelection: rollCfg.yearSelection || '',
      isClosed: true,
      closedAt: today,
      rollPrefix: rollCfg.prefix || '',
      rollPad: Number(rollCfg.padDigits) || 3,
      assignedCount: matchingCohortStudents.length,
    };

    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        admissionCycles: [
          cycleRecord,
          ...(prev.masterSettings.admissionCycles || []).filter((c) => c.id !== cycleRecord.id && c.key !== cycleKey),
        ],
      },
      students: prev.students.map((s) =>
        rollMap[s.usn]
          ? { ...s, rollNumber: rollMap[s.usn], rollAssignedAt: today, admissionClosed: true }
          : s
      ),
      users: prev.users.map((u) =>
        u.portal === 'student' && rollMap[u.refId]
          ? { ...u, rollNumber: rollMap[u.refId] }
          : u
      ),
    }), `Admission Closed! Assigned alphabetical (A–Z) Roll Numbers to ${matchingCohortStudents.length} student(s).`);
  };

  const reopenAdmissionCycle = (cycleId) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        admissionCycles: (prev.masterSettings.admissionCycles || []).map((c) =>
          c.id === cycleId ? { ...c, isClosed: false, reopenedAt: new Date().toISOString().slice(0, 10) } : c
        ),
      },
    }), 'Admission Reopened! You can add more students and re-close to update alphabetical roll numbers.');
  };

  const removeAdmissionCycle = (cycleId) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        admissionCycles: (prev.masterSettings.admissionCycles || []).filter((c) => c.id !== cycleId),
      },
    }), 'Admission cycle entry removed.');
  };

  const handleSaveTeacher = (payload) => {
    const id = editingTeacher ? editingTeacher.id : payload.idNumber;
    const subRoleLabel = (payload.roles && payload.roles.length ? payload.roles : [payload.designation || 'Faculty']).join(' + ');
    const record = {
      ...payload,
      id,
      idNumber: payload.idNumber || id,
      joinedDate: editingTeacher?.joinedDate || new Date().toISOString().slice(0, 10),
    };
    const userAccount = {
      id: `USR-${id}`,
      refId: id,
      portal: 'teacher',
      subRole: subRoleLabel,
      title: record.title || '',
      name: buildTitledName(record),
      email: record.email,
      password: record.password,
      phone: record.phone,
      dept: record.dept,
      isActive: record.isActive !== false,
    };
    updateDb((prev) => ({
      ...prev,
      teachers: editingTeacher ? prev.teachers.map((t) => (t.id === id ? record : t)) : [record, ...prev.teachers],
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'teacher')), userAccount],
    }), editingTeacher ? `Updated Teacher ${buildTitledName(record)}!` : `Added Teacher ${buildTitledName(record)} (${record.memberCode})!`);
    setEditingTeacher(null);
  };

  const handleSaveStudent = (payload) => {
    const usn = editingStudent ? editingStudent.usn : payload.idNumber;
    const record = {
      ...payload,
      usn,
      idNumber: payload.idNumber || usn,
      rollNumber: editingStudent?.rollNumber || payload.rollNumber || '',
      admissionDocs: payload.documents || [],
      academicYearLevel: semesterToYearLevel(payload.semester, db.masterSettings.semesters),
      eligibilityStatus: editingStudent?.eligibilityStatus || 'Eligible',
      feeTotal: Number(payload.feeTotal) || 0,
      feePaid: Number(payload.feePaid) || 0,
    };
    const userAccount = {
      id: `USR-${usn}`,
      refId: usn,
      portal: 'student',
      subRole: 'Student',
      rollNumber: record.rollNumber,
      name: record.name,
      email: record.email,
      password: record.password,
      phone: record.phone,
      dept: record.dept,
      isActive: record.isActive !== false,
    };
    updateDb((prev) => ({
      ...prev,
      students: editingStudent ? prev.students.map((s) => (s.usn === usn ? record : s)) : [record, ...prev.students],
      users: [...prev.users.filter((u) => !(u.refId === usn && u.portal === 'student')), userAccount],
    }), editingStudent ? `Updated Student ${record.name}!` : `Admitted Student ${record.name} (${record.memberCode})!`);
    setEditingStudent(null);
  };

  const handleSaveWorker = (payload) => {
    const id = editingWorker ? editingWorker.id : payload.idNumber;
    const subRoleLabel = (payload.roles && payload.roles.length ? payload.roles : [payload.designation || 'College Admin']).join(' + ');
    const record = {
      ...payload,
      id,
      idNumber: payload.idNumber || id,
      role: payload.roles?.[0] || payload.designation || 'College Admin',
      joinedDate: editingWorker?.joinedDate || new Date().toISOString().slice(0, 10),
    };
    const userAccount = {
      id: `USR-${id}`,
      refId: id,
      portal: 'college',
      subRole: subRoleLabel,
      title: record.title || '',
      name: buildTitledName(record),
      email: record.email,
      password: record.password,
      phone: record.phone,
      dept: record.dept || 'College Office',
      isActive: record.isActive !== false,
    };
    updateDb((prev) => ({
      ...prev,
      officeWorkers: editingWorker ? prev.officeWorkers.map((w) => (w.id === id ? record : w)) : [record, ...prev.officeWorkers],
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'college')), userAccount],
    }), editingWorker ? `Updated Office Worker ${buildTitledName(record)}!` : `Added Office Worker ${buildTitledName(record)} (${record.memberCode})!`);
    setEditingWorker(null);
  };

  const toggleActiveStatus = (entityType, refId, nextActive) => {
    const portalKey = entityType === 'office' ? 'college' : entityType;
    updateDb((prev) => ({
      ...prev,
      teachers: entityType === 'teacher' ? prev.teachers.map((t) => (t.id === refId ? { ...t, isActive: nextActive } : t)) : prev.teachers,
      students: entityType === 'student' ? prev.students.map((s) => (s.usn === refId ? { ...s, isActive: nextActive } : s)) : prev.students,
      officeWorkers: entityType === 'office' ? prev.officeWorkers.map((w) => (w.id === refId ? { ...w, isActive: nextActive } : w)) : prev.officeWorkers,
      users: prev.users.map((u) => (u.refId === refId && u.portal === portalKey ? { ...u, isActive: nextActive } : u)),
    }), nextActive ? 'Account Activated (login enabled)!' : 'Account Deactivated (login blocked)!');
  };

  const deleteRecord = (entityType, refId) => {
    const portalKey = entityType === 'office' ? 'college' : entityType;
    updateDb((prev) => ({
      ...prev,
      teachers: entityType === 'teacher' ? prev.teachers.filter((t) => t.id !== refId) : prev.teachers,
      students: entityType === 'student' ? prev.students.filter((s) => s.usn !== refId) : prev.students,
      officeWorkers: entityType === 'office' ? prev.officeWorkers.filter((w) => w.id !== refId) : prev.officeWorkers,
      users: prev.users.filter((u) => !(u.refId === refId && u.portal === portalKey)),
    }), 'Record deleted.');
  };

  const exportDirectory = () => {
    if (subTab === 'students') {
      if (!db.students.length) return;
      exportToCSV('students-admission-directory.csv', db.students.map((s) => ({
        Roll_Number: s.rollNumber || '',
        ID_Number: s.idNumber || s.usn,
        Student_Code: s.memberCode || '',
        Title: s.title || '',
        First_Name: s.firstName || '',
        Middle_Name: s.middleName || '',
        Last_Name: s.lastName || '',
        Local_Name: s.localName || '',
        Aadhaar_Name: s.aadharName || '',
        Gender: s.gender || '',
        Mobile: s.phone || '',
        Phone: s.altPhone || '',
        Personal_Email: s.personalEmail || '',
        Parent_Email: s.parentEmail || '',
        Official_Email: s.email || '',
        DOB: s.dob || '',
        Place_Of_Birth: s.placeOfBirth || '',
        Marital_Status: s.maritalStatus || '',
        Mother_Tongue: s.motherTongue || '',
        Blood_Group: s.bloodGroup || '',
        Occupation: s.occupation || '',
        Nationality: s.nationality || '',
        Aadhaar_No: s.aadharNo || '',
        PAN_No: s.panNo || '',
        Domicile_State: s.stateOfDomicile || '',
        Career_Goal: s.careerGoal || '',
        PEN_Number: s.penNumber || '',
        Is_Scholar: s.isScholar || '',
        Admission_Date: s.admissionDate || '',
        Basic_Course: s.dept || '',
        Year_Standard_Sem: s.semester || '',
        Year_Selection: s.admissionYearSelection || '',
        Quota: s.admissionQuota || '',
        Admission_Type: s.admissionType || '',
        Parent_Name: s.parentName || '',
        Parent_Phone: s.parentPhone || '',
        Fee_Total: s.feeTotal ?? 0,
        Fee_Paid: s.feePaid ?? 0,
        Scholarship: s.scholarship || '',
        Insurance_Policy: s.insurancePolicyNo || '',
        Skills: s.skills || '',
        Status: s.isActive === false ? 'Deactivated' : 'Active',
      })));
      return;
    }
    const list = subTab === 'teachers' ? db.teachers : db.officeWorkers;
    if (!list.length) return;
    exportToCSV(`${subTab}-employee-directory.csv`, list.map((x) => ({
      ID_Number: x.idNumber || x.id,
      Code: x.memberCode || '',
      Title: x.title || '',
      First_Name: x.firstName || '',
      Middle_Name: x.middleName || '',
      Last_Name: x.lastName || '',
      Full_Name: buildTitledName(x),
      Phone: x.phone || '',
      Personal_Email: x.personalEmail || '',
      College_Email: x.email || '',
      Blood_Group: x.bloodGroup || '',
      DOB: x.dob || '',
      Gender: x.gender || '',
      Qualification: x.qualification || '',
      Experience: x.experience || '',
      Specification: x.specification || '',
      RFID_Biometric: x.rfidBiometricNo || '',
      Aadhaar: x.aadharNo || '',
      Staff_Category: x.staffCategory || '',
      Appointment_Type: x.appointmentType || '',
      Department: x.dept || '',
      Designation: x.designation || '',
      User_Type: x.userType || '',
      Bank_Name: x.bankName || '',
      Account_Name: x.accountName || '',
      PF_No: x.pfNo || '',
      PAN_No: x.panNo || '',
      IFSC: x.ifscNo || '',
      ESIC: x.esicNo || '',
      Basic_Pay: x.basicPay ?? '',
      Actual_Pay: x.actualPay ?? '',
      Status: x.isActive === false ? 'Deactivated' : 'Active',
    })));
  };

  const q = search.trim().toLowerCase();

  const renderEmployeeTable = (entityType, list, onEdit) => {
    const filtered = list.filter((x) =>
      `${x.idNumber || x.id} ${x.memberCode || ''} ${x.title || ''} ${x.name} ${x.email} ${x.dept} ${x.designation || ''} ${x.rfidBiometricNo || ''} ${x.aadharNo || ''}`
        .toLowerCase()
        .includes(q)
    );
    if (filtered.length === 0) {
      return <EmptyState title="No Records Found" message="Use the 4-section Employee Details form above to add a record." />;
    }
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID &amp; Code</th>
              <th>Personal Details</th>
              <th>Service Details</th>
              <th>Bank &amp; Pay Scale</th>
              <th>College Email &amp; Password</th>
              <th>Activate / Deactivate</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const refId = item.id;
              const active = item.isActive !== false;
              const docs = item.documents || [];
              return (
                <tr key={refId}>
                  <td>
                    <code>{item.idNumber || refId}</code>
                    {item.memberCode && <div className="card-sub" style={{ marginTop: 2 }}>Code: <code>{item.memberCode}</code></div>}
                  </td>
                  <td>
                    <strong>{buildTitledName(item)}</strong>
                    <div className="card-sub">{item.phone} {item.bloodGroup ? `• ${item.bloodGroup}` : ''}</div>
                    {(item.rfidBiometricNo || item.aadharNo) && (
                      <div className="card-sub">RFID: {item.rfidBiometricNo || '—'} • Aadhaar: {item.aadharNo || '—'}</div>
                    )}
                    {docs.length > 0 && (
                      <div className="row" style={{ marginTop: 4 }}>
                        {docs.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={d.name.slice(0, 10)} />)}
                      </div>
                    )}
                  </td>
                  <td>
                    <strong>{item.designation || item.role || '—'}</strong> <span className="badge badge-info">{item.userType || item.subRole || '—'}</span>
                    <div className="card-sub">{item.staffCategory || '—'} • {item.appointmentType || '—'}</div>
                    <div className="card-sub">{item.dept}</div>
                  </td>
                  <td>
                    <div>{item.bankName || '—'} {item.ifscNo ? `(${item.ifscNo})` : ''}</div>
                    <div className="card-sub">Basic: {item.basicPay !== '' && item.basicPay !== undefined ? `₹${Number(item.basicPay).toLocaleString()}` : '—'} • Actual: {item.actualPay !== '' && item.actualPay !== undefined ? `₹${Number(item.actualPay).toLocaleString()}` : '—'}</div>
                  </td>
                  <td>
                    <div>{item.email}</div>
                    <div className="card-sub">Pass: <code>{item.password}</code></div>
                  </td>
                  <td>
                    <div className="status-bar" style={{ minWidth: 150 }}>
                      <button type="button" className={`status-bar-btn ${active ? 'active-on' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActiveStatus(entityType, refId, true)}>
                        <CheckCircle2 size={12} /> Active
                      </button>
                      <button type="button" className={`status-bar-btn ${!active ? 'active-off' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActiveStatus(entityType, refId, false)}>
                        <XCircle size={12} /> Off
                      </button>
                    </div>
                  </td>
                  <td className="row">
                    <button className="btn btn-sm" onClick={() => onEdit(item)}><Edit3 size={13} /></button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteRecord(entityType, refId)}><Trash2 size={13} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderStudentTable = () => {
    const filtered = db.students
      .filter((s) =>
        `${s.rollNumber || ''} ${s.idNumber || s.usn} ${s.memberCode || ''} ${s.name} ${s.email} ${s.dept} ${s.semester} ${s.admissionYearSelection || ''} ${s.penNumber || ''} ${s.aadharNo || ''}`
          .toLowerCase()
          .includes(q)
      )
      .sort((a, b) => (a.rollNumber || 'ZZZ').localeCompare(b.rollNumber || 'ZZZ') || (a.name || '').localeCompare(b.name || ''));

    if (filtered.length === 0) {
      return <EmptyState title="No Students Admitted Yet" message="Use the Student Information & Admission form above to admit a student." />;
    }
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Roll No &amp; {terms.idLabel}</th>
              <th>Personal Details</th>
              <th>Basic Course / Year / Std / Sem</th>
              <th>Fees Details</th>
              <th>Official Email &amp; Password</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => {
              const active = s.isActive !== false;
              const docs = s.admissionDocs || s.documents || [];
              const bal = Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0));
              return (
                <tr key={s.usn}>
                  <td>
                    {s.rollNumber ? (
                      <div style={{ marginBottom: 4 }}><span className="badge badge-success">Roll: {s.rollNumber}</span></div>
                    ) : (
                      <div style={{ marginBottom: 4 }}><span className="badge badge-warning">Roll Pending</span></div>
                    )}
                    <code>{s.idNumber || s.usn}</code>
                    {s.memberCode && <div className="card-sub" style={{ marginTop: 2 }}>Code: <code>{s.memberCode}</code></div>}
                  </td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                      {s.photoDataUrl && <img src={s.photoDataUrl} alt={s.name} className="stu-avatar-sm" />}
                      <div>
                        <strong>{s.title ? `${s.title} ` : ''}{s.name}</strong>
                        <div className="card-sub">{s.phone} {s.bloodGroup ? `• ${s.bloodGroup}` : ''} {s.gender ? `• ${s.gender}` : ''}</div>
                        {(s.penNumber || s.aadharNo) && (
                          <div className="card-sub">PEN: {s.penNumber || '—'} • Aadhaar: {s.aadharNo || '—'}</div>
                        )}
                        {docs.length > 0 && (
                          <div className="row" style={{ marginTop: 4 }}>
                            {docs.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={(d.docType || d.name).slice(0, 12)} />)}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>{s.dept} &middot; {s.semester}</strong>
                    {s.admissionYearSelection && <div className="card-sub">Year: <strong>{s.admissionYearSelection}</strong></div>}
                    <div className="card-sub">{s.admissionQuota || '—'} • {s.admissionType || 'Regular'}</div>
                    <div className="card-sub">
                      <span className={`badge ${s.eligibilityStatus === 'Year Back' ? 'badge-danger' : 'badge-success'}`}>{s.eligibilityStatus}</span>
                      {s.isScholar === 'Yes' && <span className="badge badge-info" style={{ marginLeft: 4 }}>Scholar</span>}
                    </div>
                  </td>
                  <td>
                    <div>Paid: <strong>₹{(Number(s.feePaid) || 0).toLocaleString()}</strong> / ₹{(Number(s.feeTotal) || 0).toLocaleString()}</div>
                    <div className="card-sub">Balance: <span className={`badge ${bal <= 0 ? 'badge-success' : 'badge-warning'}`}>₹{bal.toLocaleString()}</span></div>
                  </td>
                  <td>
                    <div>{s.email}</div>
                    <div className="card-sub">Pass: <code>{s.password}</code></div>
                  </td>
                  <td>
                    <div className="status-bar" style={{ minWidth: 140 }}>
                      <button type="button" className={`status-bar-btn ${active ? 'active-on' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActiveStatus('student', s.usn, true)}>
                        <CheckCircle2 size={12} /> Active
                      </button>
                      <button type="button" className={`status-bar-btn ${!active ? 'active-off' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActiveStatus('student', s.usn, false)}>
                        <XCircle size={12} /> Off
                      </button>
                    </div>
                  </td>
                  <td className="row">
                    <button className="btn btn-sm" onClick={() => setEditingStudent(s)}><Edit3 size={13} /></button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteRecord('student', s.usn)}><Trash2 size={13} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="stack">
      <PageHeader
        title="Students Admission &amp; Employee Directory"
        subtitle="Dedicated Student Admission (Basic Course, Year / Standard / Sem, Year Selection, Alphabetical Roll Numbers on Admission Close) + 4-Section Employee Details with Teacher Title."
        actions={
          <div className="row">
            <Search size={15} color="var(--text-muted)" />
            <input className="input" style={{ width: 220 }} placeholder={`Search name, Roll No, ${terms.idLabel}, code...`} value={search} onChange={(e) => setSearch(e.target.value)} />
            <button className="btn btn-sm" onClick={exportDirectory}><Download size={14} /> Export CSV</button>
          </div>
        }
      />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'students' ? 'active' : ''}`} onClick={() => setSubTab('students')}>Students Admission ({db.students.length})</button>
        <button className={`tab-btn ${subTab === 'teachers' ? 'active' : ''}`} onClick={() => setSubTab('teachers')}>Teachers &amp; HOD ({db.teachers.length})</button>
        <button className={`tab-btn ${subTab === 'workers' ? 'active' : ''}`} onClick={() => setSubTab('workers')}>Office Workers ({db.officeWorkers.length})</button>
      </div>

      {subTab === 'students' && (
        <div className="stack">
          <StudentAdmissionForm editingRecord={editingStudent} onSaved={handleSaveStudent} onCancelEdit={() => setEditingStudent(null)} />

          {/* ADMISSION CLOSE & ALPHABETICAL ROLL NUMBER ALLOTMENT */}
          <div className="roll-banner stack">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <ListOrdered size={18} color="var(--accent)" />
                <div>
                  <div className="card-title">Admission Closure &amp; Alphabetical Roll Number Allotment (A &rarr; Z)</div>
                  <div className="card-sub">After adding all students for a Basic Course / Year / Standard / Sem, close admissions here to automatically assign alphabetical Roll Numbers.</div>
                </div>
              </div>
              <span className={`badge ${currentCohortCycle?.isClosed ? 'badge-danger' : 'badge-success'}`}>
                {currentCohortCycle?.isClosed ? `Admission CLOSED (${currentCohortCycle.closedAt})` : `Admission OPEN (${matchingCohortStudents.length} students)`}
              </span>
            </div>

            <div className="grid-3">
              <MasterSelect optionKey="departments" label="Basic Course" value={rollCfg.dept} onChange={(val) => setRollCfg({ ...rollCfg, dept: val })} emptyLabel="All Basic Courses" />
              <MasterSelect optionKey="semesters" label="Year / Standard / Sem" value={rollCfg.semester} onChange={(val) => setRollCfg({ ...rollCfg, semester: val })} emptyLabel="All Terms" />
              <MasterSelect optionKey="admissionYears" label="Year Selection" value={rollCfg.yearSelection} onChange={(val) => setRollCfg({ ...rollCfg, yearSelection: val })} emptyLabel="All Years" />
              <div className="field"><label>Roll Number Prefix (Optional, e.g. 26CSE- or blank)</label><input className="input" placeholder="e.g. 26CS or leave blank for 001, 002..." value={rollCfg.prefix} onChange={(e) => setRollCfg({ ...rollCfg, prefix: e.target.value })} /></div>
              <div className="field"><label>Number of Digits (Padding)</label><input type="number" min="1" max="6" className="input" value={rollCfg.padDigits} onChange={(e) => setRollCfg({ ...rollCfg, padDigits: e.target.value })} /></div>
              <div className="field"><label>Start Sequence From</label><input type="number" min="1" className="input" value={rollCfg.startFrom} onChange={(e) => setRollCfg({ ...rollCfg, startFrom: e.target.value })} /></div>
            </div>

            <div className="row">
              <button type="button" className="btn btn-sm" onClick={() => setShowRollPreview((p) => !p)}>
                <Eye size={14} /> {showRollPreview ? 'Hide' : 'Preview'} Alphabetical Order ({matchingCohortStudents.length})
              </button>
              <button type="button" className="btn btn-primary" onClick={closeAdmissionAndAssignRolls}>
                <Lock size={14} /> Close Admission &amp; Assign Alphabetical Roll Numbers
              </button>
              {currentCohortCycle?.isClosed && (
                <button type="button" className="btn btn-warning" onClick={() => reopenAdmissionCycle(currentCohortCycle.id)}>
                  <Unlock size={14} /> Reopen Admission
                </button>
              )}
            </div>

            {showRollPreview && (
              matchingCohortStudents.length === 0 ? (
                <div className="empty-box">No students match the selected Basic Course / Year / Standard / Sem / Year Selection.</div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>#</th><th>Assigned Roll No (A → Z)</th><th>Student Name</th><th>Basic Course / Term / Year</th><th>Current Roll</th></tr></thead>
                    <tbody>
                      {matchingCohortStudents.map((s, idx) => (
                        <tr key={s.usn}>
                          <td>{idx + 1}</td>
                          <td><span className="badge badge-info">{buildRollNo(idx)}</span></td>
                          <td><strong>{s.name}</strong> ({s.usn})</td>
                          <td>{s.dept} • {s.semester} • {s.admissionYearSelection || '—'}</td>
                          <td>{s.rollNumber || 'Not Assigned'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {admissionCycles.length > 0 && (
              <div className="stack" style={{ gap: 6, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                <strong style={{ fontSize: 12.5 }}>Tracked Admission Cycles ({admissionCycles.length})</strong>
                <div className="row" style={{ gap: 8 }}>
                  {admissionCycles.map((c) => (
                    <div key={c.id} className="row" style={{ padding: '6px 10px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface-elevated)' }}>
                      <span style={{ fontSize: 12 }}>
                        <strong>{c.dept || 'All Courses'}</strong> • {c.semester || 'All Terms'} • {c.yearSelection || 'All Years'} ({c.assignedCount} rolled)
                      </span>
                      <span className={`badge ${c.isClosed ? 'badge-danger' : 'badge-success'}`}>{c.isClosed ? 'Closed' : 'Open'}</span>
                      {c.isClosed && (
                        <button type="button" className="btn btn-xs" onClick={() => reopenAdmissionCycle(c.id)}><Unlock size={11} /> Reopen</button>
                      )}
                      <button type="button" className="btn btn-xs btn-danger" onClick={() => removeAdmissionCycle(c.id)} title="Remove Cycle"><Trash2 size={11} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card">{renderStudentTable()}</div>
        </div>
      )}

      {subTab === 'teachers' && (
        <div className="stack">
          <EmployeeDetailsForm entityType="teacher" editingRecord={editingTeacher} onSaved={handleSaveTeacher} onCancelEdit={() => setEditingTeacher(null)} />
          <div className="card">{renderEmployeeTable('teacher', db.teachers, setEditingTeacher)}</div>
        </div>
      )}

      {subTab === 'workers' && (
        <div className="stack">
          <EmployeeDetailsForm entityType="office" editingRecord={editingWorker} onSaved={handleSaveWorker} onCancelEdit={() => setEditingWorker(null)} />
          <div className="card">{renderEmployeeTable('office', db.officeWorkers, setEditingWorker)}</div>
        </div>
      )}
    </div>
  );
}
