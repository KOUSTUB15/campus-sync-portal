import React, { useState, useMemo } from 'react';
import {
  Sliders,
  Wrench,
  Plus,
  Trash2,
  RotateCcw,
  Search,
  Building2,
  Users,
  GraduationCap,
  Wallet,
  BookOpen,
  ExternalLink,
  Layers,
} from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  getServiceOptions,
  getAdmissionOptions,
  getCustomSelectOptions,
  DEFAULT_SERVICE_OPTIONS,
  DEFAULT_ADMISSION_OPTIONS,
  DEFAULT_CUSTOM_SELECT_OPTIONS,
  StatCard,
  PageHeader,
  EmptyState,
} from '@campus/shared-core';

const CUSTOMIZATION_SECTIONS = [
  {
    id: 'academics',
    title: 'Institution & Academics',
    icon: Building2,
    navTarget: 'settings',
    navLabel: 'Open Institution & Field',
    desc: 'Basic courses, terms, academic years, student year selections, subjects, batches & calendar categories.',
    items: [
      { kind: 'departments', key: 'departments', label: 'Basic Courses / Departments' },
      { kind: 'semesters', key: 'semesters', label: 'Year / Standard / Sem List' },
      { kind: 'custom', key: 'academicYears', label: 'Academic Years' },
      { kind: 'custom', key: 'admissionYears', label: 'Student Year Selection Options' },
      { kind: 'custom', key: 'subjectTypes', label: 'Subject Types' },
      { kind: 'custom', key: 'batchTypes', label: 'Batch Types' },
      { kind: 'custom', key: 'calendarCategories', label: 'Calendar Categories' },
    ],
  },
  {
    id: 'employees',
    title: 'Teachers & Office Workers (Employee Form)',
    icon: Users,
    navTarget: 'roles',
    navLabel: 'Open Roles Manager',
    desc: 'Titles, genders, blood groups, staff categories, appointment types, designations & user types.',
    items: [
      { kind: 'custom', key: 'teacherTitles', label: 'Teacher & Staff Titles' },
      { kind: 'custom', key: 'genders', label: 'Employee Genders' },
      { kind: 'custom', key: 'bloodGroups', label: 'Blood Groups' },
      { kind: 'service', key: 'staffCategories', label: 'Staff Categories' },
      { kind: 'service', key: 'appointmentTypes', label: 'Appointment Types' },
      { kind: 'service', key: 'designations', label: 'Designations' },
      { kind: 'service', key: 'userTypes', label: 'User Types' },
    ],
  },
  {
    id: 'admissions',
    title: 'Student Admissions',
    icon: GraduationCap,
    navTarget: 'people',
    navLabel: 'Open Admissions & People',
    desc: 'Quotas, admission types, student bio dropdowns, mother tongues, career goals & document types.',
    items: [
      { kind: 'custom', key: 'studentTitles', label: 'Student Titles' },
      { kind: 'custom', key: 'studentGenders', label: 'Student Genders' },
      { kind: 'custom', key: 'maritalStatuses', label: 'Marital Statuses' },
      { kind: 'admission', key: 'admissionQuotas', label: 'Admission Quotas' },
      { kind: 'admission', key: 'admissionTypes', label: 'Admission Types' },
      { kind: 'admission', key: 'motherTongues', label: 'Mother Tongues' },
      { kind: 'admission', key: 'nationalities', label: 'Nationalities' },
      { kind: 'custom', key: 'occupations', label: 'Occupations' },
      { kind: 'custom', key: 'scholarOptions', label: 'Scholar Options' },
      { kind: 'admission', key: 'careerGoals', label: 'Career Goals' },
      { kind: 'custom', key: 'documentTypes', label: 'Admission Document Types' },
    ],
  },
  {
    id: 'accountant',
    title: 'Accountant & Finance',
    icon: Wallet,
    navTarget: 'accountant',
    navLabel: 'Open Accountant & Finance',
    desc: 'Fee heads, salary heads, salary statuses, ledger types, expense categories & payment modes.',
    items: [
      { kind: 'custom', key: 'feeHeads', label: 'Fee Heads' },
      { kind: 'custom', key: 'salaryHeads', label: 'Salary Heads' },
      { kind: 'custom', key: 'salaryStatuses', label: 'Salary Statuses' },
      { kind: 'custom', key: 'financeTypes', label: 'Finance Ledger Types' },
      { kind: 'custom', key: 'expenseCategories', label: 'Expense Categories' },
      { kind: 'custom', key: 'paymentModes', label: 'Payment Modes' },
    ],
  },
  {
    id: 'campus_ops',
    title: 'Library, Certificates & Notices',
    icon: BookOpen,
    navTarget: 'allops',
    navLabel: 'Open All-Portal Operations',
    desc: 'Library book categories, official certificate types, notice audiences & priorities.',
    items: [
      { kind: 'custom', key: 'libraryCategories', label: 'Library Book Categories' },
      { kind: 'custom', key: 'certificateTypes', label: 'Certificate Types' },
      { kind: 'custom', key: 'noticeAudiences', label: 'Notice Target Audiences' },
      { kind: 'custom', key: 'noticePriorities', label: 'Notice Priorities' },
    ],
  },
];

export default function CustomizationMaster({ onNavigate }) {
  const { db, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);

  const [activeSection, setActiveSection] = useState('all');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState({});
  const [deptDraft, setDeptDraft] = useState({ code: '', name: '' });

  const serviceOpts = getServiceOptions(db);
  const admOpts = getAdmissionOptions(db);

  const getList = (item) => {
    if (item.kind === 'departments') {
      return (db.departments || []).map((d) => ({
        value: d.code,
        label: d.name && d.name !== d.code ? `${d.code} — ${d.name}` : d.code,
      }));
    }
    if (item.kind === 'semesters') {
      return (db.masterSettings?.semesters || []).map((v) => ({ value: v, label: v }));
    }
    if (item.kind === 'service') {
      return (serviceOpts[item.key] || []).map((v) => ({ value: v, label: v }));
    }
    if (item.kind === 'admission') {
      return (admOpts[item.key] || []).map((v) => ({ value: v, label: v }));
    }
    return getCustomSelectOptions(db, item.key).map((v) => ({ value: v, label: v }));
  };

  const totalStats = useMemo(() => {
    let listCount = 0;
    let optionCount = 0;
    CUSTOMIZATION_SECTIONS.forEach((sec) => {
      sec.items.forEach((item) => {
        listCount += 1;
        optionCount += getList(item).length;
      });
    });
    return { sections: CUSTOMIZATION_SECTIONS.length, lists: listCount, options: optionCount };
  }, [db]);

  const handleAdd = (item) => {
    if (item.kind === 'departments') {
      const code = deptDraft.code.trim().toUpperCase();
      const name = deptDraft.name.trim() || code;
      if (!code) {
        showToast('Enter a Basic Course / Department code first.', 'error');
        return;
      }
      if ((db.departments || []).some((d) => d.code.toUpperCase() === code)) {
        showToast(`"${code}" already exists.`, 'error');
        return;
      }
      updateDb((prev) => ({
        ...prev,
        departments: [...(prev.departments || []), { id: `DEPT-${Date.now().toString().slice(-4)}`, code, name }],
      }), `Added "${code}" to ${terms.deptLabel}s`);
      setDeptDraft({ code: '', name: '' });
      return;
    }

    const val = (drafts[item.key] || '').trim();
    if (!val) return;
    const current = getList(item).map((o) => o.value);
    if (current.some((x) => x.toLowerCase() === val.toLowerCase())) {
      showToast(`"${val}" is already in ${item.label}.`, 'error');
      return;
    }

    if (item.kind === 'semesters') {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          semesters: [...(prev.masterSettings.semesters || []), val],
        },
      }), `Added "${val}" to ${item.label}`);
    } else if (item.kind === 'service') {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          serviceOptions: {
            ...getServiceOptions(prev),
            [item.key]: [...(getServiceOptions(prev)[item.key] || []), val],
          },
        },
      }), `Added "${val}" to ${item.label}`);
    } else if (item.kind === 'admission') {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          admissionOptions: {
            ...getAdmissionOptions(prev),
            [item.key]: [...(getAdmissionOptions(prev)[item.key] || []), val],
          },
        },
      }), `Added "${val}" to ${item.label}`);
    } else {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          customSelectOptions: {
            ...(prev.masterSettings.customSelectOptions || {}),
            [item.key]: [...getCustomSelectOptions(prev, item.key), val],
          },
        },
      }), `Added "${val}" to ${item.label}`);
    }

    setDrafts((p) => ({ ...p, [item.key]: '' }));
  };

  const handleRemove = (item, val) => {
    if (item.kind === 'departments') {
      updateDb((prev) => ({
        ...prev,
        departments: (prev.departments || []).filter((d) => d.code !== val),
      }), `Removed "${val}"`);
      return;
    }
    if (item.kind === 'semesters') {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          semesters: (prev.masterSettings.semesters || []).filter((x) => x !== val),
        },
      }), `Removed "${val}"`);
      return;
    }
    if (item.kind === 'service') {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          serviceOptions: {
            ...getServiceOptions(prev),
            [item.key]: (getServiceOptions(prev)[item.key] || []).filter((x) => x !== val),
          },
        },
      }), `Removed "${val}"`);
      return;
    }
    if (item.kind === 'admission') {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          admissionOptions: {
            ...getAdmissionOptions(prev),
            [item.key]: (getAdmissionOptions(prev)[item.key] || []).filter((x) => x !== val),
          },
        },
      }), `Removed "${val}"`);
      return;
    }
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        customSelectOptions: {
          ...(prev.masterSettings.customSelectOptions || {}),
          [item.key]: getCustomSelectOptions(prev, item.key).filter((x) => x !== val),
        },
      },
    }), `Removed "${val}"`);
  };

  const handleResetDefaults = (item) => {
    if (item.kind === 'service' && DEFAULT_SERVICE_OPTIONS[item.key]) {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          serviceOptions: {
            ...getServiceOptions(prev),
            [item.key]: [...DEFAULT_SERVICE_OPTIONS[item.key]],
          },
        },
      }), `Reset ${item.label} to defaults`);
    } else if (item.kind === 'admission' && DEFAULT_ADMISSION_OPTIONS[item.key]) {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          admissionOptions: {
            ...getAdmissionOptions(prev),
            [item.key]: [...DEFAULT_ADMISSION_OPTIONS[item.key]],
          },
        },
      }), `Reset ${item.label} to defaults`);
    } else if (item.kind === 'custom' && DEFAULT_CUSTOM_SELECT_OPTIONS[item.key]) {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          customSelectOptions: {
            ...(prev.masterSettings.customSelectOptions || {}),
            [item.key]: [...DEFAULT_CUSTOM_SELECT_OPTIONS[item.key]],
          },
        },
      }), `Reset ${item.label} to defaults`);
    }
  };

  const q = search.trim().toLowerCase();
  const visibleSections = CUSTOMIZATION_SECTIONS.filter((sec) => activeSection === 'all' || sec.id === activeSection)
    .map((sec) => ({
      ...sec,
      items: sec.items.filter((item) => {
        if (!q) return true;
        const listStr = getList(item).map((o) => o.label).join(' ').toLowerCase();
        return (
          sec.title.toLowerCase().includes(q) ||
          item.label.toLowerCase().includes(q) ||
          listStr.includes(q)
        );
      }),
    }))
    .filter((sec) => sec.items.length > 0);

  return (
    <div className="stack">
      <PageHeader
        title="Master Customization Center"
        subtitle="All Master Portal section customizations in one place — add, customize, remove, or reset options and sync instantly across all 4 portals."
        actions={
          <div className="row">
            <div style={{ position: 'relative', minWidth: 230 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                className="input"
                style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, fontSize: 13 }}
                placeholder="Search section, list, or option..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {search && (
              <button type="button" className="btn btn-sm" onClick={() => setSearch('')}>
                Clear
              </button>
            )}
          </div>
        }
      />

      {/* Overview Stats */}
      <div className="grid-4">
        <StatCard label="Customizable Sections" value={totalStats.sections} hint="Organized by Master module" icon={Layers} />
        <StatCard label="Customizable Lists" value={totalStats.lists} hint="Dropdowns, heads & categories" icon={Sliders} />
        <StatCard label="Total Active Options" value={totalStats.options} hint="Synced across all 4 portals" icon={Wrench} tone="success" />
        <StatCard label="Basic Courses / Depts" value={(db.departments || []).length} hint={`Active Field: ${db.masterSettings.educationField || 'Engineering'}`} icon={Building2} />
      </div>

      {/* Section Filter Tabs */}
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeSection === 'all' ? 'active' : ''}`}
          onClick={() => setActiveSection('all')}
        >
          All Sections ({totalStats.lists})
        </button>
        {CUSTOMIZATION_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className={`tab-btn ${activeSection === sec.id ? 'active' : ''}`}
            onClick={() => setActiveSection(sec.id)}
          >
            {sec.title} ({sec.items.length})
          </button>
        ))}
      </div>

      {/* Section Cards */}
      {visibleSections.length === 0 ? (
        <EmptyState
          title="No Matching Customization Controls"
          message="Try clearing your search keyword or switching to All Sections above."
        />
      ) : (
        visibleSections.map((sec) => {
          const Icon = sec.icon;
          return (
            <div key={sec.id} className="cust-section-card stack">
              <div className="card-header" style={{ marginBottom: 4, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                <div className="row" style={{ gap: 10 }}>
                  <div className="stat-icon">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="card-title">{sec.title}</div>
                    <div className="card-sub">{sec.desc}</div>
                  </div>
                </div>
                <div className="row">
                  <span className="badge">{sec.items.length} customizable lists</span>
                  {onNavigate && sec.navTarget && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onNavigate(sec.navTarget)}
                    >
                      {sec.navLabel} <ExternalLink size={12} />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid-2">
                {sec.items.map((item) => {
                  const list = getList(item);
                  const canReset =
                    (item.kind === 'service' && Boolean(DEFAULT_SERVICE_OPTIONS[item.key])) ||
                    (item.kind === 'admission' && Boolean(DEFAULT_ADMISSION_OPTIONS[item.key])) ||
                    (item.kind === 'custom' && Boolean(DEFAULT_CUSTOM_SELECT_OPTIONS[item.key]));

                  return (
                    <div key={item.key} className="cust-item-box">
                      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <div className="row" style={{ gap: 6 }}>
                          <Sliders size={13} color="var(--accent)" />
                          <strong>{item.label}</strong>
                          <span className="badge">{list.length}</span>
                        </div>
                        {canReset && (
                          <button
                            type="button"
                            className="btn btn-xs btn-ghost"
                            onClick={() => handleResetDefaults(item)}
                            title={`Restore default ${item.label}`}
                          >
                            <RotateCcw size={11} /> Reset
                          </button>
                        )}
                      </div>

                      {item.kind === 'departments' ? (
                        <div className="split-2-grid">
                          <input
                            className="input"
                            placeholder="Code (e.g. CSE / MBBS)"
                            value={deptDraft.code}
                            onChange={(e) => setDeptDraft((p) => ({ ...p, code: e.target.value }))}
                          />
                          <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
                            <input
                              className="input"
                              placeholder="Full Course / Dept Name"
                              value={deptDraft.name}
                              onChange={(e) => setDeptDraft((p) => ({ ...p, name: e.target.value }))}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAdd(item);
                                }
                              }}
                            />
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              style={{ flexShrink: 0 }}
                              onClick={() => handleAdd(item)}
                            >
                              <Plus size={13} /> Customize
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
                          <input
                            className="input"
                            placeholder={`Add option to ${item.label}...`}
                            value={drafts[item.key] || ''}
                            onChange={(e) => setDrafts((p) => ({ ...p, [item.key]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAdd(item);
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            style={{ flexShrink: 0 }}
                            onClick={() => handleAdd(item)}
                          >
                            <Plus size={13} /> Customize
                          </button>
                        </div>
                      )}

                      <div className="row" style={{ gap: 6 }}>
                        {list.length === 0 ? (
                          <span className="card-sub">No options yet — add one above.</span>
                        ) : (
                          list.map((opt) => (
                            <span key={opt.value} className="badge">
                              {opt.label}
                              <button
                                type="button"
                                className="chip-x-btn"
                                onClick={() => handleRemove(item, opt.value)}
                                title={`Remove "${opt.label}"`}
                                aria-label={`Remove ${opt.label}`}
                              >
                                <Trash2 size={10} />
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
