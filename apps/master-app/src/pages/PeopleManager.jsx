import React, { useState } from 'react';
import { Edit3, Trash2, Search, Download, CheckCircle2, XCircle, FileSpreadsheet } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  semesterToYearLevel,
  PageHeader,
  EmptyState,
  EmployeeDetailsForm,
  StudentAdmissionForm,
  DownloadFileButton,
  exportToCSV,
  ExcelImportModal,
  ExcelActionStrip,
} from '@campus/shared-core';

export default function PeopleManager() {
  const { db, updateDb } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('students'); // students | teachers | workers | collegeWorkers
  const [search, setSearch] = useState('');
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editingWorker, setEditingWorker] = useState(null);
  const [editingCollegeWorker, setEditingCollegeWorker] = useState(null);
  const [excelModal, setExcelModal] = useState({ open: false, mode: 'all' });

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
      requiresHostel: Boolean(payload.requiresHostel),
      requiresMess: Boolean(payload.requiresMess),
      requiresBus: Boolean(payload.requiresBus),
    };
    const userAccount = {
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
    const userAccount = {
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
      users: [...prev.users.filter((u) => !(u.refId === id && u.portal === 'worker')), userAccount],
    }), editingCollegeWorker ? `Updated College Worker ${record.name}!` : `Added College Worker ${record.name} (${record.memberCode})!`);
    setEditingCollegeWorker(null);
  };

  const toggleActiveStatus = (entityType, refId, nextActive) => {
    const portalKey = entityType === 'office' ? 'college' : entityType;
    updateDb((prev) => ({
      ...prev,
      teachers: entityType === 'teacher' ? prev.teachers.map((t) => (t.id === refId ? { ...t, isActive: nextActive } : t)) : prev.teachers,
      students: entityType === 'student' ? prev.students.map((s) => (s.usn === refId ? { ...s, isActive: nextActive } : s)) : prev.students,
      officeWorkers: entityType === 'office' ? prev.officeWorkers.map((w) => (w.id === refId ? { ...w, isActive: nextActive } : w)) : prev.officeWorkers,
      collegeWorkers: entityType === 'worker' ? (prev.collegeWorkers || []).map((w) => (w.id === refId ? { ...w, isActive: nextActive } : w)) : (prev.collegeWorkers || []),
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
      collegeWorkers: entityType === 'worker' ? (prev.collegeWorkers || []).filter((w) => w.id !== refId) : (prev.collegeWorkers || []),
      users: prev.users.filter((u) => !(u.refId === refId && u.portal === portalKey)),
    }), 'Record deleted.');
  };

  const exportDirectory = () => {
    if (subTab === 'students') {
      if (!db.students.length) return;
      exportToCSV('students-admission-directory.csv', db.students.map((s) => ({
        ID_Number: s.idNumber || s.usn,
        Student_Code: s.memberCode || '',
        Name: `${s.title ? `${s.title} ` : ''}${s.name}`,
        Department: s.dept || '',
        Semester: s.semester || '',
        Phone: s.phone || '',
        Official_Email: s.email || '',
        Hostel_Allotted: s.requiresHostel ? `${s.hostelBlock || 'Yes'} (${s.hostelRoomNo || 'Room TBD'})` : 'No',
        Mess_Allotted: s.requiresMess ? `${s.messUnit || 'Yes'} (${s.mealPreference || ''})` : 'No',
        Bus_Allotted: s.requiresBus ? `${s.busRoute || 'Yes'} / ${s.busVehicle || ''} / ${s.busStop || ''}` : 'No',
        Fee_Total: s.feeTotal ?? 0,
        Fee_Paid: s.feePaid ?? 0,
        Status: s.isActive === false ? 'Deactivated' : 'Active',
      })));
      return;
    }
    const list = subTab === 'teachers'
      ? db.teachers
      : subTab === 'workers'
        ? db.officeWorkers
        : (db.collegeWorkers || []);
    if (!list.length) return;
    exportToCSV(`${subTab}-directory.csv`, list.map((x) => ({
      ID_Number: x.idNumber || x.id,
      Code: x.memberCode || '',
      Full_Name: x.name,
      Roles: (x.roles || [x.role || x.designation]).filter(Boolean).join(' + '),
      Phone: x.phone || '',
      Official_Email: x.email || '',
      Department_Or_Unit: x.dept || x.assignedHostelBlock || x.assignedMessUnit || x.assignedBusRoute || '',
      Assigned_Hostel: x.assignedHostelBlock || '',
      Assigned_Mess: x.assignedMessUnit || '',
      Assigned_Bus: x.assignedBusRoute ? `${x.assignedBusRoute} (${x.assignedVehicleNo || ''})` : '',
      Assigned_Ambulance: x.assignedAmbulanceNo || '',
      Shift: x.workerShift || '',
      License_No: x.drivingLicenseNo || '',
      Actual_Pay: x.actualPay ?? '',
      Status: x.isActive === false ? 'Deactivated' : 'Active',
    })));
  };

  const q = search.trim().toLowerCase();

  const renderEmployeeTable = (entityType, list, onEdit) => {
    const filtered = (list || []).filter((x) =>
      `${x.idNumber || x.id} ${x.memberCode || ''} ${x.name} ${x.email} ${x.dept || ''} ${x.designation || ''} ${(x.roles || []).join(' ')} ${x.assignedHostelBlock || ''} ${x.assignedMessUnit || ''} ${x.assignedBusRoute || ''} ${x.assignedAmbulanceNo || ''}`
        .toLowerCase()
        .includes(q)
    );
    if (filtered.length === 0) {
      return <EmptyState title="No Records Found" message="Use the section-based registration form above to add a record." />;
    }
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID &amp; Code</th>
              <th>Personal Details</th>
              <th>{entityType === 'worker' ? 'Roles, Shift & Assigned Unit' : 'Service Details'}</th>
              <th>Bank &amp; Pay Scale</th>
              <th>Official Email &amp; Password</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const refId = item.id;
              const active = item.isActive !== false;
              const docs = item.documents || [];
              const unitSummary = [
                item.assignedHostelBlock && `Hostel: ${item.assignedHostelBlock}`,
                item.assignedMessUnit && `Mess: ${item.assignedMessUnit}`,
                item.assignedBusRoute && `Bus: ${item.assignedBusRoute} ${item.assignedVehicleNo ? `(${item.assignedVehicleNo})` : ''}`,
                item.assignedAmbulanceNo && `Ambulance: ${item.assignedAmbulanceNo}`,
              ].filter(Boolean).join(' • ');

              return (
                <tr key={refId}>
                  <td>
                    <code>{item.idNumber || refId}</code>
                    {item.memberCode && <div className="card-sub" style={{ marginTop: 2 }}>Code: <code>{item.memberCode}</code></div>}
                  </td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                      {item.photoDataUrl && <img src={item.photoDataUrl} alt={item.name} className="stu-avatar-sm" />}
                      <div>
                        <strong>{item.title ? `${item.title} ` : ''}{item.name}</strong>
                        <div className="card-sub">{item.phone} {item.bloodGroup ? `• ${item.bloodGroup}` : ''}</div>
                        {item.drivingLicenseNo && <div className="card-sub">License: <code>{item.drivingLicenseNo}</code></div>}
                        {docs.length > 0 && (
                          <div className="row" style={{ marginTop: 4 }}>
                            {docs.map((d) => <DownloadFileButton key={d.id} fileName={d.name} dataUrl={d.dataUrl} label={(d.docType || d.name).slice(0, 10)} />)}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>{(item.roles && item.roles.length ? item.roles.join(' + ') : (item.designation || item.role || '—'))}</strong>
                    <div className="card-sub">{item.staffCategory || '—'} • {item.appointmentType || '—'}</div>
                    {entityType === 'worker' ? (
                      <>
                        <div className="card-sub">Shift: {item.workerShift || 'Standard'}</div>
                        {unitSummary && <div className="card-sub">{unitSummary}</div>}
                      </>
                    ) : (
                      <div className="card-sub">{item.dept}</div>
                    )}
                  </td>
                  <td>
                    <div>{item.bankName || '—'} {item.ifscNo ? `(${item.ifscNo})` : ''}</div>
                    <div className="card-sub">Actual: {item.actualPay !== '' && item.actualPay !== undefined ? `₹${Number(item.actualPay).toLocaleString()}` : '—'}</div>
                  </td>
                  <td>
                    <div>{item.email}</div>
                    <div className="card-sub">Pass: <code>{item.password}</code></div>
                  </td>
                  <td>
                    <div className="status-bar" style={{ minWidth: 140 }}>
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
    const filtered = db.students.filter((s) =>
      `${s.idNumber || s.usn} ${s.memberCode || ''} ${s.name} ${s.email} ${s.dept} ${s.semester} ${s.hostelBlock || ''} ${s.messUnit || ''} ${s.busRoute || ''}`
        .toLowerCase()
        .includes(q)
    );
    if (filtered.length === 0) {
      return <EmptyState title="No Students Admitted Yet" message="Use the Student Information & Admission form above to admit a student." />;
    }
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{terms.idLabel} &amp; Code</th>
              <th>Personal Details</th>
              <th>Admission &amp; Campus Facilities</th>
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
                    <code>{s.idNumber || s.usn}</code>
                    {s.memberCode && <div className="card-sub" style={{ marginTop: 2 }}>Code: <code>{s.memberCode}</code></div>}
                  </td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                      {s.photoDataUrl && <img src={s.photoDataUrl} alt={s.name} className="stu-avatar-sm" />}
                      <div>
                        <strong>{s.title ? `${s.title} ` : ''}{s.name}</strong>
                        <div className="card-sub">{s.phone} {s.bloodGroup ? `• ${s.bloodGroup}` : ''}</div>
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
                    <div className="card-sub">{s.admissionQuota || '—'} • {s.admissionType || 'Regular'}</div>
                    <div className="row" style={{ marginTop: 4, gap: 4 }}>
                      {s.requiresHostel && <span className="badge badge-success">Hostel: {s.hostelBlock || 'Yes'}</span>}
                      {s.requiresMess && <span className="badge badge-info">Mess: {s.messUnit || 'Yes'}</span>}
                      {s.requiresBus && <span className="badge badge-warning">Bus: {s.busRoute || 'Yes'}</span>}
                      {!s.requiresHostel && !s.requiresMess && !s.requiresBus && <span className="card-sub">Day Scholar (No Hostel/Mess/Bus)</span>}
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
        title="Students Admission, Teachers, Office &amp; College Workers"
        subtitle="Unified section-based ERP registration for Students (with Hostel/Mess/Bus allotment), Teachers, Office Workers, and College Workers (Hostel Wardens/Head/Manager, Mess, Bus & Ambulance Drivers)."
        actions={
          <div className="row">
            <Search size={15} color="var(--text-muted)" />
            <input className="input" style={{ width: 220 }} placeholder={`Search name, ${terms.idLabel}, route, block...`} value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setExcelModal({ open: true, mode: 'all' })}><FileSpreadsheet size={14} /> All-in-One Excel Import</button>
            <button className="btn btn-sm" onClick={exportDirectory}><Download size={14} /> Export CSV</button>
          </div>
        }
      />

      <ExcelActionStrip mode="all" onOpenImport={(m) => setExcelModal({ open: true, mode: m })} />

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'students' ? 'active' : ''}`} onClick={() => setSubTab('students')}>
          Students Admission ({db.students.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'teachers' ? 'active' : ''}`} onClick={() => setSubTab('teachers')}>
          Teachers &amp; HOD ({db.teachers.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'workers' ? 'active' : ''}`} onClick={() => setSubTab('workers')}>
          Office Workers ({db.officeWorkers.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'collegeWorkers' ? 'active' : ''}`} onClick={() => setSubTab('collegeWorkers')}>
          College Workers ({(db.collegeWorkers || []).length})
        </button>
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
