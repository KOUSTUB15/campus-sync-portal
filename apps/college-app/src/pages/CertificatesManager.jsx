import React, { useState } from 'react';
import { Upload, Edit3, Trash2, CheckCircle2, XCircle, Printer, FileCheck2, Clock, Plus } from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  getTerminology,
  PageHeader,
  StatCard,
  EmptyState,
  FileUploadButton,
  DownloadFileButton,
  escapeHtml,
  printDocumentHtml,
} from '@campus/shared-core';

export default function CertificatesManager() {
  const { db, updateDb, currentUser, portalRole, showToast } = useCampusStore();
  const canCustomize = portalRole === 'master';
  const facOpts = getFacilityOptions(db);
  const terms = getTerminology(db);

  const [subTab, setSubTab] = useState('requests'); // requests | issued
  const [reqFilter, setReqFilter] = useState('all'); // all | Pending | Processing | Issued | Rejected
  const [reqRemarks, setReqRemarks] = useState({});
  const [reqUploads, setReqUploads] = useState({});
  const [customCertDraft, setCustomCertDraft] = useState('');
  const [showCustomCert, setShowCustomCert] = useState(false);

  const certTypes = facOpts.certificateTypes || ['Bonafide Certificate', 'Study Certificate', 'Transfer Certificate (TC)', 'Character / Conduct Certificate', 'No Objection Certificate (NOC)'];

  const emptyCert = { usn: '', type: certTypes[0] || 'Bonafide Certificate', remarks: '', fileName: '', fileDataUrl: '' };
  const [form, setForm] = useState(emptyCert);
  const [editId, setEditId] = useState(null);

  const requests = db.certificateRequests || [];
  const issuedCerts = db.certificates || [];

  const addCustomCertType = () => {
    const val = customCertDraft.trim();
    if (!val) return;
    if (!certTypes.some((x) => x.toLowerCase() === val.toLowerCase())) {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          facilityOptions: { ...getFacilityOptions(prev), certificateTypes: [...getFacilityOptions(prev).certificateTypes, val] },
        },
      }), `Added custom certificate type "${val}"!`);
    }
    setForm((p) => ({ ...p, type: val }));
    setCustomCertDraft('');
    setShowCustomCert(false);
  };

  const printOfficialCertificate = (certOrReq) => {
    const st = db.students.find((s) => s.usn === certOrReq.usn);
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const addr = db.masterSettings.institutionAddress || '';
    const tagline = db.masterSettings.institutionTagline || '';
    const logo = db.masterSettings.institutionLogoDataUrl
      ? `<img src="${db.masterSettings.institutionLogoDataUrl}" alt="Logo" style="height:56px;object-fit:contain;display:block;margin:0 auto 8px;" />`
      : '';
    const refNo = certOrReq.refNo || certOrReq.id || `CERT-${Date.now().toString().slice(-4)}`;
    const certType = certOrReq.certificateType || certOrReq.type || 'Official Certificate';
    const studentName = st ? `${st.title ? `${st.title} ` : ''}${st.name}` : (certOrReq.studentName || 'Student');
    const dept = st?.dept || certOrReq.dept || '—';
    const sem = st?.semester || certOrReq.semester || '—';
    const idNo = st?.idNumber || certOrReq.usn || '—';
    const purpose = certOrReq.purpose || certOrReq.remarks || 'official academic / verification purposes';
    const issueDate = certOrReq.issuedAt || certOrReq.uploadedAt || new Date().toISOString().slice(0, 10);

    printDocumentHtml(`${certType} - ${studentName}`, `
      <div class="doc-box" style="padding:36px;border:3px double #0f4c81;">
        ${logo}
        <h1 style="font-size:22px;letter-spacing:0.02em;">${escapeHtml(inst)}</h1>
        ${tagline ? `<div class="sub" style="margin-bottom:4px;">${escapeHtml(tagline)}</div>` : ''}
        ${addr ? `<div class="sub" style="margin-bottom:16px;">${escapeHtml(addr)}</div>` : ''}
        <div style="display:flex;justify-content:space-between;font-size:12.5px;border-top:1px solid #c5c5be;border-bottom:1px solid #c5c5be;padding:7px 0;margin-bottom:22px;font-family:sans-serif;">
          <span><strong>Ref No:</strong> ${escapeHtml(refNo)}</span>
          <span><strong>Date:</strong> ${escapeHtml(issueDate)}</span>
        </div>
        <h2 style="text-align:center;font-size:18px;text-transform:uppercase;letter-spacing:0.08em;text-decoration:underline;margin-bottom:20px;color:#0f4c81;">
          ${escapeHtml(certType)}
        </h2>
        <p style="font-size:14.5px;line-height:1.9;text-align:justify;">
          This is to certify that <strong>${escapeHtml(studentName)}</strong>, bearing ${escapeHtml(terms.idLabel)} / ID Number
          <strong>${escapeHtml(idNo)}</strong>, is a bonafide student of this institution studying in
          <strong>${escapeHtml(dept)}</strong> (${escapeHtml(sem)}) during the Academic Year
          <strong>${escapeHtml(db.masterSettings.academicYear || '')}</strong>.
        </p>
        <p style="font-size:14px;line-height:1.8;margin-top:14px;text-align:justify;">
          This certificate is issued upon the student's request for <strong>${escapeHtml(purpose)}</strong>.
          Their conduct and character during their stay at the institution have been found satisfactory.
        </p>
        <div style="margin-top:54px;display:flex;justify-content:space-between;font-size:13px;font-family:sans-serif;">
          <div>
            <div><strong>Verified By</strong></div>
            <div style="color:#4c4c48;margin-top:4px;">${escapeHtml(certOrReq.handledBy || certOrReq.uploadedBy || currentUser?.name || 'College Office')}</div>
          </div>
          <div style="text-align:right;">
            <div><strong>Principal / Registrar</strong></div>
            <div style="color:#4c4c48;margin-top:4px;">${escapeHtml(inst)} (Official Seal)</div>
          </div>
        </div>
      </div>
    `);
  };

  const saveCert = (e) => {
    e.preventDefault();
    const st = db.students.find((s) => s.usn === form.usn);
    if (!st) { showToast('Select a student first', 'error'); return; }
    const record = {
      id: editId || `CERT-${Date.now().toString().slice(-4)}`,
      usn: st.usn,
      studentName: st.name,
      dept: st.dept,
      semester: st.semester,
      type: form.type,
      remarks: form.remarks,
      fileName: form.fileName,
      fileDataUrl: form.fileDataUrl,
      uploadedBy: currentUser.name,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      certificates: editId ? prev.certificates.map((c) => (c.id === editId ? record : c)) : [record, ...prev.certificates],
    }), editId ? 'Certificate updated!' : 'Certificate uploaded & available in Student Portal!');
    setForm(emptyCert);
    setEditId(null);
  };

  const updateRequestStatus = (req, nextStatus, issueCertificate = false) => {
    const remark = (reqRemarks[req.id] || '').trim();
    const uploaded = reqUploads[req.id] || null;
    const today = new Date().toISOString().slice(0, 10);

    updateDb((prev) => {
      let nextCerts = prev.certificates || [];
      let linkedCertId = req.issuedCertificateId || '';

      if (issueCertificate) {
        linkedCertId = linkedCertId || `CERT-${Date.now().toString().slice(-5)}`;
        const certRec = {
          id: linkedCertId,
          requestId: req.id,
          usn: req.usn,
          studentName: req.studentName,
          dept: req.dept,
          semester: req.semester,
          type: req.certificateType,
          purpose: req.purpose,
          remarks: remark || `Issued against Request ${req.id} (${req.deliveryMode || 'Digital PDF'})`,
          fileName: uploaded?.name || '',
          fileDataUrl: uploaded?.dataUrl || '',
          printableOfficial: true,
          uploadedBy: currentUser.name,
          uploadedAt: today,
        };
        nextCerts = [certRec, ...nextCerts.filter((c) => c.id !== linkedCertId)];
      }

      const nextReqs = (prev.certificateRequests || []).map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: nextStatus,
              officeRemarks: remark || r.officeRemarks || (issueCertificate ? 'Certificate issued & ready in Student Portal.' : ''),
              handledBy: currentUser.name,
              issuedAt: issueCertificate ? today : (r.issuedAt || ''),
              issuedCertificateId: linkedCertId,
              issuedFileName: uploaded?.name || r.issuedFileName || '',
              issuedFileDataUrl: uploaded?.dataUrl || r.issuedFileDataUrl || '',
              updatedAt: new Date().toLocaleString(),
            }
          : r
      );

      // Push instant notification to student when Issued or Rejected
      const nextNotifs = (issueCertificate || nextStatus === 'Rejected')
        ? [
            {
              id: `SN-CERT-${Date.now().toString().slice(-4)}`,
              title: issueCertificate ? `Certificate Issued: ${req.certificateType}` : `Certificate Request Update: ${req.certificateType}`,
              body: issueCertificate
                ? `Your requested ${req.certificateType} (${req.id}) has been issued by College Office. Open Certificates & Requests to download or print.`
                : `Your request (${req.id}) was marked ${nextStatus}. Remarks: ${remark || 'Contact College Office.'}`,
              dept: req.dept || '',
              semester: req.semester || '',
              postedBy: `${currentUser.name} (College Office)`,
              date: today,
            },
            ...(prev.studentNotifications || []),
          ]
        : (prev.studentNotifications || []);

      return {
        ...prev,
        certificates: nextCerts,
        certificateRequests: nextReqs,
        studentNotifications: nextNotifs,
      };
    }, issueCertificate ? `Issued ${req.certificateType} to ${req.studentName}!` : `Request ${req.id} marked "${nextStatus}"!`);
  };

  const filteredRequests = reqFilter === 'all'
    ? requests
    : requests.filter((r) => (r.status || 'Pending') === reqFilter);

  const pendingCount = requests.filter((r) => r.status === 'Pending' || r.status === 'Processing').length;

  return (
    <div className="stack">
      <PageHeader
        title="Student Certificates &amp; Incoming Requests"
        subtitle="Fulfill student certificate requests from Student Portal, upload signed copies, or generate & print official institution certificates."
      />

      <div className="grid-4">
        <StatCard label="Certificate Requests" value={requests.length} icon={FileCheck2} />
        <StatCard label="Pending / Processing" value={pendingCount} icon={Clock} tone={pendingCount ? 'warning' : 'success'} />
        <StatCard label="Issued via Requests" value={requests.filter((r) => r.status === 'Issued').length} icon={CheckCircle2} tone="success" />
        <StatCard label="Total Published Certs" value={issuedCerts.length} icon={Upload} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'requests' ? 'active' : ''}`} onClick={() => setSubTab('requests')}>
          1. Incoming Student Requests ({requests.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'issued' ? 'active' : ''}`} onClick={() => setSubTab('issued')}>
          2. Direct Upload &amp; Issued Certificates ({issuedCerts.length})
        </button>
      </div>

      {/* TAB 1: INCOMING STUDENT CERTIFICATE REQUESTS */}
      {subTab === 'requests' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <span className="card-title">Student Certificate Request Queue ({filteredRequests.length})</span>
            <div className="row">
              {['all', 'Pending', 'Processing', 'Issued', 'Rejected'].map((st) => (
                <button key={st} type="button" className={`btn btn-sm ${reqFilter === st ? 'btn-primary' : ''}`} onClick={() => setReqFilter(st)}>
                  {st === 'all' ? `All (${requests.length})` : st}
                </button>
              ))}
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <EmptyState
              title="No Student Certificate Requests"
              message="When students request Bonafide, Study, TC, NOC, or other certificates from Student Portal, they appear here."
            />
          ) : (
            <div className="stack">
              {filteredRequests.map((req) => {
                const up = reqUploads[req.id];
                return (
                  <div key={req.id} className="ticket-row-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div className="row">
                        <code>{req.id}</code>
                        <strong>{req.studentName}</strong>
                        <code>{req.studentIdNumber || req.usn}</code>
                        <span className="badge badge-info">{req.certificateType}</span>
                        <span className="badge">{req.deliveryMode || 'Digital PDF'}</span>
                        {req.urgency === 'Urgent' && <span className="badge badge-danger">Urgent</span>}
                      </div>
                      <span className={`badge ${req.status === 'Issued' ? 'badge-success' : req.status === 'Rejected' ? 'badge-danger' : req.status === 'Processing' ? 'badge-info' : 'badge-warning'}`}>
                        {req.status || 'Pending'}
                      </span>
                    </div>

                    <div className="card-sub">
                      {req.dept || '—'} • {req.semester || '—'} • Requested: {req.createdAt} • Copies: {req.copies || 1}
                    </div>
                    <div style={{ fontSize: 13 }}><strong>Purpose:</strong> {req.purpose}</div>

                    <div className="row" style={{ gap: 8 }}>
                      {req.supportingDocDataUrl && (
                        <DownloadFileButton fileName={req.supportingDocName} dataUrl={req.supportingDocDataUrl} label={`Student Proof: ${req.supportingDocName}`} />
                      )}
                      {req.issuedFileDataUrl && (
                        <DownloadFileButton fileName={req.issuedFileName} dataUrl={req.issuedFileDataUrl} label={`Issued File: ${req.issuedFileName}`} />
                      )}
                      {req.officeRemarks && <span className="card-sub"><strong>Office Remarks:</strong> {req.officeRemarks}</span>}
                    </div>

                    <div className="row" style={{ gap: 8, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                      <input
                        className="input"
                        style={{ flex: '1 1 220px' }}
                        placeholder="Office remarks / collection instructions..."
                        value={reqRemarks[req.id] ?? ''}
                        onChange={(e) => setReqRemarks((p) => ({ ...p, [req.id]: e.target.value }))}
                      />
                      <FileUploadButton
                        label={up ? `Attached: ${up.name.slice(0, 16)}` : 'Attach Signed PDF/Img'}
                        onUploaded={(f) => setReqUploads((p) => ({ ...p, [req.id]: f }))}
                        onError={(m) => showToast(m, 'error')}
                      />
                      <button type="button" className="btn btn-sm" onClick={() => printOfficialCertificate(req)}>
                        <Printer size={13} /> Print Official PDF
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => updateRequestStatus(req, 'Processing', false)}>
                        Processing
                      </button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => updateRequestStatus(req, 'Issued', true)}>
                        <CheckCircle2 size={13} /> Issue Certificate
                      </button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => updateRequestStatus(req, 'Rejected', false)}>
                        <XCircle size={13} /> Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DIRECT UPLOAD & ISSUED CERTIFICATES (ALL EXISTING FEATURES PRESERVED) */}
      {subTab === 'issued' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveCert}>
            <div className="card-title">{editId ? 'Edit Uploaded Certificate' : 'Directly Upload & Publish New Certificate'}</div>
            <div className="grid-3">
              <div className="field">
                <label>Select Student *</label>
                <select className="select" value={form.usn} onChange={(e) => setForm({ ...form, usn: e.target.value })} required>
                  <option value="">Choose student...</option>
                  {db.students.map((s) => <option key={s.usn} value={s.usn}>{s.name} ({s.idNumber || s.usn})</option>)}
                </select>
              </div>
              <div className="field">
                <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <label>Certificate Type *</label>
                  {canCustomize && <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '1px 6px', fontSize: 11 }} onClick={() => setShowCustomCert((p) => !p)}>+ Custom</button>}
                </div>
                <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {certTypes.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                  {form.type && !certTypes.includes(form.type) && <option value={form.type}>{form.type}</option>}
                </select>
                {canCustomize && showCustomCert && (
                  <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
                    <input className="input" style={{ padding: '4px 7px', fontSize: 12 }} placeholder="New Certificate Type..." value={customCertDraft} onChange={(e) => setCustomCertDraft(e.target.value)} />
                    <button type="button" className="btn btn-sm btn-primary" onClick={addCustomCertType}><Plus size={12} /> Add</button>
                  </div>
                )}
              </div>
              <div className="field"><label>Remarks / Purpose</label><input className="input" placeholder="e.g. Official Signed Copy" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></div>
            </div>
            <div className="row">
              <FileUploadButton
                label={form.fileName ? `Replace File (${form.fileName})` : 'Upload Certificate PDF / Image'}
                onUploaded={(f) => setForm((p) => ({ ...p, fileName: f.name, fileDataUrl: f.dataUrl }))}
                onError={(m) => showToast(m, 'error')}
              />
              <button className="btn btn-primary" type="submit"><Upload size={15} /> {editId ? 'Update Certificate' : 'Upload & Publish'}</button>
              {editId && <button type="button" className="btn" onClick={() => { setEditId(null); setForm(emptyCert); }}>Cancel</button>}
            </div>
          </form>

          <div className="card">
            {issuedCerts.length === 0 ? (
              <EmptyState title="No Certificates Issued Yet" message="Issue a student's certificate from Tab 1 or upload directly above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student</th><th>Certificate Type</th><th>Remarks</th><th>File / Official PDF</th><th>Actions</th></tr></thead>
                  <tbody>
                    {issuedCerts.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.studentName}</strong><div className="card-sub">{c.usn} • {c.uploadedAt}</div></td>
                        <td><span className="badge badge-success">{c.type}</span></td>
                        <td>{c.remarks || '—'}</td>
                        <td className="row">
                          {c.fileDataUrl && <DownloadFileButton fileName={c.fileName} dataUrl={c.fileDataUrl} label={c.fileName ? c.fileName.slice(0, 14) : 'Download'} />}
                          <button type="button" className="btn btn-sm" onClick={() => printOfficialCertificate(c)}><Printer size={13} /> Print PDF</button>
                        </td>
                        <td className="row">
                          <button className="btn btn-sm" onClick={() => { setEditId(c.id); setForm({ usn: c.usn, type: c.type, remarks: c.remarks, fileName: c.fileName, fileDataUrl: c.fileDataUrl }); }}><Edit3 size={13} /></button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, certificates: prev.certificates.filter((x) => x.id !== c.id) }), 'Certificate deleted')}><Trash2 size={13} /></button>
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
