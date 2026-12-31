import React, { useState, useEffect } from 'react';
import {
  User,
  Briefcase,
  Building2,
  Camera,
  Landmark,
  Wallet,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Copy,
  UserCheck,
  Trash2,
} from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getTerminology,
  getServiceOptions,
  getFacilityOptions,
  getTeacherRoleNames,
  getCollegeWorkerRoleNames,
  buildFullName,
  generateMemberCredentials,
} from '../initialData.js';
import { FileUploadButton, DownloadFileButton } from './UI.jsx';

function makeDefaultDraft(db, entityType, availableTeacherRoles, availableOfficeRoles, availableWorkerRoles) {
  const opts = getServiceOptions(db);
  const facOpts = getFacilityOptions(db);
  const firstDept = db.departments[0]?.code || '';

  const defaultsByType = {
    teacher: {
      staffCategory: opts.staffCategories.find((x) => x.toLowerCase().includes('teaching')) || opts.staffCategories[0] || 'Teaching Staff',
      appointmentType: opts.appointmentTypes[0] || 'Permanent',
      designation: 'Faculty',
      userType: 'Faculty',
      roles: [availableTeacherRoles.includes('Faculty') ? 'Faculty' : (availableTeacherRoles[0] || 'Faculty')],
    },
    office: {
      staffCategory: opts.staffCategories.find((x) => x.toLowerCase().includes('non-teaching') || x.toLowerCase().includes('admin')) || opts.staffCategories[1] || 'Non-Teaching Staff',
      appointmentType: opts.appointmentTypes[0] || 'Permanent',
      designation: availableOfficeRoles[0] || 'College Admin',
      userType: availableOfficeRoles[0] || 'College Admin',
      roles: [availableOfficeRoles[0] || 'College Admin'],
    },
    worker: {
      staffCategory: opts.staffCategories.find((x) => x.toLowerCase().includes('hostel') || x.toLowerCase().includes('worker') || x.toLowerCase().includes('support')) || 'Campus Operations / Worker',
      appointmentType: opts.appointmentTypes[0] || 'Permanent',
      designation: availableWorkerRoles[0] || 'Hostel Warden',
      userType: 'College Worker',
      roles: [availableWorkerRoles[0] || 'Hostel Warden'],
    },
  }[entityType] || {
    staffCategory: opts.staffCategories[0] || 'Staff',
    appointmentType: opts.appointmentTypes[0] || 'Permanent',
    designation: 'Staff',
    userType: 'Staff',
    roles: [],
  };

  return {
    // 1. Personal Details
    title: 'MR.',
    firstName: '',
    middleName: '',
    lastName: '',
    address: '',
    phone: '',
    altPhone: '',
    personalEmail: '',
    bloodGroup: '',
    dob: '',
    gender: 'Male',
    qualification: '',
    experience: '',
    specification: '',
    drivingLicenseNo: '',
    badgeOrPermitNo: '',
    rfidBiometricNo: '',
    aadharNo: '',
    emergencyContactName: '',
    emergencyContactPhone: '',

    // 2. Service & Role Details (All Customizable)
    staffCategory: defaultsByType.staffCategory,
    appointmentType: defaultsByType.appointmentType,
    dept: entityType === 'worker' ? (firstDept || 'CAMPUS-OPS') : firstDept,
    designation: defaultsByType.designation,
    userType: defaultsByType.userType,
    roles: defaultsByType.roles,
    extraModules: [],
    workerShift: facOpts.workerShifts[0] || 'Morning Shift',
    dutyNotes: '',
    customRulesNote: '',
    isActive: true,

    // 3. Facility / Operational Assignment
    assignedHostelBlock: '',
    assignedMessUnit: '',
    assignedBusRoute: '',
    assignedVehicleNo: '',
    assignedAmbulanceNo: '',
    requiresHostel: false,
    hostelBlock: facOpts.hostelBlocks[0] || '',
    hostelRoomType: facOpts.hostelRoomTypes[0] || '',
    hostelRoomNo: '',
    requiresMess: false,
    messUnit: facOpts.messUnits[0] || '',
    messPlan: facOpts.messPlans[0] || '',
    mealPreference: facOpts.mealPreferences[0] || 'Pure Veg',
    requiresBus: false,
    busRoute: facOpts.busRoutes[0] || '',
    busVehicle: facOpts.busVehicles[0] || '',
    busStop: facOpts.busStops[0] || '',

    // 4. Photo, Signature & Documents
    photoDataUrl: '',
    photoName: '',
    signatureDataUrl: '',
    signatureName: '',
    documents: [],

    // 5. Bank Details
    bankName: '',
    accountName: '',
    accountNo: '',
    pfNo: '',
    panNo: '',
    ifscNo: '',
    esicNo: '',

    // 6. Pay Scale & Credentials
    basicPay: '',
    actualPay: '',
    idNumber: '',
    memberCode: '',
    email: '',
    password: '',
  };
}

function hydrateFromExisting(db, entityType, rec, availableTeacherRoles, availableOfficeRoles, availableWorkerRoles) {
  const base = makeDefaultDraft(db, entityType, availableTeacherRoles, availableOfficeRoles, availableWorkerRoles);
  if (!rec) return base;
  const splitParts = (rec.name || '').trim().split(/\s+/);
  const firstName = rec.firstName ?? splitParts[0] ?? '';
  const lastName = rec.lastName ?? (splitParts.length > 1 ? splitParts[splitParts.length - 1] : '');
  const middleName = rec.middleName ?? (splitParts.length > 2 ? splitParts.slice(1, -1).join(' ') : '');

  const roles = Array.isArray(rec.roles) && rec.roles.length
    ? rec.roles
    : [rec.designation || rec.role || base.roles[0]].filter(Boolean);

  return {
    ...base,
    ...rec,
    firstName,
    middleName,
    lastName,
    personalEmail: rec.personalEmail || '',
    experience: rec.experience || rec.experienceYears || '',
    specification: rec.specification || rec.specialization || '',
    qualification: rec.qualification || rec.prevQualification || '',
    documents: rec.documents || [],
    roles,
    designation: rec.designation || roles[0] || base.designation,
    userType: rec.userType || (entityType === 'worker' ? 'College Worker' : roles[0]) || base.userType,
    isActive: rec.isActive !== false,
    requiresHostel: Boolean(rec.requiresHostel),
    requiresMess: Boolean(rec.requiresMess),
    requiresBus: Boolean(rec.requiresBus),
    idNumber: rec.idNumber || rec.id || '',
    memberCode: rec.memberCode || '',
    email: rec.email || '',
    password: rec.password || '',
  };
}

const getTabsForEntity = (entityType) => [
  { id: 'personal', label: 'Personal Details', icon: User },
  { id: 'service', label: 'Service & Role Details', icon: Briefcase },
  {
    id: 'facility',
    label: entityType === 'worker' ? 'Assigned Unit, Vehicle & Shift' : 'Hostel, Mess & Bus Access',
    icon: Building2,
  },
  { id: 'media', label: 'Photo, Signature & Docs', icon: Camera },
  { id: 'bank', label: 'Bank Details', icon: Landmark },
  { id: 'pay', label: 'Pay Scale & Credentials', icon: Wallet },
];

export function EmployeeDetailsForm({ entityType, editingRecord, onSaved, onCancelEdit }) {
  const { db, updateDb, showToast, portalRole } = useCampusStore();
  const canCustomize = portalRole === 'master';
  const terms = getTerminology(db);
  const serviceOpts = getServiceOptions(db);
  const facOpts = getFacilityOptions(db);

  const availableTeacherRoles = getTeacherRoleNames(db);
  const availableOfficeRoles = (db.officeRoles && db.officeRoles.length)
    ? db.officeRoles.map((r) => r.name)
    : ['College Admin', 'Accountant', 'Peon', 'Clerk', 'Librarian'];
  const availableWorkerRoles = getCollegeWorkerRoleNames(db);

  const TABS = getTabsForEntity(entityType);
  const [activeSection, setActiveSection] = useState('personal');
  const [form, setForm] = useState(() =>
    hydrateFromExisting(db, entityType, editingRecord, availableTeacherRoles, availableOfficeRoles, availableWorkerRoles)
  );
  const [docLabel, setDocLabel] = useState(entityType === 'worker' ? 'Aadhaar / Driving License / ID Proof' : 'Aadhaar / Qualification Certificate');
  const [customInputs, setCustomInputs] = useState({});
  const [showCustom, setShowCustom] = useState({});
  const [issuedBanner, setIssuedBanner] = useState(null);

  useEffect(() => {
    setForm(hydrateFromExisting(db, entityType, editingRecord, availableTeacherRoles, availableOfficeRoles, availableWorkerRoles));
    setActiveSection('personal');
  }, [editingRecord, entityType]);

  const entityLabel = entityType === 'teacher'
    ? 'Teacher / HOD / Faculty'
    : entityType === 'office'
      ? 'Office Worker / Staff'
      : 'College Worker (Hostel / Mess / Bus / Ambulance)';

  const handleAutoGenerate = (silent = false) => {
    const gen = generateMemberCredentials(db, entityType, form);
    setForm((prev) => ({
      ...prev,
      idNumber: editingRecord ? prev.idNumber : gen.idNumber,
      memberCode: gen.memberCode,
      email: gen.collegeEmail,
      password: gen.defaultPassword,
    }));
    if (!silent) showToast('Generated ID Number, Code, Official Email & Default Password!');
  };

  const addCustomOption = (group, listKey, formField) => {
    const val = (customInputs[listKey] || '').trim();
    if (!val) return;
    if (group === 'departments') {
      const code = val.toUpperCase();
      if (!db.departments.some((d) => d.code.toUpperCase() === code)) {
        updateDb((prev) => ({
          ...prev,
          departments: [...prev.departments, { id: `DEPT-${Date.now().toString().slice(-4)}`, code, name: val }],
        }), `Added ${terms.deptLabel} "${code}"`);
      }
      setForm((p) => ({ ...p, [formField]: code }));
    } else if (group === 'service') {
      const curr = serviceOpts[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            serviceOptions: { ...getServiceOptions(prev), [listKey]: [...curr, val] },
          },
        }), `Added custom option "${val}"`);
      }
      setForm((p) => ({ ...p, [formField]: val }));
    } else if (group === 'facility') {
      const curr = facOpts[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            facilityOptions: { ...getFacilityOptions(prev), [listKey]: [...curr, val] },
          },
        }), `Added custom option "${val}"`);
      }
      setForm((p) => ({ ...p, [formField]: val }));
    }
    setCustomInputs((p) => ({ ...p, [listKey]: '' }));
    setShowCustom((p) => ({ ...p, [listKey]: false }));
  };

  const addInlinePortalRole = () => {
    const clean = (customInputs.inlineRole || '').trim();
    if (!clean) return;
    if (entityType === 'teacher') {
      if (!(db.teacherRoles || []).some((r) => r.name.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          teacherRoles: [
            { id: `TROLE-${Date.now().toString().slice(-4)}`, name: clean, description: 'Custom Teacher Role', modules: ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'] },
            ...(prev.teacherRoles || []),
          ],
        }), `Created Teacher Role "${clean}"`);
      }
    } else if (entityType === 'office') {
      if (!(db.officeRoles || []).some((r) => r.name.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          officeRoles: [
            { id: `ROLE-${Date.now().toString().slice(-4)}`, name: clean, description: 'Custom Office Role', modules: ['duties'] },
            ...(prev.officeRoles || []),
          ],
        }), `Created Office Role "${clean}"`);
      }
    } else if (entityType === 'worker') {
      if (!(db.workerRoles || []).some((r) => r.name.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          workerRoles: [
            { id: `WROLE-${Date.now().toString().slice(-4)}`, name: clean, description: 'Custom College Worker Role', modules: ['worker_tasks'] },
            ...(prev.workerRoles || []),
          ],
        }), `Created College Worker Role "${clean}"`);
      }
    }
    setForm((p) => ({
      ...p,
      roles: p.roles.includes(clean) ? p.roles : [...p.roles, clean],
      designation: clean,
    }));
    setCustomInputs((p) => ({ ...p, inlineRole: '' }));
  };

  const togglePortalRole = (roleName) => {
    setForm((prev) => {
      const next = prev.roles.includes(roleName)
        ? prev.roles.filter((r) => r !== roleName)
        : [...prev.roles, roleName];
      return { ...prev, roles: next, designation: next[0] || prev.designation };
    });
  };

  const handleAttachDoc = (fileRes) => {
    setForm((prev) => ({
      ...prev,
      documents: [
        ...(prev.documents || []),
        { id: `DOC-${Date.now().toString().slice(-4)}`, docType: docLabel, ...fileRes, uploadedAt: new Date().toISOString().slice(0, 10) },
      ],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const fullName = buildFullName(form);
    if (!fullName) {
      setActiveSection('personal');
      showToast('Enter First Name and Last Name in Personal Details.', 'error');
      return;
    }

    const gen = generateMemberCredentials(db, entityType, form);
    const finalId = (editingRecord ? (form.idNumber || editingRecord.id) : (form.idNumber || gen.idNumber)).trim().toUpperCase();
    const finalCode = (form.memberCode || gen.memberCode).trim().toUpperCase();
    const finalEmail = (form.email || gen.collegeEmail).trim().toLowerCase();
    const finalPassword = (form.password || gen.defaultPassword).trim();

    if (finalPassword.length < 6) {
      setActiveSection('pay');
      showToast('Default password must be at least 6 characters.', 'error');
      return;
    }

    const emailConflict = db.users.find(
      (u) => u.email.toLowerCase() === finalEmail && !(editingRecord && u.refId === editingRecord.id)
    );
    if (emailConflict) {
      setActiveSection('pay');
      showToast(`Email "${finalEmail}" is already in use. Click Auto-Generate or change the email.`, 'error');
      return;
    }

    const payload = {
      ...form,
      name: fullName,
      idNumber: finalId,
      memberCode: finalCode,
      email: finalEmail,
      password: finalPassword,
      basicPay: form.basicPay === '' ? '' : Number(form.basicPay),
      actualPay: form.actualPay === '' ? '' : Number(form.actualPay),
      isActive: form.isActive !== false,
    };

    onSaved(payload);

    if (!editingRecord) {
      setIssuedBanner({
        name: fullName,
        idNumber: finalId,
        memberCode: finalCode,
        email: finalEmail,
        password: finalPassword,
      });
      setForm(makeDefaultDraft(db, entityType, availableTeacherRoles, availableOfficeRoles, availableWorkerRoles));
      setActiveSection('personal');
    }
  };

  const copyIssued = () => {
    if (!issuedBanner) return;
    const text = `Name: ${issuedBanner.name}\nID Number: ${issuedBanner.idNumber}\nCode: ${issuedBanner.memberCode}\nOfficial Email: ${issuedBanner.email}\nDefault Password: ${issuedBanner.password}`;
    navigator.clipboard?.writeText(text);
    showToast('Credentials copied to clipboard!');
  };

  const renderCustomSelect = ({ label, group, listKey, formField, options, required = false, allowEmpty = true }) => (
    <div className="field">
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <label>{label}{required ? ' *' : ''}</label>
        {canCustomize && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '1px 6px', fontSize: 11 }}
            onClick={() => setShowCustom((p) => ({ ...p, [listKey]: !p[listKey] }))}
          >
            + Custom
          </button>
        )}
      </div>
      <select
        className="select"
        value={form[formField] || ''}
        onChange={(e) => setForm((p) => ({ ...p, [formField]: e.target.value }))}
        required={required}
      >
        {allowEmpty && <option value="">Select {label}...</option>}
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
        {form[formField] && !options.includes(form[formField]) && (
          <option value={form[formField]}>{form[formField]}</option>
        )}
      </select>
      {canCustomize && showCustom[listKey] && (
        <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
          <input
            className="input"
            style={{ padding: '5px 8px', fontSize: 12 }}
            placeholder={`Add custom ${label}...`}
            value={customInputs[listKey] || ''}
            onChange={(e) => setCustomInputs((p) => ({ ...p, [listKey]: e.target.value }))}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={() => addCustomOption(group, listKey, formField)}>
            Add
          </button>
        </div>
      )}
    </div>
  );

  const deptOptions = db.departments.map((d) => d.code);
  const activeTabMeta = TABS.find((t) => t.id === activeSection) || TABS[0];
  const portalRoleList = entityType === 'teacher'
    ? availableTeacherRoles
    : entityType === 'office'
      ? availableOfficeRoles
      : availableWorkerRoles;

  return (
    <div className="stack">
      {issuedBanner && (
        <div className="cred-preview-box">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <div className="row">
              <UserCheck size={17} color="var(--accent)" />
              <strong>{entityLabel} Added &amp; Login Issued — {issuedBanner.name}</strong>
            </div>
            <div className="row">
              <button type="button" className="btn btn-sm btn-primary" onClick={copyIssued}><Copy size={13} /> Copy Credentials</button>
              <button type="button" className="btn btn-sm" onClick={() => setIssuedBanner(null)}>Dismiss</button>
            </div>
          </div>
          <div className="grid-4" style={{ gap: 10, fontSize: 13 }}>
            <div><div className="card-sub">ID Number</div><code>{issuedBanner.idNumber}</code></div>
            <div><div className="card-sub">Member Code</div><code>{issuedBanner.memberCode}</code></div>
            <div><div className="card-sub">Official Login Email</div><strong>{issuedBanner.email}</strong></div>
            <div><div className="card-sub">Default Password</div><code>{issuedBanner.password}</code></div>
          </div>
        </div>
      )}

      <form className="card stack" onSubmit={handleSubmit}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title">
              {editingRecord ? `Edit ${entityLabel} (${editingRecord.id})` : `Register New ${entityLabel}`}
            </div>
            <div className="card-sub">
              Section-based registration workflow (matching Student Admission) — Personal, Service &amp; Roles, Facility/Unit Assignment, Photo/Docs, Bank &amp; Pay Scale.
            </div>
          </div>
          {editingRecord && (
            <button type="button" className="btn btn-sm" onClick={onCancelEdit}>Cancel Edit</button>
          )}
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
                  <div className="field">
                    <label>Title</label>
                    <select className="select" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}>
                      <option>MR.</option><option>MS.</option><option>MRS.</option><option>DR.</option><option>PROF.</option>
                    </select>
                  </div>
                  <div className="field"><label>First Name *</label><input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></div>
                  <div className="field"><label>Middle Name</label><input className="input" value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} /></div>
                  <div className="field"><label>Last Name *</label><input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required /></div>
                  <div className="field"><label>Mobile Number *</label><input className="input" placeholder="+91 ..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
                  <div className="field"><label>Alternate Phone</label><input className="input" placeholder="+91 ..." value={form.altPhone} onChange={(e) => setForm({ ...form, altPhone: e.target.value })} /></div>
                  <div className="field"><label>Personal Email</label><input type="email" className="input" placeholder="personal@email.com" value={form.personalEmail} onChange={(e) => setForm({ ...form, personalEmail: e.target.value })} /></div>
                  <div className="field"><label>Blood Group</label><input className="input" placeholder="e.g. O+, B+, AB-" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} /></div>
                  <div className="field"><label>Date of Birth</label><input type="date" className="input" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
                  <div className="field">
                    <label>Gender</label>
                    <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                      <option>Male</option><option>Female</option><option>Other</option>
                    </select>
                  </div>
                  <div className="field"><label>Qualification</label><input className="input" placeholder="e.g. M.Tech / B.Com / 12th / Heavy Vehicle License" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
                  <div className="field"><label>Experience</label><input className="input" placeholder="e.g. 5 Years / Fresher" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></div>
                  <div className="field"><label>Specialization / Skill</label><input className="input" placeholder="e.g. AI / Accounts / Bus Driving / Catering" value={form.specification} onChange={(e) => setForm({ ...form, specification: e.target.value })} /></div>
                  <div className="field"><label>RFID / Biometric Number</label><input className="input" placeholder="e.g. BIO-1042" value={form.rfidBiometricNo} onChange={(e) => setForm({ ...form, rfidBiometricNo: e.target.value })} /></div>
                  <div className="field"><label>Aadhaar Number</label><input className="input" placeholder="XXXX-XXXX-XXXX" value={form.aadharNo} onChange={(e) => setForm({ ...form, aadharNo: e.target.value })} /></div>
                  {entityType === 'worker' && (
                    <>
                      <div className="field"><label>Driving License / Govt Badge No.</label><input className="input" placeholder="For Bus / Ambulance Drivers or Security" value={form.drivingLicenseNo} onChange={(e) => setForm({ ...form, drivingLicenseNo: e.target.value })} /></div>
                      <div className="field"><label>Emergency Contact Name</label><input className="input" placeholder="Family / Emergency Contact" value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} /></div>
                      <div className="field"><label>Emergency Contact Phone</label><input className="input" placeholder="+91 ..." value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} /></div>
                    </>
                  )}
                  <div className="field" style={{ gridColumn: 'span 3' }}>
                    <label>Residential Address</label>
                    <input className="input" placeholder="Full residential address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </div>
                </div>
              )}

              {/* 2. SERVICE & ROLE ALLOCATION */}
              {activeSection === 'service' && (
                <div className="stack">
                  <div className="grid-3">
                    {renderCustomSelect({ label: 'Staff Category', group: 'service', listKey: 'staffCategories', formField: 'staffCategory', options: serviceOpts.staffCategories, required: true })}
                    {renderCustomSelect({ label: 'Appointment Type', group: 'service', listKey: 'appointmentTypes', formField: 'appointmentType', options: serviceOpts.appointmentTypes, required: true })}
                    {entityType === 'worker'
                      ? renderCustomSelect({ label: 'Duty Shift', group: 'facility', listKey: 'workerShifts', formField: 'workerShift', options: facOpts.workerShifts })
                      : renderCustomSelect({ label: terms.deptLabel, group: 'departments', listKey: 'departments', formField: 'dept', options: deptOptions, required: entityType === 'teacher' })}
                    {renderCustomSelect({ label: 'Designation', group: 'service', listKey: 'designations', formField: 'designation', options: serviceOpts.designations, required: true })}
                    {renderCustomSelect({ label: 'User Type', group: 'service', listKey: 'userTypes', formField: 'userType', options: serviceOpts.userTypes, required: true })}

                    <div className="field">
                      <label>Portal Account Status</label>
                      <div className="status-bar">
                        <button type="button" className={`status-bar-btn ${form.isActive !== false ? 'active-on' : ''}`} onClick={() => setForm({ ...form, isActive: true })}>
                          <CheckCircle2 size={14} /> Active
                        </button>
                        <button type="button" className={`status-bar-btn ${form.isActive === false ? 'active-off' : ''}`} onClick={() => setForm({ ...form, isActive: false })}>
                          <XCircle size={14} /> Off
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="emp-section stack" style={{ gap: 10 }}>
                    <strong>
                      {entityType === 'teacher'
                        ? 'Teachers Portal Role Access (Select One or Multiple — Customizable)'
                        : entityType === 'office'
                          ? 'College Office Portal Role Access (Select One or Multiple — e.g. Accountant + Peon)'
                          : 'College Worker Portal Role Access (Select One or Multiple — Hostel, Mess, Bus, Ambulance, etc.)'}
                    </strong>
                    <div className="row">
                      {portalRoleList.map((rn) => {
                        const active = (form.roles || []).includes(rn);
                        return (
                          <button key={rn} type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => togglePortalRole(rn)}>
                            {active ? '✓ ' : '+ '}{rn}
                          </button>
                        );
                      })}
                    </div>
                    {canCustomize && (
                    <div className="custom-input-row" style={{ maxWidth: 420 }}>
                      <input
                        className="input"
                        placeholder={entityType === 'worker' ? 'Add custom College Worker role (e.g. Night Warden, Electrician)...' : 'Add custom portal role...'}
                        value={customInputs.inlineRole || ''}
                        onChange={(e) => setCustomInputs((p) => ({ ...p, inlineRole: e.target.value }))}
                      />
                      <button type="button" className="btn btn-sm btn-primary" onClick={addInlinePortalRole}>
                        <Plus size={13} /> Add Role
                      </button>
                    </div>
                    )}
                  </div>

                  <div className="grid-2">
                    <div className="field">
                      <label>{entityType === 'worker' ? 'Work Scope / Duty Instructions' : 'Desk / Duty Notes'}</label>
                      <input className="input" placeholder={entityType === 'worker' ? 'e.g. Boys Block A Night Duty / Route 2 Morning & Evening' : 'e.g. Accounts Counter / Block A'} value={form.dutyNotes} onChange={(e) => setForm({ ...form, dutyNotes: e.target.value })} />
                    </div>
                    {entityType === 'worker' && (
                      <div className="field">
                        <label>Worker-Specific Master Rule / Note</label>
                        <input className="input" placeholder="Special instruction or rule override by Master..." value={form.customRulesNote} onChange={(e) => setForm({ ...form, customRulesNote: e.target.value })} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3. FACILITY / WORK ASSIGNMENT */}
              {activeSection === 'facility' && (
                entityType === 'worker' ? (
                  <div className="stack">
                    <div className="alert-panel alert-info">
                      Assign the specific <strong>Hostel Block, Mess Unit, College Bus Route/Vehicle, or Ambulance</strong> managed by this College Worker. Every dropdown is customizable via <strong>+ Custom</strong> or Master Customization Center.
                    </div>
                    <div className="grid-3">
                      {renderCustomSelect({ label: 'Assigned Hostel Block', group: 'facility', listKey: 'hostelBlocks', formField: 'assignedHostelBlock', options: facOpts.hostelBlocks })}
                      {renderCustomSelect({ label: 'Assigned Mess Unit', group: 'facility', listKey: 'messUnits', formField: 'assignedMessUnit', options: facOpts.messUnits })}
                      {renderCustomSelect({ label: 'Assigned Bus Route', group: 'facility', listKey: 'busRoutes', formField: 'assignedBusRoute', options: facOpts.busRoutes })}
                      {renderCustomSelect({ label: 'Assigned Bus Vehicle', group: 'facility', listKey: 'busVehicles', formField: 'assignedVehicleNo', options: facOpts.busVehicles })}
                      {renderCustomSelect({ label: 'Assigned Ambulance Vehicle', group: 'facility', listKey: 'ambulanceVehicles', formField: 'assignedAmbulanceNo', options: facOpts.ambulanceVehicles })}
                      {renderCustomSelect({ label: 'Duty Shift', group: 'facility', listKey: 'workerShifts', formField: 'workerShift', options: facOpts.workerShifts })}
                    </div>
                  </div>
                ) : (
                  <div className="stack">
                    <div className="alert-panel alert-info">
                      Optional: If this {entityType === 'teacher' ? 'Teacher / HOD' : 'Office Staff member'} requires campus <strong>Hostel, Mess, or College Bus</strong> access, enable it below to automatically allot them into the College Worker Portal rosters.
                    </div>

                    <div className="emp-section stack" style={{ gap: 10 }}>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>Hostel / Quarters Access Required?</strong>
                        <div className="status-bar" style={{ width: 170 }}>
                          <button type="button" className={`status-bar-btn ${form.requiresHostel ? 'active-on' : ''}`} onClick={() => setForm({ ...form, requiresHostel: true })}>Yes</button>
                          <button type="button" className={`status-bar-btn ${!form.requiresHostel ? 'active-off' : ''}`} onClick={() => setForm({ ...form, requiresHostel: false })}>No</button>
                        </div>
                      </div>
                      {form.requiresHostel && (
                        <div className="grid-3">
                          {renderCustomSelect({ label: 'Hostel / Quarters Block', group: 'facility', listKey: 'hostelBlocks', formField: 'hostelBlock', options: facOpts.hostelBlocks })}
                          {renderCustomSelect({ label: 'Room Type', group: 'facility', listKey: 'hostelRoomTypes', formField: 'hostelRoomType', options: facOpts.hostelRoomTypes })}
                          <div className="field"><label>Room / Quarter No.</label><input className="input" value={form.hostelRoomNo} onChange={(e) => setForm({ ...form, hostelRoomNo: e.target.value })} /></div>
                        </div>
                      )}
                    </div>

                    <div className="emp-section stack" style={{ gap: 10 }}>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>Campus Mess Access Required?</strong>
                        <div className="status-bar" style={{ width: 170 }}>
                          <button type="button" className={`status-bar-btn ${form.requiresMess ? 'active-on' : ''}`} onClick={() => setForm({ ...form, requiresMess: true })}>Yes</button>
                          <button type="button" className={`status-bar-btn ${!form.requiresMess ? 'active-off' : ''}`} onClick={() => setForm({ ...form, requiresMess: false })}>No</button>
                        </div>
                      </div>
                      {form.requiresMess && (
                        <div className="grid-3">
                          {renderCustomSelect({ label: 'Mess Unit', group: 'facility', listKey: 'messUnits', formField: 'messUnit', options: facOpts.messUnits })}
                          {renderCustomSelect({ label: 'Mess Plan', group: 'facility', listKey: 'messPlans', formField: 'messPlan', options: facOpts.messPlans })}
                          {renderCustomSelect({ label: 'Meal Preference', group: 'facility', listKey: 'mealPreferences', formField: 'mealPreference', options: facOpts.mealPreferences })}
                        </div>
                      )}
                    </div>

                    <div className="emp-section stack" style={{ gap: 10 }}>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <strong>College Bus Access Required?</strong>
                        <div className="status-bar" style={{ width: 170 }}>
                          <button type="button" className={`status-bar-btn ${form.requiresBus ? 'active-on' : ''}`} onClick={() => setForm({ ...form, requiresBus: true })}>Yes</button>
                          <button type="button" className={`status-bar-btn ${!form.requiresBus ? 'active-off' : ''}`} onClick={() => setForm({ ...form, requiresBus: false })}>No</button>
                        </div>
                      </div>
                      {form.requiresBus && (
                        <div className="grid-3">
                          {renderCustomSelect({ label: 'Bus Route', group: 'facility', listKey: 'busRoutes', formField: 'busRoute', options: facOpts.busRoutes })}
                          {renderCustomSelect({ label: 'Bus Vehicle', group: 'facility', listKey: 'busVehicles', formField: 'busVehicle', options: facOpts.busVehicles })}
                          {renderCustomSelect({ label: 'Boarding Stop', group: 'facility', listKey: 'busStops', formField: 'busStop', options: facOpts.busStops })}
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}

              {/* 4. PHOTO, SIGNATURE & DOCUMENTS */}
              {activeSection === 'media' && (
                <div className="stack">
                  <div className="grid-2">
                    <div className="emp-section stack" style={{ alignItems: 'flex-start' }}>
                      <div className="card-title">Passport Photo</div>
                      <div className="photo-preview-box">
                        {form.photoDataUrl ? <img src={form.photoDataUrl} alt="Profile" /> : <span>No Photo<br />Uploaded</span>}
                      </div>
                      <div className="row">
                        <FileUploadButton label="Upload Photo" accept="image/*" onUploaded={(f) => setForm((p) => ({ ...p, photoDataUrl: f.dataUrl, photoName: f.name }))} onError={(m) => showToast(m, 'error')} />
                        {form.photoDataUrl && <button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, photoDataUrl: '', photoName: '' }))}>Remove</button>}
                      </div>
                    </div>

                    <div className="emp-section stack" style={{ alignItems: 'flex-start' }}>
                      <div className="card-title">Signature</div>
                      <div className="sig-preview-box">
                        {form.signatureDataUrl ? <img src={form.signatureDataUrl} alt="Signature" /> : <span>No Signature Uploaded</span>}
                      </div>
                      <div className="row">
                        <FileUploadButton label="Upload Signature" accept="image/*" onUploaded={(f) => setForm((p) => ({ ...p, signatureDataUrl: f.dataUrl, signatureName: f.name }))} onError={(m) => showToast(m, 'error')} />
                        {form.signatureDataUrl && <button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, signatureDataUrl: '', signatureName: '' }))}>Remove</button>}
                      </div>
                    </div>
                  </div>

                  <div className="emp-section stack">
                    <div className="card-title">Documents (Aadhaar, License, Qualification, ID Proof)</div>
                    <div className="row">
                      <input className="input" style={{ maxWidth: 300 }} placeholder="Document Type..." value={docLabel} onChange={(e) => setDocLabel(e.target.value)} />
                      <FileUploadButton label="Upload Document (PDF/Image)" onUploaded={handleAttachDoc} onError={(m) => showToast(m, 'error')} />
                    </div>
                    {(form.documents || []).length > 0 && (
                      <div className="table-wrap">
                        <table>
                          <thead><tr><th>Type</th><th>File</th><th>Date</th><th>Actions</th></tr></thead>
                          <tbody>
                            {form.documents.map((d) => (
                              <tr key={d.id}>
                                <td><span className="badge">{d.docType || 'Document'}</span></td>
                                <td>{d.name}</td>
                                <td>{d.uploadedAt}</td>
                                <td className="row">
                                  <DownloadFileButton fileName={d.name} dataUrl={d.dataUrl} label="Download" />
                                  <button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, documents: p.documents.filter((x) => x.id !== d.id) }))}><Trash2 size={13} /></button>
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

              {/* 5. BANK DETAILS */}
              {activeSection === 'bank' && (
                <div className="grid-3">
                  <div className="field"><label>Bank Name</label><input className="input" placeholder="e.g. State Bank of India" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></div>
                  <div className="field"><label>Account Holder Name</label><input className="input" placeholder="Name as per bank passbook" value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} /></div>
                  <div className="field"><label>Account Number</label><input className="input" value={form.accountNo} onChange={(e) => setForm({ ...form, accountNo: e.target.value })} /></div>
                  <div className="field"><label>IFSC Code</label><input className="input" placeholder="e.g. SBIN0001234" value={form.ifscNo} onChange={(e) => setForm({ ...form, ifscNo: e.target.value.toUpperCase() })} /></div>
                  <div className="field"><label>PAN Number</label><input className="input" placeholder="ABCDE1234F" value={form.panNo} onChange={(e) => setForm({ ...form, panNo: e.target.value.toUpperCase() })} /></div>
                  <div className="field"><label>PF / UAN Number</label><input className="input" value={form.pfNo} onChange={(e) => setForm({ ...form, pfNo: e.target.value })} /></div>
                  <div className="field"><label>ESIC Number</label><input className="input" value={form.esicNo} onChange={(e) => setForm({ ...form, esicNo: e.target.value })} /></div>
                </div>
              )}

              {/* 6. PAY SCALE & CREDENTIALS */}
              {activeSection === 'pay' && (
                <div className="stack">
                  <div className="grid-2">
                    <div className="field"><label>Basic Pay (₹)</label><input type="number" className="input" placeholder="e.g. 25000" value={form.basicPay} onChange={(e) => setForm({ ...form, basicPay: e.target.value })} /></div>
                    <div className="field"><label>Actual Monthly Pay (₹)</label><input type="number" className="input" placeholder="e.g. 30000" value={form.actualPay} onChange={(e) => setForm({ ...form, actualPay: e.target.value })} /></div>
                  </div>

                  <div className="cred-preview-box stack" style={{ gap: 10 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <strong>Portal Login Credentials &amp; Official ID</strong>
                        <div className="card-sub">Auto-generated from details if left blank on save.</div>
                      </div>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAutoGenerate(false)}>
                        <RefreshCw size={13} /> Auto-Generate
                      </button>
                    </div>
                    <div className="grid-4">
                      <div className="field">
                        <label>ID Number</label>
                        <input className="input" placeholder="Auto-generated" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value.toUpperCase() })} disabled={Boolean(editingRecord)} />
                      </div>
                      <div className="field">
                        <label>Member Code</label>
                        <input className="input" placeholder="Auto-generated" value={form.memberCode} onChange={(e) => setForm({ ...form, memberCode: e.target.value.toUpperCase() })} />
                      </div>
                      <div className="field">
                        <label>Official Login Email</label>
                        <input type="email" className="input" placeholder="Auto-generated email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                      </div>
                      <div className="field">
                        <label>Default Password</label>
                        <input className="input" placeholder="Auto-generated pass" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div className="row">
            <button className="btn btn-primary" type="submit">
              <Plus size={15} /> {editingRecord ? `Update ${entityLabel}` : `Save ${entityLabel} & Issue Portal Login`}
            </button>
            {editingRecord && <button type="button" className="btn" onClick={onCancelEdit}>Cancel</button>}
          </div>
          <div className="row">
            {TABS.map((t, idx) => (
              <button key={t.id} type="button" className={`btn btn-sm ${activeSection === t.id ? 'btn-primary' : ''}`} onClick={() => setActiveSection(t.id)}>
                {idx + 1}. {t.label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
