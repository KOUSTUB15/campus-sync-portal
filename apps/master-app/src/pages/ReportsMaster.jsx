import React, { useState, useMemo } from 'react';
import {
  FileBarChart2,
  Filter,
  Download,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  Users,
  GraduationCap,
  Briefcase,
  Wallet,
  ListOrdered,
} from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  buildTitledName,
  StatCard,
  PageHeader,
  EmptyState,
  BarChart,
  MasterSelect,
  exportToCSV,
  escapeHtml,
  printDocumentHtml,
} from '@campus/shared-core';

const DEFAULT_STU_FILTERS = {
  search: '',
  title: '',
  gender: '',
  maritalStatus: '',
  motherTongue: '',
  bloodGroup: '',
  occupation: '',
  nationality: '',
  careerGoal: '',
  isScholar: '',
  stateOfDomicile: '',
  city: '',
  dept: '',
  semester: '',
  yearSelection: '',
  academicYear: '',
  admissionQuota: '',
  admissionType: '',
  eligibilityStatus: '',
  rollStatus: 'All',
  accountStatus: 'All',
  feeStatus: 'All',
  scholarshipStatus: 'All',
  insuranceStatus: 'All',
  docsStatus: 'All',
  photoStatus: 'All',
  admissionFrom: '',
  admissionTo: '',
  sortBy: 'rollAsc',
};

const DEFAULT_EMP_FILTERS = {
  search: '',
  empType: 'All',
  title: '',
  gender: '',
  bloodGroup: '',
  qualification: '',
  experience: '',
  specification: '',
  staffCategory: '',
  appointmentType: '',
  dept: '',
  designation: '',
  userType: '',
  portalRole: '',
  bankName: '',
  bankComplete: 'All',
  docsStatus: 'All',
  accountStatus: 'All',
  minBasicPay: '',
  maxBasicPay: '',
  minActualPay: '',
  maxActualPay: '',
  joinedFrom: '',
  joinedTo: '',
  sortBy: 'nameAsc',
};

export default function ReportsMaster() {
  const { db, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);

  const [scope, setScope] = useState('students'); // students | teachers | office | employees | rollnumbers | finance
  const [filterOpen, setFilterOpen] = useState(true);
  const [stuF, setStuF] = useState(DEFAULT_STU_FILTERS);
  const [empF, setEmpF] = useState(DEFAULT_EMP_FILTERS);
  const [presetName, setPresetName] = useState('');

  // Customizable report column sections
  const [colGroups, setColGroups] = useState({
    identity: true,
    personal: true,
    admissionOrService: true,
    contactAddress: false,
    financeOrPay: true,
    bankOrInsurance: false,
    credentials: false,
  });

  const isStudentScope = scope === 'students' || scope === 'rollnumbers';
  const isEmployeeScope = scope === 'teachers' || scope === 'office' || scope === 'employees';

  // Active Filter Count Badge
  const activeFilterCount = useMemo(() => {
    const obj = isStudentScope ? stuF : empF;
    const def = isStudentScope ? DEFAULT_STU_FILTERS : DEFAULT_EMP_FILTERS;
    return Object.keys(def).filter((k) => k !== 'sortBy' && obj[k] !== def[k]).length;
  }, [isStudentScope, stuF, empF]);

  const resetFilters = () => {
    if (isStudentScope) setStuF(DEFAULT_STU_FILTERS);
    else setEmpF(DEFAULT_EMP_FILTERS);
    showToast('All report filters cleared.');
  };

  const saveFilterPreset = () => {
    const clean = presetName.trim();
    if (!clean) {
      showToast('Enter a name for this saved report filter.', 'error');
      return;
    }
    const preset = {
      id: `RFP-${Date.now().toString().slice(-4)}`,
      name: clean,
      scope,
      filters: isStudentScope ? { ...stuF } : { ...empF },
    };
    updateDb((prev) => ({
      ...prev,
      savedReportFilters: [preset, ...(prev.savedReportFilters || [])],
    }), `Saved filter preset "${clean}"`);
    setPresetName('');
  };

  const applyFilterPreset = (preset) => {
    setScope(preset.scope);
    if (preset.scope === 'students' || preset.scope === 'rollnumbers') {
      setStuF({ ...DEFAULT_STU_FILTERS, ...preset.filters });
    } else {
      setEmpF({ ...DEFAULT_EMP_FILTERS, ...preset.filters });
    }
    showToast(`Applied preset "${preset.name}"`);
  };

  // Filtered Students
  const filteredStudents = useMemo(() => {
    const q = stuF.search.trim().toLowerCase();
    let list = (db.students || []).filter((s) => {
      if (q) {
        const hay = `${s.rollNumber || ''} ${s.idNumber || s.usn} ${s.memberCode || ''} ${s.title || ''} ${s.name} ${s.localName || ''} ${s.aadharName || ''} ${s.phone || ''} ${s.altPhone || ''} ${s.email || ''} ${s.personalEmail || ''} ${s.parentName || ''} ${s.parentPhone || ''} ${s.aadharNo || ''} ${s.panNo || ''} ${s.penNumber || ''} ${s.rfidBiometricNo || ''} ${s.skills || ''} ${s.city || ''} ${s.stateOfDomicile || ''} ${s.dept || ''} ${s.semester || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (stuF.title && (s.title || '') !== stuF.title) return false;
      if (stuF.gender && (s.gender || '').toUpperCase() !== stuF.gender.toUpperCase()) return false;
      if (stuF.maritalStatus && (s.maritalStatus || '') !== stuF.maritalStatus) return false;
      if (stuF.motherTongue && (s.motherTongue || '') !== stuF.motherTongue) return false;
      if (stuF.bloodGroup && (s.bloodGroup || '') !== stuF.bloodGroup) return false;
      if (stuF.occupation && (s.occupation || '') !== stuF.occupation) return false;
      if (stuF.nationality && (s.nationality || '') !== stuF.nationality) return false;
      if (stuF.careerGoal && (s.careerGoal || '') !== stuF.careerGoal) return false;
      if (stuF.isScholar && (s.isScholar || 'No') !== stuF.isScholar) return false;
      if (stuF.stateOfDomicile && !(s.stateOfDomicile || '').toLowerCase().includes(stuF.stateOfDomicile.toLowerCase())) return false;
      if (stuF.city && !(s.city || '').toLowerCase().includes(stuF.city.toLowerCase())) return false;
      if (stuF.dept && (s.dept || '') !== stuF.dept) return false;
      if (stuF.semester && (s.semester || '') !== stuF.semester) return false;
      if (stuF.yearSelection && (s.admissionYearSelection || '') !== stuF.yearSelection) return false;
      if (stuF.academicYear && (s.academicYear || '') !== stuF.academicYear) return false;
      if (stuF.admissionQuota && (s.admissionQuota || '') !== stuF.admissionQuota) return false;
      if (stuF.admissionType && (s.admissionType || '') !== stuF.admissionType) return false;
      if (stuF.eligibilityStatus && (s.eligibilityStatus || 'Eligible') !== stuF.eligibilityStatus) return false;

      if (stuF.rollStatus === 'Assigned' && !s.rollNumber) return false;
      if (stuF.rollStatus === 'Unassigned' && Boolean(s.rollNumber)) return false;

      const active = s.isActive !== false;
      if (stuF.accountStatus === 'Active' && !active) return false;
      if (stuF.accountStatus === 'Deactivated' && active) return false;

      const feeTot = Number(s.feeTotal) || 0;
      const feePd = Number(s.feePaid) || 0;
      const bal = Math.max(0, feeTot - feePd);
      if (stuF.feeStatus === 'Paid' && (bal > 0 || feeTot === 0)) return false;
      if (stuF.feeStatus === 'Pending' && bal <= 0) return false;
      if (stuF.feeStatus === 'Unpaid' && feePd > 0) return false;

      const hasSch = Boolean(s.scholarship && s.scholarship.toLowerCase() !== 'none');
      if (stuF.scholarshipStatus === 'Has Scholarship' && !hasSch) return false;
      if (stuF.scholarshipStatus === 'None' && hasSch) return false;

      const hasIns = Boolean(s.insurancePolicyNo);
      if (stuF.insuranceStatus === 'Insured' && !hasIns) return false;
      if (stuF.insuranceStatus === 'Uninsured' && hasIns) return false;

      const docsLen = (s.admissionDocs || s.documents || []).length;
      if (stuF.docsStatus === 'Uploaded' && docsLen === 0) return false;
      if (stuF.docsStatus === 'Missing' && docsLen > 0) return false;

      if (stuF.photoStatus === 'Uploaded' && !s.photoDataUrl) return false;
      if (stuF.photoStatus === 'Missing' && Boolean(s.photoDataUrl)) return false;

      if (stuF.admissionFrom && (s.admissionDate || '') < stuF.admissionFrom) return false;
      if (stuF.admissionTo && (s.admissionDate || '') > stuF.admissionTo) return false;
      return true;
    });

    list = [...list];
    if (stuF.sortBy === 'rollAsc') {
      list.sort((a, b) => (a.rollNumber || 'ZZZ').localeCompare(b.rollNumber || 'ZZZ') || a.name.localeCompare(b.name));
    } else if (stuF.sortBy === 'nameAsc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (stuF.sortBy === 'nameDesc') {
      list.sort((a, b) => b.name.localeCompare(a.name));
    } else if (stuF.sortBy === 'feeBalDesc') {
      list.sort((a, b) => (Math.max(0, (Number(b.feeTotal) || 0) - (Number(b.feePaid) || 0))) - (Math.max(0, (Number(a.feeTotal) || 0) - (Number(a.feePaid) || 0))));
    } else if (stuF.sortBy === 'dateDesc') {
      list.sort((a, b) => (b.admissionDate || '').localeCompare(a.admissionDate || ''));
    }
    return list;
  }, [db.students, stuF]);

  // Filtered Employees (Teachers, Office Workers, or Combined)
  const filteredEmployees = useMemo(() => {
    const teachersTagged = (db.teachers || []).map((t) => ({ ...t, _empType: 'Teacher' }));
    const officeTagged = (db.officeWorkers || []).map((w) => ({ ...w, _empType: 'Office Worker' }));
    let base = scope === 'teachers' ? teachersTagged : scope === 'office' ? officeTagged : [...teachersTagged, ...officeTagged];

    const q = empF.search.trim().toLowerCase();
    let list = base.filter((e) => {
      if (scope === 'employees' && empF.empType !== 'All' && e._empType !== empF.empType) return false;
      if (q) {
        const hay = `${e.idNumber || e.id} ${e.memberCode || ''} ${e.title || ''} ${e.name} ${e.email || ''} ${e.personalEmail || ''} ${e.phone || ''} ${e.dept || ''} ${e.designation || ''} ${e.role || ''} ${e.staffCategory || ''} ${e.appointmentType || ''} ${e.userType || ''} ${e.qualification || ''} ${e.experience || ''} ${e.specification || ''} ${e.rfidBiometricNo || ''} ${e.aadharNo || ''} ${e.bankName || ''} ${e.ifscNo || ''} ${e.panNo || ''} ${e.pfNo || ''} ${e.esicNo || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (empF.title && (e.title || '') !== empF.title) return false;
      if (empF.gender && (e.gender || '').toLowerCase() !== empF.gender.toLowerCase()) return false;
      if (empF.bloodGroup && (e.bloodGroup || '') !== empF.bloodGroup) return false;
      if (empF.qualification && !(e.qualification || '').toLowerCase().includes(empF.qualification.toLowerCase())) return false;
      if (empF.experience && !(e.experience || '').toLowerCase().includes(empF.experience.toLowerCase())) return false;
      if (empF.specification && !(e.specification || '').toLowerCase().includes(empF.specification.toLowerCase())) return false;
      if (empF.staffCategory && (e.staffCategory || '') !== empF.staffCategory) return false;
      if (empF.appointmentType && (e.appointmentType || '') !== empF.appointmentType) return false;
      if (empF.dept && (e.dept || '') !== empF.dept) return false;
      if (empF.designation && (e.designation || e.role || '') !== empF.designation) return false;
      if (empF.userType && (e.userType || '') !== empF.userType) return false;
      if (empF.portalRole) {
        const rolesArr = Array.isArray(e.roles) ? e.roles : [e.designation || e.role].filter(Boolean);
        if (!rolesArr.includes(empF.portalRole)) return false;
      }
      if (empF.bankName && !(e.bankName || '').toLowerCase().includes(empF.bankName.toLowerCase())) return false;
      const bankOk = Boolean(e.bankName && e.accountNo && e.ifscNo);
      if (empF.bankComplete === 'Complete' && !bankOk) return false;
      if (empF.bankComplete === 'Incomplete' && bankOk) return false;

      const docsLen = (e.documents || []).length;
      if (empF.docsStatus === 'Uploaded' && docsLen === 0) return false;
      if (empF.docsStatus === 'Missing' && docsLen > 0) return false;

      const active = e.isActive !== false;
      if (empF.accountStatus === 'Active' && !active) return false;
      if (empF.accountStatus === 'Deactivated' && active) return false;

      const bp = Number(e.basicPay) || 0;
      const ap = Number(e.actualPay) || 0;
      if (empF.minBasicPay !== '' && bp < Number(empF.minBasicPay)) return false;
      if (empF.maxBasicPay !== '' && bp > Number(empF.maxBasicPay)) return false;
      if (empF.minActualPay !== '' && ap < Number(empF.minActualPay)) return false;
      if (empF.maxActualPay !== '' && ap > Number(empF.maxActualPay)) return false;

      if (empF.joinedFrom && (e.joinedDate || '') < empF.joinedFrom) return false;
      if (empF.joinedTo && (e.joinedDate || '') > empF.joinedTo) return false;
      return true;
    });

    list = [...list];
    if (empF.sortBy === 'nameAsc') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (empF.sortBy === 'nameDesc') list.sort((a, b) => b.name.localeCompare(a.name));
    else if (empF.sortBy === 'payDesc') list.sort((a, b) => (Number(b.actualPay) || 0) - (Number(a.actualPay) || 0));
    else if (empF.sortBy === 'dateDesc') list.sort((a, b) => (b.joinedDate || '').localeCompare(a.joinedDate || ''));
    return list;
  }, [db.teachers, db.officeWorkers, scope, empF]);

  const allPortalRolesOptions = useMemo(() => {
    const tr = (db.teacherRoles || []).map((r) => r.name);
    const or = (db.officeRoles || []).map((r) => r.name);
    return Array.from(new Set([...tr, ...or]));
  }, [db.teacherRoles, db.officeRoles]);

  // Export current filtered report to CSV
  const exportCurrentReportCSV = () => {
    if (isStudentScope) {
      if (!filteredStudents.length) { showToast('No student rows to export.', 'error'); return; }
      exportToCSV(`master-${scope}-report.csv`, filteredStudents.map((s) => ({
        Roll_Number: s.rollNumber || '',
        ID_Number: s.idNumber || s.usn,
        Student_Code: s.memberCode || '',
        Title: s.title || '',
        Full_Name: s.name,
        Local_Name: s.localName || '',
        Gender: s.gender || '',
        DOB: s.dob || '',
        Blood_Group: s.bloodGroup || '',
        Mother_Tongue: s.motherTongue || '',
        Nationality: s.nationality || '',
        Marital_Status: s.maritalStatus || '',
        Mobile: s.phone || '',
        Personal_Email: s.personalEmail || '',
        Official_Email: s.email || '',
        Aadhaar_No: s.aadharNo || '',
        PAN_No: s.panNo || '',
        PEN_No: s.penNumber || '',
        Basic_Course: s.dept || '',
        Year_Standard_Sem: s.semester || '',
        Year_Selection: s.admissionYearSelection || '',
        Academic_Year: s.academicYear || '',
        Admission_Date: s.admissionDate || '',
        Quota: s.admissionQuota || '',
        Admission_Type: s.admissionType || '',
        Eligibility: s.eligibilityStatus || '',
        Is_Scholar: s.isScholar || '',
        Career_Goal: s.careerGoal || '',
        Domicile: s.stateOfDomicile || '',
        City: s.city || '',
        Parent_Name: s.parentName || '',
        Parent_Phone: s.parentPhone || '',
        Fee_Total: s.feeTotal || 0,
        Fee_Paid: s.feePaid || 0,
        Fee_Balance: Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0)),
        Scholarship: s.scholarship || '',
        Insurance_Policy: s.insurancePolicyNo || '',
        Skills: s.skills || '',
        Status: s.isActive === false ? 'Deactivated' : 'Active',
      })));
      return;
    }
    if (isEmployeeScope) {
      if (!filteredEmployees.length) { showToast('No employee rows to export.', 'error'); return; }
      exportToCSV(`master-${scope}-report.csv`, filteredEmployees.map((e) => ({
        Employee_Type: e._empType,
        ID_Number: e.idNumber || e.id,
        Member_Code: e.memberCode || '',
        Title: e.title || '',
        Full_Name: e.name,
        Gender: e.gender || '',
        Blood_Group: e.bloodGroup || '',
        DOB: e.dob || '',
        Phone: e.phone || '',
        Personal_Email: e.personalEmail || '',
        College_Email: e.email || '',
        Qualification: e.qualification || '',
        Experience: e.experience || '',
        Specification: e.specification || '',
        RFID_Biometric: e.rfidBiometricNo || '',
        Aadhaar: e.aadharNo || '',
        Staff_Category: e.staffCategory || '',
        Appointment_Type: e.appointmentType || '',
        Department: e.dept || '',
        Designation: e.designation || e.role || '',
        User_Type: e.userType || '',
        Portal_Roles: (e.roles || []).join(' + '),
        Bank_Name: e.bankName || '',
        Account_No: e.accountNo || '',
        IFSC: e.ifscNo || '',
        PF_No: e.pfNo || '',
        PAN_No: e.panNo || '',
        ESIC_No: e.esicNo || '',
        Basic_Pay: e.basicPay ?? '',
        Actual_Pay: e.actualPay ?? '',
        Joined_Date: e.joinedDate || '',
        Status: e.isActive === false ? 'Deactivated' : 'Active',
      })));
      return;
    }
    exportToCSV('master-finance-report.csv', db.financeRecords || []);
  };

  // Print Official Report
  const printCurrentReport = () => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const titleMap = {
      students: 'Student Directory & Admission Report',
      rollnumbers: 'Alphabetical Roll Number Allotment Report',
      teachers: 'Teachers & Faculty Report',
      office: 'Office Workers Report',
      employees: 'All Employees Master Report (Teachers & Office Workers)',
      finance: 'Accountant & Payroll Consolidated Report',
    };
    let rowsHtml = '';
    if (isStudentScope) {
      rowsHtml = `<table><thead><tr><th>Roll No</th><th>${escapeHtml(terms.idLabel)}</th><th>Student Name</th><th>Basic Course</th><th>Year/Std/Sem</th><th>Year Sel.</th><th>Quota</th><th>Fee Paid/Total</th><th>Status</th></tr></thead><tbody>` +
        filteredStudents.map((s) => `<tr><td>${escapeHtml(s.rollNumber || '—')}</td><td>${escapeHtml(s.usn)}</td><td>${escapeHtml((s.title ? s.title + ' ' : '') + s.name)}</td><td>${escapeHtml(s.dept)}</td><td>${escapeHtml(s.semester)}</td><td>${escapeHtml(s.admissionYearSelection || '—')}</td><td>${escapeHtml(s.admissionQuota || '—')}</td><td>₹${Number(s.feePaid || 0).toLocaleString()} / ₹${Number(s.feeTotal || 0).toLocaleString()}</td><td>${s.isActive === false ? 'Deactivated' : 'Active'}</td></tr>`).join('') +
        `</tbody></table>`;
    } else if (isEmployeeScope) {
      rowsHtml = `<table><thead><tr><th>Type</th><th>ID</th><th>Name</th><th>Category</th><th>Dept</th><th>Designation</th><th>Qualification</th><th>Basic / Actual Pay</th><th>Status</th></tr></thead><tbody>` +
        filteredEmployees.map((e) => `<tr><td>${escapeHtml(e._empType)}</td><td>${escapeHtml(e.idNumber || e.id)}</td><td>${escapeHtml(buildTitledName(e))}</td><td>${escapeHtml(e.staffCategory || '—')}</td><td>${escapeHtml(e.dept || '—')}</td><td>${escapeHtml(e.designation || e.role || '—')}</td><td>${escapeHtml(e.qualification || '—')}</td><td>₹${Number(e.basicPay || 0).toLocaleString()} / ₹${Number(e.actualPay || 0).toLocaleString()}</td><td>${e.isActive === false ? 'Deactivated' : 'Active'}</td></tr>`).join('') +
        `</tbody></table>`;
    } else {
      rowsHtml = `<table><thead><tr><th>Receipt</th><th>Date</th><th>Type</th><th>Name</th><th>Mode</th><th>Amount</th></tr></thead><tbody>` +
        (db.financeRecords || []).map((f) => `<tr><td>${escapeHtml(f.receiptNo)}</td><td>${escapeHtml(f.date)}</td><td>${escapeHtml(f.type)}</td><td>${escapeHtml(f.refName)}</td><td>${escapeHtml(f.mode)}</td><td>₹${Number(f.amount || 0).toLocaleString()}</td></tr>`).join('') +
        `</tbody></table>`;
    }

    const html = `
      <div class="doc-box" style="max-width:100%;">
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub">${escapeHtml(titleMap[scope])} &middot; Generated on ${escapeHtml(new Date().toLocaleString())} &middot; Active Filters: ${activeFilterCount}</div>
        ${rowsHtml}
      </div>`;
    printDocumentHtml(titleMap[scope], html);
  };

  // Breakdown charts for filtered rows
  const breakdownItems = useMemo(() => {
    const map = {};
    if (isStudentScope) {
      filteredStudents.forEach((s) => {
        const k = s.dept || 'Unassigned';
        map[k] = (map[k] || 0) + 1;
      });
    } else if (isEmployeeScope) {
      filteredEmployees.forEach((e) => {
        const k = e.dept || e._empType || 'General';
        map[k] = (map[k] || 0) + 1;
      });
    } else {
      (db.financeRecords || []).forEach((f) => {
        map[f.type] = (map[f.type] || 0) + Number(f.amount || 0);
      });
    }
    return Object.entries(map).map(([label, value]) => ({
      label,
      value,
      display: scope === 'finance' ? `₹${value.toLocaleString()}` : `${value}`,
    }));
  }, [isStudentScope, isEmployeeScope, filteredStudents, filteredEmployees, db.financeRecords, scope]);

  return (
    <div className="stack">
      <PageHeader
        title="Master Reports &amp; Complete Filter Engine"
        subtitle="Generate filtered reports for Students, Teachers, Office Workers, All Employees, Roll Numbers &amp; Finance using every field entered during registration."
        actions={
          <div className="row">
            <button
              type="button"
              className={`btn btn-sm ${filterOpen ? 'btn-primary' : ''}`}
              onClick={() => setFilterOpen((o) => !o)}
            >
              <Filter size={14} /> Filter {activeFilterCount > 0 ? `(${activeFilterCount} Active)` : ''}
            </button>
            {activeFilterCount > 0 && (
              <button type="button" className="btn btn-sm btn-danger" onClick={resetFilters}>
                <RotateCcw size={13} /> Clear Filters
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={printCurrentReport}><Printer size={14} /> Print Report</button>
            <button type="button" className="btn btn-sm btn-primary" onClick={exportCurrentReportCSV}><Download size={14} /> Export CSV</button>
          </div>
        }
      />

      {/* Global Scope Counters */}
      <div className="grid-4">
        <StatCard label="Students (Filtered / Total)" value={`${filteredStudents.length} / ${db.students.length}`} hint={`${db.students.filter((s) => s.rollNumber).length} roll no. assigned`} icon={GraduationCap} />
        <StatCard label="Teachers &amp; HOD" value={db.teachers.length} hint={`${db.teachers.filter((t) => t.isActive !== false).length} active`} icon={Users} />
        <StatCard label="Office Workers" value={db.officeWorkers.length} hint={`${db.officeWorkers.filter((w) => w.isActive !== false).length} active`} icon={Briefcase} />
        <StatCard label="Finance &amp; Payroll Rows" value={`${(db.financeRecords || []).length} / ${(db.payrollRecords || []).length}`} hint="Ledger &amp; Salary Slips" icon={Wallet} />
      </div>

      {/* Report Category Tabs */}
      <div className="tabs">
        <button className={`tab-btn ${scope === 'students' ? 'active' : ''}`} onClick={() => setScope('students')}>Student Report ({db.students.length})</button>
        <button className={`tab-btn ${scope === 'teachers' ? 'active' : ''}`} onClick={() => setScope('teachers')}>Teacher Report ({db.teachers.length})</button>
        <button className={`tab-btn ${scope === 'office' ? 'active' : ''}`} onClick={() => setScope('office')}>Office Worker Report ({db.officeWorkers.length})</button>
        <button className={`tab-btn ${scope === 'employees' ? 'active' : ''}`} onClick={() => setScope('employees')}>All Employees Report ({db.teachers.length + db.officeWorkers.length})</button>
        <button className={`tab-btn ${scope === 'rollnumbers' ? 'active' : ''}`} onClick={() => setScope('rollnumbers')}>Roll Numbers Report</button>
        <button className={`tab-btn ${scope === 'finance' ? 'active' : ''}`} onClick={() => setScope('finance')}>Finance &amp; Payroll Summary</button>
      </div>

      {/* COMPREHENSIVE FILTER PANEL */}
      {filterOpen && (isStudentScope || isEmployeeScope) && (
        <div className="filter-panel stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <Filter size={16} color="var(--accent)" />
              <strong>{isStudentScope ? 'Student Report Filters (All Admission &amp; Personal Fields)' : 'Employee / Teacher / Office Worker Filters (All 4-Section Fields)'}</strong>
            </div>
            <div className="row">
              <input className="input" style={{ width: 180, padding: '5px 8px', fontSize: 12 }} placeholder="Save filter preset name..." value={presetName} onChange={(e) => setPresetName(e.target.value)} />
              <button type="button" className="btn btn-sm btn-primary" onClick={saveFilterPreset}><Save size={12} /> Save Preset</button>
              <button type="button" className="btn btn-sm" onClick={resetFilters}><RotateCcw size={12} /> Reset</button>
            </div>
          </div>

          {/* Saved Filter Presets (with Remove buttons) */}
          {(db.savedReportFilters || []).length > 0 && (
            <div className="row" style={{ gap: 6 }}>
              <span className="card-sub" style={{ fontWeight: 600 }}>Saved Presets:</span>
              {(db.savedReportFilters || []).map((pr) => (
                <span key={pr.id} className="badge">
                  <button type="button" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 600 }} onClick={() => applyFilterPreset(pr)}>
                    {pr.name} ({pr.scope})
                  </button>
                  <button
                    type="button"
                    className="chip-x-btn"
                    title="Remove saved filter preset"
                    onClick={() => updateDb((p) => ({ ...p, savedReportFilters: (p.savedReportFilters || []).filter((x) => x.id !== pr.id) }), 'Filter preset removed')}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {isStudentScope ? (
            <div className="grid-4">
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Keyword Search (Name, Roll No, {terms.idLabel}, PEN, Aadhaar, PAN, Mobile, Parent, Skills)</label>
                <input className="input" placeholder="Type any keyword..." value={stuF.search} onChange={(e) => setStuF({ ...stuF, search: e.target.value })} />
              </div>
              <MasterSelect optionKey="departments" label="Basic Course" value={stuF.dept} onChange={(val) => setStuF({ ...stuF, dept: val })} emptyLabel="All Basic Courses" />
              <MasterSelect optionKey="semesters" label="Year / Standard / Sem" value={stuF.semester} onChange={(val) => setStuF({ ...stuF, semester: val })} emptyLabel="All Terms" />
              <MasterSelect optionKey="admissionYears" label="Year Selection" value={stuF.yearSelection} onChange={(val) => setStuF({ ...stuF, yearSelection: val })} emptyLabel="All Years" />
              <MasterSelect optionKey="academicYears" label="Academic Year" value={stuF.academicYear} onChange={(val) => setStuF({ ...stuF, academicYear: val })} emptyLabel="All Academic Years" />
              <MasterSelect optionKey="admissionQuotas" label="Admission Quota" value={stuF.admissionQuota} onChange={(val) => setStuF({ ...stuF, admissionQuota: val })} emptyLabel="All Quotas" />
              <MasterSelect optionKey="admissionTypes" label="Admission Type" value={stuF.admissionType} onChange={(val) => setStuF({ ...stuF, admissionType: val })} emptyLabel="All Admission Types" />

              <MasterSelect optionKey="studentTitles" label="Title" value={stuF.title} onChange={(val) => setStuF({ ...stuF, title: val })} emptyLabel="All Titles" />
              <MasterSelect optionKey="studentGenders" label="Gender" value={stuF.gender} onChange={(val) => setStuF({ ...stuF, gender: val })} emptyLabel="All Genders" />
              <MasterSelect optionKey="bloodGroups" label="Blood Group" value={stuF.bloodGroup} onChange={(val) => setStuF({ ...stuF, bloodGroup: val })} emptyLabel="All Blood Groups" />
              <MasterSelect optionKey="motherTongues" label="Mother Tongue" value={stuF.motherTongue} onChange={(val) => setStuF({ ...stuF, motherTongue: val })} emptyLabel="All Languages" />

              <MasterSelect optionKey="maritalStatuses" label="Marital Status" value={stuF.maritalStatus} onChange={(val) => setStuF({ ...stuF, maritalStatus: val })} emptyLabel="All" />
              <MasterSelect optionKey="nationalities" label="Nationality" value={stuF.nationality} onChange={(val) => setStuF({ ...stuF, nationality: val })} emptyLabel="All" />
              <MasterSelect optionKey="occupations" label="Occupation" value={stuF.occupation} onChange={(val) => setStuF({ ...stuF, occupation: val })} emptyLabel="All" />
              <MasterSelect optionKey="careerGoals" label="Career Goal" value={stuF.careerGoal} onChange={(val) => setStuF({ ...stuF, careerGoal: val })} emptyLabel="All Career Goals" />

              <MasterSelect optionKey="scholarOptions" label="Is Scholar" value={stuF.isScholar} onChange={(val) => setStuF({ ...stuF, isScholar: val })} emptyLabel="All" />
              <div className="field"><label>State of Domicile</label><input className="input" placeholder="e.g. Karnataka" value={stuF.stateOfDomicile} onChange={(e) => setStuF({ ...stuF, stateOfDomicile: e.target.value })} /></div>
              <div className="field"><label>City / Taluk</label><input className="input" placeholder="e.g. Belagavi" value={stuF.city} onChange={(e) => setStuF({ ...stuF, city: e.target.value })} /></div>
              <div className="field">
                <label>Eligibility Status</label>
                <select className="select" value={stuF.eligibilityStatus} onChange={(e) => setStuF({ ...stuF, eligibilityStatus: e.target.value })}>
                  <option value="">All</option><option value="Eligible">Eligible</option><option value="Year Back">Year Back</option>
                </select>
              </div>

              <div className="field">
                <label>Roll Number Status</label>
                <select className="select" value={stuF.rollStatus} onChange={(e) => setStuF({ ...stuF, rollStatus: e.target.value })}>
                  <option value="All">All</option><option value="Assigned">Assigned</option><option value="Unassigned">Not Assigned Yet</option>
                </select>
              </div>
              <div className="field">
                <label>Fee Payment Status</label>
                <select className="select" value={stuF.feeStatus} onChange={(e) => setStuF({ ...stuF, feeStatus: e.target.value })}>
                  <option value="All">All</option><option value="Paid">Fully Paid</option><option value="Pending">Pending Balance</option><option value="Unpaid">Unpaid (₹0)</option>
                </select>
              </div>
              <div className="field">
                <label>Scholarship / Insurance</label>
                <div className="row" style={{ flexWrap: 'nowrap', gap: 4 }}>
                  <select className="select" value={stuF.scholarshipStatus} onChange={(e) => setStuF({ ...stuF, scholarshipStatus: e.target.value })}>
                    <option value="All">All Sch.</option><option value="Has Scholarship">Has Sch.</option><option value="None">None</option>
                  </select>
                  <select className="select" value={stuF.insuranceStatus} onChange={(e) => setStuF({ ...stuF, insuranceStatus: e.target.value })}>
                    <option value="All">All Ins.</option><option value="Insured">Insured</option><option value="Uninsured">No Ins.</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Account / Docs / Photo</label>
                <div className="row" style={{ flexWrap: 'nowrap', gap: 4 }}>
                  <select className="select" value={stuF.accountStatus} onChange={(e) => setStuF({ ...stuF, accountStatus: e.target.value })}>
                    <option value="All">Status</option><option value="Active">Active</option><option value="Deactivated">Off</option>
                  </select>
                  <select className="select" value={stuF.docsStatus} onChange={(e) => setStuF({ ...stuF, docsStatus: e.target.value })}>
                    <option value="All">Docs</option><option value="Uploaded">Has</option><option value="Missing">None</option>
                  </select>
                  <select className="select" value={stuF.photoStatus} onChange={(e) => setStuF({ ...stuF, photoStatus: e.target.value })}>
                    <option value="All">Photo</option><option value="Uploaded">Yes</option><option value="Missing">No</option>
                  </select>
                </div>
              </div>

              <div className="field"><label>Admission Date From</label><input type="date" className="input" value={stuF.admissionFrom} onChange={(e) => setStuF({ ...stuF, admissionFrom: e.target.value })} /></div>
              <div className="field"><label>Admission Date To</label><input type="date" className="input" value={stuF.admissionTo} onChange={(e) => setStuF({ ...stuF, admissionTo: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Sort Report Rows By</label>
                <select className="select" value={stuF.sortBy} onChange={(e) => setStuF({ ...stuF, sortBy: e.target.value })}>
                  <option value="rollAsc">Roll Number (Ascending) / Alphabetical</option>
                  <option value="nameAsc">Student Name (A → Z)</option>
                  <option value="nameDesc">Student Name (Z → A)</option>
                  <option value="feeBalDesc">Highest Fee Balance First</option>
                  <option value="dateDesc">Newest Admission Date First</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid-4">
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Keyword Search (Name, ID, Code, Phone, Email, Aadhaar, PAN, PF, ESIC, RFID, Bank)</label>
                <input className="input" placeholder="Type any keyword..." value={empF.search} onChange={(e) => setEmpF({ ...empF, search: e.target.value })} />
              </div>
              {scope === 'employees' && (
                <div className="field">
                  <label>Employee Type</label>
                  <select className="select" value={empF.empType} onChange={(e) => setEmpF({ ...empF, empType: e.target.value })}>
                    <option value="All">All Employees</option><option value="Teacher">Teachers Only</option><option value="Office Worker">Office Workers Only</option>
                  </select>
                </div>
              )}
              <MasterSelect optionKey="teacherTitles" label="Title" value={empF.title} onChange={(val) => setEmpF({ ...empF, title: val })} emptyLabel="All Titles" />
              <MasterSelect optionKey="genders" label="Gender" value={empF.gender} onChange={(val) => setEmpF({ ...empF, gender: val })} emptyLabel="All Genders" />
              <MasterSelect optionKey="bloodGroups" label="Blood Group" value={empF.bloodGroup} onChange={(val) => setEmpF({ ...empF, bloodGroup: val })} emptyLabel="All Blood Groups" />
              <MasterSelect optionKey="staffCategories" label="Staff Category" value={empF.staffCategory} onChange={(val) => setEmpF({ ...empF, staffCategory: val })} emptyLabel="All Categories" />
              <MasterSelect optionKey="appointmentTypes" label="Appointment Type" value={empF.appointmentType} onChange={(val) => setEmpF({ ...empF, appointmentType: val })} emptyLabel="All Types" />
              <MasterSelect optionKey="departments" label={terms.deptLabel} value={empF.dept} onChange={(val) => setEmpF({ ...empF, dept: val })} emptyLabel={`All ${terms.deptLabel}s`} />
              <MasterSelect optionKey="designations" label="Designation" value={empF.designation} onChange={(val) => setEmpF({ ...empF, designation: val })} emptyLabel="All Designations" />
              <MasterSelect optionKey="userTypes" label="User Type" value={empF.userType} onChange={(val) => setEmpF({ ...empF, userType: val })} emptyLabel="All User Types" />

              <div className="field">
                <label>Assigned Portal Role</label>
                <select className="select" value={empF.portalRole} onChange={(e) => setEmpF({ ...empF, portalRole: e.target.value })}>
                  <option value="">All Roles</option>
                  {allPortalRolesOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="field"><label>Qualification contains</label><input className="input" placeholder="e.g. Ph.D / M.Tech" value={empF.qualification} onChange={(e) => setEmpF({ ...empF, qualification: e.target.value })} /></div>
              <div className="field"><label>Experience contains</label><input className="input" placeholder="e.g. 5 Years" value={empF.experience} onChange={(e) => setEmpF({ ...empF, experience: e.target.value })} /></div>
              <div className="field"><label>Specification contains</label><input className="input" placeholder="e.g. AI / Accounts" value={empF.specification} onChange={(e) => setEmpF({ ...empF, specification: e.target.value })} /></div>

              <div className="field"><label>Bank Name contains</label><input className="input" placeholder="e.g. SBI / HDFC" value={empF.bankName} onChange={(e) => setEmpF({ ...empF, bankName: e.target.value })} /></div>
              <div className="field">
                <label>Bank Details / Docs / Account</label>
                <div className="row" style={{ flexWrap: 'nowrap', gap: 4 }}>
                  <select className="select" value={empF.bankComplete} onChange={(e) => setEmpF({ ...empF, bankComplete: e.target.value })}>
                    <option value="All">Bank</option><option value="Complete">Complete</option><option value="Incomplete">Missing</option>
                  </select>
                  <select className="select" value={empF.docsStatus} onChange={(e) => setEmpF({ ...empF, docsStatus: e.target.value })}>
                    <option value="All">Docs</option><option value="Uploaded">Has</option><option value="Missing">None</option>
                  </select>
                  <select className="select" value={empF.accountStatus} onChange={(e) => setEmpF({ ...empF, accountStatus: e.target.value })}>
                    <option value="All">Status</option><option value="Active">Active</option><option value="Deactivated">Off</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Basic Pay Range (₹)</label>
                <div className="row" style={{ flexWrap: 'nowrap', gap: 4 }}>
                  <input type="number" className="input" placeholder="Min" value={empF.minBasicPay} onChange={(e) => setEmpF({ ...empF, minBasicPay: e.target.value })} />
                  <input type="number" className="input" placeholder="Max" value={empF.maxBasicPay} onChange={(e) => setEmpF({ ...empF, maxBasicPay: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <label>Actual Pay Range (₹)</label>
                <div className="row" style={{ flexWrap: 'nowrap', gap: 4 }}>
                  <input type="number" className="input" placeholder="Min" value={empF.minActualPay} onChange={(e) => setEmpF({ ...empF, minActualPay: e.target.value })} />
                  <input type="number" className="input" placeholder="Max" value={empF.maxActualPay} onChange={(e) => setEmpF({ ...empF, maxActualPay: e.target.value })} />
                </div>
              </div>

              <div className="field"><label>Joined Date From</label><input type="date" className="input" value={empF.joinedFrom} onChange={(e) => setEmpF({ ...empF, joinedFrom: e.target.value })} /></div>
              <div className="field"><label>Joined Date To</label><input type="date" className="input" value={empF.joinedTo} onChange={(e) => setEmpF({ ...empF, joinedTo: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Sort Report Rows By</label>
                <select className="select" value={empF.sortBy} onChange={(e) => setEmpF({ ...empF, sortBy: e.target.value })}>
                  <option value="nameAsc">Name (A → Z)</option>
                  <option value="nameDesc">Name (Z → A)</option>
                  <option value="payDesc">Highest Actual Pay First</option>
                  <option value="dateDesc">Most Recently Joined First</option>
                </select>
              </div>
            </div>
          )}

          {/* Customizable Report Columns */}
          <div className="row" style={{ paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <span className="card-sub" style={{ fontWeight: 600 }}>Customize Report Columns:</span>
            {Object.entries({
              identity: 'ID / Roll / Code',
              personal: 'Personal & Bio',
              admissionOrService: isStudentScope ? 'Admission Details' : 'Service Details',
              contactAddress: 'Contact & Address',
              financeOrPay: isStudentScope ? 'Fees & Scholarship' : 'Pay Scale',
              bankOrInsurance: isStudentScope ? 'Insurance & Skills' : 'Bank, PF & PAN',
              credentials: 'Login Email & Status',
            }).map(([k, lbl]) => (
              <label key={k} className="row" style={{ gap: 4, fontSize: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={colGroups[k]} onChange={(e) => setColGroups((p) => ({ ...p, [k]: e.target.checked }))} />
                <span>{lbl}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* LIVE VISUAL BREAKDOWN */}
      <div className="card stack">
        <div className="row"><FileBarChart2 size={17} color="var(--accent)" /><span className="card-title">Live Report Breakdown ({isStudentScope ? `${filteredStudents.length} Students` : isEmployeeScope ? `${filteredEmployees.length} Employees` : `${(db.financeRecords || []).length} Transactions`})</span></div>
        <BarChart items={breakdownItems} />
      </div>

      {/* REPORT DATA TABLE */}
      {isStudentScope && (
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row"><ListOrdered size={17} color="var(--accent)" /><span className="card-title">{scope === 'rollnumbers' ? 'Alphabetical Roll Number Report' : 'Filtered Student Master Report'} ({filteredStudents.length})</span></div>
          </div>
          {filteredStudents.length === 0 ? (
            <EmptyState title="No Students Match Current Filters" message="Clear or relax some filters above, or admit students in Master Portal." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {colGroups.identity && <th>Roll No &amp; {terms.idLabel}</th>}
                    {colGroups.personal && <th>Student Personal Info</th>}
                    {colGroups.admissionOrService && <th>Admission (Basic Course / Term / Year)</th>}
                    {colGroups.contactAddress && <th>Contact, Parent &amp; Address</th>}
                    {colGroups.financeOrPay && <th>Fees &amp; Scholarship</th>}
                    {colGroups.bankOrInsurance && <th>Insurance &amp; Skills</th>}
                    {colGroups.credentials && <th>Official Email &amp; Status</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => {
                    const bal = Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0));
                    return (
                      <tr key={s.usn}>
                        {colGroups.identity && (
                          <td>
                            {s.rollNumber ? <span className="badge badge-success">{s.rollNumber}</span> : <span className="badge badge-warning">Pending</span>}
                            <div style={{ marginTop: 3 }}><code>{s.idNumber || s.usn}</code></div>
                            {s.memberCode && <div className="card-sub">{s.memberCode}</div>}
                          </td>
                        )}
                        {colGroups.personal && (
                          <td>
                            <strong>{s.title ? `${s.title} ` : ''}{s.name}</strong>
                            <div className="card-sub">{s.gender || '—'} • {s.dob || '—'} • {s.bloodGroup || '—'} • {s.motherTongue || '—'}</div>
                            <div className="card-sub">PEN: {s.penNumber || '—'} • Aadhaar: {s.aadharNo || '—'}</div>
                          </td>
                        )}
                        {colGroups.admissionOrService && (
                          <td>
                            <strong>{s.dept}</strong> • {s.semester} • {s.admissionYearSelection || `Year ${s.academicYearLevel}`}
                            <div className="card-sub">{s.admissionQuota || '—'} • {s.admissionType || '—'} • {s.admissionDate || '—'}</div>
                            <span className={`badge ${s.eligibilityStatus === 'Year Back' ? 'badge-danger' : 'badge-success'}`}>{s.eligibilityStatus}</span>
                            {s.isScholar === 'Yes' && <span className="badge badge-info" style={{ marginLeft: 4 }}>Scholar</span>}
                          </td>
                        )}
                        {colGroups.contactAddress && (
                          <td>
                            <div>{s.phone} {s.altPhone ? `/ ${s.altPhone}` : ''}</div>
                            <div className="card-sub">Parent: {s.parentName || '—'} ({s.parentPhone || '—'})</div>
                            <div className="card-sub">{[s.city, s.state, s.pincode].filter(Boolean).join(', ') || '—'}</div>
                          </td>
                        )}
                        {colGroups.financeOrPay && (
                          <td>
                            <div>Paid ₹{Number(s.feePaid || 0).toLocaleString()} / ₹{Number(s.feeTotal || 0).toLocaleString()}</div>
                            <div className="card-sub">Bal: <span className={`badge ${bal <= 0 ? 'badge-success' : 'badge-danger'}`}>₹{bal.toLocaleString()}</span> • {s.scholarship || 'None'}</div>
                          </td>
                        )}
                        {colGroups.bankOrInsurance && (
                          <td>
                            <div>Ins: {s.insurancePolicyNo || '—'} ({s.insuranceProvider || '—'})</div>
                            <div className="card-sub">Skills: {s.skills || '—'}</div>
                          </td>
                        )}
                        {colGroups.credentials && (
                          <td>
                            <div>{s.email}</div>
                            <span className={`badge ${s.isActive === false ? 'badge-danger' : 'badge-success'}`}>{s.isActive === false ? 'Deactivated' : 'Active'}</span>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {isEmployeeScope && (
        <div className="card stack">
          <div className="card-title">
            {scope === 'teachers' ? 'Filtered Teachers Report' : scope === 'office' ? 'Filtered Office Workers Report' : 'Filtered All Employees Report'} ({filteredEmployees.length})
          </div>
          {filteredEmployees.length === 0 ? (
            <EmptyState title="No Employees Match Current Filters" message="Clear or relax filters above, or add Teachers / Office Workers in Master Portal." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {colGroups.identity && <th>ID &amp; Type</th>}
                    {colGroups.personal && <th>Personal &amp; Qualification</th>}
                    {colGroups.admissionOrService && <th>Service &amp; Roles</th>}
                    {colGroups.contactAddress && <th>Contact &amp; Address</th>}
                    {colGroups.financeOrPay && <th>Pay Scale</th>}
                    {colGroups.bankOrInsurance && <th>Bank, PF, PAN &amp; ESIC</th>}
                    {colGroups.credentials && <th>College Email &amp; Status</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((e) => (
                    <tr key={`${e._empType}-${e.id}`}>
                      {colGroups.identity && (
                        <td>
                          <code>{e.idNumber || e.id}</code>
                          <div style={{ marginTop: 3 }}><span className="badge">{e._empType}</span></div>
                          {e.memberCode && <div className="card-sub">{e.memberCode}</div>}
                        </td>
                      )}
                      {colGroups.personal && (
                        <td>
                          <strong>{buildTitledName(e)}</strong>
                          <div className="card-sub">{e.gender || '—'} • {e.bloodGroup || '—'} • DOB: {e.dob || '—'}</div>
                          <div className="card-sub">{e.qualification || '—'} • Exp: {e.experience || '—'} • {e.specification || '—'}</div>
                        </td>
                      )}
                      {colGroups.admissionOrService && (
                        <td>
                          <strong>{e.designation || e.role || '—'}</strong> <span className="badge badge-info">{e.userType || '—'}</span>
                          <div className="card-sub">{e.staffCategory || '—'} • {e.appointmentType || '—'}</div>
                          <div className="card-sub">{e.dept} • Roles: {(e.roles || []).join(', ') || '—'}</div>
                        </td>
                      )}
                      {colGroups.contactAddress && (
                        <td>
                          <div>{e.phone || '—'} • {e.personalEmail || '—'}</div>
                          <div className="card-sub">RFID: {e.rfidBiometricNo || '—'} • Aadhaar: {e.aadharNo || '—'}</div>
                          <div className="card-sub">{e.address || '—'}</div>
                        </td>
                      )}
                      {colGroups.financeOrPay && (
                        <td>
                          <div>Basic: {e.basicPay !== '' && e.basicPay !== undefined ? `₹${Number(e.basicPay).toLocaleString()}` : '—'}</div>
                          <div><strong>Actual: {e.actualPay !== '' && e.actualPay !== undefined ? `₹${Number(e.actualPay).toLocaleString()}` : '—'}</strong></div>
                        </td>
                      )}
                      {colGroups.bankOrInsurance && (
                        <td>
                          <div>{e.bankName || '—'} ({e.ifscNo || '—'})</div>
                          <div className="card-sub">A/C: {e.accountNo || '—'} • PAN: {e.panNo || '—'}</div>
                          <div className="card-sub">PF: {e.pfNo || '—'} • ESIC: {e.esicNo || '—'}</div>
                        </td>
                      )}
                      {colGroups.credentials && (
                        <td>
                          <div>{e.email}</div>
                          <span className={`badge ${e.isActive === false ? 'badge-danger' : 'badge-success'}`}>{e.isActive === false ? 'Deactivated' : 'Active'}</span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {scope === 'finance' && (
        <div className="card stack">
          <div className="card-title">Consolidated Finance &amp; Payroll Report ({(db.financeRecords || []).length} Ledger Entries &middot; {(db.payrollRecords || []).length} Salary Slips)</div>
          {(db.financeRecords || []).length === 0 ? (
            <EmptyState title="No Financial Transactions Yet" message="Record fee receipts, salaries, or expenses in the Accountant &amp; Finance tab." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Receipt / Date</th><th>Type &amp; Category</th><th>Name / ID</th><th>Mode</th><th>Amount</th></tr></thead>
                <tbody>
                  {(db.financeRecords || []).map((f) => (
                    <tr key={f.id}>
                      <td><code>{f.receiptNo}</code><div className="card-sub">{f.date}</div></td>
                      <td><span className="badge">{f.type}</span><div className="card-sub">{f.category || '—'}</div></td>
                      <td><strong>{f.refName}</strong><div className="card-sub">{f.usnOrId || '—'}</div></td>
                      <td>{f.mode}</td>
                      <td><strong>₹{Number(f.amount || 0).toLocaleString()}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
