import React, { useState, useEffect } from 'react';
import { Plus, Save, RotateCcw, Sliders, ChevronDown, ChevronUp } from 'lucide-react';
import {
  useCampusStore,
  EDUCATION_FIELDS,
  DEFAULT_SERVICE_OPTIONS,
  DEFAULT_ADMISSION_OPTIONS,
  DEFAULT_FACILITY_OPTIONS,
  DEFAULT_OFFICE_ROLE_TEMPLATES,
  DEFAULT_TEACHER_ROLE_TEMPLATES,
  DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES,
  getTerminology,
  getServiceOptions,
  getAdmissionOptions,
  getFacilityOptions,
  PageHeader,
} from '@campus/shared-core';

const ALL_SECTION_IDS = ['terminology', 'departments', 'service', 'admission', 'roles', 'timetable', 'facilities'];

const FACILITY_CUSTOM_FIELDS = [
  { key: 'hostelBlocks', label: 'Hostel Blocks' },
  { key: 'hostelRoomTypes', label: 'Hostel Room Types' },
  { key: 'messUnits', label: 'Mess Units' },
  { key: 'messPlans', label: 'Mess Plans' },
  { key: 'mealPreferences', label: 'Meal Preferences / Diets' },
  { key: 'mealSlots', label: 'Daily Meal Slots' },
  { key: 'busRoutes', label: 'College Bus Routes' },
  { key: 'busVehicles', label: 'Bus Vehicle Numbers' },
  { key: 'busStops', label: 'Bus Pickup / Boarding Stops' },
  { key: 'ambulanceVehicles', label: 'Ambulance Vehicles' },
  { key: 'workerShifts', label: 'Worker Duty Shifts' },
  { key: 'ruleDomains', label: 'Rule Categories / Domains' },
  { key: 'grievanceCategories', label: 'Helpdesk / Grievance Categories' },
  { key: 'eventCategories', label: 'Campus Event Categories' },
  { key: 'vehicleTypes', label: 'Vehicle Types (Bus / Ambulance / Van)' },
  { key: 'fuelTypes', label: 'Vehicle Fuel Types' },
  { key: 'maintenanceTypes', label: 'Vehicle Maintenance Types' },
  { key: 'vehicleStatuses', label: 'Vehicle Statuses' },
  { key: 'buildingTypes', label: 'College Building Types' },
  { key: 'spaceTypes', label: 'Classroom / Lab / Space Types' },
  { key: 'buildingAmenities', label: 'Building & Hostel Amenities' },
  { key: 'requestCategories', label: 'Portal Update Request Categories' },
  { key: 'holidayLeaveTypes', label: 'Hostel Holiday Leave Types' },
  { key: 'certificateTypes', label: 'Student Certificate Types' },
  { key: 'subjectTypes', label: 'Subject Types (Theory / Lab / Elective)' },
  { key: 'creditOptions', label: 'Subject Credit Values' },
  { key: 'bookCategories', label: 'Library Book Categories' },
  { key: 'calendarCategories', label: 'Semester Calendar Categories' },
  { key: 'financeTypes', label: 'Finance / Ledger Entry Types' },
  { key: 'paymentModes', label: 'Fee / Payment Modes' },
  { key: 'examTypes', label: 'Examination Types' },
  { key: 'hostelCategories', label: 'Hostel Categories' },
  { key: 'maintenanceIssues', label: 'Building Maintenance Issue Types' },
  { key: 'rulePriorities', label: 'Rule Enforcement Priorities' },
  { key: 'noticeAudiences', label: 'Global Notice Audiences' },
  { key: 'titles', label: 'Name Titles (MR./MS./DR./PROF.)' },
  { key: 'genders', label: 'Gender Options' },
  { key: 'bloodGroups', label: 'Blood Group Options' },
];

export default function CustomizationCenter() {
  const { db, updateDb } = useCampusStore();
  const terms = getTerminology(db);
  const serviceOpts = getServiceOptions(db);
  const admissionOpts = getAdmissionOptions(db);
  const facilityOpts = getFacilityOptions(db);

  const [openSections, setOpenSections] = useState({ terminology: true });
  const [focusedSub, setFocusedSub] = useState('');

  const [termDraft, setTermDraft] = useState({ ...terms });
  const [semDraft, setSemDraft] = useState('');
  const [deptDraft, setDeptDraft] = useState({ code: '', name: '' });
  const [serviceDraft, setServiceDraft] = useState({
    staffCategories: '',
    appointmentTypes: '',
    designations: '',
    userTypes: '',
  });
  const [admissionDraft, setAdmissionDraft] = useState({
    admissionQuotas: '',
    admissionTypes: '',
    motherTongues: '',
    nationalities: '',
    careerGoals: '',
  });
  const [facilityDraft, setFacilityDraft] = useState({});
  const [quickRole, setQuickRole] = useState({ teacherRole: '', officeRole: '', workerRole: '' });
  const [slotDraft, setSlotDraft] = useState('');

  useEffect(() => {
    setTermDraft({ ...getTerminology(db) });
  }, [db.masterSettings.educationField]);

  const toggleSection = (id) => setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  const openSectionFocus = (sectionId, subKey = '') => {
    setOpenSections((prev) => ({ ...prev, [sectionId]: true }));
    setFocusedSub(subKey);
  };
  const expandAll = () => {
    const next = {};
    ALL_SECTION_IDS.forEach((id) => { next[id] = true; });
    setOpenSections(next);
  };
  const collapseAll = () => {
    setOpenSections({});
    setFocusedSub('');
  };

  const saveTerminology = (e) => {
    e.preventDefault();
    updateDb((prev) => ({
      ...prev,
      masterSettings: { ...prev.masterSettings, terminology: { ...termDraft } },
    }), 'Custom field labels synced across all 5 portals!');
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
      masterSettings: { ...prev.masterSettings, semesters: [...(prev.masterSettings.semesters || []), val] },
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
          activeSemester: next.includes(prev.masterSettings.activeSemester) ? prev.masterSettings.activeSemester : next[0],
        },
      };
    }, `Removed "${val}"`);
  };

  const addDepartment = (e) => {
    e.preventDefault();
    const code = deptDraft.code.trim().toUpperCase();
    const name = deptDraft.name.trim();
    if (!code || !name || db.departments.some((d) => d.code.toUpperCase() === code)) return;
    updateDb((prev) => ({
      ...prev,
      departments: [...prev.departments, { id: `DEPT-${Date.now().toString().slice(-4)}`, code, name }],
    }), `Added ${terms.deptLabel} "${code}"`);
    setDeptDraft({ code: '', name: '' });
  };

  const removeDepartment = (id) => {
    updateDb((prev) => ({ ...prev, departments: prev.departments.filter((d) => d.id !== id) }), `${terms.deptLabel} removed`);
  };

  const addServiceOption = (key) => {
    const val = (serviceDraft[key] || '').trim();
    const list = serviceOpts[key] || [];
    if (!val || list.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: { ...prev.masterSettings, serviceOptions: { ...getServiceOptions(prev), [key]: [...list, val] } },
    }), `Added "${val}"`);
    setServiceDraft((p) => ({ ...p, [key]: '' }));
  };

  const removeServiceOption = (key, val) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        serviceOptions: { ...getServiceOptions(prev), [key]: (getServiceOptions(prev)[key] || []).filter((x) => x !== val) },
      },
    }), `Removed "${val}"`);
  };

  const addAdmissionOption = (key) => {
    const val = (admissionDraft[key] || '').trim();
    const list = admissionOpts[key] || [];
    if (!val || list.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: { ...prev.masterSettings, admissionOptions: { ...getAdmissionOptions(prev), [key]: [...list, val] } },
    }), `Added "${val}"`);
    setAdmissionDraft((p) => ({ ...p, [key]: '' }));
  };

  const removeAdmissionOption = (key, val) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        admissionOptions: { ...getAdmissionOptions(prev), [key]: (getAdmissionOptions(prev)[key] || []).filter((x) => x !== val) },
      },
    }), `Removed "${val}"`);
  };

  const addFacilityOption = (key) => {
    const val = (facilityDraft[key] || '').trim();
    const list = facilityOpts[key] || [];
    if (!val || list.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: { ...prev.masterSettings, facilityOptions: { ...getFacilityOptions(prev), [key]: [...list, val] } },
    }), `Added "${val}"`);
    setFacilityDraft((p) => ({ ...p, [key]: '' }));
  };

  const removeFacilityOption = (key, val) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        facilityOptions: { ...getFacilityOptions(prev), [key]: (getFacilityOptions(prev)[key] || []).filter((x) => x !== val) },
      },
    }), `Removed "${val}"`);
  };

  const addQuickRole = (type) => {
    const keyMap = { teacher: 'teacherRoles', office: 'officeRoles', worker: 'workerRoles' };
    const draftKey = { teacher: 'teacherRole', office: 'officeRole', worker: 'workerRole' }[type];
    const clean = (quickRole[draftKey] || '').trim();
    if (!clean) return;
    const key = keyMap[type];
    if ((db[key] || []).some((r) => r.name.toLowerCase() === clean.toLowerCase())) return;
    const defaultMods = type === 'teacher'
      ? ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects']
      : type === 'office'
        ? ['admissions']
        : ['worker_tasks'];
    updateDb((prev) => ({
      ...prev,
      [key]: [
        {
          id: `${type.toUpperCase()}-${Date.now().toString().slice(-4)}`,
          name: clean,
          description: `Custom ${type} role`,
          modules: defaultMods,
        },
        ...(prev[key] || []),
      ],
    }), `Added custom role "${clean}"`);
    setQuickRole((p) => ({ ...p, [draftKey]: '' }));
  };

  const loadStandardRoles = (type) => {
    const cfg = {
      teacher: { key: 'teacherRoles', prefix: 'TROLE', templates: DEFAULT_TEACHER_ROLE_TEMPLATES, label: 'Teacher' },
      office: { key: 'officeRoles', prefix: 'ROLE', templates: DEFAULT_OFFICE_ROLE_TEMPLATES, label: 'Office' },
      worker: { key: 'workerRoles', prefix: 'WROLE', templates: DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES, label: 'College Worker' },
    }[type];
    updateDb((prev) => {
      const existing = new Set((prev[cfg.key] || []).map((r) => r.name.toLowerCase()));
      const additions = cfg.templates
        .filter((t) => !existing.has(t.name.toLowerCase()))
        .map((t, i) => ({ id: `${cfg.prefix}-STD-${Date.now().toString().slice(-3)}-${i}`, ...t }));
      return { ...prev, [cfg.key]: [...(prev[cfg.key] || []), ...additions] };
    }, `Loaded standard ${cfg.label} roles`);
  };

  const addTimetableSlot = () => {
    const val = slotDraft.trim();
    if (!val || (db.timetable?.slots || []).includes(val)) return;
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

  const sections = [
    {
      id: 'terminology',
      num: 1,
      name: 'Institution Field & Academic Terminology',
      desc: 'Switch education preset, rename portal field labels, and customize Semesters / Years / Standards',
      buttons: [
        { label: 'Customize Field Preset & Labels', subKey: 'term_labels' },
        { label: `Customize ${terms.termLabel}s (${(db.masterSettings.semesters || []).length})`, subKey: 'term_semesters' },
      ],
    },
    {
      id: 'departments',
      num: 2,
      name: `${terms.deptLabel}s & Basic Courses`,
      desc: 'Add or remove departments / basic courses used across Admission, Employees, Subjects, Batches, and Reports',
      buttons: [
        { label: `Customize ${terms.deptLabel}s (${db.departments.length})`, subKey: 'departments' },
      ],
    },
    {
      id: 'service',
      num: 3,
      name: 'Teachers, Office & College Workers — Service Details',
      desc: 'Customize Staff Categories, Appointment Types, Designations, and User Types',
      buttons: [
        { label: `Staff Categories (${serviceOpts.staffCategories.length})`, subKey: 'staffCategories' },
        { label: `Appointment Types (${serviceOpts.appointmentTypes.length})`, subKey: 'appointmentTypes' },
        { label: `Designations (${serviceOpts.designations.length})`, subKey: 'designations' },
        { label: `User Types (${serviceOpts.userTypes.length})`, subKey: 'userTypes' },
      ],
    },
    {
      id: 'admission',
      num: 4,
      name: 'Student Admission — Dropdown Customizations',
      desc: 'Manage Admission Quotas, Admission Types, Mother Tongues, Nationalities & Career Goals',
      buttons: [
        { label: `Quotas (${admissionOpts.admissionQuotas.length})`, subKey: 'admissionQuotas' },
        { label: `Admission Types (${admissionOpts.admissionTypes.length})`, subKey: 'admissionTypes' },
        { label: `Mother Tongues (${admissionOpts.motherTongues.length})`, subKey: 'motherTongues' },
        { label: `Nationalities (${admissionOpts.nationalities.length})`, subKey: 'nationalities' },
        { label: `Career Goals (${admissionOpts.careerGoals.length})`, subKey: 'careerGoals' },
      ],
    },
    {
      id: 'roles',
      num: 5,
      name: 'Teacher, Office & College Worker Roles',
      desc: 'Add, load standard templates, or remove Teacher, College Office, and College Worker roles',
      buttons: [
        { label: `Teacher Roles (${(db.teacherRoles || []).length})`, subKey: 'teacherRoles' },
        { label: `Office Roles (${(db.officeRoles || []).length})`, subKey: 'officeRoles' },
        { label: `College Worker Roles (${(db.workerRoles || []).length})`, subKey: 'workerRoles' },
      ],
    },
    {
      id: 'timetable',
      num: 6,
      name: 'Timetable Period / Time Slots',
      desc: 'Customize class period timings shown across Master, HOD, Faculty & Student timetables',
      buttons: [
        { label: `Customize Time Slots (${(db.timetable?.slots || []).length})`, subKey: 'slots' },
      ],
    },
    {
      id: 'facilities',
      num: 7,
      name: 'Hostel, Mess, College Bus, Ambulance & Worker Options',
      desc: 'Every Hostel Block, Room Type, Mess Unit/Plan/Diet/Slot, Bus Route/Vehicle/Stop, Ambulance, Shift & Rule Domain is customizable here',
      buttons: [
        { label: `Hostel Blocks (${facilityOpts.hostelBlocks.length})`, subKey: 'hostelBlocks' },
        { label: `Mess Units & Diets`, subKey: 'messUnits' },
        { label: `Bus Routes & Stops`, subKey: 'busRoutes' },
        { label: `Ambulance & Shifts`, subKey: 'ambulanceVehicles' },
        { label: `Rule Domains (${facilityOpts.ruleDomains.length})`, subKey: 'ruleDomains' },
      ],
    },
  ];

  return (
    <div className="stack">
      <PageHeader
        title="Master Customization Center"
        subtitle="Every option across all 5 portals (including Hostel, Mess, College Bus, Ambulance, Worker Roles & Rules) organized cleanly by section."
        actions={
          <div className="row">
            <button type="button" className="btn btn-sm" onClick={expandAll}>Expand All Sections</button>
            <button type="button" className="btn btn-sm" onClick={collapseAll}>Collapse All</button>
          </div>
        }
      />

      <div className="stack">
        {sections.map((sec) => {
          const isOpen = !!openSections[sec.id];
          return (
            <div key={sec.id} className="card custom-section-card stack">
              <div className="custom-dir-row">
                <div className="row" style={{ alignItems: 'flex-start', flex: '1 1 280px', minWidth: 0 }}>
                  <span className="emp-section-num">{sec.num}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="card-title">Section: {sec.name}</div>
                    <div className="card-sub">{sec.desc}</div>
                  </div>
                </div>

                <div className="custom-dir-actions">
                  {sec.buttons.map((b) => (
                    <button
                      key={b.subKey}
                      type="button"
                      className={`btn btn-sm ${isOpen && focusedSub === b.subKey ? 'btn-primary' : ''}`}
                      onClick={() => openSectionFocus(sec.id, b.subKey)}
                    >
                      <Sliders size={13} /> {b.label}
                    </button>
                  ))}
                  <button type="button" className="btn btn-sm" onClick={() => toggleSection(sec.id)}>
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>
              </div>

              {/* SECTION 1 */}
              {isOpen && sec.id === 'terminology' && (
                <form className="stack custom-panel-body" onSubmit={saveTerminology}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div className="row">
                      {Object.entries(EDUCATION_FIELDS).map(([key, preset]) => (
                        <button key={key} type="button" className={`btn btn-sm ${db.masterSettings.educationField === key ? 'btn-primary' : ''}`} onClick={() => applyFieldPreset(key)}>
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <button className="btn btn-primary btn-sm" type="submit"><Save size={14} /> Save Labels</button>
                  </div>

                  <div className={`grid-3 ${focusedSub === 'term_labels' ? 'custom-focus-ring' : ''}`}>
                    <div className="field"><label>Student ID Label</label><input className="input" value={termDraft.idLabel} onChange={(e) => setTermDraft({ ...termDraft, idLabel: e.target.value })} /></div>
                    <div className="field"><label>Department / Course Label</label><input className="input" value={termDraft.deptLabel} onChange={(e) => setTermDraft({ ...termDraft, deptLabel: e.target.value })} /></div>
                    <div className="field"><label>Year / Semester / Phase Label</label><input className="input" value={termDraft.termLabel} onChange={(e) => setTermDraft({ ...termDraft, termLabel: e.target.value })} /></div>
                    <div className="field"><label>Subject Label</label><input className="input" value={termDraft.subjectLabel} onChange={(e) => setTermDraft({ ...termDraft, subjectLabel: e.target.value })} /></div>
                    <div className="field"><label>Practical / Lab Label</label><input className="input" value={termDraft.practicalLabel} onChange={(e) => setTermDraft({ ...termDraft, practicalLabel: e.target.value })} /></div>
                    <div className="field"><label>Project Label</label><input className="input" value={termDraft.projectLabel} onChange={(e) => setTermDraft({ ...termDraft, projectLabel: e.target.value })} /></div>
                  </div>

                  <div className={`emp-section stack ${focusedSub === 'term_semesters' ? 'custom-focus-ring' : ''}`} style={{ gap: 8 }}>
                    <strong>{terms.termLabel}s / Years / Standards List</strong>
                    <div className="custom-input-row">
                      <input className="input" placeholder={`Add ${terms.termLabel}...`} value={semDraft} onChange={(e) => setSemDraft(e.target.value)} />
                      <button type="button" className="btn btn-sm btn-primary" onClick={addSemester}><Plus size={13} /> Add</button>
                    </div>
                    <div className="custom-chip-list">
                      {(db.masterSettings.semesters || []).map((sem) => (
                        <span key={sem} className="custom-chip">
                          {sem}
                          <button type="button" className="custom-chip-remove" onClick={() => removeSemester(sem)}>×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                </form>
              )}

              {/* SECTION 2 */}
              {isOpen && sec.id === 'departments' && (
                <div className="stack custom-panel-body">
                  <form className="grid-3" onSubmit={addDepartment}>
                    <input className="input" placeholder="Short Code (e.g. CSE, MBBS, BCOM)" value={deptDraft.code} onChange={(e) => setDeptDraft({ ...deptDraft, code: e.target.value })} required />
                    <input className="input" placeholder={`Full ${terms.deptLabel} Name`} value={deptDraft.name} onChange={(e) => setDeptDraft({ ...deptDraft, name: e.target.value })} required />
                    <button type="submit" className="btn btn-primary"><Plus size={14} /> Add {terms.deptLabel}</button>
                  </form>
                  <div className="custom-chip-list">
                    {db.departments.length === 0 ? (
                      <span className="card-sub">No {terms.deptLabel.toLowerCase()}s added yet.</span>
                    ) : (
                      db.departments.map((d) => (
                        <span key={d.id} className="custom-chip">
                          <strong>{d.code}</strong> — {d.name}
                          <button type="button" className="custom-chip-remove" onClick={() => removeDepartment(d.id)}>×</button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* SECTION 3 */}
              {isOpen && sec.id === 'service' && (
                <div className="stack custom-panel-body">
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-sm" onClick={() => updateDb((prev) => ({ ...prev, masterSettings: { ...prev.masterSettings, serviceOptions: { ...DEFAULT_SERVICE_OPTIONS } } }), 'Restored default Employee Service options')}>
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
                      <div key={key} className={`emp-section stack ${focusedSub === key ? 'custom-focus-ring' : ''}`} style={{ gap: 8 }}>
                        <strong>{label}</strong>
                        <div className="custom-input-row">
                          <input className="input" placeholder={`Add new ${label.slice(0, -1)}...`} value={serviceDraft[key]} onChange={(e) => setServiceDraft((p) => ({ ...p, [key]: e.target.value }))} />
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => addServiceOption(key)}><Plus size={13} /> Add</button>
                        </div>
                        <div className="custom-chip-list">
                          {(serviceOpts[key] || []).map((val) => (
                            <span key={val} className="custom-chip">
                              {val}
                              <button type="button" className="custom-chip-remove" onClick={() => removeServiceOption(key, val)}>×</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 4 */}
              {isOpen && sec.id === 'admission' && (
                <div className="stack custom-panel-body">
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-sm" onClick={() => updateDb((prev) => ({ ...prev, masterSettings: { ...prev.masterSettings, admissionOptions: { ...DEFAULT_ADMISSION_OPTIONS } } }), 'Restored default Student Admission options')}>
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
                      <div key={key} className={`emp-section stack ${focusedSub === key ? 'custom-focus-ring' : ''}`} style={{ gap: 8 }}>
                        <strong>{label}</strong>
                        <div className="custom-input-row">
                          <input className="input" placeholder={`Add to ${label}...`} value={admissionDraft[key]} onChange={(e) => setAdmissionDraft((p) => ({ ...p, [key]: e.target.value }))} />
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => addAdmissionOption(key)}><Plus size={13} /> Add</button>
                        </div>
                        <div className="custom-chip-list">
                          {(admissionOpts[key] || []).map((val) => (
                            <span key={val} className="custom-chip">
                              {val}
                              <button type="button" className="custom-chip-remove" onClick={() => removeAdmissionOption(key, val)}>×</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 5: TEACHER, OFFICE & COLLEGE WORKER ROLES */}
              {isOpen && sec.id === 'roles' && (
                <div className="grid-3 custom-panel-body">
                  <div className={`emp-section stack ${focusedSub === 'teacherRoles' ? 'custom-focus-ring' : ''}`} style={{ gap: 8 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>Teacher Roles ({(db.teacherRoles || []).length})</strong>
                      <button type="button" className="btn btn-sm" onClick={() => loadStandardRoles('teacher')}>Load Standard</button>
                    </div>
                    <div className="custom-input-row">
                      <input className="input" placeholder="New Teacher Role..." value={quickRole.teacherRole} onChange={(e) => setQuickRole((p) => ({ ...p, teacherRole: e.target.value }))} />
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => addQuickRole('teacher')}><Plus size={13} /> Add</button>
                    </div>
                    <div className="custom-chip-list">
                      {(db.teacherRoles || []).map((r) => (
                        <span key={r.id} className="custom-chip">
                          {r.name}
                          <button type="button" className="custom-chip-remove" onClick={() => updateDb((prev) => ({ ...prev, teacherRoles: (prev.teacherRoles || []).filter((x) => x.id !== r.id) }), `Removed "${r.name}"`)}>×</button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={`emp-section stack ${focusedSub === 'officeRoles' ? 'custom-focus-ring' : ''}`} style={{ gap: 8 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>Office Roles ({(db.officeRoles || []).length})</strong>
                      <button type="button" className="btn btn-sm" onClick={() => loadStandardRoles('office')}>Load Standard</button>
                    </div>
                    <div className="custom-input-row">
                      <input className="input" placeholder="New Office Role..." value={quickRole.officeRole} onChange={(e) => setQuickRole((p) => ({ ...p, officeRole: e.target.value }))} />
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => addQuickRole('office')}><Plus size={13} /> Add</button>
                    </div>
                    <div className="custom-chip-list">
                      {(db.officeRoles || []).map((r) => (
                        <span key={r.id} className="custom-chip">
                          {r.name}
                          <button type="button" className="custom-chip-remove" onClick={() => updateDb((prev) => ({ ...prev, officeRoles: (prev.officeRoles || []).filter((x) => x.id !== r.id) }), `Removed "${r.name}"`)}>×</button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={`emp-section stack ${focusedSub === 'workerRoles' ? 'custom-focus-ring' : ''}`} style={{ gap: 8 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>College Worker Roles ({(db.workerRoles || []).length})</strong>
                      <button type="button" className="btn btn-sm" onClick={() => loadStandardRoles('worker')}>Load Standard</button>
                    </div>
                    <div className="custom-input-row">
                      <input className="input" placeholder="New Worker Role (Warden, Driver)..." value={quickRole.workerRole} onChange={(e) => setQuickRole((p) => ({ ...p, workerRole: e.target.value }))} />
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => addQuickRole('worker')}><Plus size={13} /> Add</button>
                    </div>
                    <div className="custom-chip-list">
                      {(db.workerRoles || []).map((r) => (
                        <span key={r.id} className="custom-chip">
                          {r.name}
                          <button type="button" className="custom-chip-remove" onClick={() => updateDb((prev) => ({ ...prev, workerRoles: (prev.workerRoles || []).filter((x) => x.id !== r.id) }), `Removed "${r.name}"`)}>×</button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 6: TIMETABLE SLOTS */}
              {isOpen && sec.id === 'timetable' && (
                <div className="stack custom-panel-body">
                  <div className="custom-input-row" style={{ maxWidth: 420 }}>
                    <input className="input" placeholder="e.g. 04:00 - 05:00" value={slotDraft} onChange={(e) => setSlotDraft(e.target.value)} />
                    <button type="button" className="btn btn-sm btn-primary" onClick={addTimetableSlot}><Plus size={13} /> Add Slot</button>
                  </div>
                  <div className="custom-chip-list">
                    {(db.timetable?.slots || []).map((slot) => (
                      <span key={slot} className="custom-chip">
                        {slot}
                        <button type="button" className="custom-chip-remove" onClick={() => removeTimetableSlot(slot)}>×</button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 7: HOSTEL, MESS, BUS, AMBULANCE & WORKER OPTIONS */}
              {isOpen && sec.id === 'facilities' && (
                <div className="stack custom-panel-body">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="card-sub">Every dropdown across Student Admission, College Worker Portal &amp; Master Rules reads from these lists in real time.</span>
                    <button type="button" className="btn btn-sm" onClick={() => updateDb((prev) => ({ ...prev, masterSettings: { ...prev.masterSettings, facilityOptions: { ...DEFAULT_FACILITY_OPTIONS } } }), 'Restored default Hostel, Mess, Bus & Ambulance options')}>
                      <RotateCcw size={13} /> Reset Facility Defaults
                    </button>
                  </div>
                  <div className="grid-2">
                    {FACILITY_CUSTOM_FIELDS.map(({ key, label }) => (
                      <div key={key} className={`emp-section stack ${focusedSub === key ? 'custom-focus-ring' : ''}`} style={{ gap: 8 }}>
                        <strong>{label}</strong>
                        <div className="custom-input-row">
                          <input
                            className="input"
                            placeholder={`Add new option to ${label}...`}
                            value={facilityDraft[key] || ''}
                            onChange={(e) => setFacilityDraft((p) => ({ ...p, [key]: e.target.value }))}
                          />
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => addFacilityOption(key)}>
                            <Plus size={13} /> Add
                          </button>
                        </div>
                        <div className="custom-chip-list">
                          {(facilityOpts[key] || []).map((val) => (
                            <span key={val} className="custom-chip">
                              {val}
                              <button type="button" className="custom-chip-remove" onClick={() => removeFacilityOption(key, val)}>×</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
