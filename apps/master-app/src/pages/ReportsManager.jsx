import React, { useState, useMemo } from 'react';
import { FileText, Download, Printer, Eye, Search, Users, GraduationCap, Briefcase, Filter } from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  getServiceOptions,
  getAdmissionOptions,
  PageHeader,
  StatCard,
  EmptyState,
  Modal,
  exportToCSV,
  escapeHtml,
} from '@campus/shared-core';

export default function ReportsManager() {
  const { db } = useCampusStore();
  const terms = getTerminology(db);
  const serviceOpts = getServiceOptions(db);
  const admissionOpts = getAdmissionOptions(db);

  const [reportType, setReportType] = useState('students'); // students | teachers | office | employees
  const [filters, setFilters] = useState({
    search: '',
    dept: '',
    semester: '',
    quota: '',
    admissionType: '',
    designation: '',
    staffCategory: '',
    appointmentType: '',
    status: 'all',
  });
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);

  const resetFilters = () =>
    setFilters({
      search: '',
      dept: '',
      semester: '',
      quota: '',
      admissionType: '',
      designation: '',
      staffCategory: '',
      appointmentType: '',
      status: 'all',
    });

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    const matchStatus = (rec) => {
      const active = rec.isActive !== false;
      if (filters.status === 'active') return active;
      if (filters.status === 'inactive') return !active;
      return true;
    };

    if (reportType === 'students') {
      return (db.students || [])
        .filter((s) => {
          if (filters.dept && (s.dept || '') !== filters.dept) return false;
          if (filters.semester && (s.semester || '') !== filters.semester) return false;
          if (filters.quota && (s.admissionQuota || '') !== filters.quota) return false;
          if (filters.admissionType && (s.admissionType || '') !== filters.admissionType) return false;
          if (!matchStatus(s)) return false;
          if (q && !`${s.usn} ${s.idNumber || ''} ${s.memberCode || ''} ${s.name} ${s.email || ''} ${s.phone || ''} ${s.dept || ''}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .map((s) => ({
          id: s.idNumber || s.usn,
          name: `${s.title ? `${s.title} ` : ''}${s.name}`,
          dept: s.dept || '—',
          termOrDesig: s.semester || '—',
          meta: `${s.admissionQuota || '—'} • ${s.admissionType || 'Regular'}`,
          contact: s.phone || '—',
          email: s.email || '—',
          feeOrPay: `₹${(Number(s.feePaid) || 0).toLocaleString()} / ₹${(Number(s.feeTotal) || 0).toLocaleString()}`,
          status: s.isActive === false ? 'Inactive' : (s.eligibilityStatus || 'Active'),
        }));
    }

    const baseList =
      reportType === 'teachers'
        ? (db.teachers || []).map((t) => ({ ...t, _group: 'Teacher' }))
        : reportType === 'office'
          ? (db.officeWorkers || []).map((w) => ({ ...w, _group: 'Office Worker' }))
          : [
              ...(db.teachers || []).map((t) => ({ ...t, _group: 'Teacher' })),
              ...(db.officeWorkers || []).map((w) => ({ ...w, _group: 'Office Worker' })),
            ];

    return baseList
      .filter((emp) => {
        if (filters.dept && (emp.dept || '') !== filters.dept) return false;
        if (filters.designation && (emp.designation || emp.role || '') !== filters.designation) return false;
        if (filters.staffCategory && (emp.staffCategory || '') !== filters.staffCategory) return false;
        if (filters.appointmentType && (emp.appointmentType || '') !== filters.appointmentType) return false;
        if (!matchStatus(emp)) return false;
        if (q && !`${emp.idNumber || emp.id} ${emp.memberCode || ''} ${emp.name} ${emp.email || ''} ${emp.phone || ''} ${emp.dept || ''} ${emp.designation || ''}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((emp) => ({
        id: emp.idNumber || emp.id,
        name: emp.name,
        dept: emp.dept || '—',
        termOrDesig: `${emp.designation || emp.role || '—'} (${emp._group})`,
        meta: `${emp.staffCategory || '—'} • ${emp.appointmentType || '—'}`,
        contact: emp.phone || '—',
        email: emp.email || '—',
        feeOrPay: emp.actualPay !== '' && emp.actualPay !== undefined ? `₹${Number(emp.actualPay).toLocaleString()}` : '—',
        status: emp.isActive === false ? 'Inactive' : 'Active',
      }));
  }, [db, reportType, filters]);

  const reportMeta = {
    students: { title: 'Students Directory Report', col4: terms.termLabel, col5: 'Quota & Admission', col7: 'Fees (Paid / Total)' },
    teachers: { title: 'Teachers & Faculty Report', col4: 'Designation', col5: 'Category & Appointment', col7: 'Actual Pay' },
    office: { title: 'Office Workers Report', col4: 'Role / Designation', col5: 'Category & Appointment', col7: 'Actual Pay' },
    employees: { title: 'All Employees Consolidated Report', col4: 'Designation / Group', col5: 'Category & Appointment', col7: 'Actual Pay' },
  }[reportType];

  const filterSummary = [
    filters.dept && `${terms.deptLabel}: ${filters.dept}`,
    filters.semester && `${terms.termLabel}: ${filters.semester}`,
    filters.quota && `Quota: ${filters.quota}`,
    filters.admissionType && `Admission Type: ${filters.admissionType}`,
    filters.designation && `Designation: ${filters.designation}`,
    filters.staffCategory && `Category: ${filters.staffCategory}`,
    filters.appointmentType && `Appointment: ${filters.appointmentType}`,
    filters.status !== 'all' && `Status: ${filters.status}`,
    filters.search && `Search: "${filters.search}"`,
  ]
    .filter(Boolean)
    .join(' | ') || 'All Records (No Filters)';

  const handleExportCsv = () => {
    if (!rows.length) return;
    exportToCSV(
      `${reportType}-report-${new Date().toISOString().slice(0, 10)}.csv`,
      rows.map((r, idx) => ({
        Sl_No: idx + 1,
        ID: r.id,
        Name: r.name,
        Department: r.dept,
        Term_Or_Designation: r.termOrDesig,
        Details: r.meta,
        Contact: r.contact,
        Email: r.email,
        Fees_Or_Pay: r.feeOrPay,
        Status: r.status,
      }))
    );
  };

  const buildReportHtml = () => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const generatedOn = new Date().toLocaleString();

    const bodyRows = rows
      .map(
        (r, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${escapeHtml(r.id)}</td>
            <td><strong>${escapeHtml(r.name)}</strong></td>
            <td>${escapeHtml(r.dept)}</td>
            <td>${escapeHtml(r.termOrDesig)}</td>
            <td>${escapeHtml(r.meta)}</td>
            <td>${escapeHtml(r.contact)}<br/><small>${escapeHtml(r.email)}</small></td>
            <td>${escapeHtml(r.feeOrPay)}</td>
            <td>${escapeHtml(r.status)}</td>
          </tr>`
      )
      .join('');

    return `
      <div class="doc-box">
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub">
          <strong>${escapeHtml(reportMeta.title)}</strong> &middot; Academic Year ${escapeHtml(db.masterSettings.academicYear || '')}<br/>
          Filters: ${escapeHtml(filterSummary)} &middot; Total Records: ${rows.length} &middot; Generated: ${escapeHtml(generatedOn)}
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>ID</th>
              <th>Name</th>
              <th>${escapeHtml(terms.deptLabel)}</th>
              <th>${escapeHtml(reportMeta.col4)}</th>
              <th>${escapeHtml(reportMeta.col5)}</th>
              <th>Contact &amp; Email</th>
              <th>${escapeHtml(reportMeta.col7)}</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    `;
  };

  const openPrintPdfWindow = () => {
    if (!rows.length) return;
    const html = `<!DOCTYPE html><html><head><title>${escapeHtml(reportMeta.title)}</title>
      <style>
        @page { size: A4 landscape; margin: 12mm; }
        * { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; color: #1a1a19; margin: 0; padding: 12px; }
        .doc-box { width: 100%; border: 1.5px solid #0f4c81; border-radius: 4px; padding: 18px; }
        h1 { font-size: 18px; margin: 0 0 4px; text-align: center; color: #0f4c81; }
        .sub { text-align: center; color: #4c4c48; font-size: 12px; margin-bottom: 14px; line-height: 1.5; }
        table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
        th, td { border: 1px solid #c5c5be; padding: 6px 8px; text-align: left; vertical-align: top; word-break: break-word; }
        th { background: #ecece8; font-weight: 700; }
      </style></head><body>${buildReportHtml()}</body></html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();
    iframe.contentWindow.focus();
    setTimeout(() => {
      iframe.contentWindow.print();
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 1500);
    }, 150);
  };

  return (
    <div className="stack">
      <PageHeader
        title="Master Reports & PDF View"
        subtitle="Filter Students, Teachers, Office Workers, or Consolidated Employees, export CSV, or open formatted A4 PDF View."
        actions={
          <div className="report-toolbar">
            <button type="button" className="btn btn-sm" disabled={!rows.length} onClick={handleExportCsv}>
              <Download size={14} /> Export CSV
            </button>
            <button type="button" className="btn btn-sm btn-primary" disabled={!rows.length} onClick={() => setPdfPreviewOpen(true)}>
              <Eye size={14} /> PDF View
            </button>
            <button type="button" className="btn btn-sm" disabled={!rows.length} onClick={openPrintPdfWindow}>
              <Printer size={14} /> Print / Save PDF
            </button>
          </div>
        }
      />

      <div className="grid-4">
        <StatCard label="Students" value={(db.students || []).length} icon={GraduationCap} />
        <StatCard label="Teachers" value={(db.teachers || []).length} icon={Users} />
        <StatCard label="Office Workers" value={(db.officeWorkers || []).length} icon={Briefcase} />
        <StatCard label="Filtered Rows" value={rows.length} hint={reportMeta.title} icon={FileText} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${reportType === 'students' ? 'active' : ''}`} onClick={() => { setReportType('students'); resetFilters(); }}>
          Students Report ({(db.students || []).length})
        </button>
        <button type="button" className={`tab-btn ${reportType === 'teachers' ? 'active' : ''}`} onClick={() => { setReportType('teachers'); resetFilters(); }}>
          Teachers Report ({(db.teachers || []).length})
        </button>
        <button type="button" className={`tab-btn ${reportType === 'office' ? 'active' : ''}`} onClick={() => { setReportType('office'); resetFilters(); }}>
          Office Workers Report ({(db.officeWorkers || []).length})
        </button>
        <button type="button" className={`tab-btn ${reportType === 'employees' ? 'active' : ''}`} onClick={() => { setReportType('employees'); resetFilters(); }}>
          All Employees ({(db.teachers || []).length + (db.officeWorkers || []).length})
        </button>
      </div>

      {/* NON-OVERLAPPING FILTER BAR */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row">
            <Filter size={15} color="var(--accent)" />
            <span className="card-title">Report Filters</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={resetFilters}>Clear Filters</button>
        </div>

        <div className="report-filter-grid">
          <div className="field">
            <label>Search Name / ID / Email</label>
            <div className="report-search-wrap">
              <Search size={14} className="report-search-icon" />
              <input
                className="input report-search-input"
                placeholder="Type keyword..."
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <label>{terms.deptLabel}</label>
            <select className="select" value={filters.dept} onChange={(e) => setFilters((p) => ({ ...p, dept: e.target.value }))}>
              <option value="">All {terms.deptLabel}s</option>
              {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
            </select>
          </div>

          {reportType === 'students' ? (
            <>
              <div className="field">
                <label>{terms.termLabel}</label>
                <select className="select" value={filters.semester} onChange={(e) => setFilters((p) => ({ ...p, semester: e.target.value }))}>
                  <option value="">All {terms.termLabel}s</option>
                  {(db.masterSettings.semesters || []).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Admission Quota</label>
                <select className="select" value={filters.quota} onChange={(e) => setFilters((p) => ({ ...p, quota: e.target.value }))}>
                  <option value="">All Quotas</option>
                  {(admissionOpts.admissionQuotas || []).map((q) => <option key={q} value={q}>{q}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Admission Type</label>
                <select className="select" value={filters.admissionType} onChange={(e) => setFilters((p) => ({ ...p, admissionType: e.target.value }))}>
                  <option value="">All Admission Types</option>
                  {(admissionOpts.admissionTypes || []).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="field">
                <label>Staff Category</label>
                <select className="select" value={filters.staffCategory} onChange={(e) => setFilters((p) => ({ ...p, staffCategory: e.target.value }))}>
                  <option value="">All Categories</option>
                  {(serviceOpts.staffCategories || []).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Designation</label>
                <select className="select" value={filters.designation} onChange={(e) => setFilters((p) => ({ ...p, designation: e.target.value }))}>
                  <option value="">All Designations</option>
                  {(serviceOpts.designations || []).map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Appointment Type</label>
                <select className="select" value={filters.appointmentType} onChange={(e) => setFilters((p) => ({ ...p, appointmentType: e.target.value }))}>
                  <option value="">All Appointments</option>
                  {(serviceOpts.appointmentTypes || []).map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            </>
          )}

          <div className="field">
            <label>Account Status</label>
            <select className="select" value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}>
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Deactivated Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* REPORT TABLE */}
      <div className="card">
        {rows.length === 0 ? (
          <EmptyState title="No Matching Records" message="Adjust the filters above or add records in Teachers, Students & Staff." />
        ) : (
          <div className="table-wrap report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>ID</th>
                  <th>Name</th>
                  <th>{terms.deptLabel}</th>
                  <th>{reportMeta.col4}</th>
                  <th>{reportMeta.col5}</th>
                  <th>Contact &amp; Email</th>
                  <th>{reportMeta.col7}</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={`${r.id}-${idx}`}>
                    <td>{idx + 1}</td>
                    <td><code>{r.id}</code></td>
                    <td><strong>{r.name}</strong></td>
                    <td>{r.dept}</td>
                    <td>{r.termOrDesig}</td>
                    <td><span className="card-sub">{r.meta}</span></td>
                    <td>
                      <div>{r.contact}</div>
                      <div className="card-sub report-break">{r.email}</div>
                    </td>
                    <td>{r.feeOrPay}</td>
                    <td>
                      <span className={`badge ${r.status === 'Inactive' || r.status === 'Year Back' ? 'badge-danger' : 'badge-success'}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* IN-APP PDF VIEW MODAL */}
      <Modal
        open={pdfPreviewOpen}
        onClose={() => setPdfPreviewOpen(false)}
        title={`PDF View — ${reportMeta.title}`}
        boxClassName="modal-box-wide"
      >
        <div className="stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="card-sub">Print-ready A4 landscape preview ({rows.length} record(s))</span>
            <button type="button" className="btn btn-sm btn-primary" onClick={openPrintPdfWindow}>
              <Printer size={14} /> Print / Save as PDF
            </button>
          </div>

          <div className="pdf-preview-sheet">
            <div className="pdf-preview-header">
              <div className="pdf-preview-inst">{db.masterSettings.institutionName || 'Campus Institution'}</div>
              <div className="pdf-preview-sub">
                <strong>{reportMeta.title}</strong> &middot; Academic Year {db.masterSettings.academicYear} &middot; {rows.length} Record(s)
              </div>
              <div className="pdf-preview-sub">Filters: {filterSummary}</div>
            </div>
            <div className="table-wrap">
              <table className="pdf-preview-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>ID</th>
                    <th>Name</th>
                    <th>{terms.deptLabel}</th>
                    <th>{reportMeta.col4}</th>
                    <th>{reportMeta.col5}</th>
                    <th>Contact &amp; Email</th>
                    <th>{reportMeta.col7}</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => (
                    <tr key={`pdf-${r.id}-${idx}`}>
                      <td>{idx + 1}</td>
                      <td>{r.id}</td>
                      <td><strong>{r.name}</strong></td>
                      <td>{r.dept}</td>
                      <td>{r.termOrDesig}</td>
                      <td>{r.meta}</td>
                      <td>
                        <div>{r.contact}</div>
                        <div className="report-break">{r.email}</div>
                      </td>
                      <td>{r.feeOrPay}</td>
                      <td>{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
