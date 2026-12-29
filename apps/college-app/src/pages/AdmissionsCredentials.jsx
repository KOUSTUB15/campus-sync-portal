import React, { useState } from 'react';
import { Edit3, Trash2, CheckCircle2, XCircle, Search, FileSpreadsheet } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  semesterToYearLevel,
  PageHeader,
  EmptyState,
  EmployeeDetailsForm,
  StudentAdmissionForm,
  DownloadFileButton,
  ExcelImportModal,
  ExcelActionStrip,
} from '@campus/shared-core';

export default function AdmissionsCredentials() {
  const { db, updateDb } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('students');
  const [search, setSearch] = useState('');
  const [editingStudent, setEditingStudent] = useState(null);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editingWorker, setEditingWorker] = useState(null);
  const [editingCollegeWorker, setEditingCollegeWorker] = useState(null);
  const [excelModal, setExcelModal] = useState({ open: false, mode: 'all' });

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
      requiresHostel: Boolean(payload.requiresHostel),
      requiresMess: Boolean(payload.requiresMess),
      requiresBus: Boolean(payload.requiresBus),
    };
    const userObj = {
      id: `USR-${usn}`,
      refId: usn,
      portal: 'student',
      subRole: 'Student',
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
      users: [...prev.users.filter((u) => !(u.refId === usn && u.portal === 'student')), userObj],
    }), editingStudent ? 'Student admission record updated!' : `Student ${record.name} admitted & credentials issued!`);
    setEditingStudent(null);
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
    const userObj = {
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
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'teacher')), userObj],
    }), editingTeacher ? 'Teacher updated!' : `Teacher ${record.name} registered & credentials issued!`);
    setEditingTeacher(null);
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
    const userObj = {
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
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'college')), userObj],
    }), editingWorker ? 'Office worker updated!' : `Office Worker ${record.name} registered & credentials issued!`);
    setEditingWorker(null);
  };
  const handleSaveCollegeWorker = (payload) => {
    const id = editingCollegeWorker ? editingCollegeWorker.id : payload.idNumber;
    const subRoleLabel = (payload.roles && payload.roles.length ? payload.roles : [payload.designation || 'College Worker']).join(' + ');
    const record = {
      ...payload,
      id,
      idNumber: payload.idNumber || id,
      role: payload.roles?.[0] || payload.designation || 'College Worker',
      joinedDate: editingCollegeWorker?.joinedDate || new Date().toISOString().slice(0, 10),
    };
    const userObj = {
      id: `USR-${id}`,
      refId: id,
      portal: 'worker',
      subRole: subRoleLabel,
      name: record.name,
      email: record.email,
      password: record.password,
      phone: record.phone,
      dept: record.assignedHostelBlock || record.assignedMessUnit || record.assignedBusRoute || 'Campus Ops',
      isActive: record.isActive !== false,
    };
    updateDb((prev) => ({
      ...prev,
      collegeWorkers: editingCollegeWorker
        ? (prev.collegeWorkers || []).map((w) => (w.id === id ? record : w))
        : [record, ...(prev.collegeWorkers || [])],
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'worker')), userObj],
    }), editingCollegeWorker ? 'College Worker updated!' : `College Worker ${record.name} registered & credentials issued!`);
    setEditingCollegeWorker(null);
  };


  const toggleActive = (entityType, refId, nextActive) => {
    const portalKey = entityType === 'office' ? 'college' : entityType;
    updateDb((prev) => ({
      ...prev,
      teachers: entityType === 'teacher' ? prev.teachers.map((t) => (t.id === refId ? { ...t, isActive: nextActive } : t)) : prev.teachers,
      students: entityType === 'student' ? prev.students.map((s) => (s.usn === refId ? { ...s, isActive: nextActive } : s)) : prev.students,
      officeWorkers: entityType === 'office' ? prev.officeWorkers.map((w) => (w.id === refId ? { ...w, isActive: nextActive } : w)) : prev.officeWorkers,
      collegeWorkers: entityType === 'worker' ? (prev.collegeWorkers || []).map((w) => (w.id === refId ? { ...w, isActive: nextActive } : w)) : (prev.collegeWorkers || []),
      users: prev.users.map((u) => (u.refId === refId && u.portal === portalKey ? { ...u, isActive: nextActive } : u)),
    }), nextActive ? 'Account Activated!' : 'Account Deactivated!');
  };

  const deleteRec = (entityType, refId) => {
    const portalKey = entityType === 'office' ? 'college' : entityType;
    updateDb((prev) => ({
      ...prev,
      teachers: entityType === 'teacher' ? prev.teachers.filter((t) => t.id !== refId) : prev.teachers,
      students: entityType === 'student' ? prev.students.filter((s) => s.usn !== refId) : prev.students,
      officeWorkers: entityType === 'office' ? prev.officeWorkers.filter((w) => w.id !== refId) : prev.officeWorkers,
      collegeWorkers: entityType === 'worker' ? (prev.collegeWorkers || []).filter((w) => w.id !== refId) : (prev.collegeWorkers || []),
      users: prev.users.filter((u) => !(u.refId === refId && u.portal === portalKey)),
    }), 'Record deleted.');
  };

  const q = search.trim().toLowerCase();

  const renderStudentTable = () => {
    const filtered = db.students.filter((s) =>
      `${s.idNumber || s.usn} ${s.memberCode || ''} ${s.name} ${s.email} ${s.dept} ${s.penNumber || ''}`.toLowerCase().includes(q)
    );
    if (!filtered.length) return <EmptyState title="No Students Admitted Yet" message="Complete the Student Admission form above to admit students." />;
    return (
      <div className="table-wrap">
        <table>
          <thead><tr><th>{terms.idLabel} &amp; Code</th><th>Personal Details</th><th>Admission Details</th><th>Fees</th><th>Official Login</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {filtered.map((s) => {
              const active = s.isActive !== false;
              const docs = s.admissionDocs || s.documents || [];
              return (
                <tr key={s.usn}>
                  <td><code>{s.idNumber || s.usn}</code>{s.memberCode && <div className="card-sub">Code: <code>{s.memberCode}</code></div>}</td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                      {s.photoDataUrl && <img src={s.photoDataUrl} alt={s.name} className="stu-avatar-sm" />}
                      <div>
                        <strong>{s.title ? `${s.title} ` : ''}{s.name}</strong>
                        <div className="card-sub">{s.phone} • PEN: {s.penNumber || '—'}</div>
                        {docs.length > 0 && <div className="row" style={{ marginTop: 4 }}>{docs.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={(d.docType || d.name).slice(0, 10)} />)}</div>}
                      </div>
                    </div>
                  </td>
                  <td><strong>{s.dept} &middot; {s.semester}</strong><div className="card-sub">{s.admissionQuota || '—'} • {s.admissionType || 'Regular'}</div></td>
                  <td>Paid ₹{(Number(s.feePaid) || 0).toLocaleString()} / ₹{(Number(s.feeTotal) || 0).toLocaleString()}</td>
                  <td><div>{s.email}</div><div className="card-sub">Pass: <code>{s.password}</code></div></td>
                  <td>
                    <div className="status-bar" style={{ minWidth: 130 }}>
                      <button type="button" className={`status-bar-btn ${active ? 'active-on' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActive('student', s.usn, true)}><CheckCircle2 size={12} /> On</button>
                      <button type="button" className={`status-bar-btn ${!active ? 'active-off' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActive('student', s.usn, false)}><XCircle size={12} /> Off</button>
                    </div>
                  </td>
                  <td className="row">
                    <button className="btn btn-sm" onClick={() => setEditingStudent(s)}><Edit3 size={13} /></button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteRec('student', s.usn)}><Trash2 size={13} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderEmployeeTable = (entityType, list, onEdit) => {
    const filtered = list.filter((x) =>
      `${x.idNumber || x.id} ${x.memberCode || ''} ${x.name} ${x.email} ${x.dept} ${x.designation || ''}`.toLowerCase().includes(q)
    );
    if (!filtered.length) return <EmptyState title="No Records Yet" message="Complete the 4-section Employee Details form above." />;
    return (
      <div className="table-wrap">
        <table>
          <thead><tr><th>ID &amp; Code</th><th>Personal</th><th>Service</th><th>Bank &amp; Pay</th><th>College Login</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {filtered.map((item) => {
              const refId = item.id;
              const active = item.isActive !== false;
              const docs = item.documents || [];
              return (
                <tr key={refId}>
                  <td><code>{item.idNumber || refId}</code>{item.memberCode && <div className="card-sub">Code: <code>{item.memberCode}</code></div>}</td>
                  <td>
                    <strong>{item.name}</strong>
                    <div className="card-sub">{item.phone} • RFID: {item.rfidBiometricNo || '—'}</div>
                    {docs.length > 0 && <div className="row" style={{ marginTop: 4 }}>{docs.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={d.name.slice(0, 10)} />)}</div>}
                  </td>
                  <td><strong>{item.designation || item.role || '—'}</strong><div className="card-sub">{item.staffCategory || '—'} • {item.dept}</div></td>
                  <td><div>{item.bankName || '—'}</div><div className="card-sub">Basic: {item.basicPay !== '' && item.basicPay !== undefined ? `₹${Number(item.basicPay).toLocaleString()}` : '—'} • Actual: {item.actualPay !== '' && item.actualPay !== undefined ? `₹${Number(item.actualPay).toLocaleString()}` : '—'}</div></td>
                  <td><div>{item.email}</div><div className="card-sub">Pass: <code>{item.password}</code></div></td>
                  <td>
                    <div className="status-bar" style={{ minWidth: 130 }}>
                      <button type="button" className={`status-bar-btn ${active ? 'active-on' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActive(entityType, refId, true)}><CheckCircle2 size={12} /> On</button>
                      <button type="button" className={`status-bar-btn ${!active ? 'active-off' : ''}`} style={{ padding: '4px 6px', fontSize: 11 }} onClick={() => toggleActive(entityType, refId, false)}><XCircle size={12} /> Off</button>
                    </div>
                  </td>
                  <td className="row">
                    <button className="btn btn-sm" onClick={() => onEdit(item)}><Edit3 size={13} /></button>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteRec(entityType, refId)}><Trash2 size={13} /></button>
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
        title="Student Admissions &amp; Employee Records"
        subtitle="100% Student-based Admission form for Students; 4-section Employee Details (Personal, Service, Bank, Pay Scale) for Teachers &amp; Office Workers."
        actions={
          <div className="row">
            <Search size={15} color="var(--text-muted)" />
            <input className="input" style={{ width: 210 }} placeholder={`Search name, ${terms.idLabel}, PEN, code...`} value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setExcelModal({ open: true, mode: 'all' })}><FileSpreadsheet size={14} /> All-in-One Excel Import</button>
          </div>
        }
      />

      <ExcelActionStrip mode="all" onOpenImport={(m) => setExcelModal({ open: true, mode: m })} />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'students' ? 'active' : ''}`} onClick={() => setSubTab('students')}>Students Admission ({db.students.length})</button>
        <button className={`tab-btn ${subTab === 'teachers' ? 'active' : ''}`} onClick={() => setSubTab('teachers')}>Teachers &amp; HOD ({db.teachers.length})</button>
        <button className={`tab-btn ${subTab === 'workers' ? 'active' : ''}`} onClick={() => setSubTab('workers')}>Office Workers ({db.officeWorkers.length})</button>
        <button className={`tab-btn ${subTab === 'collegeWorkers' ? 'active' : ''}`} onClick={() => setSubTab('collegeWorkers')}>College Workers ({(db.collegeWorkers || []).length})</button>
      </div>

      {subTab === 'students' && (
        <div className="stack">
          <ExcelActionStrip mode="student" onOpenImport={(m) => setExcelModal({ open: true, mode: m })} />
          <StudentAdmissionForm editingRecord={editingStudent} onSaved={handleSaveStudent} onCancelEdit={() => setEditingStudent(null)} />
          <div className="card">{renderStudentTable()}</div>
        </div>
      )}
      {subTab === 'teachers' && (
        <div className="stack">
          <ExcelActionStrip mode="teacher" onOpenImport={(m) => setExcelModal({ open: true, mode: m })} />
          <EmployeeDetailsForm entityType="teacher" editingRecord={editingTeacher} onSaved={handleSaveTeacher} onCancelEdit={() => setEditingTeacher(null)} />
          <div className="card">{renderEmployeeTable('teacher', db.teachers, setEditingTeacher)}</div>
        </div>
      )}
      {subTab === 'workers' && (
        <div className="stack">
          <ExcelActionStrip mode="office" onOpenImport={(m) => setExcelModal({ open: true, mode: m })} />
          <EmployeeDetailsForm entityType="office" editingRecord={editingWorker} onSaved={handleSaveWorker} onCancelEdit={() => setEditingWorker(null)} />
          <div className="card">{renderEmployeeTable('office', db.officeWorkers, setEditingWorker)}</div>
        </div>
      )}
      {subTab === 'collegeWorkers' && (
        <div className="stack">
          <ExcelActionStrip mode="worker" onOpenImport={(m) => setExcelModal({ open: true, mode: m })} />
          <EmployeeDetailsForm entityType="worker" editingRecord={editingCollegeWorker} onSaved={handleSaveCollegeWorker} onCancelEdit={() => setEditingCollegeWorker(null)} />
          <div className="card">{renderEmployeeTable('worker', db.collegeWorkers || [], setEditingCollegeWorker)}</div>
        </div>
      )}

      <ExcelImportModal
        open={excelModal.open}
        initialMode={excelModal.mode}
        onClose={() => setExcelModal((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
