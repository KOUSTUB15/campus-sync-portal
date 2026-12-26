import React, { useState } from 'react';
import { FileCheck2, Plus, Trash2, Printer, Clock, CheckCircle2 } from 'lucide-react';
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

export default function CertificateRequests() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const terms = getTerminology(db);
  const student = db.students.find((s) => s.usn === currentUser.refId);

  const certTypes = facOpts.certificateTypes || [
    'Bonafide Certificate',
    'Study Certificate',
    'Transfer Certificate (TC)',
    'Character / Conduct Certificate',
    'No Objection Certificate (NOC)',
  ];

  const [form, setForm] = useState({
    certificateType: certTypes[0] || 'Bonafide Certificate',
    purpose: '',
    deliveryMode: 'Digital PDF + Signed Copy',
    copies: 1,
    urgency: 'Normal',
    supportingDocName: '',
    supportingDocDataUrl: '',
  });

  if (!student) return null;

  const myRequests = (db.certificateRequests || []).filter((r) => r.usn === student.usn);
  const myIssuedCerts = (db.certificates || []).filter((c) => c.usn === student.usn);

  const submitCertRequest = (e) => {
    e.preventDefault();
    if (!form.purpose.trim()) return;
    const entry = {
      id: `CREQ-${Date.now().toString().slice(-5)}`,
      usn: student.usn,
      studentIdNumber: student.idNumber || student.usn,
      studentName: `${student.title ? `${student.title} ` : ''}${student.name}`,
      dept: student.dept || '',
      semester: student.semester || '',
      phone: student.phone || '',
      email: student.email || '',
      certificateType: form.certificateType,
      purpose: form.purpose.trim(),
      deliveryMode: form.deliveryMode,
      copies: Math.max(1, Number(form.copies) || 1),
      urgency: form.urgency,
      supportingDocName: form.supportingDocName,
      supportingDocDataUrl: form.supportingDocDataUrl,
      status: 'Pending',
      officeRemarks: '',
      handledBy: '',
      issuedAt: '',
      issuedCertificateId: '',
      issuedFileName: '',
      issuedFileDataUrl: '',
      createdAt: new Date().toLocaleString(),
      updatedAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      certificateRequests: [entry, ...(prev.certificateRequests || [])],
    }), `Certificate request ${entry.id} sent to College Office!`);
    setForm((p) => ({ ...p, purpose: '', copies: 1, supportingDocName: '', supportingDocDataUrl: '' }));
  };

  const printIssuedCertificate = (cert) => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const addr = db.masterSettings.institutionAddress || '';
    const tagline = db.masterSettings.institutionTagline || '';
    const logo = db.masterSettings.institutionLogoDataUrl
      ? `<img src="${db.masterSettings.institutionLogoDataUrl}" alt="Logo" style="height:56px;object-fit:contain;display:block;margin:0 auto 8px;" />`
      : '';
    const certType = cert.type || cert.certificateType || 'Official Certificate';
    const purpose = cert.purpose || cert.remarks || 'official academic / verification purposes';
    const issueDate = cert.uploadedAt || cert.issuedAt || new Date().toISOString().slice(0, 10);

    printDocumentHtml(`${certType} - ${student.name}`, `
      <div class="doc-box" style="padding:36px;border:3px double #0f4c81;">
        ${logo}
        <h1 style="font-size:22px;">${escapeHtml(inst)}</h1>
        ${tagline ? `<div class="sub" style="margin-bottom:4px;">${escapeHtml(tagline)}</div>` : ''}
        ${addr ? `<div class="sub" style="margin-bottom:16px;">${escapeHtml(addr)}</div>` : ''}
        <div style="display:flex;justify-content:space-between;font-size:12.5px;border-top:1px solid #c5c5be;border-bottom:1px solid #c5c5be;padding:7px 0;margin-bottom:22px;font-family:sans-serif;">
          <span><strong>Ref No:</strong> ${escapeHtml(cert.id)}</span>
          <span><strong>Issued Date:</strong> ${escapeHtml(issueDate)}</span>
        </div>
        <h2 style="text-align:center;font-size:18px;text-transform:uppercase;letter-spacing:0.08em;text-decoration:underline;margin-bottom:20px;color:#0f4c81;">
          ${escapeHtml(certType)}
        </h2>
        <p style="font-size:14.5px;line-height:1.9;text-align:justify;">
          This is to certify that <strong>${escapeHtml(student.title ? `${student.title} ` : '')}${escapeHtml(student.name)}</strong>,
          bearing ${escapeHtml(terms.idLabel)} / ID Number <strong>${escapeHtml(student.idNumber || student.usn)}</strong>,
          is a bonafide student of this institution studying in <strong>${escapeHtml(student.dept || '—')}</strong>
          (${escapeHtml(student.semester || '—')}) during the Academic Year <strong>${escapeHtml(db.masterSettings.academicYear || '')}</strong>.
        </p>
        <p style="font-size:14px;line-height:1.8;margin-top:14px;text-align:justify;">
          This certificate is issued for <strong>${escapeHtml(purpose)}</strong>.
        </p>
        <div style="margin-top:54px;display:flex;justify-content:space-between;font-size:13px;font-family:sans-serif;">
          <div><strong>Issued By:</strong> ${escapeHtml(cert.uploadedBy || cert.handledBy || 'College Office')}</div>
          <div style="text-align:right;"><strong>Principal / Registrar</strong><br/><span style="color:#4c4c48;">${escapeHtml(inst)}</span></div>
        </div>
      </div>
    `);
  };

  return (
    <div className="stack">
      <PageHeader
        title="Certificate Requests &amp; Issued Certificates"
        subtitle="Request any official certificate (Bonafide, Study, TC, NOC, Internship Letter, Fee Certificate, etc.) directly from College Office and download once issued."
      />

      <div className="grid-3">
        <StatCard label="My Requests" value={myRequests.length} icon={FileCheck2} />
        <StatCard label="Pending / Processing" value={myRequests.filter((r) => r.status === 'Pending' || r.status === 'Processing').length} icon={Clock} tone="warning" />
        <StatCard label="Issued Certificates Ready" value={myIssuedCerts.length} icon={CheckCircle2} tone="success" />
      </div>

      {/* REQUEST CERTIFICATE FORM */}
      <form className="card stack" onSubmit={submitCertRequest}>
        <div className="card-title">Request Required Certificate from College Portal</div>
        <div className="grid-4">
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Required Certificate Type *</label>
            <select className="select" value={form.certificateType} onChange={(e) => setForm({ ...form, certificateType: e.target.value })}>
              {certTypes.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Delivery Mode</label>
            <select className="select" value={form.deliveryMode} onChange={(e) => setForm({ ...form, deliveryMode: e.target.value })}>
              <option>Digital PDF + Signed Copy</option>
              <option>Digital PDF Download Only</option>
              <option>Physical Hard Copy (Office Pickup)</option>
            </select>
          </div>
          <div className="field">
            <label>Copies &amp; Urgency</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input type="number" min="1" max="5" className="input" style={{ width: 70 }} value={form.copies} onChange={(e) => setForm({ ...form, copies: e.target.value })} />
              <select className="select" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
                <option>Normal</option><option>Urgent</option>
              </select>
            </div>
          </div>
          <div className="field" style={{ gridColumn: 'span 3' }}>
            <label>Purpose / Reason for Certificate *</label>
            <input
              className="input"
              placeholder="e.g. Scholarship Application / Bank Education Loan / Bus Pass / Passport / Internship Joining"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>Supporting Proof (Optional)</label>
            <FileUploadButton
              label={form.supportingDocName ? `Attached: ${form.supportingDocName.slice(0, 16)}` : 'Upload Proof (PDF/Img)'}
              onUploaded={(f) => setForm((p) => ({ ...p, supportingDocName: f.name, supportingDocDataUrl: f.dataUrl }))}
              onError={(m) => showToast(m, 'error')}
            />
          </div>
        </div>
        <div>
          <button type="submit" className="btn btn-primary"><Plus size={14} /> Submit Certificate Request to College Office</button>
        </div>
      </form>

      {/* MY REQUESTS TRACKER */}
      <div className="card stack">
        <div className="card-title">My Certificate Requests ({myRequests.length})</div>
        {myRequests.length === 0 ? (
          <EmptyState title="No Certificate Requests Yet" message="Select a certificate type and purpose above to request it from College Portal." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Request ID &amp; Date</th>
                  <th>Certificate &amp; Purpose</th>
                  <th>Status &amp; Office Remarks</th>
                  <th>Download / Action</th>
                </tr>
              </thead>
              <tbody>
                {myRequests.map((req) => (
                  <tr key={req.id}>
                    <td><code>{req.id}</code><div className="card-sub">{req.createdAt}</div></td>
                    <td>
                      <strong>{req.certificateType}</strong> <span className="badge">{req.deliveryMode}</span>
                      <div className="card-sub">Purpose: {req.purpose}</div>
                    </td>
                    <td>
                      <span className={`badge ${req.status === 'Issued' ? 'badge-success' : req.status === 'Rejected' ? 'badge-danger' : req.status === 'Processing' ? 'badge-info' : 'badge-warning'}`}>
                        {req.status}
                      </span>
                      {req.officeRemarks && <div className="card-sub" style={{ marginTop: 3 }}>{req.officeRemarks}</div>}
                    </td>
                    <td className="row">
                      {req.status === 'Issued' && (
                        <>
                          {req.issuedFileDataUrl && (
                            <DownloadFileButton fileName={req.issuedFileName} dataUrl={req.issuedFileDataUrl} label="Download File" />
                          )}
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => printIssuedCertificate(req)}>
                            <Printer size={13} /> Print Certificate
                          </button>
                        </>
                      )}
                      {req.status === 'Pending' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => updateDb((prev) => ({ ...prev, certificateRequests: (prev.certificateRequests || []).filter((x) => x.id !== req.id) }), 'Certificate request cancelled')}
                        >
                          <Trash2 size={12} /> Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ALL ISSUED CERTIFICATES (DIRECT + REQUEST-BASED) */}
      <div className="card stack">
        <div className="card-title">All Issued Certificates Ready for Download ({myIssuedCerts.length})</div>
        {myIssuedCerts.length === 0 ? (
          <EmptyState title="No Certificates Issued Yet" message="Certificates uploaded or approved by College Office appear here immediately." />
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {myIssuedCerts.map((c) => (
              <div key={c.id} className="emp-section row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>{c.type}</strong> <code>{c.id}</code>
                  <div className="card-sub">{c.remarks || 'Official Certificate'} • Issued by {c.uploadedBy} on {c.uploadedAt}</div>
                </div>
                <div className="row">
                  {c.fileDataUrl && <DownloadFileButton fileName={c.fileName} dataUrl={c.fileDataUrl} label="Download Copy" />}
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => printIssuedCertificate(c)}>
                    <Printer size={13} /> Print Official PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
