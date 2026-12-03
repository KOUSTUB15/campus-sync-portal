import React, { useState } from 'react';
import { Save, Plus, Trash2, Edit3 } from 'lucide-react';
import { useCampusStore, EDUCATION_FIELDS, getTerminology, getServiceOptions, PageHeader, EmptyState } from '@campus/shared-core';

export default function InstitutionSettings() {
  const { db, updateDb } = useCampusStore();
  const terms = getTerminology(db);

  const [form, setForm] = useState({
    ...db.masterSettings,
    educationField: db.masterSettings.educationField || 'Engineering',
    terminology: { ...terms },
    semestersText: (db.masterSettings.semesters || []).join(', '),
  });
  const [deptForm, setDeptForm] = useState({ code: '', name: '' });
  const [editDeptId, setEditDeptId] = useState(null);
  const serviceOpts = getServiceOptions(db);
  const [optDraft, setOptDraft] = useState({ staffCategories: '', appointmentTypes: '', designations: '', userTypes: '' });

  const addServiceOpt = (key) => {
    const val = (optDraft[key] || '').trim();
    if (!val) return;
    const list = serviceOpts[key] || [];
    if (list.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        serviceOptions: { ...getServiceOptions(prev), [key]: [...list, val] },
      },
    }), `Added "${val}" to Service Details options`);
    setOptDraft((p) => ({ ...p, [key]: '' }));
  };

  const removeServiceOpt = (key, val) => {
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        serviceOptions: { ...getServiceOptions(prev), [key]: (getServiceOptions(prev)[key] || []).filter((x) => x !== val) },
      },
    }), `Removed "${val}"`);
  };

  const applyFieldPreset = (fieldKey) => {
    const preset = EDUCATION_FIELDS[fieldKey] || EDUCATION_FIELDS.Engineering;
    setForm((prev) => ({
      ...prev,
      educationField: fieldKey,
      terminology: {
        idLabel: preset.idLabel,
        deptLabel: preset.deptLabel,
        termLabel: preset.termLabel,
        subjectLabel: preset.subjectLabel,
        practicalLabel: preset.practicalLabel,
        projectLabel: preset.projectLabel,
      },
      semestersText: preset.semesters.join(', '),
      activeSemester: preset.semesters[0],
    }));
  };

  const saveSettings = (e) => {
    e.preventDefault();
    const semList = form.semestersText.split(',').map((s) => s.trim()).filter(Boolean);
    const finalSems = semList.length ? semList : ['1st Sem', '2nd Sem'];
    const activeSem = finalSems.includes(form.activeSemester) ? form.activeSemester : finalSems[0];

    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        institutionName: form.institutionName,
        institutionCode: form.institutionCode,
        educationField: form.educationField,
        terminology: { ...form.terminology },
        semesters: finalSems,
        academicYear: form.academicYear,
        activeSemester: activeSem,
        minAttendancePercent: Number(form.minAttendancePercent) || 75,
        passPercent: Number(form.passPercent) || 40,
        maxMarks: Number(form.maxMarks) || 100,
      },
    }), 'Institution settings, Education Field & terminology synced across all 4 portals!');
  };

  const saveDept = (e) => {
    e.preventDefault();
    if (!deptForm.code.trim() || !deptForm.name.trim()) return;
    if (editDeptId) {
      updateDb((prev) => ({
        ...prev,
        departments: prev.departments.map((d) => (d.id === editDeptId ? { ...d, code: deptForm.code.trim().toUpperCase(), name: deptForm.name.trim() } : d)),
      }), `${terms.deptLabel} updated`);
      setEditDeptId(null);
    } else {
      updateDb((prev) => ({
        ...prev,
        departments: [...prev.departments, { id: `DEPT-${Date.now().toString().slice(-4)}`, code: deptForm.code.trim().toUpperCase(), name: deptForm.name.trim() }],
      }), `${terms.deptLabel} added`);
    }
    setDeptForm({ code: '', name: '' });
  };

  return (
    <div className="stack">
      <PageHeader
        title="Institution, Education Field & Master Rules"
        subtitle="Configure this platform for Engineering, Medical, Law, Arts/Science/Commerce, Management, Pharmacy/Nursing, or any Custom field."
      />

      <form className="card stack" onSubmit={saveSettings}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="card-title">Institution Identity &amp; Universal Education Field</div>
          <button className="btn btn-primary" type="submit"><Save size={15} /> Save &amp; Sync All 4 Portals</button>
        </div>

        <div className="grid-3">
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Institution Name</label>
            <input className="input" value={form.institutionName} onChange={(e) => setForm({ ...form, institutionName: e.target.value })} required />
          </div>
          <div className="field">
            <label>Institution Code</label>
            <input className="input" value={form.institutionCode} onChange={(e) => setForm({ ...form, institutionCode: e.target.value })} />
          </div>
          <div className="field">
            <label>Education Field Preset</label>
            <select className="select" value={form.educationField} onChange={(e) => applyFieldPreset(e.target.value)}>
              {Object.entries(EDUCATION_FIELDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Academic Year</label>
            <input className="input" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} required />
          </div>
          <div className="field">
            <label>Active {form.terminology.termLabel}</label>
            <select className="select" value={form.activeSemester} onChange={(e) => setForm({ ...form, activeSemester: e.target.value })}>
              {form.semestersText.split(',').map((s) => s.trim()).filter(Boolean).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Min Attendance %</label>
            <input type="number" min="40" max="95" className="input" value={form.minAttendancePercent} onChange={(e) => setForm({ ...form, minAttendancePercent: e.target.value })} />
          </div>
          <div className="field">
            <label>Passing Percentage (%)</label>
            <input type="number" min="20" max="60" className="input" value={form.passPercent} onChange={(e) => setForm({ ...form, passPercent: e.target.value })} />
          </div>
          <div className="field">
            <label>Default Max Marks</label>
            <input type="number" className="input" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} />
          </div>
        </div>

        <div className="divider" />
        <div className="card-title">Flexible Field Labels &amp; Academic Terms (Customizable for Any Field)</div>
        <div className="grid-3">
          <div className="field"><label>Student ID Label (e.g. USN / Reg. No / Roll No)</label><input className="input" value={form.terminology.idLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, idLabel: e.target.value } })} /></div>
          <div className="field"><label>Department Label (e.g. Department / Speciality)</label><input className="input" value={form.terminology.deptLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, deptLabel: e.target.value } })} /></div>
          <div className="field"><label>Term Label (e.g. Semester / Phase / Prof / Term)</label><input className="input" value={form.terminology.termLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, termLabel: e.target.value } })} /></div>
          <div className="field"><label>Subject Label (e.g. Subject / Course / Law Paper)</label><input className="input" value={form.terminology.subjectLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, subjectLabel: e.target.value } })} /></div>
          <div className="field"><label>Practical Label (e.g. Lab / Clinical Posting / Moot Court)</label><input className="input" value={form.terminology.practicalLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, practicalLabel: e.target.value } })} /></div>
          <div className="field"><label>Project Label (e.g. Project / Case Study / Dissertation)</label><input className="input" value={form.terminology.projectLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, projectLabel: e.target.value } })} /></div>
        </div>
        <div className="field">
          <label>Academic Terms / Semesters List (comma separated — e.g. 1st Prof, 2nd Prof, 3rd Prof, Internship)</label>
          <input className="input" value={form.semestersText} onChange={(e) => setForm({ ...form, semestersText: e.target.value })} required />
        </div>
      </form>

      <div className="card stack">
        <div className="card-title">{terms.deptLabel}s / Streams (Used across all 4 portals)</div>
        <form className="grid-3" onSubmit={saveDept}>
          <input className="input" placeholder="Code (e.g. CSE / MBBS / LLB / MBA)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} required />
          <input className="input" placeholder={`Full ${terms.deptLabel} Name`} value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required />
          <div className="row">
            <button className="btn btn-primary" type="submit"><Plus size={15} /> {editDeptId ? 'Update' : `Add ${terms.deptLabel}`}</button>
            {editDeptId && <button type="button" className="btn" onClick={() => { setEditDeptId(null); setDeptForm({ code: '', name: '' }); }}>Cancel</button>}
          </div>
        </form>
        {db.departments.length === 0 ? (
          <EmptyState title={`No ${terms.deptLabel}s Added`} message={`Add your institution's ${terms.deptLabel.toLowerCase()}s above.`} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Name</th><th>Actions</th></tr></thead>
              <tbody>
                {db.departments.map((d) => (
                  <tr key={d.id}>
                    <td><span className="badge">{d.code}</span></td>
                    <td><strong>{d.name}</strong></td>
                    <td className="row">
                      <button className="btn btn-sm" onClick={() => { setEditDeptId(d.id); setDeptForm({ code: d.code, name: d.name }); }}><Edit3 size={13} /></button>
                      <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, departments: prev.departments.filter((x) => x.id !== d.id) }), 'Deleted')}><Trash2 size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card stack">
        <div className="card-title">Customizable Service Details Lists (Staff Category, Appointment Type, Designation, User Type)</div>
        <div className="card-sub">Add or remove options used in the 4-section Employee / Student registration forms across Master &amp; College portals.</div>
        <div className="grid-2">
          {[
            { key: 'staffCategories', label: 'Staff Categories' },
            { key: 'appointmentTypes', label: 'Appointment Types' },
            { key: 'designations', label: 'Designations' },
            { key: 'userTypes', label: 'User Types' },
          ].map(({ key, label }) => (
            <div key={key} className="emp-section stack" style={{ gap: 8 }}>
              <strong>{label}</strong>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <input
                  className="input"
                  placeholder={`Add new ${label.slice(0, -1)}...`}
                  value={optDraft[key] || ''}
                  onChange={(e) => setOptDraft((p) => ({ ...p, [key]: e.target.value }))}
                />
                <button type="button" className="btn btn-sm btn-primary" onClick={() => addServiceOpt(key)}><Plus size={13} /> Add</button>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {(serviceOpts[key] || []).map((val) => (
                  <span key={val} className="badge">
                    {val}
                    <button type="button" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: 3 }} onClick={() => removeServiceOpt(key, val)}>×</button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
