import React, { useState } from 'react';
import { Plus, Edit3, Trash2, RefreshCw } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  getFacilityOptions,
  PageHeader,
  EmptyState,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function HodSubjectsTimetable() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const facOpts = getFacilityOptions(db);
  const [subTab, setSubTab] = useState('subjects');

  const defaultSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';
  const defaultDept = currentUser.dept || db.departments[0]?.code || '';
  const deptTeachers = db.teachers.filter((t) => !currentUser.dept || t.dept === currentUser.dept || currentUser.dept === 'General');
  const allTeachers = deptTeachers.length ? deptTeachers : db.teachers;

  const catalog = db.subjectCatalog || [];
  const deptOptions = (db.departments || []).map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` }));
  const roomOptions = (db.buildingRooms || []).map((r) => ({
    value: r.roomNo,
    label: `${r.roomNo} — ${r.name} (${r.buildingName || 'Campus'})`,
  }));

  const emptySub = {
    catalogId: '',
    code: '',
    name: '',
    dept: defaultDept,
    semester: defaultSem,
    type: facOpts.subjectTypes[0] || 'Theory',
    credits: facOpts.creditOptions[3] || '4',
    room: '',
    facultyId: '',
  };
  const [sForm, setSForm] = useState(emptySub);
  const [editSubId, setEditSubId] = useState(null);

  const [ttDept, setTtDept] = useState(currentUser.dept || (db.departments[0]?.code || ''));
  const [ttSem, setTtSem] = useState(defaultSem);
  const [newSlot, setNewSlot] = useState('');
  const [newDay, setNewDay] = useState('');
  const [cellForm, setCellForm] = useState({
    day: db.timetable.days[0] || 'Monday',
    slot: db.timetable.slots[0] || '',
    subjectId: '',
    batchId: '',
    room: '',
    replacementFacultyId: '',
    replacementReason: '',
  });

  const handleSelectCatalog = (catId) => {
    const found = catalog.find((c) => c.id === catId);
    if (!found) {
      setSForm((p) => ({ ...p, catalogId: '' }));
      return;
    }
    setSForm((p) => ({
      ...p,
      catalogId: found.id,
      code: found.code,
      name: found.name,
      dept: found.dept || p.dept,
      semester: found.semester || p.semester,
      type: found.type || p.type,
      credits: String(found.credits ?? p.credits),
    }));
  };

  const saveSubject = (e) => {
    e.preventDefault();
    const catObj = catalog.find((c) => c.id === sForm.catalogId);
    const code = (catObj?.code || sForm.code || '').trim().toUpperCase();
    const name = (catObj?.name || sForm.name || '').trim();
    if (!code || !name) {
      showToast(`Select a ${terms.subjectLabel} from Master Catalog (ask Master Portal to add subjects first).`, 'error');
      return;
    }
    const fac = db.teachers.find((t) => t.id === sForm.facultyId);
    const rec = {
      id: editSubId || `SUB-${Date.now().toString().slice(-4)}`,
      catalogId: sForm.catalogId || catObj?.id || '',
      code,
      name,
      dept: sForm.dept || catObj?.dept || defaultDept,
      semester: sForm.semester || catObj?.semester || defaultSem,
      type: sForm.type || catObj?.type || 'Theory',
      credits: Number(sForm.credits) || Number(catObj?.credits) || 3,
      room: sForm.room || '',
      facultyId: fac ? fac.id : '',
      facultyName: fac ? fac.name : 'Unassigned',
    };
    updateDb((prev) => ({
      ...prev,
      subjects: editSubId ? prev.subjects.map((x) => (x.id === editSubId ? rec : x)) : [rec, ...prev.subjects],
    }), editSubId ? `${terms.subjectLabel} / Faculty allotment updated!` : `${terms.subjectLabel} allotted to Faculty!`);
    setSForm(emptySub);
    setEditSubId(null);
  };

  const replaceFacultyOnSubject = (subId, newFacId) => {
    const fac = db.teachers.find((t) => t.id === newFacId);
    updateDb((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === subId ? { ...s, facultyId: newFacId, facultyName: fac ? fac.name : 'Unassigned' } : s)),
    }), `Faculty replaced to ${fac ? fac.name : 'Unassigned'} (live on Faculty Portal)`);
  };

  const addRowSlot = () => {
    if (!newSlot.trim()) return;
    updateDb((prev) => ({ ...prev, timetable: { ...prev.timetable, slots: [...prev.timetable.slots, newSlot.trim()] } }), 'Added timetable time row');
    setNewSlot('');
  };

  const deleteRowSlot = (slot) => {
    updateDb((prev) => ({
      ...prev,
      timetable: { ...prev.timetable, slots: prev.timetable.slots.filter((s) => s !== slot), entries: prev.timetable.entries.filter((e) => e.slot !== slot) },
    }), 'Removed timetable row');
  };

  const addColDay = () => {
    if (!newDay.trim()) return;
    updateDb((prev) => ({ ...prev, timetable: { ...prev.timetable, days: [...prev.timetable.days, newDay.trim()] } }), 'Added timetable day column');
    setNewDay('');
  };

  const deleteColDay = (day) => {
    updateDb((prev) => ({
      ...prev,
      timetable: { ...prev.timetable, days: prev.timetable.days.filter((d) => d !== day), entries: prev.timetable.entries.filter((e) => e.day !== day) },
    }), 'Removed timetable column');
  };

  const saveTimetableCell = (e) => {
    e.preventDefault();
    const sub = db.subjects.find((s) => s.id === cellForm.subjectId);
    const rep = db.teachers.find((t) => t.id === cellForm.replacementFacultyId);
    const bat = (db.batches || []).find((b) => b.id === cellForm.batchId);
    if (!sub || !cellForm.day || !cellForm.slot) return;
    const entry = {
      id: `TT-${Date.now().toString().slice(-4)}`,
      dept: ttDept,
      semester: ttSem,
      day: cellForm.day,
      slot: cellForm.slot,
      subjectId: sub.id,
      subjectName: `${sub.code} ${sub.name}`,
      facultyId: sub.facultyId,
      facultyName: sub.facultyName,
      batchId: bat ? bat.id : '',
      batchName: bat ? `${bat.name} (${bat.batchType === 'Practical' ? terms.practicalLabel : 'Class'})` : '',
      room: cellForm.room || bat?.room || sub.room || '',
      replacementFacultyId: rep ? rep.id : '',
      replacementFacultyName: rep ? rep.name : '',
      replacementReason: cellForm.replacementReason,
    };
    updateDb((prev) => ({
      ...prev,
      timetable: {
        ...prev.timetable,
        entries: [
          ...prev.timetable.entries.filter((x) => !(x.dept === ttDept && x.semester === ttSem && x.day === cellForm.day && x.slot === cellForm.slot && (x.batchId || '') === (entry.batchId || ''))),
          entry,
        ],
      },
    }), 'Timetable slot saved (live on Faculty & Student Portals)!');
  };

  const clearTimetableEntry = (entryId) => {
    updateDb((prev) => ({
      ...prev,
      timetable: { ...prev.timetable, entries: prev.timetable.entries.filter((x) => x.id !== entryId) },
    }), 'Timetable slot cleared');
  };

  const semSubjects = db.subjects.filter((s) => s.semester === ttSem);
  const semBatches = (db.batches || []).filter(
    (b) => b.semester === ttSem && (!ttDept || (b.dept || '').toLowerCase() === ttDept.toLowerCase())
  );

  const filteredCatalogChoices = catalog.filter(
    (c) => (!sForm.dept || !c.dept || c.dept === sForm.dept) && (!sForm.semester || !c.semester || c.semester === sForm.semester)
  );
  const catalogChoices = filteredCatalogChoices.length ? filteredCatalogChoices : catalog;

  return (
    <div className="stack">
      <PageHeader
        title={`HOD: ${terms.subjectLabel}s, Faculty Allotment & Editable Timetable`}
        subtitle={`Select ${terms.subjectLabel.toLowerCase()}s added in Master Portal and allot or replace faculty per ${terms.termLabel.toLowerCase()} using dropdown options.`}
      />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'subjects' ? 'active' : ''}`} onClick={() => setSubTab('subjects')}>{terms.subjectLabel}s &amp; Faculty Allotment ({db.subjects.length})</button>
        <button className={`tab-btn ${subTab === 'timetable' ? 'active' : ''}`} onClick={() => setSubTab('timetable')}>Editable Timetable Grid</button>
      </div>

      {subTab === 'subjects' && (
        <div className="stack">
          <UniversalExcelBar datasetKey="subjects" label={`Faculty ${terms.subjectLabel} Allotments — Excel Import / Export`} />

          <form className="card stack" onSubmit={saveSubject}>
            <div className="card-title">{editSubId ? `Edit ${terms.subjectLabel} Allotment` : `Allot ${terms.subjectLabel} to Faculty (Select Every Option)`}</div>

            {catalog.length === 0 && (
              <div className="alert-panel alert-info">
                Master Portal has not added subjects to the <strong>Master {terms.subjectLabel}s Catalog</strong> yet. Once Master adds subjects, they appear in the dropdown below (manual entry fallback shown meanwhile).
              </div>
            )}

            <div className="grid-4">
              <div className="field">
                <label>{terms.deptLabel} *</label>
                <select className="select" value={sForm.dept} onChange={(e) => setSForm({ ...sForm, dept: e.target.value })} required>
                  <option value="">Select {terms.deptLabel}...</option>
                  {deptOptions.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  {sForm.dept && !deptOptions.some((d) => d.value === sForm.dept) && <option value={sForm.dept}>{sForm.dept}</option>}
                </select>
              </div>
              <div className="field">
                <label>{terms.termLabel} *</label>
                <select className="select" value={sForm.semester} onChange={(e) => setSForm({ ...sForm, semester: e.target.value })} required>
                  {db.masterSettings.semesters.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Select {terms.subjectLabel} (From Master Catalog) *</label>
                <select
                  className="select"
                  value={sForm.catalogId}
                  onChange={(e) => handleSelectCatalog(e.target.value)}
                  required={catalog.length > 0 && !sForm.code}
                >
                  <option value="">Choose {terms.subjectLabel} ({catalogChoices.length} available)...</option>
                  {catalogChoices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name} ({c.dept} • {c.semester} • {c.type})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>{terms.subjectLabel} Type</label>
                <select className="select" value={sForm.type} onChange={(e) => setSForm({ ...sForm, type: e.target.value })}>
                  {facOpts.subjectTypes.map((st) => <option key={st} value={st}>{st}</option>)}
                  {sForm.type && !facOpts.subjectTypes.includes(sForm.type) && <option value={sForm.type}>{sForm.type}</option>}
                </select>
              </div>
              <div className="field">
                <label>Credits</label>
                <select className="select" value={String(sForm.credits)} onChange={(e) => setSForm({ ...sForm, credits: e.target.value })}>
                  {facOpts.creditOptions.map((cr) => <option key={cr} value={cr}>{cr}</option>)}
                  {sForm.credits && !facOpts.creditOptions.includes(String(sForm.credits)) && <option value={String(sForm.credits)}>{sForm.credits}</option>}
                </select>
              </div>
              <div className="field">
                <label>Allot Faculty / Teacher *</label>
                <select className="select" value={sForm.facultyId} onChange={(e) => setSForm({ ...sForm, facultyId: e.target.value })} required>
                  <option value="">Select Faculty...</option>
                  {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.designation})</option>)}
                </select>
              </div>
              <div className="field">
                <label>Default Room / Lab</label>
                <select className="select" value={sForm.room || ''} onChange={(e) => setSForm({ ...sForm, room: e.target.value })}>
                  <option value="">Optional Room / Lab...</option>
                  {roomOptions.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  {sForm.room && !roomOptions.some((r) => r.value === sForm.room) && <option value={sForm.room}>{sForm.room}</option>}
                </select>
              </div>
            </div>

            {catalog.length === 0 && (
              <div className="grid-2">
                <input className="input" placeholder="Code (e.g. BCS501)" value={sForm.code} onChange={(e) => setSForm({ ...sForm, code: e.target.value })} required />
                <input className="input" placeholder={`${terms.subjectLabel} Name`} value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} required />
              </div>
            )}

            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editSubId ? 'Update Allotment' : `Allot ${terms.subjectLabel}`}</button>
              {editSubId && <button type="button" className="btn" onClick={() => { setEditSubId(null); setSForm(emptySub); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {db.subjects.length === 0 ? (
              <EmptyState title={`No ${terms.subjectLabel}s Allotted Yet`} message={`Select a ${terms.subjectLabel.toLowerCase()} from Master Catalog and allot faculty above.`} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Code</th><th>{terms.subjectLabel} &amp; Type</th><th>{terms.deptLabel} / {terms.termLabel}</th><th>Room</th><th>Allotted Faculty (Instant Replace)</th><th>Actions</th></tr></thead>
                  <tbody>
                    {db.subjects.map((s) => (
                      <tr key={s.id}>
                        <td><code>{s.code}</code></td>
                        <td><strong>{s.name}</strong><div className="card-sub">{s.type} • {s.credits || 4} credits</div></td>
                        <td>{s.dept} • {s.semester}</td>
                        <td>{s.room || '—'}</td>
                        <td>
                          <select className="select" value={s.facultyId || ''} onChange={(e) => replaceFacultyOnSubject(s.id, e.target.value)}>
                            <option value="">Unassigned</option>
                            {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditSubId(s.id); setSForm({ ...emptySub, ...s, credits: String(s.credits ?? 4) }); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, subjects: prev.subjects.filter((x) => x.id !== s.id) }), `${terms.subjectLabel} deleted`)}><Trash2 size={13} /></button>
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

      {subTab === 'timetable' && (
        <div className="stack">
          <div className="card stack">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="card-title">Timetable Grid — {terms.deptLabel}, {terms.termLabel} &amp; Batch Schedule</div>
              <div className="row">
                <select className="select" style={{ width: 170 }} value={ttDept} onChange={(e) => setTtDept(e.target.value)}>
                  <option value="">All {terms.deptLabel}s</option>
                  {deptOptions.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
                <select className="select" style={{ width: 140 }} value={ttSem} onChange={(e) => setTtSem(e.target.value)}>
                  {db.masterSettings.semesters.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="row">
                <input className="input" style={{ flex: 1 }} placeholder="Add Time Row (e.g. 04:00 - 05:00)" value={newSlot} onChange={(e) => setNewSlot(e.target.value)} />
                <button type="button" className="btn btn-sm" onClick={addRowSlot}><Plus size={13} /> Add Row</button>
              </div>
              <div className="row">
                <input className="input" style={{ flex: 1 }} placeholder="Add Day Column (e.g. Sunday)" value={newDay} onChange={(e) => setNewDay(e.target.value)} />
                <button type="button" className="btn btn-sm" onClick={addColDay}><Plus size={13} /> Add Col</button>
              </div>
            </div>

            <form className="grid-3" onSubmit={saveTimetableCell}>
              <select className="select" value={cellForm.day} onChange={(e) => setCellForm({ ...cellForm, day: e.target.value })}>
                {db.timetable.days.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select className="select" value={cellForm.slot} onChange={(e) => setCellForm({ ...cellForm, slot: e.target.value })}>
                {db.timetable.slots.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className="select" value={cellForm.subjectId} onChange={(e) => setCellForm({ ...cellForm, subjectId: e.target.value })} required>
                <option value="">Select {terms.subjectLabel} ({ttSem})...</option>
                {semSubjects.map((s) => <option key={s.id} value={s.id}>{s.code} {s.name} ({s.facultyName})</option>)}
              </select>
              <select className="select" value={cellForm.batchId} onChange={(e) => setCellForm({ ...cellForm, batchId: e.target.value })}>
                <option value="">Whole Class / All Batches</option>
                {semBatches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.batchType === 'Practical' ? terms.practicalLabel : 'Class'} • {b.studentUsns.length} stu)</option>)}
              </select>
              <select className="select" value={cellForm.room} onChange={(e) => setCellForm({ ...cellForm, room: e.target.value })}>
                <option value="">Select Room / Lab...</option>
                {roomOptions.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
              <select className="select" value={cellForm.replacementFacultyId} onChange={(e) => setCellForm({ ...cellForm, replacementFacultyId: e.target.value })}>
                <option value="">No Substitute / Replacement</option>
                {allTeachers.map((t) => <option key={t.id} value={t.id}>Substitute: {t.name}</option>)}
              </select>
              <input className="input" style={{ gridColumn: 'span 2' }} placeholder="Replacement Reason (if any)" value={cellForm.replacementReason} onChange={(e) => setCellForm({ ...cellForm, replacementReason: e.target.value })} />
              <button className="btn btn-primary" type="submit"><RefreshCw size={14} /> Save Timetable Slot</button>
            </form>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Time Slot \ Day</th>
                    {db.timetable.days.map((d) => (
                      <th key={d}>
                        <div className="row" style={{ justifyContent: 'space-between' }}>
                          <span>{d}</span>
                          <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '2px 4px' }} onClick={() => deleteColDay(d)} title="Delete column">×</button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {db.timetable.slots.map((slot) => (
                    <tr key={slot}>
                      <td>
                        <div className="row" style={{ justifyContent: 'space-between' }}>
                          <strong>{slot}</strong>
                          <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '2px 4px' }} onClick={() => deleteRowSlot(slot)} title="Delete row">×</button>
                        </div>
                      </td>
                      {db.timetable.days.map((day) => {
                        const cellEntries = db.timetable.entries.filter((e) => (!ttDept || e.dept === ttDept) && e.semester === ttSem && e.day === day && e.slot === slot);
                        return (
                          <td key={day} style={{ minWidth: 165 }}>
                            {cellEntries.length > 0 ? (
                              <div className="stack" style={{ gap: 6 }}>
                                {cellEntries.map((entry) => (
                                  <div key={entry.id} style={{ padding: 6, borderRadius: 4, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                                    <strong>{entry.subjectName}</strong>
                                    {entry.batchName && <div><span className="badge badge-info" style={{ fontSize: 10 }}>{entry.batchName}</span></div>}
                                    <div className="card-sub">
                                      {entry.replacementFacultyName ? (
                                        <span className="badge badge-warning">Sub: {entry.replacementFacultyName}</span>
                                      ) : entry.facultyName}
                                      {entry.room ? ` • ${entry.room}` : ''}
                                    </div>
                                    <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '1px 4px', marginTop: 3, fontSize: 11 }} onClick={() => clearTimetableEntry(entry.id)}>Remove</button>
                                  </div>
                                ))}
                              </div>
                            ) : <span className="card-sub">—</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
