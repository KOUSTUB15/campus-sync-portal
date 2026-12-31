import React, { useState, useMemo } from 'react';
import { BookOpen, Plus, Edit3, Trash2, Users, Search, Layers } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  getFacilityOptions,
  PageHeader,
  StatCard,
  EmptyState,
  CustomizableSelect,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function SubjectMasterManager() {
  const { db, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const facOpts = getFacilityOptions(db);

  const [subTab, setSubTab] = useState('catalog'); // catalog | allotment
  const [filterDept, setFilterDept] = useState('');
  const [filterSem, setFilterSem] = useState('');
  const [search, setSearch] = useState('');

  const defaultDept = db.departments[0]?.code || '';
  const defaultSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';
  const defaultSubType = facOpts.subjectTypes[0] || 'Theory';
  const defaultCredits = facOpts.creditOptions[3] || '4';

  // Step 1: Subject Master Catalog form
  const emptyCat = {
    code: '',
    name: '',
    dept: defaultDept,
    semester: defaultSem,
    type: defaultSubType,
    credits: defaultCredits,
    maxMarks: db.masterSettings.maxMarks || 100,
    passMarks: db.masterSettings.passPercent || 40,
    description: '',
  };
  const [catForm, setCatForm] = useState(emptyCat);
  const [editCatId, setEditCatId] = useState(null);

  // Step 2: Faculty Allotment form (100% Select dropdowns from Master Subject Catalog!)
  const emptyAllot = {
    dept: defaultDept,
    semester: defaultSem,
    catalogId: '',
    type: defaultSubType,
    credits: defaultCredits,
    facultyId: '',
    batchId: '',
  };
  const [allotForm, setAllotForm] = useState(emptyAllot);
  const [editAllotId, setEditAllotId] = useState(null);

  const catalog = db.subjectCatalog || [];
  const allottedSubjects = db.subjects || [];

  const saveCatalogSubject = (e) => {
    e.preventDefault();
    const code = catForm.code.trim().toUpperCase();
    const name = catForm.name.trim();
    if (!code || !name) return;

    if (!editCatId && catalog.some((c) => c.code.toUpperCase() === code && c.dept === catForm.dept && c.semester === catForm.semester)) {
      showToast(`${terms.subjectLabel} "${code}" already exists in ${catForm.dept} ${catForm.semester}.`, 'error');
      return;
    }

    const rec = {
      id: editCatId || `SCAT-${Date.now().toString().slice(-5)}`,
      ...catForm,
      code,
      name,
      credits: catForm.credits || '4',
      maxMarks: Number(catForm.maxMarks) || 100,
      passMarks: Number(catForm.passMarks) || 40,
    };

    updateDb((prev) => ({
      ...prev,
      subjectCatalog: editCatId
        ? (prev.subjectCatalog || []).map((c) => (c.id === editCatId ? rec : c))
        : [rec, ...(prev.subjectCatalog || [])],
    }), editCatId ? `Updated ${terms.subjectLabel} "${code}" in Master Catalog!` : `Added ${terms.subjectLabel} "${code} — ${name}" to Master Catalog!`);

    setCatForm({ ...emptyCat, dept: catForm.dept, semester: catForm.semester });
    setEditCatId(null);
  };

  const deleteCatalogSubject = (id) => {
    updateDb((prev) => ({
      ...prev,
      subjectCatalog: (prev.subjectCatalog || []).filter((c) => c.id !== id),
    }), `${terms.subjectLabel} removed from catalog.`);
  };

  // Filtered catalog options for Step 2 dropdown based on selected Dept & Semester
  const matchingCatalogForAllot = useMemo(() => {
    return catalog.filter(
      (c) => (!allotForm.dept || c.dept === allotForm.dept) && (!allotForm.semester || c.semester === allotForm.semester)
    );
  }, [catalog, allotForm.dept, allotForm.semester]);

  const matchingBatches = useMemo(() => {
    return (db.batches || []).filter(
      (b) => (!allotForm.dept || b.dept === allotForm.dept) && (!allotForm.semester || b.semester === allotForm.semester)
    );
  }, [db.batches, allotForm.dept, allotForm.semester]);

  const handleSelectCatalogForAllot = (catalogId) => {
    const picked = catalog.find((c) => c.id === catalogId);
    if (!picked) {
      setAllotForm((p) => ({ ...p, catalogId: '' }));
      return;
    }
    setAllotForm((p) => ({
      ...p,
      catalogId: picked.id,
      dept: picked.dept || p.dept,
      semester: picked.semester || p.semester,
      type: picked.type || p.type,
      credits: String(picked.credits || p.credits),
    }));
  };

  const saveAllotment = (e) => {
    e.preventDefault();
    const pickedCat = catalog.find((c) => c.id === allotForm.catalogId);
    const existingAllot = editAllotId ? allottedSubjects.find((s) => s.id === editAllotId) : null;
    if (!pickedCat && !existingAllot) {
      showToast(`Select a ${terms.subjectLabel} from the Master Catalog first.`, 'error');
      return;
    }
    const fac = db.teachers.find((t) => t.id === allotForm.facultyId);
    const bat = (db.batches || []).find((b) => b.id === allotForm.batchId);

    const rec = {
      id: editAllotId || `SUB-${Date.now().toString().slice(-5)}`,
      catalogId: pickedCat?.id || existingAllot?.catalogId || '',
      code: (pickedCat?.code || existingAllot?.code || '').toUpperCase(),
      name: pickedCat?.name || existingAllot?.name || '',
      dept: allotForm.dept || pickedCat?.dept || existingAllot?.dept || '',
      semester: allotForm.semester || pickedCat?.semester || existingAllot?.semester || defaultSem,
      type: allotForm.type || pickedCat?.type || 'Theory',
      credits: Number(String(allotForm.credits).replace(/[^0-9.]/g, '')) || 3,
      facultyId: fac ? fac.id : '',
      facultyName: fac ? fac.name : 'Unassigned',
      batchId: bat ? bat.id : '',
      batchName: bat ? bat.name : '',
    };

    updateDb((prev) => ({
      ...prev,
      subjects: editAllotId
        ? prev.subjects.map((s) => (s.id === editAllotId ? rec : s))
        : [rec, ...prev.subjects],
    }), editAllotId ? `${terms.subjectLabel} allotment updated!` : `Allotted ${rec.code} (${rec.name}) to ${rec.facultyName}!`);

    setAllotForm({ ...emptyAllot, dept: allotForm.dept, semester: allotForm.semester });
    setEditAllotId(null);
  };

  const replaceFacultyInline = (subId, newFacId) => {
    const fac = db.teachers.find((t) => t.id === newFacId);
    updateDb((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === subId ? { ...s, facultyId: newFacId, facultyName: fac ? fac.name : 'Unassigned' } : s)),
    }), `Updated faculty to ${fac ? fac.name : 'Unassigned'}`);
  };

  // Excel columns for Subject Master Catalog
  const catalogExcelCols = [
    { key: 'code', label: 'Subject Code', required: true, sample: 'BCS601', aliases: ['code', 'coursecode', 'papercode'] },
    { key: 'name', label: 'Subject Name', required: true, sample: 'Cloud Computing', aliases: ['name', 'subject', 'title', 'coursename'] },
    { key: 'dept', label: terms.deptLabel, required: true, sample: defaultDept || 'CSE', aliases: ['department', 'branch', 'course'] },
    { key: 'semester', label: terms.termLabel, required: true, sample: defaultSem, aliases: ['sem', 'term', 'year'] },
    { key: 'type', label: 'Subject Type', sample: 'Theory', aliases: ['coursetype', 'category'] },
    { key: 'credits', label: 'Credits', sample: '4', aliases: ['credit'] },
    { key: 'maxMarks', label: 'Max Marks', sample: '100', aliases: ['max', 'totalmarks'] },
    { key: 'passMarks', label: 'Pass Marks', sample: '40', aliases: ['pass', 'minmarks'] },
    { key: 'description', label: 'Description', sample: 'Core semester subject', aliases: ['notes', 'remarks'] },
  ];

  const handleImportCatalog = (rows) => {
    updateDb((prev) => {
      const existing = [...(prev.subjectCatalog || [])];
      const depts = [...(prev.departments || [])];
      rows.forEach((r, idx) => {
        const code = String(r.code || '').trim().toUpperCase();
        const name = String(r.name || '').trim();
        const dept = String(r.dept || defaultDept || 'GEN').trim().toUpperCase();
        const semester = String(r.semester || defaultSem).trim();
        if (!code || !name) return;
        if (dept && !depts.some((d) => d.code.toUpperCase() === dept)) {
          depts.push({ id: `DEPT-${Date.now().toString().slice(-4)}-${idx}`, code: dept, name: dept });
        }
        const entry = {
          id: `SCAT-${Date.now().toString().slice(-4)}-${idx}`,
          code,
          name,
          dept,
          semester,
          type: String(r.type || 'Theory').trim(),
          credits: String(r.credits || '4').trim(),
          maxMarks: Number(r.maxMarks) || 100,
          passMarks: Number(r.passMarks) || 40,
          description: String(r.description || '').trim(),
        };
        const exIdx = existing.findIndex((c) => c.code.toUpperCase() === code && c.dept === dept && c.semester === semester);
        if (exIdx >= 0) existing[exIdx] = { ...existing[exIdx], ...entry, id: existing[exIdx].id };
        else existing.unshift(entry);
      });
      return { ...prev, subjectCatalog: existing, departments: depts };
    }, `Imported ${rows.length} ${terms.subjectLabel}(s) into Master Subject Catalog!`);
  };

  // Excel columns for Subject Faculty Allotment
  const allotExcelCols = [
    { key: 'code', label: 'Subject Code', required: true, sample: 'BCS601', aliases: ['code', 'coursecode'] },
    { key: 'name', label: 'Subject Name', sample: 'Cloud Computing', aliases: ['name', 'subject'] },
    { key: 'dept', label: terms.deptLabel, required: true, sample: defaultDept || 'CSE', aliases: ['department', 'branch'] },
    { key: 'semester', label: terms.termLabel, required: true, sample: defaultSem, aliases: ['sem', 'term'] },
    { key: 'type', label: 'Subject Type', sample: 'Theory', aliases: ['category'] },
    { key: 'credits', label: 'Credits', sample: '4', aliases: ['credit'] },
    { key: 'facultyRef', label: 'Faculty Name / Email / ID', sample: db.teachers[0]?.email || 'faculty@college.edu.in', aliases: ['faculty', 'teacher', 'facultyname', 'facultyemail', 'teacherid'] },
  ];

  const handleImportAllotments = (rows) => {
    updateDb((prev) => {
      const nextSubs = [...(prev.subjects || [])];
      const nextCatalog = [...(prev.subjectCatalog || [])];
      rows.forEach((r, idx) => {
        const code = String(r.code || '').trim().toUpperCase();
        const dept = String(r.dept || defaultDept || 'GEN').trim().toUpperCase();
        const semester = String(r.semester || defaultSem).trim();
        if (!code) return;
        let cat = nextCatalog.find((c) => c.code.toUpperCase() === code && (!dept || c.dept === dept));
        const subName = String(r.name || cat?.name || code).trim();
        if (!cat) {
          cat = {
            id: `SCAT-${Date.now().toString().slice(-4)}-${idx}`,
            code,
            name: subName,
            dept,
            semester,
            type: String(r.type || 'Theory').trim(),
            credits: String(r.credits || '4').trim(),
            maxMarks: 100,
            passMarks: 40,
            description: '',
          };
          nextCatalog.unshift(cat);
        }
        const fRef = String(r.facultyRef || '').trim().toLowerCase();
        const fac = fRef
          ? (prev.teachers || []).find(
              (t) =>
                (t.id || '').toLowerCase() === fRef ||
                (t.idNumber || '').toLowerCase() === fRef ||
                (t.email || '').toLowerCase() === fRef ||
                (t.name || '').toLowerCase().includes(fRef)
            )
          : null;
        nextSubs.unshift({
          id: `SUB-${Date.now().toString().slice(-4)}-${idx}`,
          catalogId: cat.id,
          code,
          name: subName,
          dept,
          semester,
          type: String(r.type || cat.type || 'Theory').trim(),
          credits: Number(String(r.credits || cat.credits || '4').replace(/[^0-9.]/g, '')) || 3,
          facultyId: fac ? fac.id : '',
          facultyName: fac ? fac.name : 'Unassigned',
          batchId: '',
          batchName: '',
        });
      });
      return { ...prev, subjects: nextSubs, subjectCatalog: nextCatalog };
    }, `Imported ${rows.length} ${terms.subjectLabel} allotment(s) & synced to Teacher Portal!`);
  };

  const q = search.trim().toLowerCase();
  const filteredCatalog = catalog.filter((c) => {
    if (filterDept && c.dept !== filterDept) return false;
    if (filterSem && c.semester !== filterSem) return false;
    if (q && !`${c.code} ${c.name} ${c.dept} ${c.semester} ${c.type}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const filteredAllotted = allottedSubjects.filter((s) => {
    if (filterDept && s.dept !== filterDept) return false;
    if (filterSem && s.semester !== filterSem) return false;
    if (q && !`${s.code} ${s.name} ${s.dept} ${s.semester} ${s.facultyName}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="stack">
      <PageHeader
        title={`Master ${terms.subjectLabel} Catalog & Faculty Allotment`}
        subtitle={`Step 1: Add ${terms.subjectLabel.toLowerCase()}s here in Master Portal. Step 2: Master, College & HOD portals allot faculty using clean Select dropdowns for every option.`}
        actions={
          <div className="row">
            <Search size={15} color="var(--text-muted)" />
            <input className="input" style={{ width: 210 }} placeholder={`Search ${terms.subjectLabel.toLowerCase()}, code, faculty...`} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        }
      />

      <div className="grid-4">
        <StatCard label={`Master ${terms.subjectLabel} Catalog`} value={catalog.length} hint="Available to select in all portals" icon={BookOpen} />
        <StatCard label="Allotted to Faculty" value={allottedSubjects.length} hint={`${allottedSubjects.filter((s) => s.facultyId).length} with faculty assigned`} icon={Users} tone="success" />
        <StatCard label={`${terms.deptLabel}s`} value={(db.departments || []).length} icon={Layers} />
        <StatCard label="Available Faculty" value={(db.teachers || []).length} icon={Users} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'catalog' ? 'active' : ''}`} onClick={() => setSubTab('catalog')}>
          1. Add {terms.subjectLabel}s to Master Catalog ({catalog.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'allotment' ? 'active' : ''}`} onClick={() => setSubTab('allotment')}>
          2. Allot Faculty to {terms.subjectLabel}s ({allottedSubjects.length})
        </button>
      </div>

      {/* ==================== TAB 1: MASTER SUBJECT CATALOG ==================== */}
      {subTab === 'catalog' && (
        <div className="stack">
          <UniversalExcelBar
            title={`Bulk Import / Export Master ${terms.subjectLabel} Catalog`}
            fileBaseName={`${terms.subjectLabel}-Catalog`}
            sheetName="Subject_Catalog"
            columns={catalogExcelCols}
            exportRows={catalog.map((c) => ({
              'Subject Code': c.code,
              'Subject Name': c.name,
              [terms.deptLabel]: c.dept,
              [terms.termLabel]: c.semester,
              'Subject Type': c.type,
              'Credits': c.credits,
              'Max Marks': c.maxMarks,
              'Pass Marks': c.passMarks,
              'Description': c.description || '',
            }))}
            onImportRows={handleImportCatalog}
          />

          <form className="card stack" onSubmit={saveCatalogSubject}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row">
                <BookOpen size={17} color="var(--accent)" />
                <span className="card-title">{editCatId ? `Edit ${terms.subjectLabel} in Catalog` : `Step 1: Add New ${terms.subjectLabel} to Master Catalog`}</span>
              </div>
              {editCatId && <button type="button" className="btn btn-sm" onClick={() => { setEditCatId(null); setCatForm(emptyCat); }}>Cancel Edit</button>}
            </div>

            <div className="grid-4">
              <div className="field">
                <label>{terms.subjectLabel} Code *</label>
                <input className="input" placeholder="e.g. BCS601 / MED201" value={catForm.code} onChange={(e) => setCatForm({ ...catForm, code: e.target.value.toUpperCase() })} required />
              </div>
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>{terms.subjectLabel} Full Name *</label>
                <input className="input" placeholder="e.g. Cloud Computing & Big Data" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} required />
              </div>
              <CustomizableSelect
                label={terms.deptLabel}
                group="departments"
                value={catForm.dept}
                onChange={(val) => setCatForm((p) => ({ ...p, dept: val }))}
                required
                allowEmpty
              />
              <CustomizableSelect
                label={terms.termLabel}
                group="semesters"
                value={catForm.semester}
                onChange={(val) => setCatForm((p) => ({ ...p, semester: val }))}
                required
              />
              <CustomizableSelect
                label={`${terms.subjectLabel} Type`}
                group="facility"
                listKey="subjectTypes"
                value={catForm.type}
                onChange={(val) => setCatForm((p) => ({ ...p, type: val }))}
                required
              />
              <CustomizableSelect
                label="Credits"
                group="facility"
                listKey="creditOptions"
                value={String(catForm.credits)}
                onChange={(val) => setCatForm((p) => ({ ...p, credits: val }))}
              />
              <div className="field">
                <label>Max / Pass Marks</label>
                <div className="row" style={{ flexWrap: 'nowrap' }}>
                  <input type="number" className="input" placeholder="Max" value={catForm.maxMarks} onChange={(e) => setCatForm({ ...catForm, maxMarks: e.target.value })} />
                  <input type="number" className="input" placeholder="Pass" value={catForm.passMarks} onChange={(e) => setCatForm({ ...catForm, passMarks: e.target.value })} />
                </div>
              </div>
            </div>

            <div className="custom-input-row">
              <input className="input" placeholder="Syllabus overview / curriculum remarks (optional)..." value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> {editCatId ? `Update ${terms.subjectLabel}` : `Add to Catalog`}
              </button>
            </div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Master {terms.subjectLabel} Catalog ({filteredCatalog.length})</span>
              <div className="row">
                <select className="select" style={{ width: 160 }} value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
                  <option value="">All {terms.deptLabel}s</option>
                  {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
                </select>
                <select className="select" style={{ width: 150 }} value={filterSem} onChange={(e) => setFilterSem(e.target.value)}>
                  <option value="">All {terms.termLabel}s</option>
                  {(db.masterSettings.semesters || []).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {filteredCatalog.length === 0 ? (
              <EmptyState title={`No ${terms.subjectLabel}s in Master Catalog`} message={`Add ${terms.subjectLabel.toLowerCase()}s above or use Import Excel. Once added, they appear in Select dropdowns across Master, College & Teacher/HOD portals!`} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>{terms.subjectLabel} Name</th>
                      <th>{terms.deptLabel} &amp; {terms.termLabel}</th>
                      <th>Type &amp; Credits</th>
                      <th>Marks</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCatalog.map((c) => (
                      <tr key={c.id}>
                        <td><code>{c.code}</code></td>
                        <td><strong>{c.name}</strong>{c.description && <div className="card-sub">{c.description}</div>}</td>
                        <td><span className="badge badge-info">{c.dept}</span> • {c.semester}</td>
                        <td><span className="badge">{c.type}</span> • {c.credits} cr</td>
                        <td>{c.maxMarks} (Pass: {c.passMarks})</td>
                        <td className="row">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => {
                              setAllotForm({ ...emptyAllot, dept: c.dept, semester: c.semester, catalogId: c.id, type: c.type, credits: String(c.credits) });
                              setSubTab('allotment');
                            }}
                          >
                            Allot Faculty
                          </button>
                          <button type="button" className="btn btn-sm" onClick={() => { setEditCatId(c.id); setCatForm({ ...emptyCat, ...c }); }}><Edit3 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteCatalogSubject(c.id)}><Trash2 size={13} /></button>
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

      {/* ==================== TAB 2: FACULTY ALLOTMENT (100% SELECT DROPDOWNS) ==================== */}
      {subTab === 'allotment' && (
        <div className="stack">
          <UniversalExcelBar
            title={`Bulk Import / Export Faculty ${terms.subjectLabel} Allotments`}
            fileBaseName={`${terms.subjectLabel}-Faculty-Allotments`}
            sheetName="Faculty_Allotments"
            columns={allotExcelCols}
            exportRows={allottedSubjects.map((s) => ({
              'Subject Code': s.code,
              'Subject Name': s.name,
              [terms.deptLabel]: s.dept,
              [terms.termLabel]: s.semester,
              'Subject Type': s.type,
              'Credits': s.credits || '',
              'Allotted Faculty': s.facultyName,
              'Batch': s.batchName || 'All Students',
            }))}
            onImportRows={handleImportAllotments}
          />

          <form className="card stack" onSubmit={saveAllotment}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row">
                <Users size={17} color="var(--accent)" />
                <span className="card-title">{editAllotId ? `Edit Faculty Allotment` : `Step 2: Allot Faculty (Select Every Option)`}</span>
              </div>
              {editAllotId && <button type="button" className="btn btn-sm" onClick={() => { setEditAllotId(null); setAllotForm(emptyAllot); }}>Cancel Edit</button>}
            </div>

            {catalog.length === 0 && (
              <div className="alert-panel alert-warning">
                No {terms.subjectLabel.toLowerCase()}s in the Master Catalog yet. Switch to <strong>Tab 1: Add {terms.subjectLabel}s to Master Catalog</strong> (or click Import Excel) first so you can select them below.
              </div>
            )}

            <div className="grid-3">
              <CustomizableSelect
                label={terms.deptLabel}
                group="departments"
                value={allotForm.dept}
                onChange={(val) => setAllotForm((p) => ({ ...p, dept: val, catalogId: '', batchId: '' }))}
                required
                allowEmpty
              />
              <CustomizableSelect
                label={terms.termLabel}
                group="semesters"
                value={allotForm.semester}
                onChange={(val) => setAllotForm((p) => ({ ...p, semester: val, catalogId: '', batchId: '' }))}
                required
              />
              <div className="field">
                <label>Select {terms.subjectLabel} (From Master Catalog) *</label>
                <select
                  className="select"
                  value={allotForm.catalogId}
                  onChange={(e) => handleSelectCatalogForAllot(e.target.value)}
                  required={!editAllotId}
                >
                  <option value="">
                    {matchingCatalogForAllot.length
                      ? `Select ${terms.subjectLabel} (${matchingCatalogForAllot.length} available)...`
                      : `No ${terms.subjectLabel}s in ${allotForm.dept || 'selected'} ${allotForm.semester}`}
                  </option>
                  {matchingCatalogForAllot.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.type} • {c.credits} cr)</option>
                  ))}
                  {catalog.length > matchingCatalogForAllot.length && (
                    <optgroup label={`All Other ${terms.subjectLabel}s in Catalog`}>
                      {catalog.filter((c) => !matchingCatalogForAllot.some((m) => m.id === c.id)).map((c) => (
                        <option key={c.id} value={c.id}>{c.code} — {c.name} ({c.dept} • {c.semester})</option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              <CustomizableSelect
                label={`${terms.subjectLabel} Type`}
                group="facility"
                listKey="subjectTypes"
                value={allotForm.type}
                onChange={(val) => setAllotForm((p) => ({ ...p, type: val }))}
                required
              />
              <CustomizableSelect
                label="Credits"
                group="facility"
                listKey="creditOptions"
                value={String(allotForm.credits)}
                onChange={(val) => setAllotForm((p) => ({ ...p, credits: val }))}
              />
              <div className="field">
                <label>Select Faculty / Teacher *</label>
                <select className="select" value={allotForm.facultyId} onChange={(e) => setAllotForm((p) => ({ ...p, facultyId: e.target.value }))} required>
                  <option value="">Select Faculty...</option>
                  {(db.teachers || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.roles?.join(' + ') || t.designation} • {t.dept || 'General'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Select Batch / Section (Optional)</label>
                <select className="select" value={allotForm.batchId} onChange={(e) => setAllotForm((p) => ({ ...p, batchId: e.target.value }))}>
                  <option value="">All Students in {allotForm.dept || 'Dept'} {allotForm.semester}</option>
                  {matchingBatches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.batchType})</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> {editAllotId ? 'Update Allotment' : `Allot ${terms.subjectLabel} to Faculty`}
              </button>
            </div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Allotted {terms.subjectLabel}s ({filteredAllotted.length})</span>
              <div className="row">
                <select className="select" style={{ width: 160 }} value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
                  <option value="">All {terms.deptLabel}s</option>
                  {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
                </select>
                <select className="select" style={{ width: 150 }} value={filterSem} onChange={(e) => setFilterSem(e.target.value)}>
                  <option value="">All {terms.termLabel}s</option>
                  {(db.masterSettings.semesters || []).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {filteredAllotted.length === 0 ? (
              <EmptyState title={`No ${terms.subjectLabel}s Allotted Yet`} message={`Select a ${terms.subjectLabel.toLowerCase()} and faculty above to allot.`} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>{terms.subjectLabel}</th>
                      <th>{terms.deptLabel} / {terms.termLabel}</th>
                      <th>Type &amp; Batch</th>
                      <th>Allotted Faculty (Inline Replace)</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAllotted.map((s) => (
                      <tr key={s.id}>
                        <td><code>{s.code}</code></td>
                        <td><strong>{s.name}</strong>{s.credits ? <div className="card-sub">{s.credits} credits</div> : null}</td>
                        <td><span className="badge badge-info">{s.dept}</span> • {s.semester}</td>
                        <td><span className="badge">{s.type}</span>{s.batchName ? <div className="card-sub">Batch: {s.batchName}</div> : null}</td>
                        <td>
                          <select className="select" style={{ minWidth: 190 }} value={s.facultyId || ''} onChange={(e) => replaceFacultyInline(s.id, e.target.value)}>
                            <option value="">Unassigned</option>
                            {(db.teachers || []).map((t) => (
                              <option key={t.id} value={t.id}>{t.name} ({t.designation})</option>
                            ))}
                          </select>
                        </td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" onClick={() => { setEditAllotId(s.id); setAllotForm({ dept: s.dept, semester: s.semester, catalogId: s.catalogId || '', type: s.type, credits: String(s.credits || '4'), facultyId: s.facultyId || '', batchId: s.batchId || '' }); }}><Edit3 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, subjects: prev.subjects.filter((x) => x.id !== s.id) }), 'Removed')}><Trash2 size={13} /></button>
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
