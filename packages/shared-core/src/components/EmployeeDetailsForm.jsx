import React, { useState, useEffect } from 'react';
import { Plus, RefreshCw, CheckCircle2, XCircle, Copy, UserCheck, Trash2 } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getTerminology,
  getServiceOptions,
  getCustomSelectOptions,
  getTeacherRoleNames,
  buildFullName,
  buildTitledName,
  generateMemberCredentials,
} from '../initialData.js';
import { FileUploadButton } from './UI.jsx';
import { MasterSelect } from './CustomizableSelect.jsx';

function makeDefaultDraft(db, entityType, availableTeacherRoles, availableOfficeRoles) {
  const opts = getServiceOptions(db);
  const titleOpts = getCustomSelectOptions(db, 'teacherTitles');
  const firstDept = db.departments[0]?.code || '';
  const firstSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';

  const defaultsByType = {
    teacher: {
      title: titleOpts[0] || 'Dr.',
      staffCategory: opts.staffCategories.find((x) => x.toLowerCase().includes('teaching')) || opts.staffCategories[0] || 'Teaching Staff',
      appointmentType: opts.appointmentTypes[0] || 'Permanent',
      designation: 'Faculty',
      userType: 'Faculty',
      roles: [availableTeacherRoles.includes('Faculty') ? 'Faculty' : (availableTeacherRoles[0] || 'Faculty')],
    },
    office: {
      title: 'Mr.',
      staffCategory: opts.staffCategories.find((x) => x.toLowerCase().includes('non-teaching') || x.toLowerCase().includes('admin')) || opts.staffCategories[1] || 'Non-Teaching Staff',
      appointmentType: opts.appointmentTypes[0] || 'Permanent',
      designation: availableOfficeRoles[0] || 'College Admin',
      userType: availableOfficeRoles[0] || 'College Admin',
      roles: [availableOfficeRoles[0] || 'College Admin'],
    },
    student: {
      title: 'Mr.',
      staffCategory: opts.staffCategories.find((x) => x.toLowerCase().includes('student')) || 'Student / Learner',
      appointmentType: opts.appointmentTypes.find((x) => x.toLowerCase().includes('admission')) || 'Regular Admission',
      designation: 'Student',
      userType: 'Student',
      roles: ['Student'],
    },
  }[entityType];

  return {
    // Section 1: Personal Details
    title: defaultsByType.title,
    firstName: '',
    middleName: '',
    lastName: '',
    address: '',
    phone: '',
    personalEmail: '',
    bloodGroup: '',
    dob: '',
    gender: 'Male',
    qualification: '',
    experience: '',
    specification: '',
    rfidBiometricNo: '',
    aadharNo: '',
    documents: [],

    // Section 2: Service Details (All Customizable with Customize & Remove)
    staffCategory: defaultsByType.staffCategory,
    appointmentType: defaultsByType.appointmentType,
    dept: firstDept,
    designation: defaultsByType.designation,
    userType: defaultsByType.userType,
    roles: defaultsByType.roles,
    extraModules: [],
    dutyNotes: '',

    // Student-specific fallback fields
    semester: firstSem,
    admissionQuota: 'Govt',
    parentName: '',
    parentPhone: '',
    feeTotal: 0,
    feePaid: 0,
    scholarship: 'None',

    // Section 3: Bank Details
    bankName: '',
    accountName: '',
    accountNo: '',
    pfNo: '',
    panNo: '',
    ifscNo: '',
    esicNo: '',

    // Section 4: Pay Scale Details
    basicPay: '',
    actualPay: '',
    isActive: true,

    // Generated Credentials & IDs
    idNumber: '',
    memberCode: '',
    email: '',
    password: '',
  };
}

function hydrateFromExisting(db, entityType, rec, availableTeacherRoles, availableOfficeRoles) {
  const base = makeDefaultDraft(db, entityType, availableTeacherRoles, availableOfficeRoles);
  if (!rec) return base;
  const splitParts = (rec.name || '').trim().split(/\s+/);
  const firstName = rec.firstName ?? splitParts[0] ?? '';
  const lastName = rec.lastName ?? (splitParts.length > 1 ? splitParts[splitParts.length - 1] : '');
  const middleName = rec.middleName ?? (splitParts.length > 2 ? splitParts.slice(1, -1).join(' ') : '');

  const docs = entityType === 'student'
    ? (rec.admissionDocs || rec.documents || [])
    : (rec.documents || []);

  const roles = entityType === 'student'
    ? ['Student']
    : (Array.isArray(rec.roles) && rec.roles.length ? rec.roles : [rec.designation || rec.role || base.roles[0]]);

  return {
    ...base,
    ...rec,
    title: rec.title ?? base.title,
    firstName,
    middleName,
    lastName,
    personalEmail: rec.personalEmail || '',
    experience: rec.experience || rec.experienceYears || '',
    specification: rec.specification || rec.specialization || '',
    qualification: rec.qualification || rec.prevQualification || '',
    documents: docs,
    roles,
    designation: rec.designation || roles[0] || base.designation,
    userType: rec.userType || roles[0] || base.userType,
    isActive: rec.isActive !== false,
    idNumber: rec.idNumber || (entityType === 'student' ? rec.usn : rec.id) || '',
    memberCode: rec.memberCode || '',
    email: rec.email || '',
    password: rec.password || '',
  };
}

export function EmployeeDetailsForm({ entityType, editingRecord, onSaved, onCancelEdit }) {
  const { db, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const availableTeacherRoles = getTeacherRoleNames(db);
  const availableOfficeRoles = (db.officeRoles && db.officeRoles.length)
    ? db.officeRoles.map((r) => r.name)
    : ['College Admin', 'Accountant', 'Peon', 'Clerk', 'Librarian'];

  const [form, setForm] = useState(() => hydrateFromExisting(db, entityType, editingRecord, availableTeacherRoles, availableOfficeRoles));
  const [customRoleInput, setCustomRoleInput] = useState('');
  const [issuedBanner, setIssuedBanner] = useState(null);

  useEffect(() => {
    setForm(hydrateFromExisting(db, entityType, editingRecord, availableTeacherRoles, availableOfficeRoles));
  }, [editingRecord, entityType]);

  const entityLabel = entityType === 'teacher' ? 'Teacher / Faculty' : entityType === 'office' ? 'Office Worker' : 'Student';

  const handleAutoGenerate = (silent = false) => {
    const gen = generateMemberCredentials(db, entityType, form);
    setForm((prev) => ({
      ...prev,
      idNumber: editingRecord ? prev.idNumber : gen.idNumber,
      memberCode: gen.memberCode,
      email: gen.collegeEmail,
      password: gen.defaultPassword,
    }));
    if (!silent) showToast('Generated ID Number, Code, College Email & Default Password from details!');
  };

  const addCustomRoleInline = () => {
    const clean = customRoleInput.trim();
    if (!clean) return;
    if (entityType === 'teacher') {
      if (!availableTeacherRoles.some((r) => r.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          teacherRoles: [
            ...(prev.teacherRoles || []),
            { id: `TROLE-${Date.now().toString().slice(-4)}`, name: clean, description: 'Custom Teacher Role', modules: ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'] },
          ],
        }), `Created custom Teacher Role "${clean}"`);
      }
    } else if (entityType === 'office') {
      if (!availableOfficeRoles.some((r) => r.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          officeRoles: [
            ...(prev.officeRoles || []),
            { id: `ROLE-${Date.now().toString().slice(-4)}`, name: clean, description: 'Custom Office Role', modules: ['admissions'] },
          ],
        }), `Created custom Office Role "${clean}"`);
      }
    }
    setForm((p) => ({
      ...p,
      roles: p.roles.includes(clean) ? p.roles : [...p.roles, clean],
      designation: p.designation || clean,
      userType: p.userType || clean,
    }));
    setCustomRoleInput('');
  };

  const removePortalRoleOption = (roleName) => {
    if (entityType === 'teacher') {
      updateDb((prev) => ({
        ...prev,
        teacherRoles: (prev.teacherRoles || []).filter((r) => r.name !== roleName),
      }), `Removed Teacher Role "${roleName}"`);
    } else if (entityType === 'office') {
      updateDb((prev) => ({
        ...prev,
        officeRoles: (prev.officeRoles || []).filter((r) => r.name !== roleName),
      }), `Removed Office Role "${roleName}"`);
    }
    setForm((p) => ({ ...p, roles: (p.roles || []).filter((r) => r !== roleName) }));
  };

  const togglePortalRole = (roleName) => {
    setForm((p) => {
      const curr = Array.isArray(p.roles) ? p.roles : [];
      const next = curr.includes(roleName) ? curr.filter((r) => r !== roleName) : [...curr, roleName];
      return { ...p, roles: next, designation: next[0] || p.designation, userType: next[0] || p.userType };
    });
  };

  const handleAttachDoc = (fileRes) => {
    setForm((p) => ({
      ...p,
      documents: [...(p.documents || []), { id: `DOC-${Date.now().toString().slice(-4)}`, ...fileRes, uploadedAt: new Date().toISOString().slice(0, 10) }],
    }));
    showToast(`Attached ${fileRes.name}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const fullName = buildFullName(form);
    if (!fullName) {
      showToast('Enter at least First Name.', 'error');
      return;
    }

    const gen = generateMemberCredentials(db, entityType, form);
    const finalIdNumber = (form.idNumber || gen.idNumber).trim().toUpperCase();
    const finalCode = (form.memberCode || gen.memberCode).trim().toUpperCase();
    const finalEmail = (form.email || gen.collegeEmail).trim().toLowerCase();
    const finalPassword = (form.password || gen.defaultPassword).trim();

    if (finalPassword.length < 6) {
      showToast('Default Password must be at least 6 characters.', 'error');
      return;
    }

    const portalKey = entityType === 'office' ? 'college' : entityType;
    const currentRefId = editingRecord
      ? (entityType === 'student' ? editingRecord.usn : editingRecord.id)
      : finalIdNumber;

    const emailConflict = db.users.some(
      (u) => u.email.toLowerCase() === finalEmail && !(u.refId === currentRefId && u.portal === portalKey)
    );
    if (emailConflict) {
      showToast(`College Email "${finalEmail}" is already registered to another user.`, 'error');
      return;
    }

    if (entityType !== 'student' && (!form.roles || form.roles.length === 0)) {
      showToast(`Select at least one ${entityType === 'teacher' ? 'Teacher' : 'Office'} Portal Role.`, 'error');
      return;
    }

    const payload = {
      ...form,
      title: (form.title || '').trim(),
      name: fullName,
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim(),
      lastName: form.lastName.trim(),
      idNumber: finalIdNumber,
      memberCode: finalCode,
      email: finalEmail,
      password: finalPassword,
      dept: (form.dept || (entityType === 'office' ? 'Office' : 'General')).trim(),
      specialization: form.specification,
      experienceYears: form.experience,
      prevQualification: form.qualification,
      basicPay: form.basicPay === '' ? '' : Number(form.basicPay),
      actualPay: form.actualPay === '' ? '' : Number(form.actualPay),
      isActive: form.isActive !== false,
    };

    onSaved(payload);

    setIssuedBanner({
      name: buildTitledName(payload),
      entityLabel,
      idNumber: finalIdNumber,
      memberCode: finalCode,
      email: finalEmail,
      password: finalPassword,
      isActive: payload.isActive,
    });

    if (!editingRecord) {
      setForm(makeDefaultDraft(db, entityType, availableTeacherRoles, availableOfficeRoles));
    }
  };

  const copyIssued = async () => {
    if (!issuedBanner) return;
    const text = [
      `Name: ${issuedBanner.name} (${issuedBanner.entityLabel})`,
      `ID Number: ${issuedBanner.idNumber}`,
      `Employee/Member Code: ${issuedBanner.memberCode}`,
      `College Email: ${issuedBanner.email}`,
      `Default Password: ${issuedBanner.password}`,
      `Status: ${issuedBanner.isActive ? 'Active' : 'Deactivated'}`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    showToast('Copied ID, Code, College Email & Default Password!');
  };

  return (
    <div className="stack">
      {issuedBanner && (
        <div className="cred-preview-box">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <div className="row">
              <UserCheck size={17} color="var(--accent)" />
              <strong>Saved &amp; Issued Credentials — {issuedBanner.name} ({issuedBanner.entityLabel})</strong>
            </div>
            <div className="row">
              <button type="button" className="btn btn-sm btn-primary" onClick={copyIssued}><Copy size={13} /> Copy Credentials</button>
              <button type="button" className="btn btn-sm" onClick={() => setIssuedBanner(null)}>Dismiss</button>
            </div>
          </div>
          <div className="grid-4" style={{ gap: 10, fontSize: 13 }}>
            <div><div className="card-sub">ID Number</div><code>{issuedBanner.idNumber}</code></div>
            <div><div className="card-sub">Code</div><code>{issuedBanner.memberCode}</code></div>
            <div><div className="card-sub">College Email</div><strong>{issuedBanner.email}</strong></div>
            <div><div className="card-sub">Default Password</div><code>{issuedBanner.password}</code></div>
          </div>
        </div>
      )}

      <form className="card stack" onSubmit={handleSubmit}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title">
              {editingRecord ? `Edit ${entityLabel} — Complete 4-Section Employee Record` : `Add New ${entityLabel} — 4-Section Employee Details`}
            </div>
            <div className="card-sub">Fill Personal, Service, Bank, and Pay Scale details to generate ID Number, Code, College Email, and Default Password. Every selection includes Customize &amp; Remove buttons.</div>
          </div>
          {editingRecord && (
            <button type="button" className="btn btn-sm" onClick={onCancelEdit}>Cancel Edit</button>
          )}
        </div>

        {/* SECTION 1: PERSONAL DETAILS */}
        <div className="emp-section">
          <div className="emp-section-head">
            <div className="row">
              <span className="emp-section-num">1</span>
              <span className="card-title">Personal Details</span>
            </div>
            <span className="card-sub">Title, Identity, Contact, Qualification, RFID / Biometric &amp; Aadhaar</span>
          </div>
          <div className="grid-3">
            <MasterSelect
              optionKey="teacherTitles"
              label={entityType === 'teacher' ? 'Teacher Title' : 'Title'}
              value={form.title}
              onChange={(val) => setForm({ ...form, title: val })}
              required={entityType === 'teacher'}
            />
            <div className="field"><label>First Name *</label><input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></div>
            <div className="field"><label>Middle Name</label><input className="input" value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} /></div>
            <div className="field"><label>Last Name *</label><input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required /></div>
            <div className="field"><label>Phone Number *</label><input className="input" placeholder="+91 ..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
            <div className="field"><label>Personal Email</label><input type="email" className="input" placeholder="personal@email.com" value={form.personalEmail} onChange={(e) => setForm({ ...form, personalEmail: e.target.value })} /></div>
            <MasterSelect
              optionKey="bloodGroups"
              label="Blood Group"
              value={form.bloodGroup}
              onChange={(val) => setForm({ ...form, bloodGroup: val })}
            />
            <div className="field"><label>Date of Birth</label><input type="date" className="input" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
            <MasterSelect
              optionKey="genders"
              label="Gender"
              value={form.gender}
              onChange={(val) => setForm({ ...form, gender: val })}
              allowEmpty={false}
            />
            <div className="field"><label>Qualification</label><input className="input" placeholder="e.g. M.Tech / Ph.D / B.Com / 12th" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} /></div>
            <div className="field"><label>Experience</label><input className="input" placeholder="e.g. 5 Years / Fresher" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></div>
            <div className="field"><label>Specification / Specialization</label><input className="input" placeholder="e.g. AI & ML / Cardiology / Accounts" value={form.specification} onChange={(e) => setForm({ ...form, specification: e.target.value })} /></div>
            <div className="field"><label>RFID / Biometric Number</label><input className="input" placeholder="e.g. BIO-1042 / RFID-8821" value={form.rfidBiometricNo} onChange={(e) => setForm({ ...form, rfidBiometricNo: e.target.value })} /></div>
            <div className="field"><label>Aadhaar Number</label><input className="input" placeholder="XXXX-XXXX-XXXX" value={form.aadharNo} onChange={(e) => setForm({ ...form, aadharNo: e.target.value })} /></div>
            <div className="field" style={{ gridColumn: 'span 3' }}><label>Residential Address</label><input className="input" placeholder="Full residential address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          </div>

          <div className="row" style={{ marginTop: 10 }}>
            <FileUploadButton label="Upload Documents (Aadhaar, Qualification, ID Proof)" onUploaded={handleAttachDoc} onError={(m) => showToast(m, 'error')} />
            {(form.documents || []).map((d) => (
              <span key={d.id} className="badge badge-info">
                {d.name}
                <button type="button" className="chip-x-btn" onClick={() => setForm((p) => ({ ...p, documents: p.documents.filter((x) => x.id !== d.id) }))}>×</button>
              </span>
            ))}
          </div>
        </div>

        {/* SECTION 2: SERVICE DETAILS (ALL CUSTOMIZABLE WITH CUSTOMIZE & REMOVE) */}
        <div className="emp-section">
          <div className="emp-section-head">
            <div className="row">
              <span className="emp-section-num">2</span>
              <span className="card-title">Service Details (All Customizable)</span>
            </div>
            <span className="card-sub">Use Customize to add options or Remove to delete options on any selection</span>
          </div>
          <div className="grid-3">
            <MasterSelect optionKey="staffCategories" label="Staff Category" value={form.staffCategory} onChange={(val) => setForm({ ...form, staffCategory: val })} required />
            <MasterSelect optionKey="appointmentTypes" label="Appointment Type" value={form.appointmentType} onChange={(val) => setForm({ ...form, appointmentType: val })} required />
            <MasterSelect optionKey="departments" label={terms.deptLabel} value={form.dept} onChange={(val) => setForm({ ...form, dept: val })} required />
            <MasterSelect optionKey="designations" label="Designation" value={form.designation} onChange={(val) => setForm({ ...form, designation: val })} required />
            <MasterSelect optionKey="userTypes" label="User Type" value={form.userType} onChange={(val) => setForm({ ...form, userType: val })} required />

            {entityType === 'office' && (
              <div className="field"><label>Office Desk / Duty Notes</label><input className="input" placeholder="e.g. Accounts Counter / Block A" value={form.dutyNotes} onChange={(e) => setForm({ ...form, dutyNotes: e.target.value })} /></div>
            )}
          </div>

          {entityType === 'teacher' && (
            <div className="field" style={{ marginTop: 12 }}>
              <label>Teachers Portal Role Access (Select One or Multiple, Customize or Remove Roles):</label>
              <div className="row">
                {availableTeacherRoles.map((rn) => {
                  const active = (form.roles || []).includes(rn);
                  return (
                    <span key={rn} className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
                      <button type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => togglePortalRole(rn)}>
                        {active ? '✓ ' : '+ '}{rn}
                      </button>
                      <button type="button" className="btn btn-xs btn-danger" title={`Remove role ${rn}`} onClick={() => removePortalRoleOption(rn)}>
                        <Trash2 size={11} />
                      </button>
                    </span>
                  );
                })}
              </div>
              <div className="row" style={{ marginTop: 6 }}>
                <input className="input" style={{ maxWidth: 260 }} placeholder="Customize: add Teacher Portal role..." value={customRoleInput} onChange={(e) => setCustomRoleInput(e.target.value)} />
                <button type="button" className="btn btn-sm btn-primary" onClick={addCustomRoleInline}><Plus size={13} /> Customize Add Role</button>
              </div>
            </div>
          )}

          {entityType === 'office' && (
            <div className="field" style={{ marginTop: 12 }}>
              <label>College Office Portal Role Access (Select One or Multiple — Customize or Remove Roles):</label>
              <div className="row">
                {availableOfficeRoles.map((rn) => {
                  const active = (form.roles || []).includes(rn);
                  return (
                    <span key={rn} className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
                      <button type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => togglePortalRole(rn)}>
                        {active ? '✓ ' : '+ '}{rn}
                      </button>
                      <button type="button" className="btn btn-xs btn-danger" title={`Remove role ${rn}`} onClick={() => removePortalRoleOption(rn)}>
                        <Trash2 size={11} />
                      </button>
                    </span>
                  );
                })}
              </div>
              <div className="row" style={{ marginTop: 6 }}>
                <input className="input" style={{ maxWidth: 260 }} placeholder="Customize: add Office Portal role..." value={customRoleInput} onChange={(e) => setCustomRoleInput(e.target.value)} />
                <button type="button" className="btn btn-sm btn-primary" onClick={addCustomRoleInline}><Plus size={13} /> Customize Add Role</button>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 3: BANK DETAILS */}
        <div className="emp-section">
          <div className="emp-section-head">
            <div className="row">
              <span className="emp-section-num">3</span>
              <span className="card-title">Bank Details</span>
            </div>
            <span className="card-sub">Bank Account, PF, PAN, IFSC &amp; ESIC / ESCI</span>
          </div>
          <div className="grid-3">
            <div className="field"><label>Bank Name</label><input className="input" placeholder="e.g. State Bank of India" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></div>
            <div className="field"><label>Account Name (Holder Name)</label><input className="input" placeholder="Name as per bank passbook" value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} /></div>
            <div className="field"><label>Account Number</label><input className="input" placeholder="Bank Account No." value={form.accountNo} onChange={(e) => setForm({ ...form, accountNo: e.target.value })} /></div>
            <div className="field"><label>PF No (Provident Fund)</label><input className="input" placeholder="e.g. KA/BLG/0012345/000/0001" value={form.pfNo} onChange={(e) => setForm({ ...form, pfNo: e.target.value })} /></div>
            <div className="field"><label>PAN No</label><input className="input" placeholder="e.g. ABCDE1234F" value={form.panNo} onChange={(e) => setForm({ ...form, panNo: e.target.value.toUpperCase() })} /></div>
            <div className="field"><label>IFSC No</label><input className="input" placeholder="e.g. SBIN0001234" value={form.ifscNo} onChange={(e) => setForm({ ...form, ifscNo: e.target.value.toUpperCase() })} /></div>
            <div className="field"><label>ESIC / ESCI No</label><input className="input" placeholder="Employee State Insurance No." value={form.esicNo} onChange={(e) => setForm({ ...form, esicNo: e.target.value })} /></div>
          </div>
        </div>

        {/* SECTION 4: PAY SCALE DETAILS + ACTIVATE / DEACTIVATE BAR */}
        <div className="emp-section">
          <div className="emp-section-head">
            <div className="row">
              <span className="emp-section-num">4</span>
              <span className="card-title">Pay Scale Details &amp; Account Status</span>
            </div>
            <span className="card-sub">Basic Pay, Actual Pay &amp; Activate / Deactivate Control Bar</span>
          </div>
          <div className="grid-3" style={{ alignItems: 'end' }}>
            <div className="field">
              <label>Basic Pay (₹)</label>
              <input type="number" min="0" className="input" placeholder="e.g. 45000" value={form.basicPay} onChange={(e) => setForm({ ...form, basicPay: e.target.value })} />
            </div>
            <div className="field">
              <label>Actual Pay (₹)</label>
              <input type="number" min="0" className="input" placeholder="e.g. 58500" value={form.actualPay} onChange={(e) => setForm({ ...form, actualPay: e.target.value })} />
            </div>
            <div className="field">
              <label>Activate &amp; Deactivate Bar (Controls Portal Login)</label>
              <div className="status-bar">
                <button
                  type="button"
                  className={`status-bar-btn ${form.isActive !== false ? 'active-on' : ''}`}
                  onClick={() => setForm({ ...form, isActive: true })}
                >
                  <CheckCircle2 size={14} /> Activate
                </button>
                <button
                  type="button"
                  className={`status-bar-btn ${form.isActive === false ? 'active-off' : ''}`}
                  onClick={() => setForm({ ...form, isActive: false })}
                >
                  <XCircle size={14} /> Deactivate
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* GENERATED ID NUMBER, CODE, COLLEGE EMAIL & DEFAULT PASSWORD */}
        <div className="cred-preview-box stack" style={{ gap: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong style={{ fontSize: 14 }}>Issued ID Number, Code, College Email &amp; Default Password</strong>
              <div className="card-sub">Click "Auto-Generate from Details" (or leave blank on save to auto-generate automatically).</div>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAutoGenerate(false)}>
              <RefreshCw size={13} /> Auto-Generate from Details
            </button>
          </div>
          <div className="grid-4">
            <div className="field">
              <label>Employee ID Number</label>
              <input className="input" placeholder="Auto-generated on save" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value.toUpperCase() })} disabled={Boolean(editingRecord)} />
            </div>
            <div className="field">
              <label>Employee / Member Code</label>
              <input className="input" placeholder="Auto-generated code" value={form.memberCode} onChange={(e) => setForm({ ...form, memberCode: e.target.value.toUpperCase() })} />
            </div>
            <div className="field">
              <label>College Login Email</label>
              <input type="email" className="input" placeholder="Auto-generated college email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label>Default Login Password</label>
              <input className="input" placeholder="Auto-generated default pass" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="row">
          <button className="btn btn-primary" type="submit">
            <Plus size={15} /> {editingRecord ? `Update ${entityLabel} Record` : `Save ${entityLabel} & Issue ID / Login`}
          </button>
          {editingRecord && (
            <button type="button" className="btn" onClick={onCancelEdit}>Cancel</button>
          )}
        </div>
      </form>
    </div>
  );
}
