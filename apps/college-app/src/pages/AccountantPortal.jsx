import React, { useState } from 'react';
import { Wallet, Plus, Trash2, Download, Printer } from 'lucide-react';
import { useCampusStore, getFacilityOptions, StatCard, PageHeader, EmptyState, UniversalExcelBar, exportToCSV, escapeHtml, printDocumentHtml } from '@campus/shared-core';

export default function AccountantPortal() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const [form, setForm] = useState({ type: 'Fee Receipt', refName: '', usnOrId: '', amount: '', date: new Date().toISOString().slice(0, 10), mode: 'UPI', receiptNo: '', notes: '' });
  const [onlyPending, setOnlyPending] = useState(false);

  const addRecord = (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    const rec = {
      id: `FIN-${Date.now().toString().slice(-4)}`,
      ...form,
      amount: amt,
      receiptNo: form.receiptNo || `RCPT-${Date.now().toString().slice(-5)}`,
      createdBy: currentUser.name,
    };
    updateDb((prev) => ({
      ...prev,
      financeRecords: [rec, ...prev.financeRecords],
      students: form.type === 'Fee Receipt' && form.usnOrId
        ? prev.students.map((s) => (s.usn.toUpperCase() === form.usnOrId.trim().toUpperCase() ? { ...s, feePaid: (Number(s.feePaid) || 0) + amt } : s))
        : prev.students,
    }), `${form.type} recorded!`);
    setForm({ ...form, refName: '', usnOrId: '', amount: '', receiptNo: '', notes: '' });
  };


  const printReceipt = (rec) => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const html = `
      <div class="doc-box">
        ${db.masterSettings?.institutionLogoDataUrl ? `<img src="${db.masterSettings.institutionLogoDataUrl}" style="height:46px;object-fit:contain;display:block;margin:0 auto 6px;" />` : ''}
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub">
          <strong>OFFICIAL ${escapeHtml((rec.type || 'RECEIPT').toUpperCase())}</strong> &middot; Academic Year ${escapeHtml(db.masterSettings.academicYear || '')}<br/>
          Receipt / Voucher No: <strong>${escapeHtml(rec.receiptNo)}</strong> &middot; Date: ${escapeHtml(rec.date)}
        </div>
        <table>
          <tbody>
            <tr><th style="width:35%;">Payee / Student / Staff Name</th><td><strong>${escapeHtml(rec.refName)}</strong></td></tr>
            <tr><th>ID / USN</th><td>${escapeHtml(rec.usnOrId || '—')}</td></tr>
            <tr><th>Transaction Type</th><td>${escapeHtml(rec.type)}</td></tr>
            <tr><th>Payment Mode</th><td>${escapeHtml(rec.mode)}</td></tr>
            <tr><th>Amount</th><td><strong style="font-size:15px;">₹${Number(rec.amount || 0).toLocaleString()}</strong></td></tr>
            <tr><th>Remarks / Notes</th><td>${escapeHtml(rec.notes || '—')}</td></tr>
            <tr><th>Recorded By</th><td>${escapeHtml(rec.createdBy || 'Accounts Desk')}</td></tr>
          </tbody>
        </table>
        <div style="margin-top:34px;display:flex;justify-content:space-between;font-size:12px;">
          <span>Payee Signature</span>
          <span>Authorized Accountant / Seal</span>
        </div>
      </div>
    `;
    printDocumentHtml(`${rec.type} - ${rec.receiptNo}`, html);
  };

  const totalCollected = db.financeRecords.filter((f) => f.type === 'Fee Receipt').reduce((a, f) => a + Number(f.amount || 0), 0);
  const totalOutflow = db.financeRecords.filter((f) => f.type !== 'Fee Receipt').reduce((a, f) => a + Number(f.amount || 0), 0);
  const pendingFeeStudents = db.students.filter((s) => (Number(s.feeTotal) || 0) > (Number(s.feePaid) || 0));

  return (
    <div className="stack">
      <PageHeader
        title="Accountant Portal — Fees & Finance Desk"
        subtitle="Dedicated Accountant workspace: fee collection, receipts, scholarships, salaries & expenses only."
        actions={
          db.financeRecords.length > 0 && (
            <button className="btn btn-primary" onClick={() => exportToCSV('finance-ledger.csv', db.financeRecords)}>
              <Download size={15} /> Export Ledger CSV
            </button>
          )
        }
      />

      <div className="grid-3">
        <StatCard label="Total Fees Collected" value={`₹${totalCollected.toLocaleString()}`} icon={Wallet} tone="success" />
        <StatCard label="Salaries / Expenses / Scholarships" value={`₹${totalOutflow.toLocaleString()}`} icon={Wallet} tone="warning" />
        <StatCard label="Students with Pending Fees" value={pendingFeeStudents.length} icon={Wallet} tone={pendingFeeStudents.length ? 'danger' : 'success'} />
      </div>

            <UniversalExcelBar
        title="Finance Ledger — Bulk Excel Import & Export"
        fileBaseName="Finance-Ledger"
        sheetName="Finance_Ledger"
        columns={[
          { key: 'type', label: 'Transaction Type', required: true, sample: 'Fee Receipt' },
          { key: 'refName', label: 'Student / Staff / Vendor Name', required: true, sample: 'Aarav Patil', aliases: ['name'] },
          { key: 'usnOrId', label: 'USN / Staff ID', sample: 'USN001', aliases: ['usn', 'id'] },
          { key: 'amount', label: 'Amount', required: true, sample: '25000' },
          { key: 'date', label: 'Date', sample: new Date().toISOString().slice(0, 10) },
          { key: 'mode', label: 'Payment Mode', sample: 'UPI' },
          { key: 'receiptNo', label: 'Receipt / Voucher No', sample: 'RCPT-1001', aliases: ['receipt'] },
          { key: 'notes', label: 'Notes / Remarks', sample: 'Tuition fee installment' },
        ]}
        exportRows={db.financeRecords.map((f) => ({
          'Receipt / Voucher No': f.receiptNo,
          'Date': f.date,
          'Transaction Type': f.type,
          'Name': f.refName,
          'USN / Staff ID': f.usnOrId || '',
          'Amount': f.amount,
          'Payment Mode': f.mode,
          'Notes': f.notes || '',
          'Recorded By': f.createdBy || '',
        }))}
        onImportRows={(rows) => {
          updateDb((prev) => {
            const nextFin = [...(prev.financeRecords || [])];
            let nextStu = [...(prev.students || [])];
            rows.forEach((r, idx) => {
              const amt = Number(r.amount) || 0;
              const type = String(r.type || 'Fee Receipt').trim();
              const usnOrId = String(r.usnOrId || '').trim();
              nextFin.unshift({
                id: `FIN-${Date.now().toString().slice(-4)}-${idx}`,
                type,
                refName: String(r.refName || '').trim(),
                usnOrId,
                amount: amt,
                date: String(r.date || new Date().toISOString().slice(0, 10)).trim(),
                mode: String(r.mode || 'UPI').trim(),
                receiptNo: String(r.receiptNo || `RCPT-${Date.now().toString().slice(-5)}-${idx}`).trim(),
                notes: String(r.notes || '').trim(),
                createdBy: currentUser?.name || 'Accountant',
              });
              if (type === 'Fee Receipt' && usnOrId) {
                nextStu = nextStu.map((s) => (s.usn.toUpperCase() === usnOrId.toUpperCase() ? { ...s, feePaid: (Number(s.feePaid) || 0) + amt } : s));
              }
            });
            return { ...prev, financeRecords: nextFin, students: nextStu };
          }, `Imported ${rows.length} finance ledger entry(s)!`);
        }}
      />

      <form className="card stack" onSubmit={addRecord}>
        <div className="card-title">Record Fee Receipt / Salary / Scholarship / Expense</div>
        <div className="grid-3">
          <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {facOpts.financeTypes.map((ft) => <option key={ft} value={ft}>{ft}</option>)}
          </select>
          <input className="input" placeholder="Student / Staff / Vendor Name" value={form.refName} onChange={(e) => setForm({ ...form, refName: e.target.value })} required />
          <input className="input" placeholder="Student USN or Staff ID (auto-updates fee paid)" value={form.usnOrId} onChange={(e) => setForm({ ...form, usnOrId: e.target.value })} />
          <input type="number" className="input" placeholder="Amount (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          <select className="select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
            {facOpts.paymentModes.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
          </select>
          <input className="input" placeholder="Receipt / Voucher No (auto if blank)" value={form.receiptNo} onChange={(e) => setForm({ ...form, receiptNo: e.target.value })} />
          <input className="input" style={{ gridColumn: 'span 2' }} placeholder="Remarks / Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
        <div><button className="btn btn-primary" type="submit"><Plus size={15} /> Save Entry</button></div>
      </form>

      <div className="grid-2">
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <div className="card-title">Student Fee Status</div>
            <button type="button" className={`btn btn-sm ${onlyPending ? 'btn-primary' : ''}`} onClick={() => setOnlyPending((p) => !p)}>
              {onlyPending ? `Pending Only (${pendingFeeStudents.length})` : `Show Pending Only (${pendingFeeStudents.length})`}
            </button>
          </div>
          {db.students.length === 0 ? (
            <EmptyState title="No Students Admitted" message="Admitted students will appear here for fee tracking." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>USN</th><th>Name</th><th>Total Fee</th><th>Paid</th><th>Balance</th></tr></thead>
                <tbody>
                  {(onlyPending ? pendingFeeStudents : db.students).map((s) => {
                    const bal = (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0);
                    return (
                      <tr key={s.usn}>
                        <td><code>{s.usn}</code></td>
                        <td><strong>{s.name}</strong></td>
                        <td>₹{(Number(s.feeTotal) || 0).toLocaleString()}</td>
                        <td>₹{(Number(s.feePaid) || 0).toLocaleString()}</td>
                        <td><span className={`badge ${bal <= 0 ? 'badge-success' : 'badge-danger'}`}>₹{Math.max(0, bal).toLocaleString()}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title" style={{ marginBottom: 12 }}>Transactions Ledger ({db.financeRecords.length})</div>
          {db.financeRecords.length === 0 ? (
            <EmptyState title="No Transactions Recorded" message="Add a fee receipt or voucher above." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Receipt</th><th>Type</th><th>Name</th><th>Amount</th><th>Action</th></tr></thead>
                <tbody>
                  {db.financeRecords.map((f) => (
                    <tr key={f.id}>
                      <td><code>{f.receiptNo}</code><div className="card-sub">{f.date}</div></td>
                      <td><span className="badge">{f.type}</span></td>
                      <td><strong>{f.refName}</strong><div className="card-sub">{f.mode}</div></td>
                      <td><strong>₹{Number(f.amount).toLocaleString()}</strong></td>
                      <td className="row">
                        <button type="button" className="btn btn-sm" title="Print Official Receipt PDF" onClick={() => printReceipt(f)}><Printer size={13} /></button>
                        <button className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, financeRecords: prev.financeRecords.filter((x) => x.id !== f.id) }), 'Transaction deleted')}><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
