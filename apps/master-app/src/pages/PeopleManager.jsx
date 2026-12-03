import React, { useState } from 'react';
import { Edit3, Trash2, Search, Download, CheckCircle2, XCircle } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  semesterToYearLevel,
  PageHeader,
  EmptyState,
  EmployeeDetailsForm,
  DownloadFileButton,
  exportToCSV,
} from '@campus/shared-core';

export default function PeopleManager() {
  const { db, updateDb } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('teachers');
  const [search, setSearch] = useState('');
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editingWorker, setEditingWorker] = useState(null);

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
      name: record.name,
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
    }), editingTeacher ? `Updated Teacher ${record.name}!` : `Added Teacher ${record.name} (${record.memberCode})!`);
    setEditingTeacher(null);
  };

  const handleSaveStudent = (payload) => {
    const usn = editingStudent ? editingStudent.usn : payload.idNumber;
    const record = {
      ...payload,
      usn,
      idNumber: payload.idNumber || usn,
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
      subRole: record.userType || 'Student',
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
    }), editingStudent ? `Updated Student ${record.name}!` : `Added Student ${record.name} (${record.memberCode})!`);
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
      name: record.name,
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
    }), editingWorker ? `Updated Office Worker ${record.name}!` : `Added Office Worker ${record.name} (${record.memberCode})!`);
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
    const list = subTab === 'teachers' ? db.teachers : subTab === 'students' ? db.students : db.officeWorkers;
    if (!list.length) return;
    exportToCSV(`${subTab}-employee-directory.csv`, list.map((x) => ({
      ID_Number: x.idNumber || x.usn || x.id,
      Code: x.memberCode || '',
      First_Name: x.firstName || '',
      Middle_Name: x.middleName || '',
      Last_Name: x.lastName || '',
      Full_Name: x.name,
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

  const renderDirectoryTable = (entityType, list, onEdit) => {
    const filtered = list.filter((x) =>
      `${x.idNumber || x.usn || x.id} ${x.memberCode || ''} ${x.name} ${x.email} ${x.dept} ${x.designation || ''} ${x.rfidBiometricNo || ''} ${x.aadharNo || ''}`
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
              const refId = entityType === 'student' ? item.usn : item.id;
              const active = item.isActive !== false;
              const docs = entityType === 'student' ? (item.admissionDocs || item.documents || []) : (item.documents || []);
              return (
                <tr key={refId}>
                  <td>
                    <code>{item.idNumber || refId}</code>
                    {item.memberCode && <div className="card-sub" style={{ marginTop: 2 }}>Code: <code>{item.memberCode}</code></div>}
                  </td>
                  <td>
                    <strong>{item.name}</strong>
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
                    <div className="card-sub">{item.dept} {entityType === 'student' ? `• ${item.semester}` : ''}</div>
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

  return (
    <div className="stack">
      <PageHeader
        title="Employee &amp; Student 4-Section Directory"
        subtitle="Unified Personal, Service (customizable), Bank, and Pay Scale details with auto-issued College Email, Default Password, ID Number &amp; Code."
        actions={
          <div className="row">
            <Search size={15} color="var(--text-muted)" />
            <input className="input" style={{ width: 220 }} placeholder={`Search name, ${terms.idLabel}, code, RFID...`} value={search} onChange={(e) => setSearch(e.target.value)} />
            <button className="btn btn-sm" onClick={exportDirectory}><Download size={14} /> Export CSV</button>
          </div>
        }
      />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'teachers' ? 'active' : ''}`} onClick={() => setSubTab('teachers')}>Teachers &amp; HOD ({db.teachers.length})</button>
        <button className={`tab-btn ${subTab === 'workers' ? 'active' : ''}`} onClick={() => setSubTab('workers')}>Office Workers ({db.officeWorkers.length})</button>
        <button className={`tab-btn ${subTab === 'students' ? 'active' : ''}`} onClick={() => setSubTab('students')}>Students ({db.students.length})</button>
      </div>

      {subTab === 'teachers' && (
        <div className="stack">
          <EmployeeDetailsForm entityType="teacher" editingRecord={editingTeacher} onSaved={handleSaveTeacher} onCancelEdit={() => setEditingTeacher(null)} />
          <div className="card">{renderDirectoryTable('teacher', db.teachers, setEditingTeacher)}</div>
        </div>
      )}

      {subTab === 'workers' && (
        <div className="stack">
          <EmployeeDetailsForm entityType="office" editingRecord={editingWorker} onSaved={handleSaveWorker} onCancelEdit={() => setEditingWorker(null)} />
          <div className="card">{renderDirectoryTable('office', db.officeWorkers, setEditingWorker)}</div>
        </div>
      )}

      {subTab === 'students' && (
        <div className="stack">
          <EmployeeDetailsForm entityType="student" editingRecord={editingStudent} onSaved={handleSaveStudent} onCancelEdit={() => setEditingStudent(null)} />
          <div className="card">{renderDirectoryTable('student', db.students, setEditingStudent)}</div>
        </div>
      )}
    </div>
  );
}
