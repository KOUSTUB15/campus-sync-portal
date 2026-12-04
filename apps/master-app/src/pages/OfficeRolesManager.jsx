import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Briefcase, Users, CheckCircle2, ClipboardList } from 'lucide-react';
import {
  useCampusStore,
  OFFICE_MODULES,
  DEFAULT_OFFICE_ROLE_TEMPLATES,
  TEACHER_MODULES,
  DEFAULT_TEACHER_ROLE_TEMPLATES,
  getWorkerEffectiveModules,
  getTeacherEffectiveModules,
  getTerminology,
  buildTitledName,
  PageHeader,
  EmptyState,
} from '@campus/shared-core';

export default function OfficeRolesManager() {
  const { db, updateDb, currentUser } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('teacherRoles');

  // Office Role CRUD
  const emptyOfficeRole = { name: '', description: '', modules: [] };
  const [rForm, setRForm] = useState(emptyOfficeRole);
  const [editRoleId, setEditRoleId] = useState(null);

  // Teacher Role CRUD (customizable for all fields of education)
  const emptyTeacherRole = { name: '', description: '', modules: ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'] };
  const [trForm, setTrForm] = useState(emptyTeacherRole);
  const [editTRoleId, setEditTRoleId] = useState(null);

  // Direct Task assignment to office workers
  const [taskForm, setTaskForm] = useState({ title: '', assignedToId: '', dueDate: '', location: '', notes: '' });

  const officeRolesList = db.officeRoles || [];
  const teacherRolesList = db.teacherRoles || [];

  const toggleOfficeModule = (modId) => {
    setRForm((p) => ({
      ...p,
      modules: p.modules.includes(modId) ? p.modules.filter((m) => m !== modId) : [...p.modules, modId],
    }));
  };

  const toggleTeacherModule = (modId) => {
    setTrForm((p) => ({
      ...p,
      modules: p.modules.includes(modId) ? p.modules.filter((m) => m !== modId) : [...p.modules, modId],
    }));
  };

  const saveOfficeRole = (e) => {
    e.preventDefault();
    const cleanName = rForm.name.trim();
    if (!cleanName) return;
    const rec = { id: editRoleId || `ROLE-${Date.now().toString().slice(-4)}`, name: cleanName, description: rForm.description.trim(), modules: rForm.modules };
    updateDb((prev) => ({
      ...prev,
      officeRoles: editRoleId ? (prev.officeRoles || []).map((r) => (r.id === editRoleId ? rec : r)) : [rec, ...(prev.officeRoles || [])],
    }), editRoleId ? `Office role "${cleanName}" updated!` : `Office role "${cleanName}" created!`);
    setRForm(emptyOfficeRole);
    setEditRoleId(null);
  };

  const saveTeacherRole = (e) => {
    e.preventDefault();
    const cleanName = trForm.name.trim();
    if (!cleanName) return;
    const rec = { id: editTRoleId || `TROLE-${Date.now().toString().slice(-4)}`, name: cleanName, description: trForm.description.trim(), modules: trForm.modules };
    updateDb((prev) => ({
      ...prev,
      teacherRoles: editTRoleId ? (prev.teacherRoles || []).map((r) => (r.id === editTRoleId ? rec : r)) : [rec, ...(prev.teacherRoles || [])],
    }), editTRoleId ? `Teacher role "${cleanName}" updated across all portals!` : `Custom Teacher role "${cleanName}" created!`);
    setTrForm(emptyTeacherRole);
    setEditTRoleId(null);
  };

  const loadStandardOfficeRoles = () => {
    updateDb((prev) => {
      const existing = new Set((prev.officeRoles || []).map((r) => r.name.toLowerCase()));
      const additions = DEFAULT_OFFICE_ROLE_TEMPLATES
        .filter((t) => !existing.has(t.name.toLowerCase()))
        .map((t, i) => ({ id: `ROLE-STD-${Date.now().toString().slice(-3)}-${i}`, ...t }));
      return { ...prev, officeRoles: [...(prev.officeRoles || []), ...additions] };
    }, 'Loaded standard Office Roles.');
  };

  const loadStandardTeacherRoles = () => {
    updateDb((prev) => {
      const existing = new Set((prev.teacherRoles || []).map((r) => r.name.toLowerCase()));
      const additions = DEFAULT_TEACHER_ROLE_TEMPLATES
        .filter((t) => !existing.has(t.name.toLowerCase()))
        .map((t, i) => ({ id: `TROLE-STD-${Date.now().toString().slice(-3)}-${i}`, ...t }));
      return { ...prev, teacherRoles: [...(prev.teacherRoles || []), ...additions] };
    }, 'Loaded standard Teacher Roles (HOD, Faculty, Assistant Professor, Lab/Practical Instructor, Coordinators).');
  };

  const toggleWorkerRole = (workerId, roleName) => {
    updateDb((prev) => {
      const updatedWorkers = prev.officeWorkers.map((w) => {
        if (w.id !== workerId) return w;
        const currentRoles = Array.isArray(w.roles) && w.roles.length ? w.roles : (w.role ? [w.role] : []);
        const exists = currentRoles.includes(roleName);
        const nextRoles = exists ? currentRoles.filter((r) => r !== roleName) : [...currentRoles, roleName];
        return { ...w, roles: nextRoles, role: nextRoles[0] || '' };
      });
      const target = updatedWorkers.find((w) => w.id === workerId);
      const subRoleLabel = target?.roles?.length ? target.roles.join(' + ') : 'Office Staff';
      return {
        ...prev,
        officeWorkers: updatedWorkers,
        users: prev.users.map((u) => (u.refId === workerId && u.portal === 'college' ? { ...u, subRole: subRoleLabel } : u)),
      };
    }, 'Updated office worker role allotment (live on College Portal)!');
  };

  const toggleWorkerExtraModule = (workerId, modId) => {
    updateDb((prev) => ({
      ...prev,
      officeWorkers: prev.officeWorkers.map((w) => {
        if (w.id !== workerId) return w;
        const curr = Array.isArray(w.extraModules) ? w.extraModules : [];
        const next = curr.includes(modId) ? curr.filter((m) => m !== modId) : [...curr, modId];
        return { ...w, extraModules: next };
      }),
    }), 'Updated extra office module allotment!');
  };

  const toggleTeacherAssignedRole = (teacherId, roleName) => {
    updateDb((prev) => {
      const updatedTeachers = prev.teachers.map((t) => {
        if (t.id !== teacherId) return t;
        const currentRoles = Array.isArray(t.roles) && t.roles.length ? t.roles : (t.designation ? [t.designation] : []);
        const exists = currentRoles.includes(roleName);
        const nextRoles = exists ? currentRoles.filter((r) => r !== roleName) : [...currentRoles, roleName];
        return { ...t, roles: nextRoles, designation: nextRoles[0] || 'Faculty' };
      });
      const target = updatedTeachers.find((t) => t.id === teacherId);
      const subRoleLabel = target?.roles?.length ? target.roles.join(' + ') : (target?.designation || 'Faculty');
      return {
        ...prev,
        teachers: updatedTeachers,
        users: prev.users.map((u) => (u.refId === teacherId && u.portal === 'teacher' ? { ...u, subRole: subRoleLabel } : u)),
      };
    }, 'Updated teacher role allotment (live on Teachers Portal)!');
  };

  const toggleTeacherExtraModule = (teacherId, modId) => {
    updateDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => {
        if (t.id !== teacherId) return t;
        const curr = Array.isArray(t.extraModules) ? t.extraModules : [];
        const next = curr.includes(modId) ? curr.filter((m) => m !== modId) : [...curr, modId];
        return { ...t, extraModules: next };
      }),
    }), 'Updated extra teacher portal module allotment!');
  };

  const assignTask = (e) => {
    e.preventDefault();
    const worker = db.officeWorkers.find((w) => w.id === taskForm.assignedToId);
    updateDb((prev) => ({
      ...prev,
      officeTasks: [{
        id: `TSK-${Date.now().toString().slice(-4)}`,
        ...taskForm,
        assignedToName: worker ? worker.name : 'All Support Staff',
        assignedToRole: worker ? (worker.roles?.join(' + ') || worker.role) : 'Peon',
        status: 'Pending',
        createdBy: `${currentUser.name} (Master)`,
      }, ...prev.officeTasks],
    }), 'Office work task allotted!');
    setTaskForm({ title: '', assignedToId: '', dueDate: '', location: '', notes: '' });
  };

  const localizedTeacherModuleLabel = (m) =>
    m.label
      .replace(/Practical\/Lab/g, `${terms.practicalLabel}`)
      .replace(/Subjects/g, `${terms.subjectLabel}s`)
      .replace(/Projects/g, `${terms.projectLabel}s`);

  return (
    <div className="stack">
      <PageHeader
        title="Customizable Teacher Roles &amp; Office Roles Manager"
        subtitle={`Create, edit, or delete custom Teacher Roles (e.g. HOD, Professor, ${terms.practicalLabel} Instructor, Coordinator) and Office Roles, then allot multiple roles or work modules to any staff member.`}
      />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'teacherRoles' ? 'active' : ''}`} onClick={() => setSubTab('teacherRoles')}>Teacher Roles CRUD ({teacherRolesList.length})</button>
        <button className={`tab-btn ${subTab === 'allotTeachers' ? 'active' : ''}`} onClick={() => setSubTab('allotTeachers')}>Allot Teacher Roles ({db.teachers.length})</button>
        <button className={`tab-btn ${subTab === 'officeRoles' ? 'active' : ''}`} onClick={() => setSubTab('officeRoles')}>Office Roles CRUD ({officeRolesList.length})</button>
        <button className={`tab-btn ${subTab === 'allotOffice' ? 'active' : ''}`} onClick={() => setSubTab('allotOffice')}>Allot Office Roles ({db.officeWorkers.length})</button>
        <button className={`tab-btn ${subTab === 'tasks' ? 'active' : ''}`} onClick={() => setSubTab('tasks')}>Office Tasks ({db.officeTasks.length})</button>
      </div>

      {subTab === 'teacherRoles' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveTeacherRole}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row"><Users size={18} color="var(--accent)" /><span className="card-title">{editTRoleId ? 'Edit Custom Teacher Role' : 'Create Customizable Teacher Role (All Fields of Education)'}</span></div>
              <button type="button" className="btn btn-sm" onClick={loadStandardTeacherRoles}>Load Standard Teacher Roles</button>
            </div>
            <div className="grid-2">
              <div className="field"><label>Role Name *</label><input className="input" placeholder={`e.g. HOD, Senior Professor, ${terms.practicalLabel} Tutor, Clinical Supervisor, Moot Coordinator`} value={trForm.name} onChange={(e) => setTrForm({ ...trForm, name: e.target.value })} required /></div>
              <div className="field"><label>Description</label><input className="input" placeholder="Scope of responsibilities in Teachers Portal" value={trForm.description} onChange={(e) => setTrForm({ ...trForm, description: e.target.value })} /></div>
            </div>
            <div className="field">
              <label>Select Authorized Teachers Portal Modules for This Role:</label>
              <div className="grid-2" style={{ gap: 8 }}>
                {TEACHER_MODULES.map((m) => (
                  <label key={m.id} className="row" style={{ padding: 9, borderRadius: 5, border: '1px solid var(--border)', background: trForm.modules.includes(m.id) ? 'var(--accent-soft)' : 'var(--surface-elevated)', cursor: 'pointer', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <input type="checkbox" checked={trForm.modules.includes(m.id)} onChange={() => toggleTeacherModule(m.id)} style={{ marginTop: 3 }} />
                    <div>
                      <strong style={{ fontSize: 13 }}>{localizedTeacherModuleLabel(m)}</strong>
                      <div className="card-sub" style={{ fontSize: 11.5 }}>{m.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editTRoleId ? 'Update Teacher Role' : 'Create Teacher Role'}</button>
              {editTRoleId && <button type="button" className="btn" onClick={() => { setEditTRoleId(null); setTrForm(emptyTeacherRole); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {teacherRolesList.length === 0 ? (
              <EmptyState title="No Custom Teacher Roles Yet" message="Create a custom Teacher Role above or click 'Load Standard Teacher Roles'." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Teacher Role</th><th>Description</th><th>Authorized Modules</th><th>Actions</th></tr></thead>
                  <tbody>
                    {teacherRolesList.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.name}</strong></td>
                        <td>{r.description || '—'}</td>
                        <td>{(r.modules || []).map((mid) => <span key={mid} className="badge" style={{ marginRight: 4, marginBottom: 4 }}>{mid}</span>)}</td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditTRoleId(r.id); setTrForm({ name: r.name, description: r.description || '', modules: r.modules || [] }); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, teacherRoles: (prev.teacherRoles || []).filter((x) => x.id !== r.id) }), `Teacher role "${r.name}" deleted`)}><Trash2 size={13} /></button>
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

      {subTab === 'allotTeachers' && (
        <div className="stack">
          {db.teachers.length === 0 ? (
            <EmptyState title="No Teachers Added Yet" message="Add teachers in 'Teachers, Students & Staff' first, then customize their roles or portal modules here." />
          ) : (
            db.teachers.map((t) => {
              const assignedRoles = Array.isArray(t.roles) && t.roles.length ? t.roles : (t.designation ? [t.designation] : ['Faculty']);
              const effective = getTeacherEffectiveModules(db, t);
              return (
                <div key={t.id} className="card stack">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <strong>{buildTitledName(t)}</strong> <code>{t.id}</code>
                      <div className="card-sub">{t.email} • {t.dept} • Effective Portal Modules: <strong>{effective.length}</strong></div>
                    </div>
                    <div className="row">{assignedRoles.map((rn) => <span key={rn} className="badge badge-info">{rn}</span>)}</div>
                  </div>
                  <div className="field">
                    <label>Allot Customizable Teacher Role(s):</label>
                    <div className="row">
                      {teacherRolesList.map((r) => {
                        const active = assignedRoles.includes(r.name);
                        return (
                          <button key={r.id} type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => toggleTeacherAssignedRole(t.id, r.name)}>
                            {active ? <CheckCircle2 size={13} /> : <Plus size={13} />} {r.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="field">
                    <label>Or Grant Individual Extra Teacher Portal Modules Directly:</label>
                    <div className="row">
                      {TEACHER_MODULES.map((m) => {
                        const hasDirect = (t.extraModules || []).includes(m.id);
                        const hasViaRole = effective.includes(m.id) && !hasDirect;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            className={`btn btn-sm ${hasDirect ? 'btn-success' : hasViaRole ? 'btn-ghost' : ''}`}
                            onClick={() => toggleTeacherExtraModule(t.id, m.id)}
                          >
                            {hasDirect ? '✓ Extra: ' : hasViaRole ? '● Via Role: ' : '+ '}{m.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'officeRoles' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveOfficeRole}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row"><Briefcase size={18} color="var(--accent)" /><span className="card-title">{editRoleId ? 'Edit Office Role' : 'Create New Office Role'}</span></div>
              <button type="button" className="btn btn-sm" onClick={loadStandardOfficeRoles}>Load Standard Office Roles</button>
            </div>
            <div className="grid-2">
              <div className="field"><label>Role Name *</label><input className="input" placeholder="e.g. Accountant, Peon, Ward Clerk, Hostel Warden" value={rForm.name} onChange={(e) => setRForm({ ...rForm, name: e.target.value })} required /></div>
              <div className="field"><label>Description</label><input className="input" placeholder="Short description of responsibilities" value={rForm.description} onChange={(e) => setRForm({ ...rForm, description: e.target.value })} /></div>
            </div>
            <div className="field">
              <label>Select Authorized College Portal Modules for This Role:</label>
              <div className="grid-2" style={{ gap: 8 }}>
                {OFFICE_MODULES.map((m) => (
                  <label key={m.id} className="row" style={{ padding: 9, borderRadius: 5, border: '1px solid var(--border)', background: rForm.modules.includes(m.id) ? 'var(--accent-soft)' : 'var(--surface-elevated)', cursor: 'pointer', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <input type="checkbox" checked={rForm.modules.includes(m.id)} onChange={() => toggleOfficeModule(m.id)} style={{ marginTop: 3 }} />
                    <div>
                      <strong style={{ fontSize: 13 }}>{m.label}</strong>
                      <div className="card-sub" style={{ fontSize: 11.5 }}>{m.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editRoleId ? 'Update Role' : 'Create Office Role'}</button>
              {editRoleId && <button type="button" className="btn" onClick={() => { setEditRoleId(null); setRForm(emptyOfficeRole); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {officeRolesList.length === 0 ? (
              <EmptyState title="No Office Roles Created Yet" message="Create a custom role above or click 'Load Standard Office Roles'." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Role Name</th><th>Description</th><th>Authorized Modules</th><th>Actions</th></tr></thead>
                  <tbody>
                    {officeRolesList.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.name}</strong></td>
                        <td>{r.description || '—'}</td>
                        <td>{(r.modules || []).map((mid) => <span key={mid} className="badge" style={{ marginRight: 4, marginBottom: 4 }}>{mid}</span>)}</td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditRoleId(r.id); setRForm({ name: r.name, description: r.description || '', modules: r.modules || [] }); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, officeRoles: (prev.officeRoles || []).filter((x) => x.id !== r.id) }), `Office role "${r.name}" deleted`)}><Trash2 size={13} /></button>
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

      {subTab === 'allotOffice' && (
        <div className="stack">
          {db.officeWorkers.length === 0 ? (
            <EmptyState title="No Office Workers Added Yet" message="Add Office Workers in 'Teachers, Students & Staff' first, then allot multiple roles or extra work modules here." />
          ) : (
            db.officeWorkers.map((w) => {
              const assignedRoles = Array.isArray(w.roles) && w.roles.length ? w.roles : (w.role ? [w.role] : []);
              const effective = getWorkerEffectiveModules(db, w);
              return (
                <div key={w.id} className="card stack">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <strong>{buildTitledName(w)}</strong> <code>{w.id}</code>
                      <div className="card-sub">{w.email} • Effective College Portal Tabs: <strong>{effective.length}</strong></div>
                    </div>
                    <div className="row">{assignedRoles.map((rn) => <span key={rn} className="badge badge-info">{rn}</span>)}</div>
                  </div>
                  <div className="field">
                    <label>Allot One or Multiple Office Roles (e.g. Accountant + Peon):</label>
                    <div className="row">
                      {officeRolesList.map((r) => {
                        const active = assignedRoles.includes(r.name);
                        return (
                          <button key={r.id} type="button" className={`btn btn-sm ${active ? 'btn-primary' : ''}`} onClick={() => toggleWorkerRole(w.id, r.name)}>
                            {active ? <CheckCircle2 size={13} /> : <Plus size={13} />} {r.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="field">
                    <label>Or Allot Individual Extra Work Modules Directly:</label>
                    <div className="row">
                      {OFFICE_MODULES.map((m) => {
                        const hasDirect = (w.extraModules || []).includes(m.id);
                        const hasViaRole = effective.includes(m.id) && !hasDirect;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            className={`btn btn-sm ${hasDirect ? 'btn-success' : hasViaRole ? 'btn-ghost' : ''}`}
                            onClick={() => toggleWorkerExtraModule(w.id, m.id)}
                          >
                            {hasDirect ? '✓ Extra: ' : hasViaRole ? '● Via Role: ' : '+ '}{m.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'tasks' && (
        <div className="stack">
          <form className="card stack" onSubmit={assignTask}>
            <div className="row"><ClipboardList size={18} color="var(--accent)" /><span className="card-title">Allot Specific Duty / Task to Any Office Worker</span></div>
            <div className="grid-3">
              <input className="input" placeholder="Work / Task Title" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
              <select className="select" value={taskForm.assignedToId} onChange={(e) => setTaskForm({ ...taskForm, assignedToId: e.target.value })}>
                <option value="">All Peons / Duty Staff</option>
                {db.officeWorkers.map((w) => <option key={w.id} value={w.id}>{w.name} ({(w.roles?.join(' + ') || w.role)})</option>)}
              </select>
              <input className="input" placeholder="Location / Room" value={taskForm.location} onChange={(e) => setTaskForm({ ...taskForm, location: e.target.value })} />
              <input type="date" className="input" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
              <input className="input" style={{ gridColumn: 'span 2' }} placeholder="Work instructions" value={taskForm.notes} onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })} />
            </div>
            <div><button className="btn btn-primary" type="submit"><Plus size={15} /> Allot Task</button></div>
          </form>

          <div className="card">
            {db.officeTasks.length === 0 ? (
              <EmptyState title="No Direct Tasks Assigned" message="Assign a task above to any worker." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Task</th><th>Assigned Worker</th><th>Location / Due</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {db.officeTasks.map((t) => (
                      <tr key={t.id}>
                        <td><strong>{t.title}</strong><div className="card-sub">{t.notes}</div></td>
                        <td>{t.assignedToName} <span className="badge">{t.assignedToRole}</span></td>
                        <td>{t.location || '—'} • {t.dueDate || 'Today'}</td>
                        <td><span className={`badge ${t.status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>{t.status}</span></td>
                        <td><button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, officeTasks: prev.officeTasks.filter((x) => x.id !== t.id) }), 'Task removed')}><Trash2 size={13} /></button></td>
                      </tr>
                    ))}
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
