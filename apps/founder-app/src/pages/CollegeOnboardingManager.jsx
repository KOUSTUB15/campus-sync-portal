import React, { useState } from 'react';
import {
  Building2,
  Plus,
  RefreshCw,
  Copy,
  Printer,
  Edit3,
  Trash2,
  KeyRound,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Download,
} from 'lucide-react';
import {
  useCampusStore,
  EDUCATION_FIELDS,
  getFounderOptions,
  getPlatformSettings,
  PORTAL_CONFIG,
  getPortalUrl,
  PageHeader,
  EmptyState,
  Modal,
  FileUploadButton,
  escapeHtml,
  printDocumentHtml,
  UniversalExcelBar,
} from '@campus/shared-core';

const emptyCollegeForm = {
  name: '',
  code: '',
  educationField: 'Engineering',
  academicYear: '2026-2027',
  tagline: '',
  city: '',
  state: '',
  address: '',
  contactPerson: '',
  contactPhone: '',
  contactEmail: '',
  logoDataUrl: '',
  logoName: '',
  plan: 'Pro',
  status: 'Active',
  maxStudents: 3000,
  validUpto: '',
  physicalAgreementRef: '',
  notes: '',
  masterName: '',
  masterEmail: '',
  masterPassword: '',
};

export default function CollegeOnboardingManager({ onNavigate }) {
  const {
    platform,
    updatePlatform,
    onboardCollege,
    updateCollegeMeta,
    toggleCollegeStatus,
    resetCollegeMasterCredentials,
    deleteCollegeTenant,
    selectCollege,
    showToast,
  } = useCampusStore();

  const [form, setForm] = useState(emptyCollegeForm);
  const [editId, setEditId] = useState(null);
  const [handoverCollege, setHandoverCollege] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetForm, setResetForm] = useState({ name: '', email: '', password: '' });
  const [search, setSearch] = useState('');

  const founderOpts = getFounderOptions(platform);
  const platSettings = getPlatformSettings(platform);
  const colleges = platform.colleges || [];
  const [customDraft, setCustomDraft] = useState({});
  const [showCustom, setShowCustom] = useState({});

  const addCustomFounderOption = (listKey, formField) => {
    const val = (customDraft[listKey] || '').trim();
    if (!val) return;
    const curr = founderOpts[listKey] || [];
    if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
      updatePlatform((prev) => ({
        ...prev,
        founderOptions: { ...getFounderOptions(prev), [listKey]: [...curr, val] },
      }), `Added custom "${val}"!`);
    }
    setForm((p) => ({ ...p, [formField]: val }));
    setCustomDraft((p) => ({ ...p, [listKey]: '' }));
    setShowCustom((p) => ({ ...p, [listKey]: false }));
  };

  const generateMasterCreds = () => {
    const cleanCode = (form.code || form.name || 'COL').replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 10) || 'college';
    const rand = Math.floor(1000 + Math.random() * 9000);
    setForm((p) => ({
      ...p,
      code: p.code || cleanCode.toUpperCase().slice(0, 6),
      masterEmail: p.masterEmail || `master@${cleanCode}.edu.in`,
      masterPassword: `Mst@${cleanCode.slice(0, 4).toUpperCase()}${rand}`,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editId) {
      updateCollegeMeta(editId, {
        name: form.name.trim(),
        educationField: form.educationField,
        tagline: form.tagline.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        address: form.address.trim(),
        contactPerson: form.contactPerson.trim(),
        contactPhone: form.contactPhone.trim(),
        contactEmail: form.contactEmail.trim().toLowerCase(),
        logoDataUrl: form.logoDataUrl,
        plan: form.plan,
        status: form.status,
        maxStudents: Number(form.maxStudents) || 3000,
        validUpto: form.validUpto,
        physicalAgreementRef: form.physicalAgreementRef.trim(),
        notes: form.notes.trim(),
      });
      setEditId(null);
      setForm(emptyCollegeForm);
      return;
    }

    if (!form.masterEmail.trim() || form.masterPassword.trim().length < 6) {
      showToast('Enter Master Login Email and Password (min 6 chars), or click Auto-Generate.', 'error');
      return;
    }

    const res = onboardCollege(form);
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setHandoverCollege(res.college);
    setForm(emptyCollegeForm);
  };

  const buildPortalLinksFor = (col) =>
    ['master', 'college', 'teacher', 'student', 'worker'].map((pid) => ({
      id: pid,
      title: PORTAL_CONFIG[pid].title,
      url: getPortalUrl(pid, 'founder', col.code),
    }));

  const copyHandoverText = (col) => {
    const links = buildPortalLinksFor(col);
    const text = [
      `=== ${platform.platformName || 'Campus Sync Platform'} — Official College Portal Handover ===`,
      `College: ${col.name} (${col.code})`,
      `Education Field: ${col.educationField}`,
      `Plan: ${col.plan} | Status: ${col.status}${col.validUpto ? ` | Valid Upto: ${col.validUpto}` : ''}`,
      '',
      `MASTER PORTAL LOGIN (Hand Over to Institution Management):`,
      `URL: ${links[0].url}`,
      `Email: ${col.masterEmail}`,
      `Password: ${col.masterPassword}`,
      '',
      `ALL 5 CONNECTED PORTAL LINKS (Direct for ${col.code}):`,
      ...links.map((l) => `- ${l.title}: ${l.url}`),
    ].join('\n');
    navigator.clipboard?.writeText(text);
    showToast('Complete Handover Credentials & Portal URLs copied!');
  };

  const printHandoverPdf = (col) => {
    const links = buildPortalLinksFor(col);
    const logoHtml = col.logoDataUrl
      ? `<img src="${col.logoDataUrl}" alt="Logo" style="height:54px;object-fit:contain;display:block;margin:0 auto 8px;" />`
      : '';
    const linkRows = links
      .map((l) => `<tr><th>${escapeHtml(l.title)}</th><td><code>${escapeHtml(l.url)}</code></td></tr>`)
      .join('');

    printDocumentHtml(`Handover Kit - ${col.name}`, `
      <div class="doc-box">
        ${logoHtml}
        <h1>${escapeHtml(platform.platformName || 'Campus Sync Platform')}</h1>
        <div class="sub">
          <strong>OFFICIAL COLLEGE PORTAL PROVISIONING &amp; MASTER LOGIN HANDOVER LETTER</strong><br/>
          Issued by Founder: ${escapeHtml(platform.founder?.name || 'Platform Founder')} &middot; Date: ${escapeHtml(new Date().toISOString().slice(0, 10))}
        </div>
        <table>
          <tbody>
            <tr><th style="width:32%;">Institution Name</th><td><strong>${escapeHtml(col.name)}</strong></td></tr>
            <tr><th>College Code (Tenant ID)</th><td><code>${escapeHtml(col.code)}</code></td></tr>
            <tr><th>Education Field</th><td>${escapeHtml(col.educationField)}</td></tr>
            <tr><th>Principal / Contact Person</th><td>${escapeHtml(col.contactPerson || '—')} &middot; ${escapeHtml(col.contactPhone || '—')}</td></tr>
            <tr><th>Address</th><td>${escapeHtml([col.address, col.city, col.state].filter(Boolean).join(', ') || '—')}</td></tr>
            <tr><th>Plan &amp; Agreement Ref</th><td>${escapeHtml(col.plan)} &middot; Valid Upto: ${escapeHtml(col.validUpto || 'Ongoing')} &middot; Ref: ${escapeHtml(col.physicalAgreementRef || '—')}</td></tr>
          </tbody>
        </table>
        <h3 style="margin-top:16px;font-size:14px;color:#0f4c81;">Issued Master Portal Administrator Login</h3>
        <table>
          <tbody>
            <tr><th style="width:32%;">Master Admin Name</th><td>${escapeHtml(col.masterName || col.contactPerson || 'Master Admin')}</td></tr>
            <tr><th>Master Login Email</th><td><strong>${escapeHtml(col.masterEmail)}</strong></td></tr>
            <tr><th>Master Initial Password</th><td><strong style="font-size:15px;">${escapeHtml(col.masterPassword)}</strong></td></tr>
          </tbody>
        </table>
        <h3 style="margin-top:16px;font-size:14px;color:#0f4c81;">Dedicated 5-Portal Access URLs (${escapeHtml(col.code)})</h3>
        <table><tbody>${linkRows}</tbody></table>
        <p style="margin-top:14px;font-size:11.5px;color:#4c4c48;">${escapeHtml(platSettings.handoverFooterNote || '')}</p>
        <div style="margin-top:26px;display:flex;justify-content:space-between;font-size:12px;">
          <span>Founder Signature (${escapeHtml(platform.founder?.name || 'Founder')})</span>
          <span>Institution Receiving Authority Signature &amp; Seal</span>
        </div>
      </div>
    `);
  };

  const downloadSingleCollegeJson = (col) => {
    const cdb = platform.collegeDbs?.[col.id];
    if (!cdb) return;
    const blob = new Blob([JSON.stringify({ college: col, db: cdb }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `college-${col.code.toLowerCase()}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    if (!resetTarget || resetForm.password.trim().length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    resetCollegeMasterCredentials(resetTarget.id, resetForm.email, resetForm.password.trim(), resetForm.name);
    setResetTarget(null);
  };

  const q = search.trim().toLowerCase();
  const filtered = colleges.filter((c) =>
    `${c.name} ${c.code} ${c.city} ${c.contactPerson} ${c.masterEmail} ${c.educationField}`.toLowerCase().includes(q)
  );

  return (
    <div className="stack">
      <PageHeader
        title="Onboard &amp; Manage Colleges (Physical Intake &amp; Master Login Provisioning)"
        subtitle="Collect a college's details physically, register them here, issue their Master Portal login + Printable Handover Kit, and manage active/suspended licenses."
      />

      {/* HANDOVER BANNER AFTER PROVISIONING */}
      {handoverCollege && (
        <div className="cred-preview-box stack" style={{ gap: 10 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong>College Provisioned &amp; Master Login Ready — {handoverCollege.name} ({handoverCollege.code})</strong>
              <div className="card-sub">Print the Official Handover Letter or copy the Master Portal login &amp; direct 5-portal URLs to hand over to the college.</div>
            </div>
            <div className="row">
              <button type="button" className="btn btn-sm btn-primary" onClick={() => printHandoverPdf(handoverCollege)}><Printer size={13} /> Print Handover PDF</button>
              <button type="button" className="btn btn-sm" onClick={() => copyHandoverText(handoverCollege)}><Copy size={13} /> Copy All Details</button>
              <button type="button" className="btn btn-sm" onClick={() => setHandoverCollege(null)}>Dismiss</button>
            </div>
          </div>
          <div className="grid-4" style={{ fontSize: 13 }}>
            <div><div className="card-sub">College Code</div><code>{handoverCollege.code}</code></div>
            <div><div className="card-sub">Master Email</div><strong>{handoverCollege.masterEmail}</strong></div>
            <div><div className="card-sub">Master Password</div><code>{handoverCollege.masterPassword}</code></div>
            <div>
              <div className="card-sub">Master Portal URL</div>
              <a href={getPortalUrl('master', 'founder', handoverCollege.code)} target="_blank" rel="noreferrer">Open Master &rarr;</a>
            </div>
          </div>
        </div>
      )}

            <UniversalExcelBar
        title="Founder College Portfolio — Bulk Excel Import & Export"
        fileBaseName="Founder-Colleges-Portfolio"
        sheetName="Colleges"
        columns={[
          { key: 'name', label: 'College Name', required: true, sample: 'Apex Engineering College', aliases: ['institution'] },
          { key: 'code', label: 'College Code', required: true, sample: 'APEX01' },
          { key: 'educationField', label: 'Education Field', sample: 'Engineering', aliases: ['field'] },
          { key: 'contactPerson', label: 'Principal / Contact Person', required: true, sample: 'Dr. S. Kulkarni', aliases: ['contact', 'principal'] },
          { key: 'contactPhone', label: 'Phone', required: true, sample: '+91 9845000001', aliases: ['mobile'] },
          { key: 'city', label: 'City', sample: 'Belagavi' },
          { key: 'state', label: 'State', sample: 'Karnataka' },
          { key: 'plan', label: 'Plan Tier', sample: 'Pro' },
          { key: 'masterEmail', label: 'Master Login Email', required: true, sample: 'master@apex01.edu.in', aliases: ['email'] },
          { key: 'masterPassword', label: 'Master Initial Password', required: true, sample: 'Mst@APEX2026', aliases: ['password'] },
        ]}
        exportRows={colleges.map((c) => ({
          'College Code': c.code,
          'College Name': c.name,
          'Education Field': c.educationField,
          'Principal / Contact': c.contactPerson,
          'Phone': c.contactPhone,
          'City': c.city || '',
          'State': c.state || '',
          'Plan Tier': c.plan,
          'Status': c.status,
          'Valid Upto': c.validUpto || '',
          'Master Login Email': c.masterEmail,
          'Master Password': c.masterPassword,
        }))}
        onImportRows={(rows) => {
          let added = 0;
          rows.forEach((r) => {
            if (!r.name || !r.masterEmail || String(r.masterPassword || '').length < 6) return;
            const res = onboardCollege({
              ...emptyCollegeForm,
              ...r,
              masterName: r.contactPerson || 'Master Admin',
            });
            if (res.ok) added += 1;
          });
          showToast(`Provisioned ${added} college(s) from Excel!`);
        }}
      />

      {/* PHYSICAL ONBOARDING FORM */}
      <form className="card stack" onSubmit={handleSubmit}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row">
            <Building2 size={18} color="var(--accent)" />
            <span className="card-title">{editId ? `Edit College Details (${form.code})` : 'Onboard New College & Provision All 5 Portals'}</span>
          </div>
          {editId && <button type="button" className="btn btn-sm" onClick={() => { setEditId(null); setForm(emptyCollegeForm); }}>Cancel Edit</button>}
        </div>

        <div className="grid-4">
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>College / Institution Full Name *</label>
            <input className="input" placeholder="e.g. Maratha Mandal Engineering College" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="field">
            <label>Unique College Code *</label>
            <input className="input" placeholder="e.g. MMEC / KLE01" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} disabled={Boolean(editId)} required />
          </div>
          <div className="field">
            <label>Education Field Preset</label>
            <select className="select" value={form.educationField} onChange={(e) => setForm({ ...form, educationField: e.target.value })}>
              {Object.entries(EDUCATION_FIELDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>

          <div className="field"><label>Principal / Management Contact Name *</label><input className="input" placeholder="Full Name" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} required /></div>
          <div className="field"><label>Official Phone *</label><input className="input" placeholder="+91 ..." value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} required /></div>
          <div className="field"><label>Official Contact Email</label><input type="email" className="input" placeholder="principal@college.edu" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></div>
          <div className="field"><label>Academic Year</label><input className="input" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} /></div>

          <div className="field"><label>City</label><input className="input" placeholder="e.g. Belagavi" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="field"><label>State</label><input className="input" placeholder="e.g. Karnataka" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          <div className="field" style={{ gridColumn: 'span 2' }}><label>Full Campus Address</label><input className="input" placeholder="Street, Campus Area, Pincode" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>

          <div className="field">
            <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <label>Plan Tier (Customizable)</label>
              <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '1px 6px', fontSize: 11 }} onClick={() => setShowCustom((p) => ({ ...p, planTiers: !p.planTiers }))}>+ Custom</button>
            </div>
            <select className="select" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
              {founderOpts.planTiers.map((p) => <option key={p} value={p}>{p}</option>)}
              {form.plan && !founderOpts.planTiers.includes(form.plan) && <option value={form.plan}>{form.plan}</option>}
            </select>
            {showCustom.planTiers && (
              <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
                <input className="input" style={{ padding: '4px 7px', fontSize: 12 }} placeholder="New Plan Tier..." value={customDraft.planTiers || ''} onChange={(e) => setCustomDraft((p) => ({ ...p, planTiers: e.target.value }))} />
                <button type="button" className="btn btn-sm btn-primary" onClick={() => addCustomFounderOption('planTiers', 'plan')}>Add</button>
              </div>
            )}
          </div>
          <div className="field">
            <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <label>License Status (Customizable)</label>
              <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '1px 6px', fontSize: 11 }} onClick={() => setShowCustom((p) => ({ ...p, licenseStatuses: !p.licenseStatuses }))}>+ Custom</button>
            </div>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {founderOpts.licenseStatuses.map((st) => <option key={st} value={st}>{st}</option>)}
              {form.status && !founderOpts.licenseStatuses.includes(form.status) && <option value={form.status}>{form.status}</option>}
            </select>
            {showCustom.licenseStatuses && (
              <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
                <input className="input" style={{ padding: '4px 7px', fontSize: 12 }} placeholder="New Status..." value={customDraft.licenseStatuses || ''} onChange={(e) => setCustomDraft((p) => ({ ...p, licenseStatuses: e.target.value }))} />
                <button type="button" className="btn btn-sm btn-primary" onClick={() => addCustomFounderOption('licenseStatuses', 'status')}>Add</button>
              </div>
            )}
          </div>
          <div className="field"><label>Valid Upto Date</label><input type="date" className="input" value={form.validUpto} onChange={(e) => setForm({ ...form, validUpto: e.target.value })} /></div>
          <div className="field"><label>Physical Agreement / Receipt Ref</label><input className="input" placeholder="e.g. MOU-2026-014" value={form.physicalAgreementRef} onChange={(e) => setForm({ ...form, physicalAgreementRef: e.target.value })} /></div>
        </div>

        {/* College Logo & Notes */}
        <div className="row" style={{ gap: 14, alignItems: 'center' }}>
          <div className="logo-preview-box" style={{ width: 72, height: 72 }}>
            {form.logoDataUrl ? <img src={form.logoDataUrl} alt="Logo" /> : <span style={{ fontSize: 10 }}>No Logo</span>}
          </div>
          <div className="row" style={{ flex: 1 }}>
            <FileUploadButton
              label={form.logoDataUrl ? 'Replace College Logo' : 'Upload College Logo (Optional)'}
              accept="image/png,image/jpeg,image/webp"
              onUploaded={(f) => setForm((p) => ({ ...p, logoDataUrl: f.dataUrl, logoName: f.name }))}
              onError={(m) => showToast(m, 'error')}
            />
            {form.logoDataUrl && <button type="button" className="btn btn-sm btn-danger" onClick={() => setForm((p) => ({ ...p, logoDataUrl: '', logoName: '' }))}>Remove</button>}
            <input className="input" style={{ flex: 1, minWidth: 220 }} placeholder="Physical intake notes / payment remarks..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>

        {/* Master Portal Credentials Provisioning (only when creating new college) */}
        {!editId && (
          <div className="emp-section stack" style={{ gap: 10 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div>
                <strong>Master Portal Login Credentials to Issue to College</strong>
                <div className="card-sub">Give these credentials to the college after physical verification so they can sign in and run all 5 portals.</div>
              </div>
              <button type="button" className="btn btn-sm btn-primary" onClick={generateMasterCreds}>
                <RefreshCw size={13} /> Auto-Generate Credentials
              </button>
            </div>
            <div className="grid-3">
              <div className="field"><label>Master Admin Name</label><input className="input" placeholder="Defaults to Contact Person" value={form.masterName} onChange={(e) => setForm({ ...form, masterName: e.target.value })} /></div>
              <div className="field"><label>Master Login Email *</label><input type="email" className="input" placeholder="master@college.edu.in" value={form.masterEmail} onChange={(e) => setForm({ ...form, masterEmail: e.target.value })} required /></div>
              <div className="field"><label>Master Initial Password (min 6) *</label><input className="input" placeholder="Auto-generated or custom" value={form.masterPassword} onChange={(e) => setForm({ ...form, masterPassword: e.target.value })} required /></div>
            </div>
          </div>
        )}

        <div>
          <button type="submit" className="btn btn-primary">
            <Plus size={15} /> {editId ? 'Save College Updates' : 'Provision College & Issue Master Portal Login'}
          </button>
        </div>
      </form>

      {/* ONBOARDED COLLEGES DIRECTORY */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <span className="card-title">Registered Colleges Directory ({filtered.length})</span>
          <input className="input" style={{ width: 240 }} placeholder="Search college name, code, city..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No Colleges Registered Yet" message="Use the physical onboarding form above to provision your first college." />
        ) : (
          <div className="stack">
            {filtered.map((c) => {
              const cdb = platform.collegeDbs?.[c.id] || {};
              const isSuspended = c.status === 'Suspended';
              return (
                <div key={c.id} className="infra-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <div className="row">
                      {c.logoDataUrl && <img src={c.logoDataUrl} alt={c.name} className="brand-logo-img" />}
                      <div>
                        <strong style={{ fontSize: 15 }}>{c.name}</strong> <code>{c.code}</code> <span className="badge badge-info">{c.educationField}</span> <span className="badge">{c.plan}</span>
                        <div className="card-sub">
                          Contact: <strong>{c.contactPerson}</strong> ({c.contactPhone}) &middot; {c.city || '—'}{c.state ? `, ${c.state}` : ''} &middot; Ref: {c.physicalAgreementRef || '—'}
                        </div>
                      </div>
                    </div>
                    <div className="row">
                      <span className={`badge ${isSuspended ? 'badge-danger' : 'badge-success'}`}>{c.status}</span>
                      {c.validUpto && <span className="badge">Valid: {c.validUpto}</span>}
                    </div>
                  </div>

                  <div className="row" style={{ justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12.5 }}>
                      Master Login: <strong>{c.masterEmail}</strong> &middot; Pass: <code>{c.masterPassword}</code> &middot; Users: <strong>{(cdb.users || []).length}</strong> &middot; Students: <strong>{(cdb.students || []).length}</strong>
                    </div>
                    <div className="row">
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => printHandoverPdf(c)}><Printer size={13} /> Handover PDF</button>
                      <button type="button" className="btn btn-sm" onClick={() => copyHandoverText(c)}><Copy size={13} /> Copy</button>
                      <button type="button" className="btn btn-sm" onClick={() => { setResetTarget(c); setResetForm({ name: c.masterName || c.contactPerson || 'Master Admin', email: c.masterEmail || '', password: '' }); }}>
                        <KeyRound size={13} /> Reset Master Login
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => { selectCollege(c.id); onNavigate('explorer'); }}>Inspect Data</button>
                      <a className="btn btn-sm" href={getPortalUrl('master', 'founder', c.code)} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                        Open Master <ExternalLink size={12} />
                      </a>
                      <button type="button" className="btn btn-sm" onClick={() => downloadSingleCollegeJson(c)} title="Download College JSON Backup"><Download size={13} /></button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isSuspended ? 'btn-success' : 'btn-warning'}`}
                        onClick={() => toggleCollegeStatus(c.id, isSuspended ? 'Active' : 'Suspended')}
                      >
                        {isSuspended ? <><CheckCircle2 size={13} /> Activate</> : <><XCircle size={13} /> Suspend</>}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => { setEditId(c.id); setForm({ ...emptyCollegeForm, ...c }); }}><Edit3 size={13} /></button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          if (window.confirm(`Permanently delete ${c.name} (${c.code}) and all its data?`)) {
                            deleteCollegeTenant(c.id);
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RESET MASTER CREDENTIALS MODAL */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reissue Master Portal Login — ${resetTarget?.name || ''}`}
      >
        <form className="stack" onSubmit={handleResetSubmit}>
          <div className="field"><label>Master Admin Name</label><input className="input" value={resetForm.name} onChange={(e) => setResetForm({ ...resetForm, name: e.target.value })} required /></div>
          <div className="field"><label>Master Login Email</label><input type="email" className="input" value={resetForm.email} onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })} required /></div>
          <div className="field"><label>New Password (min 6 chars)</label><input className="input" placeholder="Enter new Master password..." value={resetForm.password} onChange={(e) => setResetForm({ ...resetForm, password: e.target.value })} required /></div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={() => setResetTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Update Master Login</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
