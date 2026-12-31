import React, { useState } from 'react';
import { Plus, Edit3, Trash2, RefreshCw } from 'lucide-react';
import { useCampusStore, getTerminology, getFacilityOptions, PageHeader, EmptyState, CustomizableSelect, UniversalExcelBar } from '@campus/shared-core';

export default function HodSubjectsTimetable() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const facOpts = getFacilityOptions(db);
  const [subTab, setSubTab] = useState('subjects');

  const defaultSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';
  const deptTeachers = db.teachers.filter((t) => !currentUser.dept || t.dept === currentUser.dept || currentUser.dept === 'General');
  const allTeachers = deptTeachers.length ? deptTeachers : db.teachers;

  const defaultDept = currentUser.dept && db.departments.some((d) => d.code === currentUser.dept)
    ? currentUser.dept
    : (db.departments[0]?.code || currentUser.dept || '');
  const catalog = db.subjectCatalog || [];
  const emptySub = { catalogId: '', code: '', name: '', dept: defaultDept, semester: defaultSem, type: facOpts.subjectTypes[0] || 'Theory', credits: facOpts.creditOptions[3] || '4', facultyId: '', batchId: '' };
  const [sForm, setSForm] = useState(emptySub);
  const [editSubId, setEditSubId] = useState(null);

  const [ttDept, setTtDept] = useState(currentUser.dept || (db.departments[0]?.code || 'CSE'));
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

  const handleSelectCatalog = (catalogId) => {
    const picked = catalog.find((c) => c.id === catalogId);
    if (!picked) {
      setSForm((p) => ({ ...p, catalogId: '', code: '', name: '' }));
      return;
    }
    setSForm((p) => ({
      ...p,
      catalogId: picked.id,
      code: picked.code,
      name: picked.name,
      dept: picked.dept || p.dept,
      semester: picked.semester || p.semester,
      type: picked.type || p.type,
      credits: String(picked.credits || p.credits),
    }));
  };

  const saveSubject = (e) => {
    e.preventDefault();
    if (!sForm.code.trim() || !sForm.name.trim()) {
      showToast(`Select a ${terms.subjectLabel} from Master ${terms.subjectLabel} Catalog first.`, 'error');
      return;
    }
    const fac = db.teachers.find((t) => t.id === sForm.facultyId);
    const bat = (db.batches || []).find((b) => b.id === sForm.batchId);
    const rec = {
      id: editSubId || `SUB-${Date.now().toString().slice(-4)}`,
      ...sForm,
      code: sForm.code.trim().toUpperCase(),
      credits: Number(String(sForm.credits || '4').replace(/[^0-9.]/g, '')) || 3,
      facultyName: fac ? fac.name : 'Unassigned',
      batchName: bat ? bat.name : '',
    };
    updateDb((prev) => ({
      ...prev,
      subjects: editSubId ? prev.subjects.map((x) => (x.id === editSubId ? rec : x)) : [rec, ...prev.subjects],
    }), editSubId ? `${terms.subjectLabel} / Faculty allotment updated!` : `${terms.subjectLabel} allotted to Faculty!`);
    setSForm({ ...emptySub, dept: sForm.dept, semester: sForm.semester });
    setEditSubId(null);
  };

  const handleImportHodAllotments = (rows) => {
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
          dept: String(r.dept || cat?.dept || defaultDept).trim().toUpperCase(),
          semester: String(r.semester || cat?.semester || defaultSem).trim(),
          type: String(r.type || cat?.type || 'Theory').trim(),
          credits: Number(String(r.credits || cat?.credits || '4').replace(/[^0-9.]/g, '')) || 3,
          facultyId: fac ? fac.id : '',
          facultyName: fac ? fac.name : 'Unassigned',
          batchId: '',
          batchName: '',
        });
      });
      return { ...prev, subjects: nextSubs };
    }, `Imported ${rows.length} ${terms.subjectLabel} allotment(s)!`);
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
      room: cellForm.room || bat?.room || '',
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
  const semBatches = (db.batches || []).filter((b) => b.semester === ttSem && (!ttDept || b.dept.toLowerCase() === ttDept.toLowerCase()));

  return (
    <div className="stack">
      <PageHeader title={`HOD: ${terms.subjectLabel}s, Faculty Allotment & Editable Timetable`} subtitle={`Allot or replace faculty on ${terms.subjectLabel.toLowerCase()}s per ${terms.termLabel.toLowerCase()}, and schedule class & ${terms.practicalLabel.toLowerCase()} batches in the timetable.`} />

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'subjects' ? 'active' : ''}`} onClick={() => setSubTab('subjects')}>{terms.subjectLabel}s &amp; Faculty Allotment ({db.subjects.length})</button>
        <button className={`tab-btn ${subTab === 'timetable' ? 'active' : ''}`} onClick={() => setSubTab('timetable')}>Editable Timetable Grid</button>
      </div>

      {subTab === 'subjects' && (
        <div className="stack">
          <UniversalExcelBar
            title={`HOD ${terms.subjectLabel} Allotments — Excel Import & Export`}
            fileBaseName={`HOD-${terms.subjectLabel}-Allotments`}
            sheetName="Subject_Allotments"
            columns={[
              { key: 'code', label: 'Subject Code', required: true, sample: catalog[0]?.code || 'BCS601', aliases: ['coursecode'] },
              { key: 'name', label: 'Subject Name', sample: catalog[0]?.name || 'Cloud Computing', aliases: ['subject'] },
              { key: 'dept', label: terms.deptLabel, required: true, sample: defaultDept || 'CSE', aliases: ['department'] },
              { key: 'semester', label: terms.termLabel, required: true, sample: defaultSem, aliases: ['sem', 'term'] },
              { key: 'type', label: 'Subject Type', sample: 'Theory' },
              { key: 'credits', label: 'Credits', sample: '4' },
              { key: 'facultyRef', label: 'Faculty Email / Name / ID', sample: allTeachers[0]?.email || 'faculty@college.edu.in', aliases: ['faculty', 'teacher'] },
            ]}
            exportRows={db.subjects.map((s) => ({
              'Subject Code': s.code,
              'Subject Name': s.name,
              [terms.deptLabel]: s.dept,
              [terms.termLabel]: s.semester,
              'Subject Type': s.type,
              'Credits': s.credits || '',
              'Allotted Faculty': s.facultyName,
            }))}
            onImportRows={handleImportHodAllotments}
          />

          <form className="card stack" onSubmit={saveSubject}>
            <div className="card-title">{editSubId ? `Edit ${terms.subjectLabel} Allotment` : `Allot ${terms.subjectLabel} to Faculty (Select Every Option)`}</div>
            {catalog.length === 0 && (
              <div className="alert-panel alert-warning">
                No {terms.subjectLabel.toLowerCase()}s added in Master Portal yet. Ask Master Portal to add {terms.subjectLabel.toLowerCase()}s in <strong>Subjects &amp; Allotment</strong> first so they appear in the dropdown below.
              </div>
            )}
            <div className="grid-3">
              <CustomizableSelect label={terms.deptLabel} group="departments" value={sForm.dept} onChange={(val) => setSForm((p) => ({ ...p, dept: val, catalogId: '', code: '', name: '' }))} required allowEmpty />
              <CustomizableSelect label={terms.termLabel} group="semesters" value={sForm.semester} onChange={(val) => setSForm((p) => ({ ...p, semester: val, catalogId: '', code: '', name: '' }))} required />
              <div className="field">
                <label>Select {terms.subjectLabel} (From Master Catalog) *</label>
                <select className="select" value={sForm.catalogId} onChange={(e) => handleSelectCatalog(e.target.value)} required={!editSubId}>
                  <option value="">Select {terms.subjectLabel}...</option>
                  {catalog
                    .filter((c) => (!sForm.dept || c.dept === sForm.dept) && (!sForm.semester || c.semester === sForm.semester))
                    .map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.type} • {c.credits} cr)</option>)}
                  {catalog.some((c) => (sForm.dept && c.dept !== sForm.dept) || (sForm.semester && c.semester !== sForm.semester)) && (
                    <optgroup label={`All Other ${terms.subjectLabel}s in Master Catalog`}>
                      {catalog
                        .filter((c) => (sForm.dept && c.dept !== sForm.dept) || (sForm.semester && c.semester !== sForm.semester))
                        .map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.dept} • {c.semester})</option>)}
                    </optgroup>
                  )}
                </select>
              </div>
              <CustomizableSelect label={`${terms.subjectLabel} Type`} group="facility" listKey="subjectTypes" value={sForm.type} onChange={(val) => setSForm((p) => ({ ...p, type: val }))} />
              <CustomizableSelect label="Credits" group="facility" listKey="creditOptions" value={String(sForm.credits)} onChange={(val) => setSForm((p) => ({ ...p, credits: val }))} />
              <div className="field">
                <label>Select Faculty *</label>
                <select className="select" value={sForm.facultyId} onChange={(e) => setSForm({ ...sForm, facultyId: e.target.value })} required>
                  <option value="">Select Faculty...</option>
                  {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.roles?.join(' + ') || t.designation})</option>)}
                </select>
              </div>
              <div className="field">
                <label>Select Batch / Section (Optional)</label>
                <select className="select" value={sForm.batchId || ''} onChange={(e) => setSForm({ ...sForm, batchId: e.target.value })}>
                  <option value="">All Students</option>
                  {(db.batches || [])
                    .filter((b) => (!sForm.dept || b.dept === sForm.dept) && (!sForm.semester || b.semester === sForm.semester))
                    .map((b) => <option key={b.id} value={b.id}>{b.name} ({b.batchType})</option>)}
                </select>
              </div>
            </div>
            <div className="row">
              <button className="btn btn-primary" type="submit"><Plus size={15} /> {editSubId ? 'Update Allotment' : `Allot ${terms.subjectLabel} to Faculty`}</button>
              {editSubId && <button type="button" className="btn" onClick={() => { setEditSubId(null); setSForm(emptySub); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {db.subjects.length === 0 ? (
              <EmptyState title={`No ${terms.subjectLabel}s Added Yet`} message={`Add ${terms.termLabel.toLowerCase()} ${terms.subjectLabel.toLowerCase()}s and allot them to faculty above.`} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Code</th><th>{terms.subjectLabel}</th><th>{terms.deptLabel} / {terms.termLabel}</th><th>Type</th><th>Allotted / Replace Faculty</th><th>Actions</th></tr></thead>
                  <tbody>
                    {db.subjects.map((s) => (
                      <tr key={s.id}>
                        <td><code>{s.code}</code></td>
                        <td><strong>{s.name}</strong></td>
                        <td>{s.dept} • {s.semester}</td>
                        <td><span className="badge">{s.type}</span></td>
                        <td>
                          <select className="select" style={{ minWidth: 180 }} value={s.facultyId} onChange={(e) => replaceFacultyOnSubject(s.id, e.target.value)}>
                            <option value="">Unassigned</option>
                            {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.roles?.join(' + ') || t.designation})</option>)}
                          </select>
                        </td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditSubId(s.id); setSForm(s); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, subjects: prev.subjects.filter((x) => x.id !== s.id) }), 'Deleted')}><Trash2 size={13} /></button>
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
              <div className="card-title">Customize Rows (Time Slots), Columns (Days) &amp; Batch Schedule</div>
              <div className="row">
                <select className="select" style={{ width: 150 }} value={ttDept} onChange={(e) => setTtDept(e.target.value)}><option value="">All {terms.deptLabel}s</option>{(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}</select>
                <select className="select" style={{ width: 145 }} value={ttSem} onChange={(e) => setTtSem(e.target.value)}>
                  {db.masterSettings.semesters.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="row">
                <input className="input" style={{ flex: 1 }} placeholder="Add Row (e.g. 04:00 - 05:00)" value={newSlot} onChange={(e) => setNewSlot(e.target.value)} />
                <button className="btn btn-sm btn-primary" onClick={addRowSlot}><Plus size={14} /> Add Row</button>
              </div>
              <div className="row">
                <input className="input" style={{ flex: 1 }} placeholder="Add Column (e.g. Sunday / Extra)" value={newDay} onChange={(e) => setNewDay(e.target.value)} />
                <button className="btn btn-sm btn-primary" onClick={addColDay}><Plus size={14} /> Add Column</button>
              </div>
            </div>

            <form className="grid-3" onSubmit={saveTimetableCell}>
              <select className="select" value={cellForm.day} onChange={(e) => setCellForm({ ...cellForm, day: e.target.value })}>
                {db.timetable.days.map((d) => <option key={d}>{d}</option>)}
              </select>
              <select className="select" value={cellForm.slot} onChange={(e) => setCellForm({ ...cellForm, slot: e.target.value })}>
                {db.timetable.slots.map((s) => <option key={s}>{s}</option>)}
              </select>
              <select className="select" value={cellForm.subjectId} onChange={(e) => setCellForm({ ...cellForm, subjectId: e.target.value })} required>
                <option value="">Select {terms.subjectLabel} ({ttSem})...</option>
                {(semSubjects.length ? semSubjects : db.subjects).map((s) => <option key={s.id} value={s.id}>{s.code} {s.name} ({s.facultyName})</option>)}
              </select>
              <select className="select" value={cellForm.batchId} onChange={(e) => setCellForm({ ...cellForm, batchId: e.target.value })}>
                <option value="">All Students (No Batch Filter)</option>
                {semBatches.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.batchType === 'Practical' ? terms.practicalLabel : 'Class'} Batch</option>)}
              </select>
              <input className="input" placeholder={`Room / ${terms.practicalLabel} No.`} value={cellForm.room} onChange={(e) => setCellForm({ ...cellForm, room: e.target.value })} />
              <div className="row">
                <select className="select" style={{ flex: 1 }} value={cellForm.replacementFacultyId} onChange={(e) => setCellForm({ ...cellForm, replacementFacultyId: e.target.value })}>
                  <option value="">No Replacement</option>
                  {db.teachers.map((t) => <option key={t.id} value={t.id}>Sub: {t.name}</option>)}
                </select>
                <button className="btn btn-primary" type="submit"><RefreshCw size={14} /> Save</button>
              </div>
            </form>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>Timetable Matrix — {ttDept} • {ttSem}</div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Time Slot (Row)</th>
                    {db.timetable.days.map((day) => (
                      <th key={day}>
                        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                          <span>{day}</span>
                          <button className="btn btn-sm btn-danger" style={{ padding: '2px 5px' }} onClick={() => deleteColDay(day)} title="Delete Column">×</button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {db.timetable.slots.map((slot) => (
                    <tr key={slot}>
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap' }}>
                          <strong>{slot}</strong>
                          <button className="btn btn-sm btn-danger" style={{ padding: '2px 5px' }} onClick={() => deleteRowSlot(slot)} title="Delete Row">×</button>
                        </div>
                      </td>
                      {db.timetable.days.map((day) => {
                        const cells = db.timetable.entries.filter((e) => e.dept === ttDept && e.semester === ttSem && e.day === day && e.slot === slot);
                        return (
                          <td key={day} style={{ minWidth: 150 }}>
                            {cells.length > 0 ? (
                              <div className="stack" style={{ gap: 6 }}>
                                {cells.map((cell) => (
                                  <div key={cell.id} style={{ padding: 7, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                                    <div style={{ fontWeight: 700, fontSize: 12.5 }}>{cell.subjectName}</div>
                                    <div className="card-sub" style={{ fontSize: 11 }}>{cell.facultyName} {cell.room ? `• ${cell.room}` : ''}</div>
                                    {cell.batchName && <span className="badge badge-info" style={{ fontSize: 10, marginTop: 3 }}>{cell.batchName}</span>}
                                    {cell.replacementFacultyName && <span className="badge badge-warning" style={{ fontSize: 10, marginTop: 3, marginLeft: 3 }}>Sub: {cell.replacementFacultyName}</span>}
                                    <div style={{ marginTop: 4 }}>
                                      <button className="btn btn-sm btn-danger" style={{ padding: '2px 6px', fontSize: 10 }} onClick={() => clearTimetableEntry(cell.id)}>Clear</button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="card-sub">—</span>
                            )}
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
