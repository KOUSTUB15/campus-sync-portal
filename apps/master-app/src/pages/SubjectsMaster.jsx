import React, { useState, useMemo } from 'react';
import { BookOpen, Plus, Edit3, Trash2, Users, Search, Layers } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  getFacilityOptions,
  PageHeader,
  StatCard,
  EmptyState,
  MasterCustomSelect,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function SubjectsMaster() {
  const { db, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const facOpts = getFacilityOptions(db);

  const [subTab, setSubTab] = useState('catalog'); // catalog | allotment
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');

  const defaultDept = db.departments[0]?.code || '';
  const defaultSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';

  // Tab 1: Master Subject Catalog CRUD
  const emptyCat = {
    code: '',
    name: '',
    dept: defaultDept,
    semester: defaultSem,
    type: facOpts.subjectTypes[0] || 'Theory',
    credits: facOpts.creditOptions[3] || '4',
    maxMarks: db.masterSettings.maxMarks || 100,
    hoursPerWeek: 4,
    scheme: '',
    description: '',
  };
  const [catForm, setCatForm] = useState(emptyCat);
  const [editCatId, setEditCatId] = useState(null);

  // Tab 2: Subject Faculty Allotment (All-Select Dropdowns powered by Master Subject Catalog)
  const emptyAllot = {
    catalogId: '',
    code: '',
    name: '',
    dept: defaultDept,
    semester: defaultSem,
    type: facOpts.subjectTypes[0] || 'Theory',
    credits: facOpts.creditOptions[3] || '4',
    facultyId: '',
    room: '',
  };
  const [allotForm, setAllotForm] = useState(emptyAllot);
  const [editAllotId, setEditAllotId] = useState(null);

  const catalog = db.subjectCatalog || [];
  const allotted = db.subjects || [];
  const deptOptions = (db.departments || []).map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` }));
  const semOptions = db.masterSettings.semesters || [];
  const roomOptions = (db.buildingRooms || []).map((r) => ({
    value: r.roomNo,
    label: `${r.roomNo} — ${r.name} (${r.buildingName || 'Campus'})`,
  }));

  const saveCatalogSubject = (e) => {
    e.preventDefault();
    const code = catForm.code.trim().toUpperCase();
    const name = catForm.name.trim();
    if (!code || !name) return;

    const rec = {
      id: editCatId || `SCAT-${Date.now().toString().slice(-5)}`,
      ...catForm,
      code,
      name,
      credits: Number(catForm.credits) || 0,
      maxMarks: Number(catForm.maxMarks) || 100,
      hoursPerWeek: Number(catForm.hoursPerWeek) || 4,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    updateDb((prev) => ({
      ...prev,
      subjectCatalog: editCatId
        ? (prev.subjectCatalog || []).map((x) => (x.id === editCatId ? rec : x))
        : [rec, ...(prev.subjectCatalog || [])],
    }), editCatId ? `Updated ${terms.subjectLabel} "${code}" in Master Catalog!` : `Added "${code} — ${name}" to Master ${terms.subjectLabel} Catalog!`);

    setCatForm(emptyCat);
    setEditCatId(null);
  };

  const handleSelectCatalogSubject = (catId) => {
    const found = catalog.find((c) => c.id === catId);
    if (!found) {
      setAllotForm((p) => ({ ...p, catalogId: '' }));
      return;
    }
    setAllotForm((p) => ({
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

  const saveAllotment = (e) => {
    e.preventDefault();
    const catObj = catalog.find((c) => c.id === allotForm.catalogId);
    const code = (catObj?.code || allotForm.code || '').trim().toUpperCase();
    const name = (catObj?.name || allotForm.name || '').trim();
    if (!code || !name) {
      showToast(`Select a ${terms.subjectLabel} from Master Catalog first (add it in Tab 1 if missing).`, 'error');
      return;
    }
    const fac = (db.teachers || []).find((t) => t.id === allotForm.facultyId);
    const rec = {
      id: editAllotId || `SUB-${Date.now().toString().slice(-4)}`,
      catalogId: allotForm.catalogId || catObj?.id || '',
      code,
      name,
      dept: allotForm.dept || catObj?.dept || defaultDept,
      semester: allotForm.semester || catObj?.semester || defaultSem,
      type: allotForm.type || catObj?.type || 'Theory',
      credits: Number(allotForm.credits) || Number(catObj?.credits) || 4,
      facultyId: fac ? fac.id : '',
      facultyName: fac ? fac.name : 'Unassigned',
      room: allotForm.room || '',
    };

    updateDb((prev) => ({
      ...prev,
      subjects: editAllotId
        ? (prev.subjects || []).map((s) => (s.id === editAllotId ? rec : s))
        : [rec, ...(prev.subjects || [])],
    }), editAllotId ? `${terms.subjectLabel} allotment updated!` : `Allotted "${code} — ${name}" to ${rec.facultyName}!`);

    setAllotForm(emptyAllot);
    setEditAllotId(null);
  };

  const replaceFacultyInline = (subId, facId) => {
    const fac = (db.teachers || []).find((t) => t.id === facId);
    updateDb((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === subId ? { ...s, facultyId: facId, facultyName: fac ? fac.name : 'Unassigned' } : s)),
    }), 'Faculty allotment updated live across Teachers & Student portals!');
  };

  const q = search.trim().toLowerCase();
  const filteredCatalog = useMemo(
    () =>
      catalog.filter((c) => {
        if (deptFilter && c.dept !== deptFilter) return false;
        if (semFilter && c.semester !== semFilter) return false;
        if (q && !`${c.code} ${c.name} ${c.dept} ${c.semester} ${c.type} ${c.scheme || ''}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [catalog, deptFilter, semFilter, q]
  );

  const filteredAllotted = useMemo(
    () =>
      allotted.filter((s) => {
        if (deptFilter && s.dept !== deptFilter) return false;
        if (semFilter && s.semester !== semFilter) return false;
        if (q && !`${s.code} ${s.name} ${s.dept} ${s.semester} ${s.facultyName || ''} ${s.room || ''}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [allotted, deptFilter, semFilter, q]
  );

  // Filtered catalog options for allotment dropdown
  const catalogDropdownOptions = catalog
    .filter((c) => (!allotForm.dept || !c.dept || c.dept === allotForm.dept) && (!allotForm.semester || !c.semester || c.semester === allotForm.semester));
  const effectiveCatalogChoices = catalogDropdownOptions.length ? catalogDropdownOptions : catalog;

  return (
    <div className="stack">
      <PageHeader
        title={`Master ${terms.subjectLabel}s Catalog & Faculty Allotment`}
        subtitle={`Step 1: Add all institutional ${terms.subjectLabel.toLowerCase()}s here (or import from Excel). Step 2: Allot faculty in Master, College, or Teachers (HOD) portals using 100% select dropdowns.`}
        actions={
          <div className="row">
            <Search size={15} color="var(--text-muted)" />
            <input className="input" style={{ width: 210 }} placeholder={`Search code, ${terms.subjectLabel.toLowerCase()}...`} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        }
      />

      <div className="grid-4">
        <StatCard label={`Master ${terms.subjectLabel}s`} value={catalog.length} hint="Available for allotment" icon={BookOpen} />
        <StatCard label="Allotted to Faculty" value={allotted.length} hint={`${allotted.filter((s) => s.facultyId).length} with active faculty`} icon={Users} tone="success" />
        <StatCard label={`${terms.deptLabel}s`} value={(db.departments || []).length} icon={Layers} />
        <StatCard label="Teachers Available" value={(db.teachers || []).length} icon={Users} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'catalog' ? 'active' : ''}`} onClick={() => setSubTab('catalog')}>
          1. Master {terms.subjectLabel}s Catalog ({catalog.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'allotment' ? 'active' : ''}`} onClick={() => setSubTab('allotment')}>
          2. Faculty {terms.subjectLabel} Allotment ({allotted.length})
        </button>
      </div>

      {/* TAB 1: MASTER SUBJECTS CATALOG */}
      {subTab === 'catalog' && (
        <div className="stack">
          <UniversalExcelBar datasetKey="subjectCatalog" label={`Master ${terms.subjectLabel}s Catalog — Excel Import / Export`} />

          <form className="card stack" onSubmit={saveCatalogSubject}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">{editCatId ? `Edit Master ${terms.subjectLabel}` : `Add ${terms.subjectLabel} to Master Catalog`}</span>
              {editCatId && <button type="button" className="btn btn-sm" onClick={() => { setEditCatId(null); setCatForm(emptyCat); }}>Cancel Edit</button>}
            </div>

            <div className="grid-4">
              <div className="field">
                <label>{terms.subjectLabel} Code *</label>
                <input className="input" placeholder="e.g. BCS501 / MED101" value={catForm.code} onChange={(e) => setCatForm({ ...catForm, code: e.target.value })} required />
              </div>
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>{terms.subjectLabel} Name *</label>
                <input className="input" placeholder="Full Subject / Course Name" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} required />
              </div>
              <MasterCustomSelect
                label={terms.deptLabel}
                optionGroup="departments"
                value={catForm.dept}
                onChange={(val) => setCatForm((p) => ({ ...p, dept: val }))}
                options={deptOptions}
                allowEmpty
                emptyLabel={`Select ${terms.deptLabel}...`}
                required
              />
              <MasterCustomSelect
                label={terms.termLabel}
                optionGroup="semesters"
                value={catForm.semester}
                onChange={(val) => setCatForm((p) => ({ ...p, semester: val }))}
                options={semOptions}
                required
              />
              <MasterCustomSelect
                label={`${terms.subjectLabel} Type`}
                optionGroup="facility"
                listKey="subjectTypes"
                value={catForm.type}
                onChange={(val) => setCatForm((p) => ({ ...p, type: val }))}
                options={facOpts.subjectTypes}
              />
              <MasterCustomSelect
                label="Credits"
                optionGroup="facility"
                listKey="creditOptions"
                value={String(catForm.credits)}
                onChange={(val) => setCatForm((p) => ({ ...p, credits: val }))}
                options={facOpts.creditOptions}
              />
              <div className="field">
                <label>Max Marks &amp; Hrs/Week</label>
                <div className="row" style={{ flexWrap: 'nowrap' }}>
                  <input type="number" className="input" placeholder="100" value={catForm.maxMarks} onChange={(e) => setCatForm({ ...catForm, maxMarks: e.target.value })} />
                  <input type="number" className="input" style={{ width: 80 }} placeholder="Hrs" value={catForm.hoursPerWeek} onChange={(e) => setCatForm({ ...catForm, hoursPerWeek: e.target.value })} />
                </div>
              </div>
              <div className="field">
                <label>Scheme / Curriculum</label>
                <input className="input" placeholder="e.g. 2022 Scheme / CBCS" value={catForm.scheme} onChange={(e) => setCatForm({ ...catForm, scheme: e.target.value })} />
              </div>
              <div className="field" style={{ gridColumn: 'span 3' }}>
                <label>Syllabus Summary / Remarks</label>
                <input className="input" placeholder="Core / Elective / Prerequisites..." value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> {editCatId ? `Update ${terms.subjectLabel}` : `Add ${terms.subjectLabel} to Master Catalog`}
              </button>
            </div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Master {terms.subjectLabel}s List ({filteredCatalog.length})</span>
              <div className="row">
                <select className="select" style={{ width: 170 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                  <option value="">All {terms.deptLabel}s</option>
                  {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
                </select>
                <select className="select" style={{ width: 150 }} value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
                  <option value="">All {terms.termLabel}s</option>
                  {semOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {filteredCatalog.length === 0 ? (
              <EmptyState title={`No ${terms.subjectLabel}s in Master Catalog Yet`} message="Add subjects above or bulk import from Excel — they immediately become selectable across Master, College, and Teachers (HOD) portals." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>{terms.subjectLabel} Name</th>
                      <th>{terms.deptLabel} &amp; {terms.termLabel}</th>
                      <th>Type &amp; Credits</th>
                      <th>Marks / Scheme</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCatalog.map((c) => (
                      <tr key={c.id}>
                        <td><code>{c.code}</code></td>
                        <td><strong>{c.name}</strong>{c.description && <div className="card-sub">{c.description}</div>}</td>
                        <td><span className="badge">{c.dept}</span> • {c.semester}</td>
                        <td><span className="badge badge-info">{c.type}</span> • {c.credits} cr</td>
                        <td>{c.maxMarks} marks • {c.hoursPerWeek}h/wk{c.scheme ? ` • ${c.scheme}` : ''}</td>
                        <td className="row">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => {
                              handleSelectCatalogSubject(c.id);
                              setSubTab('allotment');
                            }}
                          >
                            Allot Faculty
                          </button>
                          <button type="button" className="btn btn-sm" onClick={() => { setEditCatId(c.id); setCatForm({ ...emptyCat, ...c, credits: String(c.credits ?? 4) }); }}><Edit3 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, subjectCatalog: (prev.subjectCatalog || []).filter((x) => x.id !== c.id) }), 'Removed from catalog')}><Trash2 size={13} /></button>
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

      {/* TAB 2: FACULTY SUBJECT ALLOTMENT (ALL-SELECT DROPDOWNS) */}
      {subTab === 'allotment' && (
        <div className="stack">
          <UniversalExcelBar datasetKey="subjects" label={`Faculty ${terms.subjectLabel} Allotments — Excel Import / Export`} />

          <form className="card stack" onSubmit={saveAllotment}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div>
                <div className="card-title">{editAllotId ? `Edit ${terms.subjectLabel} Allotment` : `Allot ${terms.subjectLabel} to Faculty (Select Every Option)`}</div>
                <div className="card-sub">Pick Department, {terms.termLabel}, Subject from Master Catalog, Type, Credits, Faculty &amp; Room — every field is a customizable dropdown.</div>
              </div>
              {editAllotId && <button type="button" className="btn btn-sm" onClick={() => { setEditAllotId(null); setAllotForm(emptyAllot); }}>Cancel Edit</button>}
            </div>

            {catalog.length === 0 && (
              <div className="alert-panel alert-warning">
                No {terms.subjectLabel.toLowerCase()}s added in <strong>Tab 1 (Master {terms.subjectLabel}s Catalog)</strong> yet. Add subjects in Tab 1 first so you can pick them from the dropdown below.
              </div>
            )}

            <div className="grid-4">
              <MasterCustomSelect
                label={terms.deptLabel}
                optionGroup="departments"
                value={allotForm.dept}
                onChange={(val) => setAllotForm((p) => ({ ...p, dept: val }))}
                options={deptOptions}
                allowEmpty
                emptyLabel={`All / Select ${terms.deptLabel}...`}
                required
              />
              <MasterCustomSelect
                label={terms.termLabel}
                optionGroup="semesters"
                value={allotForm.semester}
                onChange={(val) => setAllotForm((p) => ({ ...p, semester: val }))}
                options={semOptions}
                required
              />
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Select {terms.subjectLabel} from Master Catalog *</label>
                <select
                  className="select"
                  value={allotForm.catalogId}
                  onChange={(e) => handleSelectCatalogSubject(e.target.value)}
                  required={catalog.length > 0 && !allotForm.code}
                >
                  <option value="">Choose {terms.subjectLabel} ({effectiveCatalogChoices.length} available)...</option>
                  {effectiveCatalogChoices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name} ({c.dept} • {c.semester} • {c.type})
                    </option>
                  ))}
                </select>
              </div>
              <MasterCustomSelect
                label={`${terms.subjectLabel} Type`}
                optionGroup="facility"
                listKey="subjectTypes"
                value={allotForm.type}
                onChange={(val) => setAllotForm((p) => ({ ...p, type: val }))}
                options={facOpts.subjectTypes}
              />
              <MasterCustomSelect
                label="Credits"
                optionGroup="facility"
                listKey="creditOptions"
                value={String(allotForm.credits)}
                onChange={(val) => setAllotForm((p) => ({ ...p, credits: val }))}
                options={facOpts.creditOptions}
              />
              <div className="field">
                <label>Select Faculty / Teacher *</label>
                <select className="select" value={allotForm.facultyId} onChange={(e) => setAllotForm({ ...allotForm, facultyId: e.target.value })} required>
                  <option value="">Choose Faculty...</option>
                  {(db.teachers || []).map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.designation || 'Faculty'} • {t.dept || '—'})</option>
                  ))}
                </select>
              </div>
              <MasterCustomSelect
                label="Default Room / Lab"
                optionGroup="rooms"
                value={allotForm.room}
                onChange={(val) => setAllotForm((p) => ({ ...p, room: val }))}
                options={roomOptions}
                allowEmpty
                emptyLabel="Optional Room / Lab..."
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> {editAllotId ? 'Update Allotment' : `Allot ${terms.subjectLabel} to Faculty`}
              </button>
            </div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Active Faculty {terms.subjectLabel} Allotments ({filteredAllotted.length})</span>
              <div className="row">
                <select className="select" style={{ width: 170 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                  <option value="">All {terms.deptLabel}s</option>
                  {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
                </select>
                <select className="select" style={{ width: 150 }} value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
                  <option value="">All {terms.termLabel}s</option>
                  {semOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {filteredAllotted.length === 0 ? (
              <EmptyState title="No Faculty Allotments Yet" message="Select a subject from Master Catalog and allot a faculty member above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>{terms.subjectLabel} &amp; Type</th>
                      <th>{terms.deptLabel} / {terms.termLabel}</th>
                      <th>Room</th>
                      <th>Allotted Faculty (Instant Reassign)</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAllotted.map((s) => (
                      <tr key={s.id}>
                        <td><code>{s.code}</code></td>
                        <td><strong>{s.name}</strong><div className="card-sub">{s.type} • {s.credits || 4} cr</div></td>
                        <td><span className="badge">{s.dept}</span> • {s.semester}</td>
                        <td>{s.room || '—'}</td>
                        <td>
                          <select className="select" style={{ padding: '5px 8px', fontSize: 12.5 }} value={s.facultyId || ''} onChange={(e) => replaceFacultyInline(s.id, e.target.value)}>
                            <option value="">Unassigned</option>
                            {(db.teachers || []).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.designation})</option>)}
                          </select>
                        </td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" onClick={() => { setEditAllotId(s.id); setAllotForm({ ...emptyAllot, ...s, credits: String(s.credits ?? 4) }); }}><Edit3 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, subjects: prev.subjects.filter((x) => x.id !== s.id) }), 'Allotment deleted')}><Trash2 size={13} /></button>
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
    </div>
  );
}
