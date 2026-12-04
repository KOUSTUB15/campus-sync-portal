import React, { useState, useEffect } from 'react';
import { Plus, Save, RotateCcw } from 'lucide-react';
import {
  useCampusStore,
  EDUCATION_FIELDS,
  DEFAULT_SERVICE_OPTIONS,
  DEFAULT_ADMISSION_OPTIONS,
  DEFAULT_OFFICE_ROLE_TEMPLATES,
  DEFAULT_TEACHER_ROLE_TEMPLATES,
  getTerminology,
  getServiceOptions,
  getAdmissionOptions,
  PageHeader,
} from '@campus/shared-core';

export default function CustomizationCenter() {
  const { db, updateDb } = useCampusStore();
  const terms = getTerminology(db);
  const serviceOpts = getServiceOptions(db);
  const admissionOpts = getAdmissionOptions(db);

  // Section 1: Terminology & Academic Labels
  const [termDraft, setTermDraft] = useState({ ...terms });
  const [semDraft, setSemDraft] = useState('');

  useEffect(() => {
    setTermDraft({ ...getTerminology(db) });
  }, [db.masterSettings.educationField]);

  // Section 2: Departments / Basic Courses
  const [deptDraft, setDeptDraft] = useState({ code: '', name: '' });

  // Section 3: Employee Service Details (Teachers & Office Staff)
  const [serviceDraft, setServiceDraft] = useState({
    staffCategories: '',
    appointmentTypes: '',
    designations: '',
    userTypes: '',
  });

  // Section 4: Student Admission Dropdown Options
  const [admissionDraft, setAdmissionDraft] = useState({
    admissionQuotas: '',
    admissionTypes: '',
    motherTongues: '',
    nationalities: '',
    careerGoals: '',
  });

  // Section 5 & 6: Quick Role Customization & Timetable Slots
  const [quickRole, setQuickRole] = useState({ teacherRole: '', officeRole: '' });
  const [slotDraft, setSlotDraft] = useState('');

  const saveTerminology = (e) => {
    e.preventDefault();
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        terminology: { ...termDraft },
      },
    }), 'Custom field labels synced across all 4 portals!');
  };

  const applyFieldPreset = (fieldKey) => {
    const preset = EDUCATION_FIELDS[fieldKey] || EDUCATION_FIELDS.Engineering;
    const nextTerms = {
      idLabel: preset.idLabel,
      deptLabel: preset.deptLabel,
      termLabel: preset.termLabel,
      subjectLabel: preset.subjectLabel,
      practicalLabel: preset.practicalLabel,
      projectLabel: preset.projectLabel,
    };
    setTermDraft(nextTerms);
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        educationField: fieldKey,
        terminology: nextTerms,
        semesters: [...preset.semesters],
        activeSemester: preset.semesters[0],
      },
    }), `Applied ${preset.label} customization preset!`);
  };

  const addSemester = () => {
    const val = semDraft.trim();
    if (!val) return;
    const curr = db.masterSettings.semesters || [];
    if (curr.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        semesters: [...(prev.masterSettings.semesters || []), val],
      },
    }), `Added "${val}" to ${terms.termLabel} list`);
    setSemDraft('');
  };

  const removeSemester = (val) => {
    const curr = db.masterSettings.semesters || [];
    if (curr.length <= 1) return;
    updateDb((prev) => {
      const next = (prev.masterSettings.semesters || []).filter((x) => x !== val);
      return {
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          semesters: next,
          activeSemester: next.includes(prev.masterSettings.activeSemester)
            ? prev.masterSettings.activeSemester
            : next[0],
        },
      };
    }, `Removed "${val}"`);
  };

  const addDepartment = (e) => {
    e.preventDefault();
    const code = deptDraft.code.trim().toUpperCase();
    const name = deptDraft.name.trim();
    if (!code || !name) return;
    if (db.departments.some((d) => d.code.toUpperCase() === code)) return;
    updateDb((prev) => ({
      ...prev,
      departments: [...prev.departments, { id: `DEPT-${Date.now().toString().slice(-4)}`, code, name }],
    }), `Added ${terms.deptLabel} "${code}"`);
    setDeptDraft({ code: '', name: '' });
  };

  const removeDepartment = (id) => {
    updateDb((prev) => ({
      ...prev,
      departments: prev.departments.filter((d) => d.id !== id),
    }), `${terms.deptLabel} removed`);
  };

  const addServiceOption = (key) => {
    const val = (serviceDraft[key] || '').trim();
    if (!val) return;
    const list = serviceOpts[key] || [];
    if (list.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        serviceOptions: { ...getServiceOptions(prev), [key]: [...list, val] },
      },
    }), `Added "${val}"`);
    setServiceDraft((p) => ({ ...p, [key]: '' }));
  };

  const removeServiceOption = (key, val) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        serviceOptions: {
          ...getServiceOptions(prev),
          [key]: (getServiceOptions(prev)[key] || []).filter((x) => x !== val),
        },
      },
    }), `Removed "${val}"`);
  };

  const resetServiceDefaults = () => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        serviceOptions: { ...DEFAULT_SERVICE_OPTIONS },
      },
    }), 'Restored default Employee Service Details options');
  };

  const addAdmissionOption = (key) => {
    const val = (admissionDraft[key] || '').trim();
    if (!val) return;
    const list = admissionOpts[key] || [];
    if (list.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        admissionOptions: { ...getAdmissionOptions(prev), [key]: [...list, val] },
      },
    }), `Added "${val}"`);
    setAdmissionDraft((p) => ({ ...p, [key]: '' }));
  };

  const removeAdmissionOption = (key, val) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        admissionOptions: {
          ...getAdmissionOptions(prev),
          [key]: (getAdmissionOptions(prev)[key] || []).filter((x) => x !== val),
        },
      },
    }), `Removed "${val}"`);
  };

  const resetAdmissionDefaults = () => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        admissionOptions: { ...DEFAULT_ADMISSION_OPTIONS },
      },
    }), 'Restored default Student Admission options');
  };

  const addQuickTeacherRole = () => {
    const clean = quickRole.teacherRole.trim();
    if (!clean) return;
    if ((db.teacherRoles || []).some((r) => r.name.toLowerCase() === clean.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      teacherRoles: [
        {
          id: `TROLE-${Date.now().toString().slice(-4)}`,
          name: clean,
          description: 'Custom Teacher Role',
          modules: ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'],
        },
        ...(prev.teacherRoles || []),
      ],
    }), `Added custom Teacher Role "${clean}"`);
    setQuickRole((p) => ({ ...p, teacherRole: '' }));
  };

  const addQuickOfficeRole = () => {
    const clean = quickRole.officeRole.trim();
    if (!clean) return;
    if ((db.officeRoles || []).some((r) => r.name.toLowerCase() === clean.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      officeRoles: [
        {
          id: `ROLE-${Date.now().toString().slice(-4)}`,
          name: clean,
          description: 'Custom Office Role',
          modules: ['admissions'],
        },
        ...(prev.officeRoles || []),
      ],
    }), `Added custom Office Role "${clean}"`);
    setQuickRole((p) => ({ ...p, officeRole: '' }));
  };

  const loadStandardRoles = (type) => {
    if (type === 'teacher') {
      updateDb((prev) => {
        const existing = new Set((prev.teacherRoles || []).map((r) => r.name.toLowerCase()));
        const additions = DEFAULT_TEACHER_ROLE_TEMPLATES
          .filter((t) => !existing.has(t.name.toLowerCase()))
          .map((t, i) => ({ id: `TROLE-STD-${Date.now().toString().slice(-3)}-${i}`, ...t }));
        return { ...prev, teacherRoles: [...(prev.teacherRoles || []), ...additions] };
      }, 'Loaded Standard Teacher Roles');
    } else {
      updateDb((prev) => {
        const existing = new Set((prev.officeRoles || []).map((r) => r.name.toLowerCase()));
        const additions = DEFAULT_OFFICE_ROLE_TEMPLATES
          .filter((t) => !existing.has(t.name.toLowerCase()))
          .map((t, i) => ({ id: `ROLE-STD-${Date.now().toString().slice(-3)}-${i}`, ...t }));
        return { ...prev, officeRoles: [...(prev.officeRoles || []), ...additions] };
      }, 'Loaded Standard Office Roles');
    }
  };

  const addTimetableSlot = () => {
    const val = slotDraft.trim();
    if (!val) return;
    const slots = db.timetable?.slots || [];
    if (slots.includes(val)) return;
    updateDb((prev) => ({
      ...prev,
      timetable: { ...prev.timetable, slots: [...(prev.timetable?.slots || []), val] },
    }), `Added timetable slot "${val}"`);
    setSlotDraft('');
  };

  const removeTimetableSlot = (slot) => {
    updateDb((prev) => ({
      ...prev,
      timetable: { ...prev.timetable, slots: (prev.timetable?.slots || []).filter((s) => s !== slot) },
    }), `Removed slot "${slot}"`);
  };

  return (
    <div className="stack">
      <PageHeader
        title="Master Customization Center"
        subtitle="All portal customization controls organized by section — customize labels, dropdown lists, roles, and timetable periods in one place."
      />

      {/* SECTION 1: INSTITUTION & FIELD TERMINOLOGY */}
      <form className="card custom-section-card stack" onSubmit={saveTerminology}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row">
            <span className="emp-section-num">1</span>
            <div>
              <div className="card-title">Section: Institution Field &amp; Academic Terminology</div>
              <div className="card-sub">Switch education preset or rename labels used across all 4 portals</div>
            </div>
          </div>
          <button className="btn btn-primary btn-sm" type="submit"><Save size={14} /> Save Labels</button>
        </div>

        <div className="row">
          {Object.entries(EDUCATION_FIELDS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              className={`btn btn-sm ${db.masterSettings.educationField === key ? 'btn-primary' : ''}`}
              onClick={() => applyFieldPreset(key)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid-3">
          <div className="field">
            <label>Student ID Label</label>
            <input className="input" value={termDraft.idLabel} onChange={(e) => setTermDraft({ ...termDraft, idLabel: e.target.value })} />
          </div>
          <div className="field">
            <label>Department / Course Label</label>
            <input className="input" value={termDraft.deptLabel} onChange={(e) => setTermDraft({ ...termDraft, deptLabel: e.target.value })} />
          </div>
          <div className="field">
            <label>Year / Semester / Phase Label</label>
            <input className="input" value={termDraft.termLabel} onChange={(e) => setTermDraft({ ...termDraft, termLabel: e.target.value })} />
          </div>
          <div className="field">
            <label>Subject Label</label>
            <input className="input" value={termDraft.subjectLabel} onChange={(e) => setTermDraft({ ...termDraft, subjectLabel: e.target.value })} />
          </div>
          <div className="field">
            <label>Practical / Lab Label</label>
            <input className="input" value={termDraft.practicalLabel} onChange={(e) => setTermDraft({ ...termDraft, practicalLabel: e.target.value })} />
          </div>
          <div className="field">
            <label>Project Label</label>
            <input className="input" value={termDraft.projectLabel} onChange={(e) => setTermDraft({ ...termDraft, projectLabel: e.target.value })} />
          </div>
        </div>

        <div className="emp-section stack" style={{ gap: 8 }}>
          <strong>{terms.termLabel}s / Years / Standards List</strong>
          <div className="custom-input-row">
            <input
              className="input"
              placeholder={`Add ${terms.termLabel} (e.g. 1st Year, 9th Sem, Internship)...`}
              value={semDraft}
              onChange={(e) => setSemDraft(e.target.value)}
            />
            <button type="button" className="btn btn-sm btn-primary" onClick={addSemester}>
              <Plus size={13} /> Add
            </button>
          </div>
          <div className="custom-chip-list">
            {(db.masterSettings.semesters || []).map((sem) => (
              <span key={sem} className="custom-chip">
                {sem}
                <button type="button" className="custom-chip-remove" title="Remove" onClick={() => removeSemester(sem)}>×</button>
              </span>
            ))}
          </div>
        </div>
      </form>

      {/* SECTION 2: DEPARTMENTS / BASIC COURSES */}
      <div className="card custom-section-card stack">
        <div className="row">
          <span className="emp-section-num">2</span>
          <div>
            <div className="card-title">Section: {terms.deptLabel}s / Basic Courses</div>
            <div className="card-sub">Used in Student Admission, Employee Forms, Subjects, Batches, and Reports</div>
          </div>
        </div>

        <form className="grid-3" onSubmit={addDepartment}>
          <input
            className="input"
            placeholder="Short Code (e.g. CSE, MBBS, BCOM)"
            value={deptDraft.code}
            onChange={(e) => setDeptDraft({ ...deptDraft, code: e.target.value })}
            required
          />
          <input
            className="input"
            placeholder={`Full ${terms.deptLabel} Name`}
            value={deptDraft.name}
            onChange={(e) => setDeptDraft({ ...deptDraft, name: e.target.value })}
            required
          />
          <button type="submit" className="btn btn-primary"><Plus size={14} /> Add {terms.deptLabel}</button>
        </form>

        <div className="custom-chip-list">
          {db.departments.length === 0 ? (
            <span className="card-sub">No {terms.deptLabel.toLowerCase()}s added yet.</span>
          ) : (
            db.departments.map((d) => (
              <span key={d.id} className="custom-chip">
                <strong>{d.code}</strong> — {d.name}
                <button type="button" className="custom-chip-remove" title="Remove" onClick={() => removeDepartment(d.id)}>×</button>
              </span>
            ))
          )}
        </div>
      </div>

      {/* SECTION 3: EMPLOYEE SERVICE DETAILS */}
      <div className="card custom-section-card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row">
            <span className="emp-section-num">3</span>
            <div>
              <div className="card-title">Section: Teachers &amp; Office Staff — Service Details Lists</div>
              <div className="card-sub">Customize dropdown options inside the 4-section Employee Details form</div>
            </div>
          </div>
          <button type="button" className="btn btn-sm" onClick={resetServiceDefaults}>
            <RotateCcw size={13} /> Reset Defaults
          </button>
        </div>

        <div className="grid-2">
          {[
            { key: 'staffCategories', label: 'Staff Categories' },
            { key: 'appointmentTypes', label: 'Appointment Types' },
            { key: 'designations', label: 'Designations' },
            { key: 'userTypes', label: 'User Types' },
          ].map(({ key, label }) => (
            <div key={key} className="emp-section stack" style={{ gap: 8 }}>
              <strong>{label}</strong>
              <div className="custom-input-row">
                <input
                  className="input"
                  placeholder={`Add new ${label.slice(0, -1)}...`}
                  value={serviceDraft[key]}
                  onChange={(e) => setServiceDraft((p) => ({ ...p, [key]: e.target.value }))}
                />
                <button type="button" className="btn btn-sm btn-primary" onClick={() => addServiceOption(key)}>
                  <Plus size={13} /> Add
                </button>
              </div>
              <div className="custom-chip-list">
                {(serviceOpts[key] || []).map((val) => (
                  <span key={val} className="custom-chip">
                    {val}
                    <button type="button" className="custom-chip-remove" title="Remove" onClick={() => removeServiceOption(key, val)}>×</button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 4: STUDENT ADMISSION DETAILS */}
      <div className="card custom-section-card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row">
            <span className="emp-section-num">4</span>
            <div>
              <div className="card-title">Section: Student Admission — Dropdown Customizations</div>
              <div className="card-sub">Manage Admission Quotas, Admission Types, Mother Tongues, Nationalities &amp; Career Goals</div>
            </div>
          </div>
          <button type="button" className="btn btn-sm" onClick={resetAdmissionDefaults}>
            <RotateCcw size={13} /> Reset Defaults
          </button>
        </div>

        <div className="grid-2">
          {[
            { key: 'admissionQuotas', label: 'Admission Quotas' },
            { key: 'admissionTypes', label: 'Admission Types' },
            { key: 'motherTongues', label: 'Mother Tongues' },
            { key: 'nationalities', label: 'Nationalities' },
            { key: 'careerGoals', label: 'Career Goals' },
          ].map(({ key, label }) => (
            <div key={key} className="emp-section stack" style={{ gap: 8 }}>
              <strong>{label}</strong>
              <div className="custom-input-row">
                <input
                  className="input"
                  placeholder={`Add new option to ${label}...`}
                  value={admissionDraft[key]}
                  onChange={(e) => setAdmissionDraft((p) => ({ ...p, [key]: e.target.value }))}
                />
                <button type="button" className="btn btn-sm btn-primary" onClick={() => addAdmissionOption(key)}>
                  <Plus size={13} /> Add
                </button>
              </div>
              <div className="custom-chip-list">
                {(admissionOpts[key] || []).map((val) => (
                  <span key={val} className="custom-chip">
                    {val}
                    <button type="button" className="custom-chip-remove" title="Remove" onClick={() => removeAdmissionOption(key, val)}>×</button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 5: TEACHER ROLES & OFFICE ROLES */}
      <div className="card custom-section-card stack">
        <div className="row">
          <span className="emp-section-num">5</span>
          <div>
            <div className="card-title">Section: Custom Teacher Roles &amp; Office Roles</div>
            <div className="card-sub">Quickly add, load standard presets, or remove portal roles (edit module permissions in Office &amp; Teacher Roles)</div>
          </div>
        </div>

        <div className="grid-2">
          <div className="emp-section stack" style={{ gap: 8 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>Teacher Portal Roles ({(db.teacherRoles || []).length})</strong>
              <button type="button" className="btn btn-sm" onClick={() => loadStandardRoles('teacher')}>Load Standard</button>
            </div>
            <div className="custom-input-row">
              <input
                className="input"
                placeholder="New Teacher Role (e.g. Proctor, Clinical Guide)..."
                value={quickRole.teacherRole}
                onChange={(e) => setQuickRole((p) => ({ ...p, teacherRole: e.target.value }))}
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={addQuickTeacherRole}><Plus size={13} /> Add</button>
            </div>
            <div className="custom-chip-list">
              {(db.teacherRoles || []).map((r) => (
                <span key={r.id} className="custom-chip">
                  {r.name}
                  <button
                    type="button"
                    className="custom-chip-remove"
                    title="Remove"
                    onClick={() => updateDb((prev) => ({ ...prev, teacherRoles: (prev.teacherRoles || []).filter((x) => x.id !== r.id) }), `Removed "${r.name}"`)}
                  >×</button>
                </span>
              ))}
            </div>
          </div>

          <div className="emp-section stack" style={{ gap: 8 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>Office / College Portal Roles ({(db.officeRoles || []).length})</strong>
              <button type="button" className="btn btn-sm" onClick={() => loadStandardRoles('office')}>Load Standard</button>
            </div>
            <div className="custom-input-row">
              <input
                className="input"
                placeholder="New Office Role (e.g. Warden, Exam Clerk)..."
                value={quickRole.officeRole}
                onChange={(e) => setQuickRole((p) => ({ ...p, officeRole: e.target.value }))}
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={addQuickOfficeRole}><Plus size={13} /> Add</button>
            </div>
            <div className="custom-chip-list">
              {(db.officeRoles || []).map((r) => (
                <span key={r.id} className="custom-chip">
                  {r.name}
                  <button
                    type="button"
                    className="custom-chip-remove"
                    title="Remove"
                    onClick={() => updateDb((prev) => ({ ...prev, officeRoles: (prev.officeRoles || []).filter((x) => x.id !== r.id) }), `Removed "${r.name}"`)}
                  >×</button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 6: TIMETABLE TIME SLOTS */}
      <div className="card custom-section-card stack">
        <div className="row">
          <span className="emp-section-num">6</span>
          <div>
            <div className="card-title">Section: Timetable Period / Time Slots</div>
            <div className="card-sub">Customize class period timings shown across Master, HOD, Faculty &amp; Student timetables</div>
          </div>
        </div>
        <div className="custom-input-row" style={{ maxWidth: 420 }}>
          <input
            className="input"
            placeholder="e.g. 04:00 - 05:00"
            value={slotDraft}
            onChange={(e) => setSlotDraft(e.target.value)}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={addTimetableSlot}>
            <Plus size={13} /> Add Slot
          </button>
        </div>
        <div className="custom-chip-list">
          {(db.timetable?.slots || []).map((slot) => (
            <span key={slot} className="custom-chip">
              {slot}
              <button type="button" className="custom-chip-remove" title="Remove" onClick={() => removeTimetableSlot(slot)}>×</button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
