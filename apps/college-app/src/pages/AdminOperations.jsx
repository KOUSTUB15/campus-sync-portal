import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Calendar, Users, BookOpen, ClipboardList, Award, Printer, CheckCircle2 } from 'lucide-react';
import { useCampusStore, getFacilityOptions, getTerminology, PageHeader, EmptyState, CustomizableSelect, UniversalExcelBar, escapeHtml, printDocumentHtml } from '@campus/shared-core';

export default function AdminOperations() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('subjects');

  // Subject allotment
  const emptySub = { catalogId: '', code: '', name: '', dept: db.departments[0]?.code || '', semester: db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem', type: getFacilityOptions(db).subjectTypes[0] || 'Theory', credits: '4', facultyId: '' };
  const [sForm, setSForm] = useState(emptySub);
  const [editSubId, setEditSubId] = useState(null);

  // Faculty meeting
  const emptyMeet = { title: '', date: '', time: '', venue: '', agenda: '', minutes: '' };
  const [mForm, setMForm] = useState(emptyMeet);
  const [editMeetId, setEditMeetId] = useState(null);

  // Semester calendar
  const emptyCal = { date: '', endDate: '', title: '', category: 'Academic', description: '' };
  const [cForm, setCForm] = useState(emptyCal);
  const [editCalId, setEditCalId] = useState(null);

  // Peon / Office task assignment
  const [taskForm, setTaskForm] = useState({ title: '', assignedToId: '', priority: 'Medium', dueDate: '', location: '', notes: '' });

  const facOpts = getFacilityOptions(db);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [visForm, setVisForm] = useState({ visitorName: '', phone: '', purpose: '', whomToMeet: '', vehicleNo: '', idProof: '' });
  const [evForm, setEvForm] = useState({ title: '', category: facOpts.eventCategories[0] || 'Workshop / Seminar', date: new Date().toISOString().slice(0, 10), time: '10:00', venue: '', description: '' });

  const resolveTicket = (id, status) => {
    const reply = (replyDrafts[id] || '').trim();
    updateDb((prev) => ({
      ...prev,
      grievances: (prev.grievances || []).map((g) =>
        g.id === id ? { ...g, status, resolutionNotes: reply || g.resolutionNotes || '', handledBy: currentUser?.name || 'College Office', updatedAt: new Date().toLocaleString() } : g
      ),
    }), `Ticket marked "${status}"!`);
  };

  const addVisitor = (e) => {
    e.preventDefault();
    if (!visForm.visitorName.trim()) return;
    const entry = {
      id: `VIS-${Date.now().toString().slice(-4)}`,
      passNo: `VP-${Date.now().toString().slice(-5)}`,
      date: new Date().toISOString().slice(0, 10),
      checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      checkOutTime: '',
      loggedBy: currentUser?.name || 'College Office',
      ...visForm,
    };
    updateDb((prev) => ({ ...prev, visitorLogs: [entry, ...(prev.visitorLogs || [])] }), `Visitor Pass ${entry.passNo} issued!`);
    setVisForm({ visitorName: '', phone: '', purpose: '', whomToMeet: '', vehicleNo: '', idProof: '' });
  };

  const checkoutVisitor = (id) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    updateDb((prev) => ({
      ...prev,
      visitorLogs: (prev.visitorLogs || []).map((v) => (v.id === id ? { ...v, checkOutTime: nowTime } : v)),
    }), 'Visitor checked out.');
  };

  const printVisitorPass = (v) => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    printDocumentHtml(`Visitor Pass ${v.passNo}`, `
      <div class="doc-box" style="max-width:460px;">
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub"><strong>CAMPUS VISITOR GATE PASS</strong> &middot; Pass No: <strong>${escapeHtml(v.passNo)}</strong></div>
        <table>
          <tbody>
            <tr><th>Visitor Name</th><td><strong>${escapeHtml(v.visitorName)}</strong></td></tr>
            <tr><th>Phone / ID Proof</th><td>${escapeHtml(v.phone || '—')} &middot; ${escapeHtml(v.idProof || '—')}</td></tr>
            <tr><th>Purpose</th><td>${escapeHtml(v.purpose || 'Official Visit')}</td></tr>
            <tr><th>Whom to Meet</th><td>${escapeHtml(v.whomToMeet || 'Office')}</td></tr>
            <tr><th>Vehicle No</th><td>${escapeHtml(v.vehicleNo || 'On Foot')}</td></tr>
            <tr><th>Date &amp; Time In</th><td>${escapeHtml(v.date)} &middot; ${escapeHtml(v.checkInTime)}</td></tr>
          </tbody>
        </table>
      </div>
    `);
  };

  const publishEvent = (e) => {
    e.preventDefault();
    if (!evForm.title.trim()) return;
    const rec = {
      id: `EVT-${Date.now().toString().slice(-4)}`,
      ...evForm,
      audience: 'All Portals',
      dept: '',
      organizer: currentUser?.name || 'College Administration',
      registrations: [],
      registrationOpen: true,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({ ...prev, campusEvents: [rec, ...(prev.campusEvents || [])] }), `Event "${rec.title}" published!`);
    setEvForm((p) => ({ ...p, title: '', venue: '', description: '' }));
  };


  const saveSubject = (e) => {
    e.preventDefault();
    const fac = db.teachers.find((t) => t.id === sForm.facultyId);
    const rec = {
      id: editSubId || `SUB-${Date.now().toString().slice(-4)}`,
      ...sForm,
      code: sForm.code.trim().toUpperCase(),
      credits: Number(sForm.credits) || 3,
      facultyName: fac ? fac.name : 'Unassigned',
    };
    updateDb((prev) => ({
      ...prev,
      subjects: editSubId ? prev.subjects.map((x) => (x.id === editSubId ? rec : x)) : [rec, ...prev.subjects],
    }), editSubId ? 'Subject allotment updated on Teacher & HOD Portals!' : 'Subject allotted! Faculty will now see it in their portal.');
    setSForm(emptySub);
    setEditSubId(null);
  };

  const saveMeeting = (e) => {
    e.preventDefault();
    const rec = { id: editMeetId || `MTG-${Date.now().toString().slice(-4)}`, ...mForm, createdBy: currentUser.name };
    updateDb((prev) => ({
      ...prev,
      facultyMeetings: editMeetId ? prev.facultyMeetings.map((x) => (x.id === editMeetId ? rec : x)) : [rec, ...prev.facultyMeetings],
    }), editMeetId ? 'Faculty meeting updated!' : 'Faculty meeting scheduled (visible to HOD & Faculty)!');
    setMForm(emptyMeet);
    setEditMeetId(null);
  };

  const saveCalendar = (e) => {
    e.preventDefault();
    const rec = { id: editCalId || `CAL-${Date.now().toString().slice(-4)}`, ...cForm };
    updateDb((prev) => ({
      ...prev,
      semesterCalendar: editCalId ? prev.semesterCalendar.map((x) => (x.id === editCalId ? rec : x)) : [...prev.semesterCalendar, rec].sort((a, b) => a.date.localeCompare(b.date)),
    }), 'Whole semester calendar updated across all portals!');
    setCForm(emptyCal);
    setEditCalId(null);
  };

  const assignTask = (e) => {
    e.preventDefault();
    const worker = db.officeWorkers.find((w) => w.id === taskForm.assignedToId);
    updateDb((prev) => ({
      ...prev,
      officeTasks: [{
        id: `TSK-${Date.now().toString().slice(-4)}`,
        ...taskForm,
        assignedToName: worker ? worker.name : 'Any Support Staff',
        assignedToRole: worker ? worker.role : 'Peon',
        status: 'Pending',
        createdBy: currentUser.name,
      }, ...prev.officeTasks],
    }), 'Task sent to Support Staff / Peon Portal!');
    setTaskForm({ title: '', assignedToId: '', priority: 'Medium', dueDate: '', location: '', notes: '' });
  };

  return (
    <div className="stack">
      <PageHeader title="College Academic & Office Operations" subtitle="Faculty Subject Allotment, Faculty Meetings, Whole Semester Calendar, Peon Task Assignment & Faculty Research." />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'subjects' ? 'active' : ''}`} onClick={() => setSubTab('subjects')}>Faculty Subject Allotment ({db.subjects.length})</button>
        <button className={`tab-btn ${subTab === 'meetings' ? 'active' : ''}`} onClick={() => setSubTab('meetings')}>Faculty Meetings ({db.facultyMeetings.length})</button>
        <button className={`tab-btn ${subTab === 'calendar' ? 'active' : ''}`} onClick={() => setSubTab('calendar')}>Whole Semester Calendar ({db.semesterCalendar.length})</button>
        <button className={`tab-btn ${subTab === 'tasks' ? 'active' : ''}`} onClick={() => setSubTab('tasks')}>Assign Peon / Staff Tasks</button>
        <button className={`tab-btn ${subTab === 'research' ? 'active' : ''}`} onClick={() => setSubTab('research')}>Faculty Research ({db.researchPapers.length})</button>
        <button className={`tab-btn ${subTab === 'helpdesk_gate' ? 'active' : ''}`} onClick={() => setSubTab('helpdesk_gate')}>Helpdesk &amp; Visitor Pass ({(db.grievances || []).length})</button>
        <button className={`tab-btn ${subTab === 'events' ? 'active' : ''}`} onClick={() => setSubTab('events')}>Events &amp; Placements ({(db.campusEvents || []).length})</button>
        <button className={`tab-btn ${subTab === 'infra' ? 'active' : ''}`} onClick={() => setSubTab('infra')}>Buildings, Hostels &amp; Fleet ({(db.vehicles || []).length + (db.hostelBuildings || []).length + (db.collegeBuildings || []).length})</button>
      </div>

      {subTab === 'subjects' && (
        <div className="stack">
          <UniversalExcelBar
            title="Faculty Subject Allotments — Excel Import & Export"
            fileBaseName="College-Subject-Allotments"
            sheetName="Subject_Allotments"
            columns={[
              { key: 'code', label: 'Subject Code', required: true, sample: (db.subjectCatalog || [])[0]?.code || 'BCS601' },
              { key: 'name', label: 'Subject Name', sample: (db.subjectCatalog || [])[0]?.name || 'Cloud Computing' },
              { key: 'dept', label: terms.deptLabel, required: true, sample: db.departments[0]?.code || 'CSE' },
              { key: 'semester', label: terms.termLabel, required: true, sample: db.masterSettings.activeSemester || '1st Sem' },
              { key: 'type', label: 'Subject Type', sample: 'Theory' },
              { key: 'facultyRef', label: 'Faculty Email / Name / ID', sample: db.teachers[0]?.email || 'faculty@college.edu.in' },
            ]}
            exportRows={db.subjects.map((s) => ({
              'Subject Code': s.code,
              'Subject Name': s.name,
              [terms.deptLabel]: s.dept,
              [terms.termLabel]: s.semester,
              'Subject Type': s.type,
              'Allotted Faculty': s.facultyName,
            }))}
            onImportRows={(rows) => {
              updateDb((prev) => {
                const nextSubs = [...(prev.subjects || [])];
                const catList = prev.subjectCatalog || [];
                rows.forEach((r, idx) => {
                  const code = String(r.code || '').trim().toUpperCase();
                  if (!code) return;
                  const cat = catList.find((c) => c.code.toUpperCase() === code);
                  const fRef = String(r.facultyRef || '').trim().toLowerCase();
                  const fac = fRef ? (prev.teachers || []).find((t) => (t.email || '').toLowerCase() === fRef || (t.id || '').toLowerCase() === fRef || (t.name || '').toLowerCase().includes(fRef)) : null;
                  nextSubs.unshift({
                    id: `SUB-${Date.now().toString().slice(-4)}-${idx}`,
                    catalogId: cat?.id || '',
                    code,
                    name: String(r.name || cat?.name || code).trim(),
                    dept: String(r.dept || cat?.dept || '').trim().toUpperCase(),
                    semester: String(r.semester || cat?.semester || prev.masterSettings.activeSemester || '1st Sem').trim(),
                    type: String(r.type || cat?.type || 'Theory').trim(),
                    credits: Number(cat?.credits) || 3,
                    facultyId: fac ? fac.id : '',
                    facultyName: fac ? fac.name : 'Unassigned',
                  });
                });
                return { ...prev, subjects: nextSubs };
              }, `Imported ${rows.length} subject allotment(s)!`);
            }}
          />

          <form className="card stack" onSubmit={saveSubject}>
            <div className="row"><BookOpen size={18} color="var(--accent)" /><span className="card-title">{editSubId ? 'Edit Subject Allotment' : 'Allot Subject to Faculty (Select from Master Subject Catalog)'}</span></div>
            <div className="grid-3">
              <CustomizableSelect label={terms.deptLabel} group="departments" value={sForm.dept} onChange={(val) => setSForm((p) => ({ ...p, dept: val, catalogId: '', code: '', name: '' }))} required allowEmpty />
              <CustomizableSelect label={terms.termLabel} group="semesters" value={sForm.semester} onChange={(val) => setSForm((p) => ({ ...p, semester: val, catalogId: '', code: '', name: '' }))} required />
              <div className="field">
                <label>Select {terms.subjectLabel} (Master Catalog) *</label>
                <select
                  className="select"
                  value={sForm.catalogId || ''}
                  onChange={(e) => {
                    const picked = (db.subjectCatalog || []).find((c) => c.id === e.target.value);
                    if (!picked) { setSForm((p) => ({ ...p, catalogId: '', code: '', name: '' })); return; }
                    setSForm((p) => ({ ...p, catalogId: picked.id, code: picked.code, name: picked.name, dept: picked.dept || p.dept, semester: picked.semester || p.semester, type: picked.type || p.type, credits: String(picked.credits || p.credits) }));
                  }}
                  required={!editSubId}
                >
                  <option value="">Select {terms.subjectLabel}...</option>
                  {(db.subjectCatalog || [])
                    .filter((c) => (!sForm.dept || c.dept === sForm.dept) && (!sForm.semester || c.semester === sForm.semester))
                    .map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.type})</option>)}
                  {(db.subjectCatalog || []).some((c) => (sForm.dept && c.dept !== sForm.dept) || (sForm.semester && c.semester !== sForm.semester)) && (
                    <optgroup label="All Other Catalog Subjects">
                      {(db.subjectCatalog || [])
                        .filter((c) => (sForm.dept && c.dept !== sForm.dept) || (sForm.semester && c.semester !== sForm.semester))
                        .map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.dept} • {c.semester})</option>)}
                    </optgroup>
                  )}
                </select>
              </div>
              <CustomizableSelect label={`${terms.subjectLabel} Type`} group="facility" listKey="subjectTypes" value={sForm.type} onChange={(val) => setSForm((p) => ({ ...p, type: val }))} />
              <CustomizableSelect label="Credits" group="facility" listKey="creditOptions" value={String(sForm.credits || '4')} onChange={(val) => setSForm((p) => ({ ...p, credits: val }))} />
              <div className="field">
                <label>Allot Faculty *</label>
                <select className="select" value={sForm.facultyId} onChange={(e) => setSForm({ ...sForm, facultyId: e.target.value })} required>
                  <option value="">Select Faculty...</option>
                  {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.designation} • {t.dept})</option>)}
                </select>
              </div>
            </div>
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editSubId ? 'Update Allotment' : 'Allot Subject'}</button>
              {editSubId && <button type="button" className="btn" onClick={() => { setEditSubId(null); setSForm(emptySub); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {db.subjects.length === 0 ? (
              <EmptyState title="No Subjects Allotted Yet" message="Allot subjects here or in HOD Portal. Faculty only see subjects allotted to them." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Code</th><th>Subject</th><th>Dept / Sem</th><th>Type</th><th>Allotted Faculty</th><th>Actions</th></tr></thead>
                  <tbody>
                    {db.subjects.map((s) => (
                      <tr key={s.id}>
                        <td><code>{s.code}</code></td>
                        <td><strong>{s.name}</strong></td>
                        <td>{s.dept} • {s.semester}</td>
                        <td><span className="badge">{s.type}</span></td>
                        <td><strong>{s.facultyName}</strong></td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditSubId(s.id); setSForm(s); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, subjects: prev.subjects.filter((x) => x.id !== s.id) }), 'Subject removed')}><Trash2 size={13} /></button>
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

      {subTab === 'meetings' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveMeeting}>
            <div className="row"><Users size={18} color="var(--accent)" /><span className="card-title">{editMeetId ? 'Edit Faculty Meeting' : 'Schedule Faculty Meeting'}</span></div>
            <div className="grid-3">
              <input className="input" placeholder="Meeting Title" value={mForm.title} onChange={(e) => setMForm({ ...mForm, title: e.target.value })} required />
              <input type="date" className="input" value={mForm.date} onChange={(e) => setMForm({ ...mForm, date: e.target.value })} required />
              <input className="input" placeholder="Time (e.g. 11:00 AM)" value={mForm.time} onChange={(e) => setMForm({ ...mForm, time: e.target.value })} required />
              <input className="input" placeholder="Venue (e.g. Seminar Hall)" value={mForm.venue} onChange={(e) => setMForm({ ...mForm, venue: e.target.value })} required />
              <input className="input" style={{ gridColumn: 'span 2' }} placeholder="Agenda" value={mForm.agenda} onChange={(e) => setMForm({ ...mForm, agenda: e.target.value })} required />
            </div>
            <textarea className="textarea" placeholder="Meeting Minutes / Decisions (optional)" value={mForm.minutes} onChange={(e) => setMForm({ ...mForm, minutes: e.target.value })} />
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editMeetId ? 'Update Meeting' : 'Schedule Meeting'}</button>
              {editMeetId && <button type="button" className="btn" onClick={() => { setEditMeetId(null); setMForm(emptyMeet); }}>Cancel</button>}
            </div>
          </form>

          <div className="card stack">
            {db.facultyMeetings.length === 0 ? (
              <EmptyState title="No Faculty Meetings Scheduled" message="Schedule a faculty meeting above." />
            ) : (
              db.facultyMeetings.map((m) => (
                <div key={m.id} style={{ padding: 14, borderRadius: 5, background: 'var(--surface-elevated)' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div><strong>{m.title}</strong><div className="card-sub">{m.date} • {m.time} • Venue: {m.venue}</div></div>
                    <div className="row">
                      <button className="btn btn-sm" onClick={() => { setEditMeetId(m.id); setMForm(m); }}><Edit3 size={13} /></button>
                      <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, facultyMeetings: prev.facultyMeetings.filter((x) => x.id !== m.id) }), 'Meeting deleted')}><Trash2 size={13} /></button>
                    </div>
                  </div>
                  <div className="card-sub" style={{ marginTop: 6 }}><strong>Agenda:</strong> {m.agenda}</div>
                  {m.minutes && <div className="card-sub" style={{ marginTop: 4 }}><strong>Minutes:</strong> {m.minutes}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'calendar' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveCalendar}>
            <div className="row"><Calendar size={18} color="var(--accent)" /><span className="card-title">{editCalId ? 'Edit Calendar Event' : 'Add Whole Semester Calendar Event'}</span></div>
            <div className="grid-4">
              <div className="field"><label>Start Date *</label><input type="date" className="input" value={cForm.date} onChange={(e) => setCForm({ ...cForm, date: e.target.value })} required /></div>
              <div className="field"><label>End Date (Optional)</label><input type="date" className="input" value={cForm.endDate} onChange={(e) => setCForm({ ...cForm, endDate: e.target.value })} /></div>
              <div className="field">
                <label>Category</label>
                <select className="select" value={cForm.category} onChange={(e) => setCForm({ ...cForm, category: e.target.value })}>
                  <option>Academic</option><option>Exam</option><option>Holiday</option><option>Meeting</option><option>Event</option>
                </select>
              </div>
              <div className="field"><label>Event Title *</label><input className="input" placeholder="e.g. Semester Reopening" value={cForm.title} onChange={(e) => setCForm({ ...cForm, title: e.target.value })} required /></div>
            </div>
            <input className="input" placeholder="Description / Instructions" value={cForm.description} onChange={(e) => setCForm({ ...cForm, description: e.target.value })} />
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editCalId ? 'Update Event' : 'Add to Semester Calendar'}</button>
              {editCalId && <button type="button" className="btn" onClick={() => { setEditCalId(null); setCForm(emptyCal); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {db.semesterCalendar.length === 0 ? (
              <EmptyState title="Semester Calendar is Empty" message="Add semester reopening, internal exams, holidays, and last working day above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Dates</th><th>Event</th><th>Category</th><th>Description</th><th>Actions</th></tr></thead>
                  <tbody>
                    {db.semesterCalendar.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.date}</strong>{c.endDate ? ` to ${c.endDate}` : ''}</td>
                        <td><strong>{c.title}</strong></td>
                        <td><span className="badge">{c.category}</span></td>
                        <td>{c.description || '—'}</td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditCalId(c.id); setCForm(c); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, semesterCalendar: prev.semesterCalendar.filter((x) => x.id !== c.id) }), 'Event deleted')}><Trash2 size={13} /></button>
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

      {subTab === 'tasks' && (
        <div className="stack">
          <form className="card stack" onSubmit={assignTask}>
            <div className="row"><ClipboardList size={18} color="var(--accent)" /><span className="card-title">Assign Duty to Peon / Office Support Staff</span></div>
            <div className="grid-3">
              <input className="input" placeholder="Task / Duty Title" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
              <select className="select" value={taskForm.assignedToId} onChange={(e) => setTaskForm({ ...taskForm, assignedToId: e.target.value })}>
                <option value="">All Peons / Support Staff</option>
                {db.officeWorkers.filter((w) => w.role === 'Peon').map((w) => <option key={w.id} value={w.id}>{w.name} ({w.role})</option>)}
              </select>
              <input className="input" placeholder="Location / Room" value={taskForm.location} onChange={(e) => setTaskForm({ ...taskForm, location: e.target.value })} />
              <input type="date" className="input" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
              <input className="input" style={{ gridColumn: 'span 2' }} placeholder="Instructions" value={taskForm.notes} onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })} />
            </div>
            <div><button className="btn btn-primary" type="submit"><Plus size={15} /> Assign Duty</button></div>
          </form>

          <div className="card">
            {db.officeTasks.length === 0 ? (
              <EmptyState title="No Office Tasks Assigned" message="Tasks assigned here appear exclusively in the Peon Portal." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Task</th><th>Assigned To</th><th>Location</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {db.officeTasks.map((t) => (
                      <tr key={t.id}>
                        <td><strong>{t.title}</strong></td>
                        <td>{t.assignedToName}</td>
                        <td>{t.location || '—'}</td>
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

      {subTab === 'research' && (
        <div className="card">
          <div className="row" style={{ marginBottom: 12 }}><Award size={18} color="var(--accent)" /><span className="card-title">Faculty Research & Publications (Synced from Faculty Portal)</span></div>
          {db.researchPapers.length === 0 ? (
            <EmptyState title="No Research Publications Yet" message="Publications entered by Faculty in Teachers Portal automatically appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Faculty</th><th>Dept</th><th>Type</th><th>Title</th><th>Venue / Year</th><th>DOI / Link</th></tr></thead>
                <tbody>
                  {db.researchPapers.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.facultyName}</strong></td>
                      <td>{r.dept}</td>
                      <td><span className="badge">{r.type}</span></td>
                      <td><strong>{r.title}</strong></td>
                      <td>{r.venue} ({r.year})</td>
                      <td>{r.doiOrLink ? <a href={r.doiOrLink.startsWith('http') ? r.doiOrLink : '#'} target="_blank" rel="noreferrer">{r.doiOrLink}</a> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'helpdesk_gate' && (
        <div className="stack">
          <div className="card stack">
            <div className="card-title">Helpdesk &amp; Grievance Desk ({(db.grievances || []).length})</div>
            {(db.grievances || []).length === 0 ? (
              <EmptyState title="No Tickets Raised Yet" message="Student, Teacher, and Worker grievances appear here for office resolution." />
            ) : (
              <div className="stack">
                {(db.grievances || []).map((t) => (
                  <div key={t.id} className="ticket-row-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div className="row">
                        <code>{t.id}</code>
                        <strong>{t.subject}</strong>
                        <span className="badge badge-info">{t.category}</span>
                      </div>
                      <span className={`badge ${t.status === 'Resolved' ? 'badge-success' : 'badge-warning'}`}>{t.status || 'Open'}</span>
                    </div>
                    <div className="card-sub">By {t.raisedByName} ({t.raisedByRole}) • {t.createdAt}</div>
                    <div style={{ fontSize: 13 }}>{t.description}</div>
                    <div className="custom-input-row">
                      <input className="input" placeholder="Office remarks / resolution..." value={replyDrafts[t.id] ?? ''} onChange={(e) => setReplyDrafts((p) => ({ ...p, [t.id]: e.target.value }))} />
                      <button type="button" className="btn btn-sm" onClick={() => resolveTicket(t.id, 'In Progress')}>In Progress</button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => resolveTicket(t.id, 'Resolved')}><CheckCircle2 size={13} /> Resolve</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form className="card stack" onSubmit={addVisitor}>
            <div className="card-title">Issue Campus / Office Visitor Gate Pass</div>
            <div className="grid-3">
              <input className="input" placeholder="Visitor Full Name *" value={visForm.visitorName} onChange={(e) => setVisForm({ ...visForm, visitorName: e.target.value })} required />
              <input className="input" placeholder="Mobile Number" value={visForm.phone} onChange={(e) => setVisForm({ ...visForm, phone: e.target.value })} />
              <input className="input" placeholder="Purpose of Visit *" value={visForm.purpose} onChange={(e) => setVisForm({ ...visForm, purpose: e.target.value })} required />
              <input className="input" placeholder="Whom to Meet (Dept / Office)" value={visForm.whomToMeet} onChange={(e) => setVisForm({ ...visForm, whomToMeet: e.target.value })} />
              <input className="input" placeholder="Vehicle Number (optional)" value={visForm.vehicleNo} onChange={(e) => setVisForm({ ...visForm, vehicleNo: e.target.value })} />
              <input className="input" placeholder="ID Proof (Aadhaar / DL)" value={visForm.idProof} onChange={(e) => setVisForm({ ...visForm, idProof: e.target.value })} />
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Check-In Visitor &amp; Issue Pass</button></div>
          </form>

          {(db.visitorLogs || []).length > 0 && (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Pass</th><th>Visitor</th><th>Purpose &amp; Host</th><th>In / Out</th><th>Actions</th></tr></thead>
                  <tbody>
                    {(db.visitorLogs || []).map((v) => (
                      <tr key={v.id}>
                        <td><code>{v.passNo}</code><div className="card-sub">{v.date}</div></td>
                        <td><strong>{v.visitorName}</strong><div className="card-sub">{v.phone || '—'}</div></td>
                        <td>{v.purpose}<div className="card-sub">{v.whomToMeet || 'Office'}</div></td>
                        <td>In: {v.checkInTime} {v.checkOutTime ? `• Out: ${v.checkOutTime}` : ''}</td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" onClick={() => printVisitorPass(v)}><Printer size={13} /> Pass</button>
                          {!v.checkOutTime && <button type="button" className="btn btn-sm btn-primary" onClick={() => checkoutVisitor(v.id)}>Check Out</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'events' && (
        <div className="stack">
          <form className="card stack" onSubmit={publishEvent}>
            <div className="card-title">Publish Campus Event / Placement Drive</div>
            <div className="grid-3">
              <input className="input" placeholder="Event / Drive Title *" value={evForm.title} onChange={(e) => setEvForm({ ...evForm, title: e.target.value })} required />
              <select className="select" value={evForm.category} onChange={(e) => setEvForm({ ...evForm, category: e.target.value })}>
                {facOpts.eventCategories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="date" className="input" value={evForm.date} onChange={(e) => setEvForm({ ...evForm, date: e.target.value })} required />
              <input type="time" className="input" value={evForm.time} onChange={(e) => setEvForm({ ...evForm, time: e.target.value })} />
              <input className="input" placeholder="Venue / Hall" value={evForm.venue} onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })} />
              <input className="input" placeholder="Short details / eligibility" value={evForm.description} onChange={(e) => setEvForm({ ...evForm, description: e.target.value })} />
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Publish Event</button></div>
          </form>

          <div className="card stack">
            <div className="card-title">Active Campus Events ({(db.campusEvents || []).length})</div>
            {(db.campusEvents || []).length === 0 ? (
              <EmptyState title="No Events Published" message="Publish workshops, seminars, or placement drives above." />
            ) : (
              <div className="grid-2">
                {(db.campusEvents || []).map((ev) => (
                  <div key={ev.id} className="event-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span className="badge badge-info">{ev.category}</span>
                      <span className="badge badge-success">{(ev.registrations || []).length} Registered</span>
                    </div>
                    <strong>{ev.title}</strong>
                    <div className="card-sub">{ev.date} {ev.time ? `• ${ev.time}` : ''} • {ev.venue || 'Campus'}</div>
                    {ev.description && <div style={{ fontSize: 13 }}>{ev.description}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'infra' && (
        <div className="stack">
          <div className="alert-panel alert-info">
            Live read-only overview of <strong>Campus Fleet Vehicles, Hostels &amp; Rooms, Mess Halls, and Department Buildings</strong> configured in Master Portal. Need an addition or change? Use <strong>Portal Update Requests &rarr; Request to Master Portal</strong>.
          </div>

          <div className="card stack">
            <div className="card-title">Managed Campus Vehicles ({(db.vehicles || []).length})</div>
            {(db.vehicles || []).length === 0 ? (
              <EmptyState title="No Vehicles Added in Master Yet" message="Vehicles added in Master Portal → Vehicles & Maintenance appear here." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Vehicle</th><th>Type &amp; Capacity</th><th>Route &amp; Driver</th><th>Next Service</th><th>Status</th></tr></thead>
                  <tbody>
                    {(db.vehicles || []).map((v) => (
                      <tr key={v.id}>
                        <td><strong>{v.vehicleCode}</strong> <code>{v.regNo}</code></td>
                        <td><span className="badge badge-info">{v.vehicleType}</span> • {v.capacity} seats</td>
                        <td>{v.assignedRoute || '—'} • {v.assignedDriverName || 'Unassigned'}</td>
                        <td>{v.nextServiceDate || '—'}</td>
                        <td><span className={`badge ${v.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>{v.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid-2">
            <div className="card stack">
              <div className="card-title">Hostels ({(db.hostelBuildings || []).length}) &amp; Rooms ({(db.hostelRooms || []).length})</div>
              {(db.hostelBuildings || []).length === 0 ? (
                <EmptyState title="No Hostels Configured" message="Hostel buildings added in Master Portal appear here." />
              ) : (
                (db.hostelBuildings || []).map((h) => (
                  <div key={h.id} className="emp-section">
                    <strong>{h.name}</strong> <code>{h.code}</code> <span className="badge badge-info">{h.category}</span>
                    <div className="card-sub">Warden: {h.wardenName || 'Unassigned'} • {(db.hostelRooms || []).filter((r) => r.hostelId === h.id).length} room(s)</div>
                  </div>
                ))
              )}
            </div>

            <div className="card stack">
              <div className="card-title">Mess Halls ({(db.messHalls || []).length}) &amp; Dept Buildings ({(db.collegeBuildings || []).length})</div>
              {(db.messHalls || []).map((m) => (
                <div key={m.id} className="emp-section">
                  <strong>{m.name}</strong> <span className="badge badge-success">Mess • {m.seatingCapacity} seats</span>
                  <div className="card-sub">{m.buildingLocation || 'Campus'} • Manager: {m.managerName || '—'}</div>
                </div>
              ))}
              {(db.collegeBuildings || []).map((b) => (
                <div key={b.id} className="emp-section">
                  <strong>{b.name}</strong> <code>{b.code}</code> <span className="badge badge-info">{(b.departments || []).join(', ') || 'General'}</span>
                  <div className="card-sub">{(db.buildingRooms || []).filter((r) => r.buildingId === b.id).length} classrooms/labs • {b.floors} floor(s)</div>
                </div>
              ))}
              {(db.messHalls || []).length === 0 && (db.collegeBuildings || []).length === 0 && (
                <EmptyState title="No Mess Halls or Dept Buildings Yet" message="Buildings added in Master Portal appear here." />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
