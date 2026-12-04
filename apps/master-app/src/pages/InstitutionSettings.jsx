import React, { useState } from 'react';
import { Save, Plus, Trash2, Edit3, Wrench, ExternalLink } from 'lucide-react';
import {
  useCampusStore,
  EDUCATION_FIELDS,
  getTerminology,
  PageHeader,
  EmptyState,
  MasterSelect,
} from '@campus/shared-core';

export default function InstitutionSettings({ onNavigate }) {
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
      }), 'Basic Course / Dept updated');
      setEditDeptId(null);
    } else {
      updateDb((prev) => ({
        ...prev,
        departments: [...prev.departments, { id: `DEPT-${Date.now().toString().slice(-4)}`, code: deptForm.code.trim().toUpperCase(), name: deptForm.name.trim() }],
      }), 'Basic Course / Dept added');
    }
    setDeptForm({ code: '', name: '' });
  };

  return (
    <div className="stack">
      <PageHeader
        title="Institution &amp; Education Field"
        subtitle="Configure your institution for Engineering, Medical, Law, Arts/Science/Commerce, Management, Pharmacy/Nursing, or Custom fields."
        actions={
          onNavigate && (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onNavigate('customization')}>
              <Wrench size={14} /> Open Customization Center
            </button>
          )
        }
      />

      <form className="card stack" onSubmit={saveSettings}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="card-title">Institution Identity &amp; Universal Education Field</div>
          <button className="btn btn-primary" type="submit"><Save size={15} /> Save &amp; Sync All 4 Portals</button>
        </div>

        <div className="grid-3">
          <div className="field span-2">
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
          <MasterSelect
            optionKey="academicYears"
            label="Academic Year"
            value={form.academicYear}
            onChange={(val) => setForm({ ...form, academicYear: val })}
            required
            allowEmpty={false}
          />
          <MasterSelect
            optionKey="semesters"
            label="Active Year / Standard / Sem"
            value={form.activeSemester}
            onChange={(val) => setForm({ ...form, activeSemester: val })}
            allowEmpty={false}
          />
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
          <div className="field"><label>Department Label (e.g. Department / Basic Course)</label><input className="input" value={form.terminology.deptLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, deptLabel: e.target.value } })} /></div>
          <div className="field"><label>Term Label (e.g. Semester / Year / Standard / Sem)</label><input className="input" value={form.terminology.termLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, termLabel: e.target.value } })} /></div>
          <div className="field"><label>Subject Label (e.g. Subject / Course / Law Paper)</label><input className="input" value={form.terminology.subjectLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, subjectLabel: e.target.value } })} /></div>
          <div className="field"><label>Practical Label (e.g. Lab / Clinical Posting / Moot Court)</label><input className="input" value={form.terminology.practicalLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, practicalLabel: e.target.value } })} /></div>
          <div className="field"><label>Project Label (e.g. Project / Case Study / Dissertation)</label><input className="input" value={form.terminology.projectLabel} onChange={(e) => setForm({ ...form, terminology: { ...form.terminology, projectLabel: e.target.value } })} /></div>
        </div>
        <div className="field">
          <label>Year / Standard / Sem List (comma separated — e.g. 1st Sem, 2nd Sem, 1st Year, Class 11)</label>
          <input className="input" value={form.semestersText} onChange={(e) => setForm({ ...form, semestersText: e.target.value })} required />
        </div>
      </form>

      <div className="card stack">
        <div className="card-title">Basic Courses / {terms.deptLabel}s (Used across all 4 portals)</div>
        <form className="grid-3" onSubmit={saveDept}>
          <input className="input" placeholder="Code (e.g. CSE / MBBS / LLB / BCOM)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} required />
          <input className="input" placeholder="Full Basic Course / Department Name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required />
          <div className="row">
            <button className="btn btn-primary" type="submit"><Plus size={15} /> {editDeptId ? 'Update' : 'Add Basic Course'}</button>
            {editDeptId && <button type="button" className="btn" onClick={() => { setEditDeptId(null); setDeptForm({ code: '', name: '' }); }}>Cancel</button>}
          </div>
        </form>
        {db.departments.length === 0 ? (
          <EmptyState title="No Basic Courses / Departments Added" message="Add your institution's Basic Courses above." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Basic Course / Department Name</th><th>Actions</th></tr></thead>
              <tbody>
                {db.departments.map((d) => (
                  <tr key={d.id}>
                    <td><span className="badge">{d.code}</span></td>
                    <td><strong>{d.name}</strong></td>
                    <td className="row">
                      <button className="btn btn-sm" onClick={() => { setEditDeptId(d.id); setDeptForm({ code: d.code, name: d.name }); }}><Edit3 size={13} /></button>
                      <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, departments: prev.departments.filter((x) => x.id !== d.id) }), 'Removed')}><Trash2 size={13} /> Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {onNavigate && (
        <div className="roll-banner row" style={{ justifyContent: 'space-between' }}>
          <div className="row" style={{ gap: 10 }}>
            <div className="stat-icon"><Wrench size={17} /></div>
            <div>
              <strong>All Dropdown &amp; Category Customizations Moved to Customization Center</strong>
              <div className="card-sub">Manage Staff Categories, Titles, Admission Quotas, Fee Heads, Salary Heads, Payment Modes, Library Categories &amp; more section-by-section.</div>
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('customization')}>
            Go to Customization Center <ExternalLink size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
