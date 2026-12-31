import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Layers, Users, Split } from 'lucide-react';
import { useCampusStore, getTerminology, PageHeader, EmptyState } from '@campus/shared-core';

export default function HodBatches() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);

  const defaultDept = currentUser.dept && currentUser.dept !== 'General'
    ? currentUser.dept
    : (db.departments[0]?.code || '');
  const defaultSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';

  const emptyBatch = {
    name: '',
    batchType: 'Practical', // 'Class' | 'Practical'
    dept: defaultDept,
    semester: defaultSem,
    facultyId: '',
    room: '',
    notes: '',
    studentUsns: [],
  };

  const [form, setForm] = useState(emptyBatch);
  const [editId, setEditId] = useState(null);
  const [filterType, setFilterType] = useState('All');
  const [filterSem, setFilterSem] = useState('All');

  // Auto-Split tool state
  const [splitCfg, setSplitCfg] = useState({
    dept: defaultDept,
    semester: defaultSem,
    batchType: 'Practical',
    prefix: terms.practicalLabel === 'Lab' ? 'B' : `${terms.practicalLabel.split(' ')[0]}-`,
    count: 2,
  });

  const eligibleStudents = db.students.filter(
    (s) =>
      s.semester === form.semester &&
      (!form.dept.trim() || s.dept.toLowerCase() === form.dept.trim().toLowerCase())
  );

  const toggleStudent = (usn) => {
    setForm((p) => ({
      ...p,
      studentUsns: p.studentUsns.includes(usn)
        ? p.studentUsns.filter((u) => u !== usn)
        : [...p.studentUsns, usn],
    }));
  };

  const selectAllEligible = () => {
    setForm((p) => ({ ...p, studentUsns: eligibleStudents.map((s) => s.usn) }));
  };

  const saveBatch = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const fac = db.teachers.find((t) => t.id === form.facultyId);
    const rec = {
      id: editId || `BAT-${Date.now().toString().slice(-4)}`,
      ...form,
      name: form.name.trim(),
      dept: form.dept.trim() || 'General',
      facultyName: fac ? fac.name : 'Unassigned',
      createdBy: currentUser.name,
      createdAt: editId ? ((db.batches || []).find((b) => b.id === editId)?.createdAt || new Date().toISOString().slice(0, 10)) : new Date().toISOString().slice(0, 10),
    };

    updateDb((prev) => ({
      ...prev,
      batches: editId
        ? (prev.batches || []).map((b) => (b.id === editId ? rec : b))
        : [rec, ...(prev.batches || [])],
    }), editId
      ? `Batch "${rec.name}" updated across Teacher & Student portals!`
      : `${rec.batchType === 'Practical' ? terms.practicalLabel : 'Class'} Batch "${rec.name}" created (${rec.studentUsns.length} students)!`);

    setForm(emptyBatch);
    setEditId(null);
  };

  const autoSplitBatches = (e) => {
    e.preventDefault();
    const numBatches = Math.max(2, Math.min(8, Number(splitCfg.count) || 2));
    const pool = db.students
      .filter((s) => s.semester === splitCfg.semester && (!splitCfg.dept.trim() || s.dept.toLowerCase() === splitCfg.dept.trim().toLowerCase()))
      .sort((a, b) => a.usn.localeCompare(b.usn));

    if (pool.length === 0) {
      showToast(`No students found in ${splitCfg.dept || 'any dept'} (${splitCfg.semester}) to split.`, 'error');
      return;
    }

    const chunkSize = Math.ceil(pool.length / numBatches);
    const created = [];
    for (let i = 0; i < numBatches; i++) {
      const slice = pool.slice(i * chunkSize, (i + 1) * chunkSize);
      if (slice.length === 0) continue;
      const suffix = splitCfg.batchType === 'Class' ? String.fromCharCode(65 + i) : String(i + 1);
      created.push({
        id: `BAT-${Date.now().toString().slice(-4)}-${i + 1}`,
        name: `${splitCfg.prefix.trim() || (splitCfg.batchType === 'Class' ? 'Section-' : 'B')}${suffix}`,
        batchType: splitCfg.batchType,
        dept: splitCfg.dept.trim() || pool[0].dept || 'General',
        semester: splitCfg.semester,
        facultyId: '',
        facultyName: 'Unassigned',
        room: '',
        notes: 'Auto-split by HOD',
        studentUsns: slice.map((s) => s.usn),
        createdBy: currentUser.name,
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }

    updateDb((prev) => ({
      ...prev,
      batches: [...created, ...(prev.batches || [])],
    }), `Auto-created ${created.length} ${splitCfg.batchType === 'Practical' ? terms.practicalLabel : 'Class'} batches across ${pool.length} students!`);
  };

  const deleteBatch = (id) => {
    updateDb((prev) => ({
      ...prev,
      batches: (prev.batches || []).filter((b) => b.id !== id),
    }), 'Batch deleted');
  };

  const allBatches = db.batches || [];
  const filteredBatches = allBatches.filter((b) => {
    if (filterType !== 'All' && b.batchType !== filterType) return false;
    if (filterSem !== 'All' && b.semester !== filterSem) return false;
    return true;
  });

  const classCount = allBatches.filter((b) => b.batchType === 'Class').length;
  const practicalCount = allBatches.filter((b) => b.batchType === 'Practical').length;

  return (
    <div className="stack">
      <PageHeader
        title={`HOD: Class & ${terms.practicalLabel} Batch Management`}
        subtitle={`Create, edit, or auto-split students into Class Sections and ${terms.practicalLabel} Batches. Syncs live to Timetable, Faculty Attendance/Marks, and Student Portals.`}
      />

      <div className="grid-2">
        <form className="card stack" onSubmit={saveBatch}>
          <div className="row"><Layers size={18} color="var(--accent)" /><span className="card-title">{editId ? 'Edit Batch' : `Create Class or ${terms.practicalLabel} Batch`}</span></div>
          <div className="grid-2">
            <div className="field">
              <label>Batch Category *</label>
              <select className="select" value={form.batchType} onChange={(e) => setForm({ ...form, batchType: e.target.value })}>
                <option value="Class">Class Batch (Theory / Section)</option>
                <option value="Practical">{terms.practicalLabel} Batch</option>
              </select>
            </div>
            <div className="field">
              <label>Batch Name *</label>
              <input className="input" placeholder={form.batchType === 'Class' ? 'e.g. Section A / Class-1' : `e.g. B1 / ${terms.practicalLabel}-1`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="field">
              <label>{terms.deptLabel} *</label>
              <input className="input" list="hod-dept-list" placeholder="e.g. CSE / MBBS / LLB" value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })} required />
            </div>
            <div className="field">
              <label>{terms.termLabel} *</label>
              <select className="select" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
                {db.masterSettings.semesters.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="field">
              <label>In-Charge Faculty / Instructor</label>
              <select className="select" value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value })}>
                <option value="">Assign Faculty (Optional)...</option>
                {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.roles?.join(' + ') || t.designation})</option>)}
              </select>
            </div>
            <div className="field">
              <label>Room / {terms.practicalLabel} / Hall</label>
              <input className="input" placeholder={`e.g. Room 301 / ${terms.practicalLabel}-2`} value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <label>Map Students ({form.studentUsns.length} selected from {eligibleStudents.length} in {form.semester}):</label>
              {eligibleStudents.length > 0 && (
                <div className="row" style={{ gap: 6 }}>
                  <button type="button" className="btn btn-sm" onClick={selectAllEligible}>Select All</button>
                  <button type="button" className="btn btn-sm" onClick={() => setForm((p) => ({ ...p, studentUsns: [] }))}>Clear</button>
                </div>
              )}
            </div>
            <div className="row" style={{ maxHeight: 150, overflowY: 'auto', padding: 8, borderRadius: 5, border: '1px solid var(--border)', background: 'var(--surface-elevated)' }}>
              {eligibleStudents.length === 0 ? (
                <span className="card-sub">No students registered in {form.dept || 'this dept'} • {form.semester} yet.</span>
              ) : (
                eligibleStudents.map((s) => {
                  const selected = form.studentUsns.includes(s.usn);
                  return (
                    <button type="button" key={s.usn} className={`btn btn-sm ${selected ? 'btn-primary' : ''}`} onClick={() => toggleStudent(s.usn)}>
                      {selected ? '✓ ' : '+ '}{s.name} ({s.usn})
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="row">
            <button className="btn btn-primary" type="submit"><Plus size={15} /> {editId ? 'Update Batch' : 'Create Batch'}</button>
            {editId && <button type="button" className="btn" onClick={() => { setEditId(null); setForm(emptyBatch); }}>Cancel</button>}
          </div>
        </form>

        <form className="card stack" onSubmit={autoSplitBatches}>
          <div className="row"><Split size={18} color="var(--accent)" /><span className="card-title">1-Click Auto-Split Students into Batches</span></div>
          <p className="card-sub">
            Automatically divide all students in a {terms.deptLabel} and {terms.termLabel} (sorted by {terms.idLabel}) evenly into 2 to 8 Class or {terms.practicalLabel} batches.
          </p>
          <div className="grid-2">
            <div className="field">
              <label>Batch Category</label>
              <select className="select" value={splitCfg.batchType} onChange={(e) => setSplitCfg({ ...splitCfg, batchType: e.target.value, prefix: e.target.value === 'Class' ? 'Section-' : (terms.practicalLabel === 'Lab' ? 'B' : `${terms.practicalLabel.split(' ')[0]}-`) })}>
                <option value="Class">Class Batches (Sections)</option>
                <option value="Practical">{terms.practicalLabel} Batches</option>
              </select>
            </div>
            <div className="field">
              <label>Number of Batches (2–8)</label>
              <input type="number" min="2" max="8" className="input" value={splitCfg.count} onChange={(e) => setSplitCfg({ ...splitCfg, count: e.target.value })} />
            </div>
            <div className="field">
              <label>{terms.deptLabel}</label>
              <input className="input" list="hod-dept-list" value={splitCfg.dept} onChange={(e) => setSplitCfg({ ...splitCfg, dept: e.target.value })} />
            </div>
            <div className="field">
              <label>{terms.termLabel}</label>
              <select className="select" value={splitCfg.semester} onChange={(e) => setSplitCfg({ ...splitCfg, semester: e.target.value })}>
                {db.masterSettings.semesters.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label>Batch Name Prefix (e.g. "B" &rarr; B1, B2 or "Section-" &rarr; Section-A, Section-B)</label>
              <input className="input" value={splitCfg.prefix} onChange={(e) => setSplitCfg({ ...splitCfg, prefix: e.target.value })} />
            </div>
          </div>
          <div><button className="btn btn-primary" type="submit"><Split size={14} /> Auto-Split &amp; Create Batches</button></div>
        </form>
      </div>

      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row"><Users size={18} color="var(--accent)" /><span className="card-title">Active Batches ({filteredBatches.length}) — {classCount} Class • {practicalCount} {terms.practicalLabel}</span></div>
          <div className="row">
            <select className="select" style={{ width: 165 }} value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="All">All Batch Types</option>
              <option value="Class">Class Batches Only</option>
              <option value="Practical">{terms.practicalLabel} Batches Only</option>
            </select>
            <select className="select" style={{ width: 150 }} value={filterSem} onChange={(e) => setFilterSem(e.target.value)}>
              <option value="All">All {terms.termLabel}s</option>
              {db.masterSettings.semesters.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {filteredBatches.length === 0 ? (
          <EmptyState title="No Batches Created Yet" message={`Create Class Sections or ${terms.practicalLabel} Batches above, or use 1-Click Auto-Split.`} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Batch Name</th><th>Type</th><th>{terms.deptLabel} / {terms.termLabel}</th><th>In-Charge &amp; Room</th><th>Mapped Students</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredBatches.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.name}</strong></td>
                    <td><span className={`badge ${b.batchType === 'Practical' ? 'badge-info' : ''}`}>{b.batchType === 'Practical' ? terms.practicalLabel : 'Class'}</span></td>
                    <td>{b.dept} • {b.semester}</td>
                    <td>{b.facultyName} {b.room ? <div className="card-sub">Room: {b.room}</div> : ''}</td>
                    <td>
                      <strong>{(b.studentUsns || []).length} student(s)</strong>
                      {(b.studentUsns || []).length > 0 && <div className="card-sub">{b.studentUsns.slice(0, 6).join(', ')}{b.studentUsns.length > 6 ? ` +${b.studentUsns.length - 6} more` : ''}</div>}
                    </td>
                    <td className="row">
                      <button className="btn btn-sm" onClick={() => { setEditId(b.id); setForm({ ...emptyBatch, ...b }); }}><Edit3 size={13} /></button>
                      <button className="btn btn-sm btn-danger" onClick={() => deleteBatch(b.id)}><Trash2 size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <datalist id="hod-dept-list">
        {db.departments.map((d) => <option key={d.id} value={d.code}>{d.name}</option>)}
      </datalist>
    </div>
  );
}
