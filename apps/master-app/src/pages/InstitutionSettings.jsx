import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Edit3, Wrench, Image, ShieldCheck } from 'lucide-react';
import {
  useCampusStore,
  EDUCATION_FIELDS,
  getTerminology,
  PageHeader,
  EmptyState,
  FileUploadButton,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function InstitutionSettings({ onNavigate }) {
  const { db, activeCollege, updateDb, showToast } = useCampusStore();
  const terms = getTerminology(db);

  const buildFormFromDb = () => {
    const t = getTerminology(db);
    return {
      ...db.masterSettings,
      educationField: db.masterSettings.educationField || 'Engineering',
      terminology: { ...t },
      semestersText: (db.masterSettings.semesters || []).join(', '),
      institutionLogoDataUrl: db.masterSettings.institutionLogoDataUrl || '',
      institutionLogoName: db.masterSettings.institutionLogoName || '',
      institutionTagline: db.masterSettings.institutionTagline || '',
      institutionAddress: db.masterSettings.institutionAddress || '',
      city: db.masterSettings.city || activeCollege?.city || '',
      state: db.masterSettings.state || activeCollege?.state || '',
      contactPerson: db.masterSettings.contactPerson || activeCollege?.contactPerson || '',
      contactPhone: db.masterSettings.contactPhone || activeCollege?.contactPhone || '',
      contactEmail: db.masterSettings.contactEmail || activeCollege?.contactEmail || '',
    };
  };

  const [form, setForm] = useState(buildFormFromDb);
  const [deptForm, setDeptForm] = useState({ code: '', name: '' });
  const [editDeptId, setEditDeptId] = useState(null);

  // Keep form automatically synced whenever Founder updates college details or another college logs in
  useEffect(() => {
    setForm(buildFormFromDb());
  }, [
    activeCollege?.id,
    db.masterSettings.institutionName,
    db.masterSettings.institutionCode,
    db.masterSettings.institutionLogoDataUrl,
    db.masterSettings.institutionTagline,
    db.masterSettings.institutionAddress,
    db.masterSettings.educationField,
    db.masterSettings.academicYear,
  ]);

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

  const handleLogoUpload = (fileRes) => {
    setForm((prev) => ({
      ...prev,
      institutionLogoDataUrl: fileRes.dataUrl,
      institutionLogoName: fileRes.name,
    }));
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        institutionLogoDataUrl: fileRes.dataUrl,
        institutionLogoName: fileRes.name,
      },
    }), 'College logo uploaded & synced across all 5 portals and PDFs!');
  };

  const handleRemoveLogo = () => {
    setForm((prev) => ({ ...prev, institutionLogoDataUrl: '', institutionLogoName: '' }));
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        institutionLogoDataUrl: '',
        institutionLogoName: '',
      },
    }), 'College logo removed.');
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
        institutionCode: activeCollege?.code || form.institutionCode,
        institutionLogoDataUrl: form.institutionLogoDataUrl,
        institutionLogoName: form.institutionLogoName,
        institutionTagline: form.institutionTagline,
        institutionAddress: form.institutionAddress,
        educationField: form.educationField,
        terminology: { ...form.terminology },
        semesters: finalSems,
        academicYear: form.academicYear,
        activeSemester: activeSem,
        minAttendancePercent: Number(form.minAttendancePercent) || 75,
        passPercent: Number(form.passPercent) || 40,
        maxMarks: Number(form.maxMarks) || 100,
      },
    }), 'Institution settings, College Logo & terminology synced across all 5 portals!');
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
        title="Institution, College Logo &amp; Master Rules"
        subtitle="College details pre-filled automatically from Platform Founder — all institution settings, logo, departments & academic rules stay synced across all 5 portals."
      />

      {/* FOUNDER-PROVISIONED COLLEGE RECORD (PRE-FILLED BY FOUNDER) */}
      {activeCollege && (
        <div className="card stack" style={{ borderLeft: '4px solid var(--accent)' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <ShieldCheck size={17} color="var(--accent)" />
              <div>
                <div className="card-title">College Profile Provisioned by Platform Founder</div>
                <div className="card-sub">Automatically fetched from Founder onboarding — kept synced with your Master Portal.</div>
              </div>
            </div>
            <div className="row">
              <span className="badge badge-info">{activeCollege.plan || 'Pro'} Plan</span>
              <span className={`badge ${activeCollege.status === 'Suspended' ? 'badge-danger' : 'badge-success'}`}>
                {activeCollege.status || 'Active'}
              </span>
            </div>
          </div>
          <div className="grid-4" style={{ fontSize: 13 }}>
            <div><div className="card-sub">College Name &amp; Code</div><strong>{activeCollege.name}</strong> (<code>{activeCollege.code}</code>)</div>
            <div><div className="card-sub">Principal / Contact Person</div><strong>{activeCollege.contactPerson || '—'}</strong><div className="card-sub">{activeCollege.contactPhone || '—'}</div></div>
            <div><div className="card-sub">Official Contact Email</div><strong>{activeCollege.contactEmail || activeCollege.masterEmail || '—'}</strong><div className="card-sub">{[activeCollege.city, activeCollege.state].filter(Boolean).join(', ') || '—'}</div></div>
            <div><div className="card-sub">License &amp; Agreement Ref</div><strong>Max {activeCollege.maxStudents || 3000} students</strong><div className="card-sub">{activeCollege.validUpto ? `Valid: ${activeCollege.validUpto}` : 'Ongoing'}{activeCollege.physicalAgreementRef ? ` • Ref: ${activeCollege.physicalAgreementRef}` : ''}</div></div>
          </div>
        </div>
      )}

      {/* COLLEGE LOGO & BRANDING CARD */}
      <div className="card stack">
        <div className="row">
          <Image size={17} color="var(--accent)" />
          <div>
            <div className="card-title">College / Institution Logo Upload</div>
            <div className="card-sub">Displayed automatically across all 5 portals (Sidebar, Topbar, Login Screen, Digital ID Cards, Fee Receipts &amp; Report PDFs).</div>
          </div>
        </div>
        <div className="row" style={{ gap: 18, alignItems: 'center' }}>
          <div className="logo-preview-box">
            {form.institutionLogoDataUrl ? (
              <img src={form.institutionLogoDataUrl} alt="College Logo" />
            ) : (
              <span>No College<br />Logo Uploaded</span>
            )}
          </div>
          <div className="stack" style={{ flex: 1, minWidth: 220, gap: 10 }}>
            <div className="row">
              <FileUploadButton
                label={form.institutionLogoDataUrl ? 'Replace College Logo (PNG/JPG/WEBP)' : 'Upload College Logo (PNG/JPG/WEBP)'}
                accept="image/png,image/jpeg,image/webp"
                onUploaded={handleLogoUpload}
                onError={(m) => showToast(m, 'error')}
              />
              {form.institutionLogoDataUrl && (
                <button type="button" className="btn btn-sm btn-danger" onClick={handleRemoveLogo}>
                  <Trash2 size={13} /> Remove Logo
                </button>
              )}
            </div>
            <div className="grid-2">
              <div className="field">
                <label>Institution Motto / Tagline (Optional)</label>
                <input className="input" placeholder="e.g. Affiliated to VTU • NAAC Accredited" value={form.institutionTagline} onChange={(e) => setForm({ ...form, institutionTagline: e.target.value })} />
              </div>
              <div className="field">
                <label>Campus Address (Shown on Official PDFs)</label>
                <input className="input" placeholder="e.g. Main Campus Road, City, State - Pincode" value={form.institutionAddress} onChange={(e) => setForm({ ...form, institutionAddress: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <form className="card stack" onSubmit={saveSettings}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="card-title">Institution Identity &amp; Universal Education Field</div>
          <button className="btn btn-primary" type="submit"><Save size={15} /> Save &amp; Sync All 5 Portals</button>
        </div>

        <div className="grid-3">
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Institution Name</label>
            <input className="input" value={form.institutionName} onChange={(e) => setForm({ ...form, institutionName: e.target.value })} required />
          </div>
          <div className="field">
            <label>Institution Code {activeCollege ? '(Locked by Founder)' : ''}</label>
            <input className="input" value={form.institutionCode} onChange={(e) => setForm({ ...form, institutionCode: e.target.value })} disabled={Boolean(activeCollege)} />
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
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="card-title">{terms.deptLabel}s / Streams (Used across all 5 portals)</div>
          <UniversalExcelBar
            compact
            title={`${terms.deptLabel}s`}
            fileBaseName={`${terms.deptLabel}s`}
            sheetName="Departments"
            columns={[
              { key: 'code', label: 'Code', required: true, sample: 'CSE', aliases: ['deptcode', 'shortcode'] },
              { key: 'name', label: `Full ${terms.deptLabel} Name`, required: true, sample: 'Computer Science & Engineering', aliases: ['department', 'title'] },
            ]}
            exportRows={db.departments.map((d) => ({ Code: d.code, [`Full ${terms.deptLabel} Name`]: d.name }))}
            onImportRows={(rows) => {
              updateDb((prev) => {
                const curr = [...(prev.departments || [])];
                rows.forEach((r, idx) => {
                  const code = String(r.code || '').trim().toUpperCase();
                  const name = String(r.name || '').trim();
                  if (!code || !name) return;
                  if (!curr.some((d) => d.code.toUpperCase() === code)) {
                    curr.push({ id: `DEPT-${Date.now().toString().slice(-4)}-${idx}`, code, name });
                  }
                });
                return { ...prev, departments: curr };
              }, `Imported ${rows.length} ${terms.deptLabel}(s)!`);
            }}
          />
        </div>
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

      <div className="card row" style={{ justifyContent: 'space-between' }}>
        <div>
          <div className="card-title">All Field, Fleet, Building, Dropdown &amp; Role Customizations</div>
          <div className="card-sub">Manage all portal customization buttons in one dedicated place inside Customization Center.</div>
        </div>
        {onNavigate && (
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('customization')}>
            <Wrench size={14} /> Open Customization Center
          </button>
        )}
      </div>
    </div>
  );
}
