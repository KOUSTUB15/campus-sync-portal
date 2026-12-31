import React, { useState } from 'react';
import {
  HardHat,
  ShieldAlert,
  Users,
  Building2,
  Plus,
  Edit3,
  Trash2,
  ClipboardList,
  CheckCircle2,
  Calendar,
  Utensils,
  XCircle,
} from 'lucide-react';
import {
  useCampusStore,
  COLLEGE_WORKER_MODULES,
  DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES,
  DEFAULT_RULE_TEMPLATES,
  getFacilityOptions,
  getCollegeWorkerRoleNames,
  getCollegeWorkerEffectiveModules,
  getStudentMessStatusForSlot,
  PageHeader,
  StatCard,
  EmptyState,
  CustomizableSelect,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function WorkerRolesRulesManager() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const workerRoleNames = getCollegeWorkerRoleNames(db);

  const [subTab, setSubTab] = useState('roles'); // roles | rules | workers | allotments

  // 1. College Worker Role CRUD
  const emptyRole = { name: '', description: '', modules: ['worker_tasks'] };
  const [roleForm, setRoleForm] = useState(emptyRole);
  const [editRoleId, setEditRoleId] = useState(null);

  // 2. Facility & Worker Rules CRUD
  const emptyRule = {
    domain: facOpts.ruleDomains[0] || 'Hostel Rules',
    title: '',
    priority: 'Mandatory',
    applicableRoles: [],
    description: '',
    isActive: true,
  };
  const [ruleForm, setRuleForm] = useState(emptyRule);
  const [editRuleId, setEditRuleId] = useState(null);
  const [ruleDomainFilter, setRuleDomainFilter] = useState('');

  // 3. Worker Direct Task Assignment
  const [taskForm, setTaskForm] = useState({ title: '', assignedToId: '', location: '', dueDate: '', notes: '' });

  // 4. Facility Allotment filter
  const [allotFilter, setAllotFilter] = useState('all'); // all | hostel | mess | bus
  const [masterLeaveNotes, setMasterLeaveNotes] = useState({});
  const [messSummaryDate, setMessSummaryDate] = useState(new Date().toISOString().slice(0, 10));
  const [messSummarySlot, setMessSummarySlot] = useState(facOpts.mealSlots[0] || '');

  const holidayLeaves = db.hostelHolidayLeaves || [];
  const messStudents = (db.students || []).filter((s) => s.requiresMess);

  const masterActOnHolidayLeave = (id, status) => {
    const note = (masterLeaveNotes[id] || '').trim();
    updateDb((prev) => ({
      ...prev,
      hostelHolidayLeaves: (prev.hostelHolidayLeaves || []).map((lv) =>
        lv.id === id
          ? {
              ...lv,
              status,
              masterRemarks: note || lv.masterRemarks || `${status} by Master Portal`,
              masterActionBy: currentUser?.name || 'Master Admin',
              masterActionAt: new Date().toLocaleString(),
            }
          : lv
      ),
    }), `Hostel Holiday Leave marked "${status}" by Master!`);
  };

  const masterSetLeaveCheckout = (id, checkoutStatus) => {
    updateDb((prev) => ({
      ...prev,
      hostelHolidayLeaves: (prev.hostelHolidayLeaves || []).map((lv) =>
        lv.id === id ? { ...lv, checkoutStatus } : lv
      ),
    }), `Updated student gate status to "${checkoutStatus}"!`);
  };

  const workerRolesList = db.workerRoles || [];
  const rulesList = db.facilityRules || [];
  const workersList = db.collegeWorkers || [];

  const toggleRoleModule = (modId) => {
    setRoleForm((p) => ({
      ...p,
      modules: p.modules.includes(modId) ? p.modules.filter((m) => m !== modId) : [...p.modules, modId],
    }));
  };

  const saveWorkerRole = (e) => {
    e.preventDefault();
    const clean = roleForm.name.trim();
    if (!clean) return;
    const rec = {
      id: editRoleId || `WROLE-${Date.now().toString().slice(-4)}`,
      name: clean,
      description: roleForm.description.trim(),
      modules: roleForm.modules,
    };
    updateDb((prev) => ({
      ...prev,
      workerRoles: editRoleId
        ? (prev.workerRoles || []).map((r) => (r.id === editRoleId ? rec : r))
        : [rec, ...(prev.workerRoles || [])],
    }), editRoleId ? `College Worker role "${clean}" updated!` : `College Worker role "${clean}" created!`);
    setRoleForm(emptyRole);
    setEditRoleId(null);
  };

  const loadStandardWorkerRoles = () => {
    updateDb((prev) => {
      const existing = new Set((prev.workerRoles || []).map((r) => r.name.toLowerCase()));
      const additions = DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES
        .filter((t) => !existing.has(t.name.toLowerCase()))
        .map((t, i) => ({ id: `WROLE-STD-${Date.now().toString().slice(-3)}-${i}`, ...t }));
      return { ...prev, workerRoles: [...(prev.workerRoles || []), ...additions] };
    }, 'Loaded standard College Worker roles (Hostel Head/Manager/Warden, Mess, Bus & Ambulance Drivers).');
  };

  const toggleRuleRole = (roleName) => {
    setRuleForm((p) => ({
      ...p,
      applicableRoles: p.applicableRoles.includes(roleName)
        ? p.applicableRoles.filter((r) => r !== roleName)
        : [...p.applicableRoles, roleName],
    }));
  };

  const saveRule = (e) => {
    e.preventDefault();
    if (!ruleForm.title.trim() || !ruleForm.description.trim()) return;
    const rec = {
      id: editRuleId || `RULE-${Date.now().toString().slice(-4)}`,
      ...ruleForm,
      title: ruleForm.title.trim(),
      description: ruleForm.description.trim(),
      updatedBy: currentUser?.name || 'Master Admin',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      facilityRules: editRuleId
        ? (prev.facilityRules || []).map((r) => (r.id === editRuleId ? rec : r))
        : [rec, ...(prev.facilityRules || [])],
    }), editRuleId ? `Rule "${rec.title}" updated!` : `Rule "${rec.title}" published to College Worker & Student Portals!`);
    setRuleForm(emptyRule);
    setEditRuleId(null);
  };

  const loadStandardRules = () => {
    updateDb((prev) => {
      const existing = new Set((prev.facilityRules || []).map((r) => r.title.toLowerCase()));
      const additions = DEFAULT_RULE_TEMPLATES
        .filter((t) => !existing.has(t.title.toLowerCase()))
        .map((t, i) => ({
          id: `RULE-STD-${Date.now().toString().slice(-3)}-${i}`,
          ...t,
          updatedBy: currentUser?.name || 'Master Admin',
          updatedAt: new Date().toISOString().slice(0, 10),
        }));
      return { ...prev, facilityRules: [...(prev.facilityRules || []), ...additions] };
    }, 'Loaded starter Hostel, Mess, Bus Driver, Ambulance & General Worker rules.');
  };

  const toggleWorkerRole = (workerId, roleName) => {
    updateDb((prev) => {
      const updated = (prev.collegeWorkers || []).map((w) => {
        if (w.id !== workerId) return w;
        const curr = Array.isArray(w.roles) ? w.roles : (w.role ? [w.role] : []);
        const next = curr.includes(roleName) ? curr.filter((x) => x !== roleName) : [...curr, roleName];
        return { ...w, roles: next, role: next[0] || 'College Worker', designation: next[0] || w.designation };
      });
      const target = updated.find((w) => w.id === workerId);
      const label = target?.roles?.length ? target.roles.join(' + ') : 'College Worker';
      return {
        ...prev,
        collegeWorkers: updated,
        users: prev.users.map((u) => (u.refId === workerId && u.portal === 'worker' ? { ...u, subRole: label } : u)),
      };
    }, 'Updated College Worker role assignment!');
  };

  const updateWorkerField = (workerId, field, value) => {
    updateDb((prev) => ({
      ...prev,
      collegeWorkers: (prev.collegeWorkers || []).map((w) => (w.id === workerId ? { ...w, [field]: value } : w)),
    }), 'Updated worker assignment.');
  };

  const assignWorkerTask = (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    const worker = workersList.find((w) => w.id === taskForm.assignedToId);
    const entry = {
      id: `WTASK-${Date.now().toString().slice(-4)}`,
      ...taskForm,
      assignedToName: worker ? worker.name : 'All College Workers',
      assignedToRole: worker ? (worker.roles?.join(' + ') || worker.role || 'College Worker') : 'All Workers',
      status: 'Pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      workerTasks: [entry, ...(prev.workerTasks || [])],
    }), 'Task allotted to College Worker Portal!');
    setTaskForm({ title: '', assignedToId: '', location: '', dueDate: '', notes: '' });
  };

  const updateStudentFacility = (usn, patch) => {
    updateDb((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.usn === usn ? { ...s, ...patch } : s)),
    }), 'Student facility allotment updated!');
  };

  const hostelAllottedCount = (db.students || []).filter((s) => s.requiresHostel).length;
  const messAllottedCount = (db.students || []).filter((s) => s.requiresMess).length;
  const busAllottedCount = (db.students || []).filter((s) => s.requiresBus).length;

  const filteredRules = ruleDomainFilter
    ? rulesList.filter((r) => r.domain === ruleDomainFilter)
    : rulesList;

  const filteredAllotStudents = (db.students || []).filter((s) => {
    if (allotFilter === 'hostel') return Boolean(s.requiresHostel);
    if (allotFilter === 'mess') return Boolean(s.requiresMess);
    if (allotFilter === 'bus') return Boolean(s.requiresBus);
    return true;
  });

  return (
    <div className="stack">
      <PageHeader
        title="College Workers, Roles, Rules &amp; Facility Control"
        subtitle="Master governance for Hostel Wardens/Head/Managers, Mess Staff, College Bus Drivers, Ambulance Drivers & other campus workers — define roles, rules, shifts, vehicles & student facility allotments."
      />

      <div className="grid-4">
        <StatCard label="College Workers" value={workersList.length} hint={`${workerRolesList.length} custom roles`} icon={HardHat} />
        <StatCard label="Active Rules" value={rulesList.filter((r) => r.isActive !== false).length} hint="Hostel, Mess, Bus & Ambulance" icon={ShieldAlert} />
        <StatCard label="Hostel &amp; Mess Allotted" value={`${hostelAllottedCount} / ${messAllottedCount}`} hint="Hostel / Mess students" icon={Building2} tone="success" />
        <StatCard label="College Bus Allotted" value={busAllottedCount} hint="Active bus pass students" icon={Users} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'roles' ? 'active' : ''}`} onClick={() => setSubTab('roles')}>
          1. Worker Roles CRUD ({workerRolesList.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'rules' ? 'active' : ''}`} onClick={() => setSubTab('rules')}>
          2. Hostel, Mess, Bus &amp; Ambulance Rules ({rulesList.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'workers' ? 'active' : ''}`} onClick={() => setSubTab('workers')}>
          3. Allocate Roles, Units &amp; Tasks ({workersList.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'allotments' ? 'active' : ''}`} onClick={() => setSubTab('allotments')}>
          4. Student Hostel / Mess / Bus Allotments ({db.students.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'leaves_mess' ? 'active' : ''}`} onClick={() => setSubTab('leaves_mess')}>
          5. Hostel Holiday Leaves &amp; Daily Mess ({holidayLeaves.length})
        </button>
      </div>

      {/* TAB 1: WORKER ROLES CRUD */}
      {subTab === 'roles' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveWorkerRole}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row">
                <HardHat size={17} color="var(--accent)" />
                <span className="card-title">{editRoleId ? 'Edit College Worker Role' : 'Create Custom College Worker Role'}</span>
              </div>
              <button type="button" className="btn btn-sm" onClick={loadStandardWorkerRoles}>Load Standard Worker Roles</button>
            </div>

            <div className="grid-2">
              <div className="field">
                <label>Role Name *</label>
                <input className="input" placeholder="e.g. Hostel Head, Hostel Warden, Mess Manager, College Bus Driver, Ambulance Driver, Night Security" value={roleForm.name} onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} required />
              </div>
              <div className="field">
                <label>Role Description &amp; Authority</label>
                <input className="input" placeholder="Responsibilities in College Worker Portal..." value={roleForm.description} onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })} />
              </div>
            </div>

            <div className="field">
              <label>Select College Worker Portal Workspaces Accessible by This Role:</label>
              <div className="grid-2">
                {COLLEGE_WORKER_MODULES.map((m) => {
                  const checked = roleForm.modules.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="emp-section row"
                      style={{ cursor: 'pointer', alignItems: 'flex-start', borderColor: checked ? 'var(--accent)' : undefined }}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleRoleModule(m.id)} style={{ marginTop: 3 }} />
                      <div>
                        <strong>{m.label}</strong>
                        <div className="card-sub">{m.desc}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="row">
              <button type="submit" className="btn btn-primary"><Plus size={14} /> {editRoleId ? 'Update Role' : 'Create Worker Role'}</button>
              {editRoleId && <button type="button" className="btn" onClick={() => { setEditRoleId(null); setRoleForm(emptyRole); }}>Cancel</button>}
            </div>
          </form>

          <div className="card stack">
            <div className="card-title">Configured College Worker Roles ({workerRolesList.length})</div>
            {workerRolesList.length === 0 ? (
              <EmptyState title="No Worker Roles Defined Yet" message="Click 'Load Standard Worker Roles' or create a custom role above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Role Name</th><th>Description</th><th>Allowed Portal Modules</th><th>Actions</th></tr></thead>
                  <tbody>
                    {workerRolesList.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.name}</strong></td>
                        <td><span className="card-sub">{r.description || '—'}</span></td>
                        <td>
                          <div className="row" style={{ gap: 5 }}>
                            {(r.modules || []).map((m) => {
                              const meta = COLLEGE_WORKER_MODULES.find((x) => x.id === m);
                              return <span key={m} className="badge badge-info">{meta ? meta.label.split('—')[0].trim() : m}</span>;
                            })}
                          </div>
                        </td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" onClick={() => { setEditRoleId(r.id); setRoleForm({ name: r.name, description: r.description || '', modules: r.modules || [] }); }}><Edit3 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, workerRoles: (prev.workerRoles || []).filter((x) => x.id !== r.id) }), 'Worker role removed')}><Trash2 size={13} /></button>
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

      {/* TAB 2: RULES & POLICIES (HOSTEL, MESS, BUS DRIVER, AMBULANCE, GENERAL) */}
      {subTab === 'rules' && (
        <div className="stack">
          <UniversalExcelBar
            title="Hostel, Mess, Bus & Ambulance Rules — Bulk Excel Import & Export"
            fileBaseName="Campus-Facility-Rules"
            sheetName="Facility_Rules"
            columns={[
              { key: 'domain', label: 'Rule Domain', required: true, sample: 'Hostel Rules', aliases: ['category'] },
              { key: 'title', label: 'Rule Title', required: true, sample: 'Evening Curfew & Roll Call', aliases: ['rule', 'name'] },
              { key: 'priority', label: 'Priority', sample: 'Mandatory' },
              { key: 'applicableRoles', label: 'Applicable Roles (comma separated)', sample: 'Hostel Warden, Hostel Head', aliases: ['roles'] },
              { key: 'description', label: 'Rule Description', required: true, sample: 'All residents must report by 9:00 PM.' },
            ]}
            exportRows={rulesList.map((r) => ({
              'Rule Domain': r.domain,
              'Rule Title': r.title,
              'Priority': r.priority,
              'Applicable Roles': (r.applicableRoles || []).join(', '),
              'Rule Description': r.description,
              'Active': r.isActive !== false ? 'Yes' : 'Paused',
            }))}
            onImportRows={(rows) => {
              updateDb((prev) => {
                const additions = rows.map((r, idx) => ({
                  id: `RULE-${Date.now().toString().slice(-4)}-${idx}`,
                  domain: String(r.domain || 'General Worker Rules').trim(),
                  title: String(r.title || '').trim(),
                  priority: String(r.priority || 'Mandatory').trim(),
                  applicableRoles: String(r.applicableRoles || '').split(/[,;]+/).map((x) => x.trim()).filter(Boolean),
                  description: String(r.description || '').trim(),
                  isActive: true,
                  updatedBy: currentUser?.name || 'Master Admin',
                  updatedAt: new Date().toISOString().slice(0, 10),
                })).filter((x) => x.title && x.description);
                return { ...prev, facilityRules: [...additions, ...(prev.facilityRules || [])] };
              }, `Imported ${rows.length} rule(s) across portals!`);
            }}
          />
          <form className="card stack" onSubmit={saveRule}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row">
                <ShieldAlert size={17} color="var(--accent)" />
                <span className="card-title">{editRuleId ? 'Edit Facility / Worker Rule' : 'Publish New Hostel, Mess, Bus Driver or Ambulance Rule'}</span>
              </div>
              <button type="button" className="btn btn-sm" onClick={loadStandardRules}>Load Standard Rule Templates</button>
            </div>

            <div className="grid-3">
              <CustomizableSelect
                label="Rule Category / Domain"
                group="facility"
                listKey="ruleDomains"
                value={ruleForm.domain}
                onChange={(val) => setRuleForm((p) => ({ ...p, domain: val }))}
              />
              <div className="field">
                <label>Rule Title *</label>
                <input className="input" placeholder="e.g. Curfew Timing / Bus Speed Limit / Meal Headcount Cutoff" value={ruleForm.title} onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })} required />
              </div>
              <CustomizableSelect
                label="Enforcement Priority"
                group="facility"
                listKey="rulePriorities"
                value={ruleForm.priority}
                onChange={(val) => setRuleForm((p) => ({ ...p, priority: val }))}
              />
            </div>

            <div className="field">
              <label>Rule Details / Operational Policy *</label>
              <textarea className="textarea" placeholder="Write clear instructions enforced inside College Worker Portal and visible to allotted students..." value={ruleForm.description} onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })} required />
            </div>

            <div className="field">
              <label>Applicable Worker Role(s) (leave all unselected to apply to entire domain):</label>
              <div className="row">
                {workerRoleNames.map((rn) => {
                  const active = ruleForm.applicableRoles.includes(rn);
                  return (
                    <button key={rn} type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => toggleRuleRole(rn)}>
                      {active ? '✓ ' : '+ '}{rn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="row">
              <button type="submit" className="btn btn-primary"><Plus size={14} /> {editRuleId ? 'Update Rule' : 'Publish Rule'}</button>
              {editRuleId && <button type="button" className="btn" onClick={() => { setEditRuleId(null); setRuleForm(emptyRule); }}>Cancel</button>}
            </div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Published Institutional Rules ({filteredRules.length})</span>
              <select className="select" style={{ width: 220 }} value={ruleDomainFilter} onChange={(e) => setRuleDomainFilter(e.target.value)}>
                <option value="">All Rule Domains</option>
                {facOpts.ruleDomains.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            {filteredRules.length === 0 ? (
              <EmptyState title="No Rules Published Yet" message="Click 'Load Standard Rule Templates' or create a custom Hostel, Mess, Bus Driver, or Ambulance rule above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Domain &amp; Priority</th><th>Rule Title &amp; Policy</th><th>Applicable Roles</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredRules.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.domain}</strong>
                          <div><span className={`badge ${r.priority === 'Mandatory' ? 'badge-danger' : 'badge-info'}`}>{r.priority}</span></div>
                        </td>
                        <td><strong>{r.title}</strong><div className="card-sub">{r.description}</div></td>
                        <td>
                          {(r.applicableRoles || []).length
                            ? (r.applicableRoles || []).map((ar) => <span key={ar} className="badge" style={{ marginRight: 4, marginBottom: 4 }}>{ar}</span>)
                            : <span className="card-sub">All roles in domain</span>}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`btn btn-sm ${r.isActive !== false ? 'btn-success' : ''}`}
                            onClick={() => updateDb((prev) => ({
                              ...prev,
                              facilityRules: (prev.facilityRules || []).map((x) => (x.id === r.id ? { ...x, isActive: x.isActive === false } : x)),
                            }), 'Toggled rule status')}
                          >
                            {r.isActive !== false ? 'Active' : 'Paused'}
                          </button>
                        </td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" onClick={() => { setEditRuleId(r.id); setRuleForm({ domain: r.domain, title: r.title, priority: r.priority, applicableRoles: r.applicableRoles || [], description: r.description, isActive: r.isActive !== false }); }}><Edit3 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, facilityRules: (prev.facilityRules || []).filter((x) => x.id !== r.id) }), 'Rule deleted')}><Trash2 size={13} /></button>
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

      {/* TAB 3: WORKER ROLE, UNIT & TASK ALLOCATION */}
      {subTab === 'workers' && (
        <div className="stack">
          <div className="card stack">
            <div className="card-title">Manage College Workers — Roles, Hostel/Mess/Bus/Ambulance Units &amp; Direct Rules</div>
            {workersList.length === 0 ? (
              <EmptyState title="No College Workers Added Yet" message="Go to 'Teachers, Students & Staff' → 'College Workers' tab to register Hostel Wardens, Mess Staff, Bus Drivers, Ambulance Drivers, etc." />
            ) : (
              <div className="stack">
                {workersList.map((w) => {
                  const effMods = getCollegeWorkerEffectiveModules(db, w);
                  return (
                    <div key={w.id} className="emp-section stack" style={{ gap: 10 }}>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <div>
                          <strong>{w.name}</strong> <code>{w.idNumber || w.id}</code> <span className="badge badge-info">{w.workerShift || 'Standard Shift'}</span>
                          <div className="card-sub">{w.email} • {w.phone} {w.drivingLicenseNo ? `• License: ${w.drivingLicenseNo}` : ''}</div>
                        </div>
                        <div className="row">
                          {effMods.map((m) => (
                            <span key={m} className="badge badge-success">{COLLEGE_WORKER_MODULES.find((x) => x.id === m)?.label.split('—')[0].trim() || m}</span>
                          ))}
                        </div>
                      </div>

                      <div className="field">
                        <label>Allotted College Worker Role(s):</label>
                        <div className="row">
                          {workerRoleNames.map((rn) => {
                            const has = (w.roles || [w.role]).includes(rn);
                            return (
                              <button key={rn} type="button" className={`btn btn-sm ${has ? 'btn-primary' : ''}`} onClick={() => toggleWorkerRole(w.id, rn)}>
                                {has ? '✓ ' : '+ '}{rn}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid-4">
                        <div className="field">
                          <label>Hostel Block</label>
                          <select className="select" value={w.assignedHostelBlock || ''} onChange={(e) => updateWorkerField(w.id, 'assignedHostelBlock', e.target.value)}>
                            <option value="">All / None</option>
                            {facOpts.hostelBlocks.map((b) => <option key={b} value={b}>{b}</option>)}
                          </select>
                        </div>
                        <div className="field">
                          <label>Mess Unit</label>
                          <select className="select" value={w.assignedMessUnit || ''} onChange={(e) => updateWorkerField(w.id, 'assignedMessUnit', e.target.value)}>
                            <option value="">All / None</option>
                            {facOpts.messUnits.map((u) => <option key={u} value={u}>{u}</option>)}
                          </select>
                        </div>
                        <div className="field">
                          <label>Bus Route &amp; Vehicle</label>
                          <select className="select" value={w.assignedBusRoute || ''} onChange={(e) => updateWorkerField(w.id, 'assignedBusRoute', e.target.value)}>
                            <option value="">None</option>
                            {facOpts.busRoutes.map((r) => <option key={r} value={r}>{r}</option>)}
                          </select>
                        </div>
                        <div className="field">
                          <label>Ambulance / Shift</label>
                          <select className="select" value={w.assignedAmbulanceNo || ''} onChange={(e) => updateWorkerField(w.id, 'assignedAmbulanceNo', e.target.value)}>
                            <option value="">None</option>
                            {facOpts.ambulanceVehicles.map((a) => <option key={a} value={a}>{a}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <form className="card stack" onSubmit={assignWorkerTask}>
            <div className="row"><ClipboardList size={17} color="var(--accent)" /><span className="card-title">Assign Direct Duty / Task to College Worker</span></div>
            <div className="grid-3">
              <input className="input" placeholder="Task Title (e.g. Inspect Block A Water Tank / Bus Brake Check)" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
              <select className="select" value={taskForm.assignedToId} onChange={(e) => setTaskForm({ ...taskForm, assignedToId: e.target.value })}>
                <option value="">All College Workers</option>
                {workersList.map((w) => <option key={w.id} value={w.id}>{w.name} ({(w.roles || [w.role]).join(' + ')})</option>)}
              </select>
              <input className="input" placeholder="Location / Route / Block" value={taskForm.location} onChange={(e) => setTaskForm({ ...taskForm, location: e.target.value })} />
              <input type="date" className="input" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
              <input className="input" style={{ gridColumn: 'span 2' }} placeholder="Instructions / Master rule note..." value={taskForm.notes} onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })} />
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Assign Task</button></div>
          </form>

          {(db.workerTasks || []).length > 0 && (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Task</th><th>Assigned Worker</th><th>Location / Due</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {(db.workerTasks || []).map((t) => (
                      <tr key={t.id}>
                        <td><strong>{t.title}</strong><div className="card-sub">{t.notes}</div></td>
                        <td>{t.assignedToName} <span className="badge">{t.assignedToRole}</span></td>
                        <td>{t.location || 'Campus'} • {t.dueDate || 'Today'}</td>
                        <td><span className={`badge ${t.status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>{t.status}</span></td>
                        <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, workerTasks: (prev.workerTasks || []).filter((x) => x.id !== t.id) }), 'Task removed')}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LIVE STUDENT HOSTEL / MESS / BUS ALLOTMENTS */}
      {subTab === 'allotments' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <div className="card-title">Student Hostel, Mess &amp; College Bus Allotments</div>
              <div className="card-sub">Captured during Student Admission — toggle or update any student's allotment live here.</div>
            </div>
            <div className="row">
              {['all', 'hostel', 'mess', 'bus'].map((f) => (
                <button key={f} type="button" className={`btn btn-sm ${allotFilter === f ? 'btn-primary' : ''}`} onClick={() => setAllotFilter(f)}>
                  {f === 'all' ? 'All Students' : f === 'hostel' ? `Hostel (${hostelAllottedCount})` : f === 'mess' ? `Mess (${messAllottedCount})` : `Bus (${busAllottedCount})`}
                </button>
              ))}
            </div>
          </div>

          {filteredAllotStudents.length === 0 ? (
            <EmptyState title="No Students Found" message="Admit students and enable Hostel, Mess, or College Bus access to manage allotments here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Hostel Access &amp; Block</th>
                    <th>Mess Access &amp; Preference</th>
                    <th>College Bus Access &amp; Route</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAllotStudents.map((s) => (
                    <tr key={s.usn}>
                      <td>
                        <strong>{s.name}</strong>
                        <div className="card-sub"><code>{s.idNumber || s.usn}</code> • {s.dept} {s.semester}</div>
                      </td>
                      <td>
                        <div className="stack" style={{ gap: 4 }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${s.requiresHostel ? 'btn-success' : ''}`}
                            onClick={() => updateStudentFacility(s.usn, { requiresHostel: !s.requiresHostel, hostelBlock: s.hostelBlock || facOpts.hostelBlocks[0] || '' })}
                          >
                            <CheckCircle2 size={12} /> {s.requiresHostel ? 'Hostel Allotted' : 'Enable Hostel'}
                          </button>
                          {s.requiresHostel && (
                            <select className="select" style={{ padding: '4px 6px', fontSize: 12 }} value={s.hostelBlock || ''} onChange={(e) => updateStudentFacility(s.usn, { hostelBlock: e.target.value })}>
                              {facOpts.hostelBlocks.map((b) => <option key={b} value={b}>{b}</option>)}
                            </select>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="stack" style={{ gap: 4 }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${s.requiresMess ? 'btn-success' : ''}`}
                            onClick={() => updateStudentFacility(s.usn, { requiresMess: !s.requiresMess, messUnit: s.messUnit || facOpts.messUnits[0] || '', mealPreference: s.mealPreference || facOpts.mealPreferences[0] || 'Pure Veg' })}
                          >
                            <CheckCircle2 size={12} /> {s.requiresMess ? 'Mess Allotted' : 'Enable Mess'}
                          </button>
                          {s.requiresMess && (
                            <select className="select" style={{ padding: '4px 6px', fontSize: 12 }} value={s.messUnit || ''} onChange={(e) => updateStudentFacility(s.usn, { messUnit: e.target.value })}>
                              {facOpts.messUnits.map((u) => <option key={u} value={u}>{u}</option>)}
                            </select>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="stack" style={{ gap: 4 }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${s.requiresBus ? 'btn-success' : ''}`}
                            onClick={() => updateStudentFacility(s.usn, { requiresBus: !s.requiresBus, busRoute: s.busRoute || facOpts.busRoutes[0] || '' })}
                          >
                            <CheckCircle2 size={12} /> {s.requiresBus ? 'Bus Allotted' : 'Enable Bus'}
                          </button>
                          {s.requiresBus && (
                            <select className="select" style={{ padding: '4px 6px', fontSize: 12 }} value={s.busRoute || ''} onChange={(e) => updateStudentFacility(s.usn, { busRoute: e.target.value })}>
                              {facOpts.busRoutes.map((r) => <option key={r} value={r}>{r}</option>)}
                            </select>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: HOSTEL HOLIDAY LEAVES & DAILY MESS COMING / NOT COMING */}
      {subTab === 'leaves_mess' && (
        <div className="stack">
          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row">
                <Calendar size={17} color="var(--accent)" />
                <div>
                  <div className="card-title">Hosteller Holiday Leave Requests — Master Control ({holidayLeaves.length})</div>
                  <div className="card-sub">Live sync from Student Portal &amp; Hostel Warden Desk — Master can approve/override, reject, or monitor check-out/return status.</div>
                </div>
              </div>
              <span className="badge badge-warning">{holidayLeaves.filter((l) => l.status === 'Pending Hostel').length} Pending Hostel</span>
            </div>

            {holidayLeaves.length === 0 ? (
              <EmptyState title="No Hostel Holiday Leave Requests Yet" message="When hostellers apply for holiday leave in Student Portal, requests appear here and in Hostel Desk." />
            ) : (
              <div className="stack">
                {holidayLeaves.map((lv) => (
                  <div key={lv.id} className="ticket-row-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div className="row">
                        <code>{lv.id}</code>
                        <strong>{lv.studentName}</strong>
                        <span className="badge badge-info">{lv.hostelBlock} {lv.hostelRoomNo ? `• ${lv.hostelRoomNo}` : ''}</span>
                        <span className="badge">{lv.leaveType}</span>
                        {lv.autoSkipMess && <span className="badge badge-warning">Mess Auto-Skipped</span>}
                      </div>
                      <div className="row">
                        <span className={`badge ${/approved/i.test(lv.status) ? 'badge-success' : /rejected/i.test(lv.status) ? 'badge-danger' : 'badge-warning'}`}>{lv.status}</span>
                        <span className="badge badge-info">{lv.checkoutStatus || 'Not Left'}</span>
                      </div>
                    </div>
                    <div className="card-sub">
                      Dates: <strong>{lv.fromDate} ({lv.fromTime}) &rarr; {lv.toDate} ({lv.returnTime})</strong> &middot; Destination: <strong>{lv.destination || '—'}</strong> &middot; Parent: {lv.emergencyContact || lv.parentPhone || '—'}
                    </div>
                    <div style={{ fontSize: 13 }}>Reason: {lv.reason}</div>
                    {lv.hostelRemarks && <div className="card-sub"><strong>Hostel Warden Remarks:</strong> {lv.hostelRemarks}</div>}
                    {lv.masterRemarks && <div className="card-sub"><strong>Master Remarks:</strong> {lv.masterRemarks}</div>}
                    <div className="custom-input-row">
                      <input
                        className="input"
                        placeholder="Master Portal remarks / override note..."
                        value={masterLeaveNotes[lv.id] ?? ''}
                        onChange={(e) => setMasterLeaveNotes((p) => ({ ...p, [lv.id]: e.target.value }))}
                      />
                      <button type="button" className="btn btn-sm btn-success" onClick={() => masterActOnHolidayLeave(lv.id, 'Approved by Master')}>
                        <CheckCircle2 size={13} /> Master Approve
                      </button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => masterActOnHolidayLeave(lv.id, 'Rejected')}>
                        <XCircle size={13} /> Reject
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => masterSetLeaveCheckout(lv.id, 'Left Hostel')}>Left Hostel</button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => masterSetLeaveCheckout(lv.id, 'Returned')}>Returned</button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, hostelHolidayLeaves: (prev.hostelHolidayLeaves || []).filter((x) => x.id !== lv.id) }), 'Leave removed')}><Trash2 size={12} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row">
                <Utensils size={17} color="var(--accent)" />
                <div>
                  <div className="card-title">Live Daily Mess Attendance — Coming vs. Not Coming ({messSummaryDate})</div>
                  <div className="card-sub">Real-time headcounts combining Student Coming/Not Coming marks, Hostel Holiday Leave auto-skips &amp; Mess Opt-Outs.</div>
                </div>
              </div>
              <div className="row">
                <input type="date" className="input" style={{ width: 165 }} value={messSummaryDate} onChange={(e) => setMessSummaryDate(e.target.value)} />
                <select className="select" style={{ width: 205 }} value={messSummarySlot || facOpts.mealSlots[0] || ''} onChange={(e) => setMessSummarySlot(e.target.value)}>
                  {facOpts.mealSlots.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead><tr><th>Meal Slot</th><th>Allotted Students</th><th>Confirmed Coming</th><th>Not Coming (No / Holiday / Opt-Out)</th><th>Default Coming</th><th>Net Expected</th></tr></thead>
                <tbody>
                  {facOpts.mealSlots.map((slot) => {
                    const list = messStudents.map((s) => getStudentMessStatusForSlot(db, s.usn, messSummaryDate, slot));
                    const confYes = list.filter((x) => x.attending && x.explicit).length;
                    const noCnt = list.filter((x) => !x.attending).length;
                    const defYes = list.filter((x) => x.attending && !x.explicit).length;
                    return (
                      <tr key={slot}>
                        <td><strong>{slot}</strong></td>
                        <td>{messStudents.length}</td>
                        <td><span className="badge badge-success">{confYes} Yes</span></td>
                        <td><span className="badge badge-danger">{noCnt} No</span></td>
                        <td>{defYes}</td>
                        <td><span className="badge badge-success">{confYes + defYes} Meals</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {messStudents.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student</th><th>Mess Unit</th><th>Status for {messSummarySlot || facOpts.mealSlots[0]}</th><th>Reason / Source</th></tr></thead>
                  <tbody>
                    {messStudents.map((s) => {
                      const st = getStudentMessStatusForSlot(db, s.usn, messSummaryDate, messSummarySlot || facOpts.mealSlots[0] || '');
                      return (
                        <tr key={`mm-${s.usn}`}>
                          <td><strong>{s.name}</strong> <code>{s.idNumber || s.usn}</code></td>
                          <td>{s.messUnit || 'Main Mess'}</td>
                          <td><span className={`badge ${st.attending ? 'badge-success' : 'badge-danger'}`}>{st.attending ? 'Coming (Yes)' : 'Not Coming (No)'}</span></td>
                          <td>{st.source}{st.notes ? ` • ${st.notes}` : ''}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
