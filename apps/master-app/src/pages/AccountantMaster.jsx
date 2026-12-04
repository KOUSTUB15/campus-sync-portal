import React, { useState, useMemo } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  Download,
  Printer,
  Banknote,
  Receipt,
  TrendingUp,
  Users,
  CheckCircle2,
  Search,
} from 'lucide-react';
import {
  useCampusStore,
  getTerminology,
  buildTitledName,
  StatCard,
  PageHeader,
  EmptyState,
  BarChart,
  MasterSelect,
  exportToCSV,
  escapeHtml,
  printDocumentHtml,
} from '@campus/shared-core';

export default function AccountantMaster() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const terms = getTerminology(db);
  const [subTab, setSubTab] = useState('fees');

  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);

  // Fee Structure form
  const [fsForm, setFsForm] = useState({
    dept: db.departments[0]?.code || '',
    semester: db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem',
    yearSelection: '1st Year',
    feeHead: 'Tuition Fee',
    amount: '',
    dueDate: '',
    academicYear: db.masterSettings.academicYear || '2026-2027',
    notes: '',
  });

  // Collect Student Fee form
  const [feeForm, setFeeForm] = useState({
    usn: '',
    feeHead: 'Tuition Fee',
    amount: '',
    concession: 0,
    lateFine: 0,
    date: today,
    mode: 'UPI',
    receiptNo: '',
    notes: '',
  });
  const [feeSearch, setFeeSearch] = useState('');
  const [feeCourseFilter, setFeeCourseFilter] = useState('');
  const [feeStatusFilter, setFeeStatusFilter] = useState('All');

  // Salary / Payroll form
  const allEmployees = useMemo(() => {
    const tList = (db.teachers || []).map((t) => ({ ...t, _empType: 'Teacher', _refId: t.id }));
    const oList = (db.officeWorkers || []).map((w) => ({ ...w, _empType: 'Office Worker', _refId: w.id }));
    return [...tList, ...oList];
  }, [db.teachers, db.officeWorkers]);

  const [salForm, setSalForm] = useState({
    employeeId: '',
    month: currentMonth,
    salaryHead: 'Monthly Salary',
    basicPay: '',
    actualPay: '',
    hra: 0,
    da: 0,
    otherAllowances: 0,
    pfDeduction: 0,
    esicDeduction: 0,
    taxDeduction: 0,
    otherDeductions: 0,
    mode: 'Bank Transfer / NEFT',
    status: 'Paid',
    paidDate: today,
    notes: '',
  });
  const [bulkMonth, setBulkMonth] = useState(currentMonth);
  const [bulkMode, setBulkMode] = useState('Bank Transfer / NEFT');
  const [salSearch, setSalSearch] = useState('');

  // General Ledger / Income / Expense / Scholarship form
  const [ledForm, setLedForm] = useState({
    type: 'Expense',
    category: 'Campus Maintenance',
    refName: '',
    usnOrId: '',
    dept: '',
    amount: '',
    date: today,
    mode: 'UPI',
    receiptNo: '',
    notes: '',
  });
  const [ledTypeFilter, setLedTypeFilter] = useState('');
  const [ledSearch, setLedSearch] = useState('');

  // Derived Totals
  const financeRecords = db.financeRecords || [];
  const feeStructures = db.feeStructures || [];
  const payrollRecords = db.payrollRecords || [];

  const totalFeesCollected = financeRecords
    .filter((f) => f.type === 'Fee Receipt')
    .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  const totalOtherIncome = financeRecords
    .filter((f) => f.type === 'Grant / Other Income')
    .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  const totalSalariesPaid = payrollRecords
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + (Number(p.netPay) || 0), 0) +
    financeRecords
      .filter((f) => f.type === 'Salary' && !f.payrollId)
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  const totalExpenses = financeRecords
    .filter((f) => ['Expense', 'Scholarship', 'Fee Refund', 'Vendor Payment'].includes(f.type))
    .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);

  const totalFeeExpected = (db.students || []).reduce((sum, s) => sum + (Number(s.feeTotal) || 0), 0);
  const totalStudentFeePaid = (db.students || []).reduce((sum, s) => sum + (Number(s.feePaid) || 0), 0);
  const totalPendingFees = (db.students || []).reduce((sum, s) => sum + Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0)), 0);
  const pendingFeeStudents = (db.students || []).filter((s) => (Number(s.feeTotal) || 0) > (Number(s.feePaid) || 0));
  const netBalance = (totalFeesCollected + totalOtherIncome) - (totalSalariesPaid + totalExpenses);

  // Actions — Fee Structure
  const saveFeeStructure = (e) => {
    e.preventDefault();
    const amt = Number(fsForm.amount);
    if (!amt || amt <= 0) {
      showToast('Enter a valid fee amount.', 'error');
      return;
    }
    const rec = {
      id: `FS-${Date.now().toString().slice(-4)}`,
      ...fsForm,
      amount: amt,
      createdAt: today,
    };
    updateDb((prev) => ({
      ...prev,
      feeStructures: [rec, ...(prev.feeStructures || [])],
    }), `Added Fee Structure (${rec.feeHead}: ₹${amt.toLocaleString()})`);
    setFsForm({ ...fsForm, amount: '', notes: '' });
  };

  const applyFeeStructureToStudents = (fs) => {
    const matched = (db.students || []).filter(
      (s) =>
        (!fs.dept || s.dept === fs.dept) &&
        (!fs.semester || s.semester === fs.semester) &&
        (!fs.yearSelection || (s.admissionYearSelection || '') === fs.yearSelection)
    );
    if (matched.length === 0) {
      showToast('No matching students found for this Basic Course / Year / Standard / Sem.', 'error');
      return;
    }
    const matchedUsns = new Set(matched.map((m) => m.usn));
    updateDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        matchedUsns.has(s.usn) ? { ...s, feeTotal: (Number(s.feeTotal) || 0) + Number(fs.amount || 0) } : s
      ),
    }), `Added ₹${Number(fs.amount).toLocaleString()} (${fs.feeHead}) to ${matched.length} matching student(s)!`);
  };

  // Actions — Collect Student Fee
  const handleSelectStudentForFee = (usn) => {
    const st = (db.students || []).find((s) => s.usn === usn);
    const bal = st ? Math.max(0, (Number(st.feeTotal) || 0) - (Number(st.feePaid) || 0)) : '';
    setFeeForm((p) => ({ ...p, usn, amount: bal || '' }));
  };

  const collectFee = (e) => {
    e.preventDefault();
    const st = (db.students || []).find((s) => s.usn === feeForm.usn);
    if (!st) {
      showToast('Select a student to collect fees.', 'error');
      return;
    }
    const amt = Number(feeForm.amount) || 0;
    const concession = Number(feeForm.concession) || 0;
    const lateFine = Number(feeForm.lateFine) || 0;
    const netReceived = Math.max(0, amt - concession + lateFine);
    const receiptNo = feeForm.receiptNo.trim() || `RCPT-${Date.now().toString().slice(-5)}`;

    const rec = {
      id: `FIN-${Date.now().toString().slice(-4)}`,
      type: 'Fee Receipt',
      category: feeForm.feeHead,
      refName: st.name,
      usnOrId: st.usn,
      rollNumber: st.rollNumber || '',
      dept: st.dept,
      semester: st.semester,
      amount: netReceived,
      baseAmount: amt,
      concession,
      lateFine,
      date: feeForm.date,
      mode: feeForm.mode,
      receiptNo,
      notes: feeForm.notes,
      createdBy: `${currentUser.name} (Master Accountant)`,
    };

    updateDb((prev) => ({
      ...prev,
      financeRecords: [rec, ...(prev.financeRecords || [])],
      students: prev.students.map((s) =>
        s.usn === st.usn
          ? {
              ...s,
              feePaid: (Number(s.feePaid) || 0) + amt,
              feeReceiptNo: receiptNo,
              feePaymentMode: feeForm.mode,
            }
          : s
      ),
    }), `Fee Receipt ${receiptNo} saved (₹${netReceived.toLocaleString()}) for ${st.name}!`);

    setFeeForm({ ...feeForm, usn: '', amount: '', concession: 0, lateFine: 0, receiptNo: '', notes: '' });
  };

  const printFeeReceipt = (rec) => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const html = `
      <div class="doc-box">
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub">OFFICIAL FEE RECEIPT &middot; Academic Year ${escapeHtml(db.masterSettings.academicYear)}</div>
        <table>
          <tbody>
            <tr><th>Receipt No.</th><td><strong>${escapeHtml(rec.receiptNo)}</strong></td><th>Date</th><td>${escapeHtml(rec.date)}</td></tr>
            <tr><th>Student Name</th><td><strong>${escapeHtml(rec.refName)}</strong></td><th>${escapeHtml(terms.idLabel)} / Roll No</th><td>${escapeHtml(rec.usnOrId || '—')} ${rec.rollNumber ? `(${escapeHtml(rec.rollNumber)})` : ''}</td></tr>
            <tr><th>Basic Course / Term</th><td>${escapeHtml(rec.dept || '—')} ${rec.semester ? `• ${escapeHtml(rec.semester)}` : ''}</td><th>Payment Mode</th><td>${escapeHtml(rec.mode || '—')}</td></tr>
            <tr><th>Fee Head / Category</th><td>${escapeHtml(rec.category || rec.type)}</td><th>Recorded By</th><td>${escapeHtml(rec.createdBy || 'Master Accountant')}</td></tr>
          </tbody>
        </table>
        <table>
          <thead><tr><th>Particulars</th><th>Amount (₹)</th></tr></thead>
          <tbody>
            <tr><td>${escapeHtml(rec.category || 'Tuition / Academic Fee')}</td><td>₹${Number(rec.baseAmount ?? rec.amount).toLocaleString()}</td></tr>
            ${rec.concession ? `<tr><td>Scholarship / Concession</td><td>- ₹${Number(rec.concession).toLocaleString()}</td></tr>` : ''}
            ${rec.lateFine ? `<tr><td>Late Fine / Extra Charges</td><td>+ ₹${Number(rec.lateFine).toLocaleString()}</td></tr>` : ''}
            <tr><th>Total Amount Paid</th><th>₹${Number(rec.amount).toLocaleString()}</th></tr>
          </tbody>
        </table>
        ${rec.notes ? `<p><strong>Remarks:</strong> ${escapeHtml(rec.notes)}</p>` : ''}
        <p style="margin-top:34px; display:flex; justify-content:space-between; font-size:12px;">
          <span>Student / Parent Signature</span><span>Authorized Accountant Signature</span>
        </p>
      </div>`;
    printDocumentHtml(`Fee Receipt ${rec.receiptNo}`, html);
  };

  // Actions — Salary & Payroll
  const handleSelectEmployee = (empId) => {
    const emp = allEmployees.find((e) => e._refId === empId);
    if (!emp) {
      setSalForm((p) => ({ ...p, employeeId: '' }));
      return;
    }
    const basic = Number(emp.basicPay) || 0;
    const actual = Number(emp.actualPay) || basic;
    const extraAllowance = Math.max(0, actual - basic);
    setSalForm((p) => ({
      ...p,
      employeeId: empId,
      basicPay: basic,
      actualPay: actual,
      hra: extraAllowance,
      da: 0,
      otherAllowances: 0,
    }));
  };

  const computedGross =
    (Number(salForm.basicPay) || 0) +
    (Number(salForm.hra) || 0) +
    (Number(salForm.da) || 0) +
    (Number(salForm.otherAllowances) || 0);
  const computedDeductions =
    (Number(salForm.pfDeduction) || 0) +
    (Number(salForm.esicDeduction) || 0) +
    (Number(salForm.taxDeduction) || 0) +
    (Number(salForm.otherDeductions) || 0);
  const computedNetPay = Math.max(0, computedGross - computedDeductions);

  const saveSalaryRecord = (e) => {
    e.preventDefault();
    const emp = allEmployees.find((x) => x._refId === salForm.employeeId);
    if (!emp) {
      showToast('Select a Teacher or Office Worker.', 'error');
      return;
    }
    const slipNo = `SAL-${salForm.month.replace('-', '')}-${Date.now().toString().slice(-4)}`;
    const payrollRec = {
      id: `PAY-${Date.now().toString().slice(-4)}`,
      slipNo,
      employeeId: emp._refId,
      employeeName: buildTitledName(emp),
      employeeType: emp._empType,
      dept: emp.dept || 'General',
      designation: emp.designation || emp.role || emp._empType,
      month: salForm.month,
      salaryHead: salForm.salaryHead,
      basicPay: Number(salForm.basicPay) || 0,
      actualPay: Number(salForm.actualPay) || 0,
      hra: Number(salForm.hra) || 0,
      da: Number(salForm.da) || 0,
      otherAllowances: Number(salForm.otherAllowances) || 0,
      pfDeduction: Number(salForm.pfDeduction) || 0,
      esicDeduction: Number(salForm.esicDeduction) || 0,
      taxDeduction: Number(salForm.taxDeduction) || 0,
      otherDeductions: Number(salForm.otherDeductions) || 0,
      grossPay: computedGross,
      totalDeductions: computedDeductions,
      netPay: computedNetPay,
      mode: salForm.mode,
      status: salForm.status,
      paidDate: salForm.paidDate,
      bankName: emp.bankName || '',
      accountNo: emp.accountNo || '',
      ifscNo: emp.ifscNo || '',
      pfNo: emp.pfNo || '',
      panNo: emp.panNo || '',
      esicNo: emp.esicNo || '',
      notes: salForm.notes,
      createdBy: `${currentUser.name} (Master Accountant)`,
    };

    const finEntry = {
      id: `FIN-${Date.now().toString().slice(-4)}`,
      payrollId: payrollRec.id,
      type: 'Salary',
      category: `${salForm.salaryHead} (${salForm.month})`,
      refName: payrollRec.employeeName,
      usnOrId: emp._refId,
      dept: payrollRec.dept,
      amount: computedNetPay,
      date: salForm.paidDate,
      mode: salForm.mode,
      receiptNo: slipNo,
      notes: `${payrollRec.designation} • ${salForm.status} ${salForm.notes ? '• ' + salForm.notes : ''}`,
      createdBy: payrollRec.createdBy,
    };

    updateDb((prev) => ({
      ...prev,
      payrollRecords: [payrollRec, ...(prev.payrollRecords || [])],
      financeRecords: salForm.status === 'Paid' ? [finEntry, ...(prev.financeRecords || [])] : (prev.financeRecords || []),
    }), `Salary Slip ${slipNo} (${salForm.status}) saved for ${payrollRec.employeeName}!`);

    setSalForm({ ...salForm, employeeId: '', basicPay: '', actualPay: '', hra: 0, da: 0, otherAllowances: 0, pfDeduction: 0, esicDeduction: 0, taxDeduction: 0, otherDeductions: 0, notes: '' });
  };

  const generateMonthlyPayrollAll = () => {
    const activeStaff = allEmployees.filter((e) => e.isActive !== false);
    if (activeStaff.length === 0) {
      showToast('No active Teachers or Office Workers found to run payroll.', 'error');
      return;
    }
    const existingKeys = new Set(payrollRecords.filter((p) => p.month === bulkMonth && p.salaryHead === 'Monthly Salary').map((p) => p.employeeId));
    const toCreate = activeStaff.filter((e) => !existingKeys.has(e._refId));
    if (toCreate.length === 0) {
      showToast(`Monthly payroll for ${bulkMonth} is already generated for all active staff.`, 'error');
      return;
    }

    const newPayrolls = [];
    const newFinEntries = [];
    toCreate.forEach((emp, idx) => {
      const basic = Number(emp.basicPay) || 0;
      const actual = Number(emp.actualPay) || basic;
      const hra = Math.max(0, actual - basic);
      const gross = basic + hra;
      const slipNo = `SAL-${bulkMonth.replace('-', '')}-${String(idx + 1).padStart(3, '0')}`;
      const payId = `PAY-${Date.now().toString().slice(-4)}-${idx + 1}`;
      const pr = {
        id: payId,
        slipNo,
        employeeId: emp._refId,
        employeeName: buildTitledName(emp),
        employeeType: emp._empType,
        dept: emp.dept || 'General',
        designation: emp.designation || emp.role || emp._empType,
        month: bulkMonth,
        salaryHead: 'Monthly Salary',
        basicPay: basic,
        actualPay: actual,
        hra,
        da: 0,
        otherAllowances: 0,
        pfDeduction: 0,
        esicDeduction: 0,
        taxDeduction: 0,
        otherDeductions: 0,
        grossPay: gross,
        totalDeductions: 0,
        netPay: gross,
        mode: bulkMode,
        status: 'Paid',
        paidDate: today,
        bankName: emp.bankName || '',
        accountNo: emp.accountNo || '',
        ifscNo: emp.ifscNo || '',
        pfNo: emp.pfNo || '',
        panNo: emp.panNo || '',
        esicNo: emp.esicNo || '',
        notes: 'Bulk Monthly Payroll Run',
        createdBy: `${currentUser.name} (Master Accountant)`,
      };
      newPayrolls.push(pr);
      newFinEntries.push({
        id: `FIN-${Date.now().toString().slice(-4)}-${idx + 1}`,
        payrollId: payId,
        type: 'Salary',
        category: `Monthly Salary (${bulkMonth})`,
        refName: pr.employeeName,
        usnOrId: emp._refId,
        dept: pr.dept,
        amount: pr.netPay,
        date: today,
        mode: bulkMode,
        receiptNo: slipNo,
        notes: `${pr.designation} • Auto Payroll`,
        createdBy: pr.createdBy,
      });
    });

    updateDb((prev) => ({
      ...prev,
      payrollRecords: [...newPayrolls, ...(prev.payrollRecords || [])],
      financeRecords: [...newFinEntries, ...(prev.financeRecords || [])],
    }), `Generated & paid ${newPayrolls.length} monthly salary slips for ${bulkMonth}!`);
  };

  const printSalarySlip = (p) => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const html = `
      <div class="doc-box">
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub">OFFICIAL EMPLOYEE SALARY SLIP &middot; Month: ${escapeHtml(p.month)}</div>
        <table>
          <tbody>
            <tr><th>Slip No.</th><td><strong>${escapeHtml(p.slipNo)}</strong></td><th>Pay Date / Status</th><td>${escapeHtml(p.paidDate)} (${escapeHtml(p.status)})</td></tr>
            <tr><th>Employee Name</th><td><strong>${escapeHtml(p.employeeName)}</strong></td><th>Employee ID</th><td>${escapeHtml(p.employeeId)}</td></tr>
            <tr><th>Category / Dept</th><td>${escapeHtml(p.employeeType)} &middot; ${escapeHtml(p.dept)}</td><th>Designation</th><td>${escapeHtml(p.designation)}</td></tr>
            <tr><th>Bank / A/C</th><td>${escapeHtml(p.bankName || '—')} / ${escapeHtml(p.accountNo || '—')}</td><th>IFSC</th><td>${escapeHtml(p.ifscNo || '—')}</td></tr>
            <tr><th>PF / ESIC No.</th><td>${escapeHtml(p.pfNo || '—')} / ${escapeHtml(p.esicNo || '—')}</td><th>PAN No.</th><td>${escapeHtml(p.panNo || '—')}</td></tr>
          </tbody>
        </table>
        <table>
          <thead><tr><th>Earnings</th><th>Amount (₹)</th><th>Deductions</th><th>Amount (₹)</th></tr></thead>
          <tbody>
            <tr><td>Basic Pay</td><td>₹${Number(p.basicPay || 0).toLocaleString()}</td><td>Provident Fund (PF)</td><td>₹${Number(p.pfDeduction || 0).toLocaleString()}</td></tr>
            <tr><td>HRA</td><td>₹${Number(p.hra || 0).toLocaleString()}</td><td>ESIC</td><td>₹${Number(p.esicDeduction || 0).toLocaleString()}</td></tr>
            <tr><td>DA</td><td>₹${Number(p.da || 0).toLocaleString()}</td><td>TDS / Income Tax</td><td>₹${Number(p.taxDeduction || 0).toLocaleString()}</td></tr>
            <tr><td>Other Allowances</td><td>₹${Number(p.otherAllowances || 0).toLocaleString()}</td><td>Other Deductions</td><td>₹${Number(p.otherDeductions || 0).toLocaleString()}</td></tr>
            <tr><th>Gross Earnings</th><th>₹${Number(p.grossPay || 0).toLocaleString()}</th><th>Total Deductions</th><th>₹${Number(p.totalDeductions || 0).toLocaleString()}</th></tr>
          </tbody>
        </table>
        <h3 style="text-align:right; color:#0f4c81; margin-top:12px;">NET PAYABLE SALARY: ₹${Number(p.netPay || 0).toLocaleString()} (${escapeHtml(p.mode)})</h3>
        ${p.notes ? `<p><strong>Notes:</strong> ${escapeHtml(p.notes)}</p>` : ''}
      </div>`;
    printDocumentHtml(`Salary Slip ${p.slipNo}`, html);
  };

  // Actions — General Ledger
  const addLedgerEntry = (e) => {
    e.preventDefault();
    const amt = Number(ledForm.amount) || 0;
    if (amt <= 0) {
      showToast('Enter a valid amount.', 'error');
      return;
    }
    const receiptNo = ledForm.receiptNo.trim() || `VCH-${Date.now().toString().slice(-5)}`;
    const rec = {
      id: `FIN-${Date.now().toString().slice(-4)}`,
      ...ledForm,
      amount: amt,
      receiptNo,
      createdBy: `${currentUser.name} (Master Accountant)`,
    };
    updateDb((prev) => ({
      ...prev,
      financeRecords: [rec, ...(prev.financeRecords || [])],
      students: ledForm.type === 'Fee Receipt' && ledForm.usnOrId
        ? prev.students.map((s) => (s.usn.toUpperCase() === ledForm.usnOrId.trim().toUpperCase() ? { ...s, feePaid: (Number(s.feePaid) || 0) + amt } : s))
        : prev.students,
    }), `${ledForm.type} recorded (${receiptNo})!`);
    setLedForm({ ...ledForm, refName: '', usnOrId: '', amount: '', receiptNo: '', notes: '' });
  };

  const deleteFinanceRecord = (id) => {
    updateDb((prev) => ({
      ...prev,
      financeRecords: (prev.financeRecords || []).filter((x) => x.id !== id),
    }), 'Transaction deleted from ledger.');
  };

  const deletePayrollRecord = (id) => {
    updateDb((prev) => ({
      ...prev,
      payrollRecords: (prev.payrollRecords || []).filter((x) => x.id !== id),
      financeRecords: (prev.financeRecords || []).filter((x) => x.payrollId !== id),
    }), 'Salary slip deleted.');
  };

  const filteredStudentsFee = (db.students || []).filter((s) => {
    const q = feeSearch.trim().toLowerCase();
    const bal = Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0));
    if (feeCourseFilter && s.dept !== feeCourseFilter) return false;
    if (feeStatusFilter === 'Paid' && (bal > 0 || (Number(s.feeTotal) || 0) === 0)) return false;
    if (feeStatusFilter === 'Pending' && bal <= 0) return false;
    if (feeStatusFilter === 'Unpaid' && (Number(s.feePaid) || 0) > 0) return false;
    if (q && !`${s.name} ${s.usn} ${s.rollNumber || ''} ${s.dept} ${s.semester}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const filteredPayroll = payrollRecords.filter((p) =>
    `${p.slipNo} ${p.employeeName} ${p.employeeId} ${p.dept} ${p.month} ${p.status}`.toLowerCase().includes(salSearch.trim().toLowerCase())
  );

  const filteredLedger = financeRecords.filter((f) => {
    if (ledTypeFilter && f.type !== ledTypeFilter) return false;
    const q = ledSearch.trim().toLowerCase();
    if (q && !`${f.receiptNo} ${f.type} ${f.category || ''} ${f.refName} ${f.usnOrId || ''} ${f.mode}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const courseFeeChart = useMemo(() => {
    const map = {};
    (db.students || []).forEach((s) => {
      const k = s.dept || 'General';
      map[k] = (map[k] || 0) + (Number(s.feePaid) || 0);
    });
    return Object.entries(map).map(([label, value]) => ({ label, value, display: `₹${value.toLocaleString()}` }));
  }, [db.students]);

  const printFinancialSummary = () => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const html = `
      <div class="doc-box">
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub">MASTER ACCOUNTANT FINANCIAL SUMMARY &middot; ${escapeHtml(today)}</div>
        <table>
          <thead><tr><th>Metric</th><th>Amount / Count</th></tr></thead>
          <tbody>
            <tr><td>Total Expected Student Tuition Fees</td><td>₹${totalFeeExpected.toLocaleString()}</td></tr>
            <tr><td>Total Student Fees Collected</td><td>₹${totalFeesCollected.toLocaleString()}</td></tr>
            <tr><td>Total Pending Student Fee Balance (${pendingFeeStudents.length} students)</td><td>₹${totalPendingFees.toLocaleString()}</td></tr>
            <tr><td>Grants &amp; Other Income</td><td>₹${totalOtherIncome.toLocaleString()}</td></tr>
            <tr><td>Total Staff Salaries Disbursed (${payrollRecords.length} slips)</td><td>₹${totalSalariesPaid.toLocaleString()}</td></tr>
            <tr><td>Other Expenses, Scholarships &amp; Refunds</td><td>₹${totalExpenses.toLocaleString()}</td></tr>
            <tr><th>Net Institutional Cash Balance</th><th>₹${netBalance.toLocaleString()}</th></tr>
          </tbody>
        </table>
      </div>`;
    printDocumentHtml('Master Financial Summary', html);
  };

  return (
    <div className="stack">
      <PageHeader
        title="Master Accountant &amp; Finance Control"
        subtitle="Complete institutional accounting: customizable Fee Structures, Student Fee Collection &amp; Receipts, Teacher &amp; Staff Salary Payroll &amp; Slips, Expenses, Scholarships &amp; Audit Analytics."
        actions={
          <div className="row">
            <button className="btn btn-sm" onClick={printFinancialSummary}><Printer size={14} /> Print Summary</button>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => exportToCSV('master-finance-ledger.csv', financeRecords.length ? financeRecords : [{ Note: 'No records yet' }])}
            >
              <Download size={14} /> Export Ledger CSV
            </button>
          </div>
        }
      />

      <div className="grid-4">
        <StatCard label="Fees Collected" value={`₹${totalFeesCollected.toLocaleString()}`} hint={`of ₹${totalFeeExpected.toLocaleString()} total tuition`} icon={Wallet} tone="success" />
        <StatCard label="Pending Student Fees" value={`₹${totalPendingFees.toLocaleString()}`} hint={`${pendingFeeStudents.length} student(s) with dues`} icon={Receipt} tone={totalPendingFees > 0 ? 'danger' : 'success'} />
        <StatCard label="Salaries Disbursed" value={`₹${totalSalariesPaid.toLocaleString()}`} hint={`${payrollRecords.length} salary slip(s) • ${allEmployees.length} staff`} icon={Banknote} tone="warning" />
        <StatCard label="Net Cash Balance" value={`₹${netBalance.toLocaleString()}`} hint={`Expenses/Aid: ₹${totalExpenses.toLocaleString()}`} icon={TrendingUp} tone={netBalance >= 0 ? 'success' : 'danger'} />
      </div>

      <div className="tabs">
        <button className={`tab-btn ${subTab === 'fees' ? 'active' : ''}`} onClick={() => setSubTab('fees')}>Fees Details &amp; Collection ({db.students.length})</button>
        <button className={`tab-btn ${subTab === 'salary' ? 'active' : ''}`} onClick={() => setSubTab('salary')}>Salary Details &amp; Payroll ({payrollRecords.length})</button>
        <button className={`tab-btn ${subTab === 'ledger' ? 'active' : ''}`} onClick={() => setSubTab('ledger')}>Expenses, Income &amp; Ledger ({financeRecords.length})</button>
        <button className={`tab-btn ${subTab === 'analytics' ? 'active' : ''}`} onClick={() => setSubTab('analytics')}>Audit &amp; Analytics</button>
      </div>

      {/* TAB 1: FEES DETAILS & COLLECTION */}
      {subTab === 'fees' && (
        <div className="stack">
          <div className="grid-2">
            {/* Collect Student Fee */}
            <form className="card stack" onSubmit={collectFee}>
              <div className="row"><Receipt size={18} color="var(--accent)" /><span className="card-title">Collect Student Fee &amp; Issue Receipt</span></div>
              <div className="field">
                <label>Select Student *</label>
                <select className="select" value={feeForm.usn} onChange={(e) => handleSelectStudentForFee(e.target.value)} required>
                  <option value="">Choose Student...</option>
                  {db.students.map((s) => {
                    const bal = Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0));
                    return (
                      <option key={s.usn} value={s.usn}>
                        {s.rollNumber ? `[${s.rollNumber}] ` : ''}{s.name} ({s.dept} • {s.semester}) — Bal ₹{bal.toLocaleString()}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="grid-2">
                <MasterSelect optionKey="feeHeads" label="Fee Head" value={feeForm.feeHead} onChange={(val) => setFeeForm({ ...feeForm, feeHead: val })} allowEmpty={false} />
                <MasterSelect optionKey="paymentModes" label="Payment Mode" value={feeForm.mode} onChange={(val) => setFeeForm({ ...feeForm, mode: val })} allowEmpty={false} />
                <div className="field"><label>Fee Amount (₹) *</label><input type="number" min="0" className="input" value={feeForm.amount} onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })} required /></div>
                <div className="field"><label>Date *</label><input type="date" className="input" value={feeForm.date} onChange={(e) => setFeeForm({ ...feeForm, date: e.target.value })} required /></div>
                <div className="field"><label>Concession / Scholarship (₹)</label><input type="number" min="0" className="input" value={feeForm.concession} onChange={(e) => setFeeForm({ ...feeForm, concession: e.target.value })} /></div>
                <div className="field"><label>Late Fine / Extra (₹)</label><input type="number" min="0" className="input" value={feeForm.lateFine} onChange={(e) => setFeeForm({ ...feeForm, lateFine: e.target.value })} /></div>
                <div className="field"><label>Receipt No. (Auto if blank)</label><input className="input" placeholder="e.g. RCPT-2026-101" value={feeForm.receiptNo} onChange={(e) => setFeeForm({ ...feeForm, receiptNo: e.target.value })} /></div>
                <div className="field"><label>Remarks</label><input className="input" placeholder="Installment / notes" value={feeForm.notes} onChange={(e) => setFeeForm({ ...feeForm, notes: e.target.value })} /></div>
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="badge badge-info">Net Collectible: ₹{Math.max(0, (Number(feeForm.amount) || 0) - (Number(feeForm.concession) || 0) + (Number(feeForm.lateFine) || 0)).toLocaleString()}</span>
                <button className="btn btn-primary" type="submit"><Plus size={14} /> Collect Fee &amp; Save Receipt</button>
              </div>
            </form>

            {/* Fee Structure Setup */}
            <form className="card stack" onSubmit={saveFeeStructure}>
              <div className="row"><Wallet size={18} color="var(--accent)" /><span className="card-title">Customizable Fee Structure Setup</span></div>
              <div className="grid-2">
                <MasterSelect optionKey="departments" label="Basic Course" value={fsForm.dept} onChange={(val) => setFsForm({ ...fsForm, dept: val })} emptyLabel="All Basic Courses" />
                <MasterSelect optionKey="semesters" label="Year / Standard / Sem" value={fsForm.semester} onChange={(val) => setFsForm({ ...fsForm, semester: val })} emptyLabel="All Terms" />
                <MasterSelect optionKey="admissionYears" label="Year Selection" value={fsForm.yearSelection} onChange={(val) => setFsForm({ ...fsForm, yearSelection: val })} emptyLabel="All Years" />
                <MasterSelect optionKey="feeHeads" label="Fee Head" value={fsForm.feeHead} onChange={(val) => setFsForm({ ...fsForm, feeHead: val })} allowEmpty={false} />
                <div className="field"><label>Amount (₹) *</label><input type="number" min="1" className="input" value={fsForm.amount} onChange={(e) => setFsForm({ ...fsForm, amount: e.target.value })} required /></div>
                <div className="field"><label>Due Date</label><input type="date" className="input" value={fsForm.dueDate} onChange={(e) => setFsForm({ ...fsForm, dueDate: e.target.value })} /></div>
              </div>
              <input className="input" placeholder="Structure notes (optional)" value={fsForm.notes} onChange={(e) => setFsForm({ ...fsForm, notes: e.target.value })} />
              <div><button className="btn btn-primary" type="submit"><Plus size={14} /> Add Fee Structure</button></div>

              {feeStructures.length > 0 && (
                <div className="table-wrap" style={{ marginTop: 6 }}>
                  <table>
                    <thead><tr><th>Course / Term / Year</th><th>Fee Head</th><th>Amount</th><th>Actions</th></tr></thead>
                    <tbody>
                      {feeStructures.map((fs) => (
                        <tr key={fs.id}>
                          <td><strong>{fs.dept || 'All'}</strong> • {fs.semester || 'All'} • {fs.yearSelection || 'All'}</td>
                          <td><span className="badge">{fs.feeHead}</span></td>
                          <td><strong>₹{Number(fs.amount).toLocaleString()}</strong></td>
                          <td className="row">
                            <button type="button" className="btn btn-xs btn-success" onClick={() => applyFeeStructureToStudents(fs)}>Apply to Students</button>
                            <button type="button" className="btn btn-xs btn-danger" onClick={() => updateDb((p) => ({ ...p, feeStructures: (p.feeStructures || []).filter((x) => x.id !== fs.id) }), 'Fee structure removed')}><Trash2 size={12} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </form>
          </div>

          {/* Student Fee Status Ledger */}
          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="card-title">Student-Wise Fee Ledger ({filteredStudentsFee.length})</div>
              <div className="row">
                <Search size={14} color="var(--text-muted)" />
                <input className="input" style={{ width: 190 }} placeholder="Search student, Roll No..." value={feeSearch} onChange={(e) => setFeeSearch(e.target.value)} />
                <select className="select" style={{ width: 150 }} value={feeCourseFilter} onChange={(e) => setFeeCourseFilter(e.target.value)}>
                  <option value="">All Basic Courses</option>
                  {db.departments.map((d) => <option key={d.id} value={d.code}>{d.code}</option>)}
                </select>
                <select className="select" style={{ width: 135 }} value={feeStatusFilter} onChange={(e) => setFeeStatusFilter(e.target.value)}>
                  <option value="All">All Statuses</option>
                  <option value="Paid">Fully Paid</option>
                  <option value="Pending">Pending Balance</option>
                  <option value="Unpaid">Unpaid (₹0)</option>
                </select>
                <button
                  className="btn btn-sm"
                  onClick={() => exportToCSV('student-fee-status.csv', filteredStudentsFee.map((s) => ({
                    Roll_No: s.rollNumber || '',
                    ID: s.usn,
                    Name: s.name,
                    Basic_Course: s.dept,
                    Year_Std_Sem: s.semester,
                    Year_Selection: s.admissionYearSelection || '',
                    Total_Fee: s.feeTotal || 0,
                    Paid: s.feePaid || 0,
                    Balance: Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0)),
                    Scholarship: s.scholarship || 'None',
                  })))}
                >
                  <Download size={13} /> CSV
                </button>
              </div>
            </div>

            {filteredStudentsFee.length === 0 ? (
              <EmptyState title="No Matching Students" message="Admit students or adjust your fee filter above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Roll No / ID</th><th>Student Name</th><th>Basic Course / Term</th><th>Total Fee</th><th>Paid</th><th>Balance</th><th>Scholarship</th><th>Quick Action</th></tr></thead>
                  <tbody>
                    {filteredStudentsFee.map((s) => {
                      const bal = Math.max(0, (Number(s.feeTotal) || 0) - (Number(s.feePaid) || 0));
                      return (
                        <tr key={s.usn}>
                          <td>
                            {s.rollNumber && <span className="badge badge-info" style={{ marginRight: 4 }}>{s.rollNumber}</span>}
                            <code>{s.usn}</code>
                          </td>
                          <td><strong>{s.name}</strong><div className="card-sub">{s.phone}</div></td>
                          <td>{s.dept} • {s.semester} {s.admissionYearSelection ? `• ${s.admissionYearSelection}` : ''}</td>
                          <td>₹{(Number(s.feeTotal) || 0).toLocaleString()}</td>
                          <td><strong>₹{(Number(s.feePaid) || 0).toLocaleString()}</strong></td>
                          <td><span className={`badge ${bal <= 0 ? 'badge-success' : 'badge-danger'}`}>₹{bal.toLocaleString()}</span></td>
                          <td>{s.scholarship || 'None'}</td>
                          <td>
                            <button className="btn btn-xs btn-primary" onClick={() => handleSelectStudentForFee(s.usn)}>Collect Fee</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SALARY DETAILS & PAYROLL */}
      {subTab === 'salary' && (
        <div className="stack">
          {/* Bulk Payroll Banner */}
          <div className="roll-banner row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong>1-Click Monthly Payroll Run (Teachers &amp; Office Workers)</strong>
              <div className="card-sub">Automatically generates salary slips for all active staff using their Pay Scale (Basic Pay &amp; Actual Pay) and posts to the Finance Ledger.</div>
            </div>
            <div className="row">
              <input type="month" className="input" style={{ width: 165 }} value={bulkMonth} onChange={(e) => setBulkMonth(e.target.value)} />
              <div style={{ minWidth: 190 }}>
                <MasterSelect optionKey="paymentModes" label="Payroll Mode" value={bulkMode} onChange={setBulkMode} allowEmpty={false} />
              </div>
              <button className="btn btn-primary" onClick={generateMonthlyPayrollAll}><CheckCircle2 size={15} /> Run Payroll for All Active Staff</button>
            </div>
          </div>

          <form className="card stack" onSubmit={saveSalaryRecord}>
            <div className="row"><Banknote size={18} color="var(--accent)" /><span className="card-title">Disburse Individual Salary / Allowances / Deductions</span></div>
            <div className="grid-4">
              <div className="field" style={{ gridColumn: 'span 2' }}>
                <label>Select Employee (Teacher / Office Worker) *</label>
                <select className="select" value={salForm.employeeId} onChange={(e) => handleSelectEmployee(e.target.value)} required>
                  <option value="">Choose Employee...</option>
                  {allEmployees.map((emp) => (
                    <option key={emp._refId} value={emp._refId}>
                      [{emp._empType}] {buildTitledName(emp)} ({emp.dept} • {emp.designation || emp.role}) — Actual ₹{Number(emp.actualPay || emp.basicPay || 0).toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field"><label>Salary Month *</label><input type="month" className="input" value={salForm.month} onChange={(e) => setSalForm({ ...salForm, month: e.target.value })} required /></div>
              <MasterSelect optionKey="salaryHeads" label="Salary Head" value={salForm.salaryHead} onChange={(val) => setSalForm({ ...salForm, salaryHead: val })} allowEmpty={false} />

              <div className="field"><label>Basic Pay (₹)</label><input type="number" min="0" className="input" value={salForm.basicPay} onChange={(e) => setSalForm({ ...salForm, basicPay: e.target.value })} required /></div>
              <div className="field"><label>HRA / Allowance (₹)</label><input type="number" min="0" className="input" value={salForm.hra} onChange={(e) => setSalForm({ ...salForm, hra: e.target.value })} /></div>
              <div className="field"><label>DA (₹)</label><input type="number" min="0" className="input" value={salForm.da} onChange={(e) => setSalForm({ ...salForm, da: e.target.value })} /></div>
              <div className="field"><label>Other Allowances / Bonus (₹)</label><input type="number" min="0" className="input" value={salForm.otherAllowances} onChange={(e) => setSalForm({ ...salForm, otherAllowances: e.target.value })} /></div>

              <div className="field"><label>PF Deduction (₹)</label><input type="number" min="0" className="input" value={salForm.pfDeduction} onChange={(e) => setSalForm({ ...salForm, pfDeduction: e.target.value })} /></div>
              <div className="field"><label>ESIC Deduction (₹)</label><input type="number" min="0" className="input" value={salForm.esicDeduction} onChange={(e) => setSalForm({ ...salForm, esicDeduction: e.target.value })} /></div>
              <div className="field"><label>TDS / Tax Deduction (₹)</label><input type="number" min="0" className="input" value={salForm.taxDeduction} onChange={(e) => setSalForm({ ...salForm, taxDeduction: e.target.value })} /></div>
              <div className="field"><label>Other / Leave Deductions (₹)</label><input type="number" min="0" className="input" value={salForm.otherDeductions} onChange={(e) => setSalForm({ ...salForm, otherDeductions: e.target.value })} /></div>

              <MasterSelect optionKey="paymentModes" label="Payment Mode" value={salForm.mode} onChange={(val) => setSalForm({ ...salForm, mode: val })} allowEmpty={false} />
              <MasterSelect optionKey="salaryStatuses" label="Payroll Status" value={salForm.status} onChange={(val) => setSalForm({ ...salForm, status: val })} allowEmpty={false} />
              <div className="field"><label>Payment Date</label><input type="date" className="input" value={salForm.paidDate} onChange={(e) => setSalForm({ ...salForm, paidDate: e.target.value })} required /></div>
              <div className="field"><label>Remarks</label><input className="input" placeholder="Bank ref / notes" value={salForm.notes} onChange={(e) => setSalForm({ ...salForm, notes: e.target.value })} /></div>
            </div>

            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <span className="badge">Gross: ₹{computedGross.toLocaleString()}</span>
                <span className="badge badge-warning">Deductions: ₹{computedDeductions.toLocaleString()}</span>
                <span className="badge badge-success">Net Pay: ₹{computedNetPay.toLocaleString()}</span>
              </div>
              <button className="btn btn-primary" type="submit"><Plus size={14} /> Save &amp; Issue Salary Slip</button>
            </div>
          </form>

          {/* Staff Pay Scale Overview */}
          <div className="card stack">
            <div className="row"><Users size={17} color="var(--accent)" /><span className="card-title">Employee Pay Scale &amp; Bank Details ({allEmployees.length})</span></div>
            {allEmployees.length === 0 ? (
              <EmptyState title="No Employees Added Yet" message="Add Teachers or Office Workers in 'Teachers, Students & Staff' to manage salaries." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>ID &amp; Type</th><th>Employee Name</th><th>Dept &amp; Designation</th><th>Bank / A/C / IFSC</th><th>Basic / Actual Pay</th><th>Quick Action</th></tr></thead>
                  <tbody>
                    {allEmployees.map((emp) => (
                      <tr key={emp._refId}>
                        <td><code>{emp._refId}</code><div><span className="badge">{emp._empType}</span></div></td>
                        <td><strong>{buildTitledName(emp)}</strong><div className="card-sub">{emp.phone}</div></td>
                        <td>{emp.dept} • {emp.designation || emp.role}</td>
                        <td><div>{emp.bankName || '—'}</div><div className="card-sub">A/C: {emp.accountNo || '—'} • {emp.ifscNo || '—'}</div></td>
                        <td>Basic: ₹{Number(emp.basicPay || 0).toLocaleString()}<div className="card-sub"><strong>Actual: ₹{Number(emp.actualPay || 0).toLocaleString()}</strong></div></td>
                        <td><button className="btn btn-xs btn-primary" onClick={() => handleSelectEmployee(emp._refId)}>Prepare Slip</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Salary Slips History */}
          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="card-title">Salary Disbursement History ({filteredPayroll.length})</div>
              <div className="row">
                <input className="input" style={{ width: 210 }} placeholder="Search slip, employee, month..." value={salSearch} onChange={(e) => setSalSearch(e.target.value)} />
                <button className="btn btn-sm" onClick={() => exportToCSV('salary-payroll-report.csv', filteredPayroll)}><Download size={13} /> Export CSV</button>
              </div>
            </div>
            {filteredPayroll.length === 0 ? (
              <EmptyState title="No Salary Slips Issued Yet" message="Run monthly payroll or issue an individual salary slip above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Slip &amp; Month</th><th>Employee</th><th>Head &amp; Mode</th><th>Gross / Ded</th><th>Net Pay</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredPayroll.map((p) => (
                      <tr key={p.id}>
                        <td><code>{p.slipNo}</code><div className="card-sub">{p.month} • {p.paidDate}</div></td>
                        <td><strong>{p.employeeName}</strong><div className="card-sub">{p.employeeType} • {p.designation}</div></td>
                        <td>{p.salaryHead}<div className="card-sub">{p.mode}</div></td>
                        <td>₹{Number(p.grossPay).toLocaleString()} / <span style={{ color: 'var(--danger)' }}>-₹{Number(p.totalDeductions).toLocaleString()}</span></td>
                        <td><strong>₹{Number(p.netPay).toLocaleString()}</strong></td>
                        <td><span className={`badge ${p.status === 'Paid' ? 'badge-success' : 'badge-warning'}`}>{p.status}</span></td>
                        <td className="row">
                          <button className="btn btn-xs" onClick={() => printSalarySlip(p)} title="Print Salary Slip"><Printer size={12} /> Slip</button>
                          <button className="btn btn-xs btn-danger" onClick={() => deletePayrollRecord(p.id)}><Trash2 size={12} /></button>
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

      {/* TAB 3: EXPENSES, INCOME & MASTER LEDGER */}
      {subTab === 'ledger' && (
        <div className="stack">
          <form className="card stack" onSubmit={addLedgerEntry}>
            <div className="card-title">Record Institutional Expense / Scholarship / Grant / Vendor Bill / Refund</div>
            <div className="grid-3">
              <MasterSelect optionKey="financeTypes" label="Transaction Type" value={ledForm.type} onChange={(val) => setLedForm({ ...ledForm, type: val })} allowEmpty={false} />
              <MasterSelect optionKey="expenseCategories" label="Category / Account Head" value={ledForm.category} onChange={(val) => setLedForm({ ...ledForm, category: val })} allowEmpty={false} />
              <MasterSelect optionKey="departments" label="Cost Center / Basic Course" value={ledForm.dept} onChange={(val) => setLedForm({ ...ledForm, dept: val })} emptyLabel="Institution-Wide" />
              <div className="field"><label>Payee / Student / Vendor Name *</label><input className="input" value={ledForm.refName} onChange={(e) => setLedForm({ ...ledForm, refName: e.target.value })} required /></div>
              <div className="field"><label>Reference ID / {terms.idLabel}</label><input className="input" placeholder="Optional ID / Bill No" value={ledForm.usnOrId} onChange={(e) => setLedForm({ ...ledForm, usnOrId: e.target.value })} /></div>
              <div className="field"><label>Amount (₹) *</label><input type="number" min="1" className="input" value={ledForm.amount} onChange={(e) => setLedForm({ ...ledForm, amount: e.target.value })} required /></div>
              <div className="field"><label>Date *</label><input type="date" className="input" value={ledForm.date} onChange={(e) => setLedForm({ ...ledForm, date: e.target.value })} required /></div>
              <MasterSelect optionKey="paymentModes" label="Payment Mode" value={ledForm.mode} onChange={(val) => setLedForm({ ...ledForm, mode: val })} allowEmpty={false} />
              <div className="field"><label>Voucher / Receipt No.</label><input className="input" placeholder="Auto if blank" value={ledForm.receiptNo} onChange={(e) => setLedForm({ ...ledForm, receiptNo: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: 'span 3' }}><label>Narration / Remarks</label><input className="input" placeholder="Bill details, approval reference, remarks..." value={ledForm.notes} onChange={(e) => setLedForm({ ...ledForm, notes: e.target.value })} /></div>
            </div>
            <div><button className="btn btn-primary" type="submit"><Plus size={14} /> Save Ledger Entry</button></div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="card-title">Complete Transactions Ledger ({filteredLedger.length})</div>
              <div className="row">
                <input className="input" style={{ width: 200 }} placeholder="Search receipt, name, mode..." value={ledSearch} onChange={(e) => setLedSearch(e.target.value)} />
                <div style={{ minWidth: 190 }}>
                  <MasterSelect optionKey="financeTypes" label="Filter Type" value={ledTypeFilter} onChange={setLedTypeFilter} emptyLabel="All Transaction Types" />
                </div>
              </div>
            </div>
            {filteredLedger.length === 0 ? (
              <EmptyState title="No Ledger Transactions Found" message="Record a fee receipt, salary, or institutional expense above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Receipt / Date</th><th>Type &amp; Category</th><th>Name / ID</th><th>Mode</th><th>Amount</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredLedger.map((f) => {
                      const isInflow = f.type === 'Fee Receipt' || f.type === 'Grant / Other Income';
                      return (
                        <tr key={f.id}>
                          <td><code>{f.receiptNo}</code><div className="card-sub">{f.date}</div></td>
                          <td><span className={`badge ${isInflow ? 'badge-success' : 'badge-warning'}`}>{f.type}</span><div className="card-sub">{f.category || '—'}</div></td>
                          <td><strong>{f.refName}</strong><div className="card-sub">{f.usnOrId || '—'} {f.notes ? `• ${f.notes}` : ''}</div></td>
                          <td>{f.mode}</td>
                          <td><strong style={{ color: isInflow ? 'var(--success)' : 'var(--danger)' }}>{isInflow ? '+' : '-'}₹{Number(f.amount).toLocaleString()}</strong></td>
                          <td className="row">
                            <button className="btn btn-xs" onClick={() => printFeeReceipt(f)} title="Print Receipt / Voucher"><Printer size={12} /></button>
                            <button className="btn btn-xs btn-danger" onClick={() => deleteFinanceRecord(f.id)}><Trash2 size={12} /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT & ANALYTICS */}
      {subTab === 'analytics' && (
        <div className="grid-2">
          <div className="card stack">
            <div className="card-title">Fee Collection by Basic Course</div>
            <BarChart items={courseFeeChart} />
          </div>
          <div className="card stack">
            <div className="card-title">Institutional Cash Flow Breakdown</div>
            <BarChart
              items={[
                { label: 'Student Fees Collected', value: totalFeesCollected, display: `₹${totalFeesCollected.toLocaleString()}`, color: 'var(--success)' },
                { label: 'Pending Student Dues', value: totalPendingFees, display: `₹${totalPendingFees.toLocaleString()}`, color: 'var(--danger)' },
                { label: 'Staff Salaries Paid', value: totalSalariesPaid, display: `₹${totalSalariesPaid.toLocaleString()}`, color: 'var(--warning)' },
                { label: 'Expenses / Scholarships / Refunds', value: totalExpenses, display: `₹${totalExpenses.toLocaleString()}`, color: 'var(--info)' },
                { label: 'Grants / Other Income', value: totalOtherIncome, display: `₹${totalOtherIncome.toLocaleString()}` },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}
