import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Sliders,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Layers,
} from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import { getFacilityOptions } from '../initialData.js';
import {
  ENTITY_META,
  CANONICAL_FIELDS,
  parseExcelFile,
  buildImportPreview,
  downloadExcelTemplate,
  exportCredentialsToExcel,
} from '../excelImportEngine.js';
import { exportDataToExcel } from '../universalExcel.js';
import { Modal, EmptyState, exportToCSV } from './UI.jsx';

export function ExcelImportModal({ open, onClose, initialMode = 'all' }) {
  const { db, updateDb, showToast } = useCampusStore();
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState(initialMode);
  const [parsed, setParsed] = useState(null); // { fileName, sheets }
  const [customMapsBySheet, setCustomMapsBySheet] = useState({});
  const [rowTypeOverrides, setRowTypeOverrides] = useState({});
  const [duplicateMode, setDuplicateMode] = useState('skip'); // skip | update
  const [autoAddOptions, setAutoAddOptions] = useState(true);
  const [showMapper, setShowMapper] = useState(false);
  const [activeMapSheet, setActiveMapSheet] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [importedResult, setImportedResult] = useState(null); // array of imported rows

  useEffect(() => {
    if (open) {
      setMode(initialMode || 'all');
      setParsed(null);
      setCustomMapsBySheet({});
      setRowTypeOverrides({});
      setShowMapper(false);
      setActiveMapSheet('');
      setError('');
      setImportedResult(null);
    }
  }, [open, initialMode]);

  const handleFileSelected = async (file) => {
    if (!file) return;
    setError('');
    setImportedResult(null);
    setBusy(true);
    try {
      const res = await parseExcelFile(file);
      if (!res.sheets.length) {
        setError('No readable data rows were found in this file. Make sure Row 1 contains column headers and Row 2+ contains records.');
        setParsed(null);
        return;
      }
      const maps = {};
      res.sheets.forEach((s) => {
        maps[s.sheetName] = { ...s.autoMap };
      });
      setParsed(res);
      setCustomMapsBySheet(maps);
      setRowTypeOverrides({});
      setActiveMapSheet(res.sheets[0].sheetName);
    } catch (err) {
      setError(`Could not read Excel/CSV file: ${err.message}`);
      setParsed(null);
    } finally {
      setBusy(false);
    }
  };

  const previewRows = useMemo(() => {
    if (!parsed?.sheets?.length) return [];
    return buildImportPreview(parsed.sheets, customMapsBySheet, rowTypeOverrides, mode, db, duplicateMode);
  }, [parsed, customMapsBySheet, rowTypeOverrides, mode, db, duplicateMode]);

  const stats = useMemo(() => {
    const actionable = previewRows.filter((r) => r.status === 'new' || r.status === 'update');
    return {
      total: previewRows.length,
      ready: actionable.length,
      newCount: previewRows.filter((r) => r.status === 'new').length,
      updateCount: previewRows.filter((r) => r.status === 'update').length,
      skipCount: previewRows.filter((r) => r.status === 'skip').length,
      errorCount: previewRows.filter((r) => r.status === 'error').length,
      students: actionable.filter((r) => r.entityType === 'student').length,
      teachers: actionable.filter((r) => r.entityType === 'teacher').length,
      office: actionable.filter((r) => r.entityType === 'office').length,
      workers: actionable.filter((r) => r.entityType === 'worker').length,
    };
  }, [previewRows]);

  const handleConfirmImport = () => {
    const actionable = previewRows.filter((r) => r.status === 'new' || r.status === 'update');
    if (!actionable.length) {
      showToast('No valid rows ready to import.', 'error');
      return;
    }

    updateDb((prev) => {
      let students = [...(prev.students || [])];
      let teachers = [...(prev.teachers || [])];
      let officeWorkers = [...(prev.officeWorkers || [])];
      let collegeWorkers = [...(prev.collegeWorkers || [])];
      let users = [...(prev.users || [])];
      let departments = [...(prev.departments || [])];
      const facOpts = getFacilityOptions(prev);
      const nextHostelBlocks = [...facOpts.hostelBlocks];
      const nextMessUnits = [...facOpts.messUnits];
      const nextBusRoutes = [...facOpts.busRoutes];

      const ensureDept = (code) => {
        const clean = (code || '').trim().toUpperCase();
        if (!clean || ['COLLEGE OFFICE', 'CAMPUS-OPS', 'GEN', 'ADMINISTRATION'].includes(clean)) return;
        if (!departments.some((d) => d.code.toUpperCase() === clean)) {
          departments.push({ id: `DEPT-${Date.now().toString().slice(-4)}-${departments.length}`, code: clean, name: clean });
        }
      };

      const upsertByKey = (arr, keyField, rec) => {
        const idx = arr.findIndex((x) => x[keyField] === rec[keyField]);
        if (idx >= 0) {
          const copy = [...arr];
          copy[idx] = { ...copy[idx], ...rec };
          return copy;
        }
        return [rec, ...arr];
      };

      actionable.forEach((row) => {
        const { entityType, payload, userAccount } = row;
        if (autoAddOptions) {
          ensureDept(payload.dept);
          const hb = payload.hostelBlock || payload.assignedHostelBlock;
          if (hb && !nextHostelBlocks.includes(hb)) nextHostelBlocks.push(hb);
          const mu = payload.messUnit || payload.assignedMessUnit;
          if (mu && !nextMessUnits.includes(mu)) nextMessUnits.push(mu);
          const br = payload.busRoute || payload.assignedBusRoute;
          if (br && !nextBusRoutes.includes(br)) nextBusRoutes.push(br);
        }

        if (entityType === 'student') {
          students = upsertByKey(students, 'usn', payload);
        } else if (entityType === 'teacher') {
          teachers = upsertByKey(teachers, 'id', payload);
        } else if (entityType === 'office') {
          officeWorkers = upsertByKey(officeWorkers, 'id', payload);
        } else if (entityType === 'worker') {
          collegeWorkers = upsertByKey(collegeWorkers, 'id', payload);
        }

        users = [
          ...users.filter((u) => !(u.refId === userAccount.refId && u.portal === userAccount.portal)),
          userAccount,
        ];
      });

      return {
        ...prev,
        students,
        teachers,
        officeWorkers,
        collegeWorkers,
        users,
        departments,
        masterSettings: autoAddOptions
          ? {
              ...prev.masterSettings,
              facilityOptions: {
                ...facOpts,
                hostelBlocks: nextHostelBlocks,
                messUnits: nextMessUnits,
                busRoutes: nextBusRoutes,
              },
            }
          : prev.masterSettings,
      };
    }, `Imported ${actionable.length} record(s) with auto-generated IDs, Codes, Emails & Passwords!`);

    setImportedResult(actionable);
  };

  const copyAllImportedCredentials = () => {
    if (!importedResult?.length) return;
    const text = importedResult
      .map(
        (r, i) =>
          `${i + 1}. [${ENTITY_META[r.entityType]?.label}] ${r.name} | ID: ${r.idNumber} | Code: ${r.memberCode} | Email: ${r.email} | Pass: ${r.password}`
      )
      .join('\n');
    navigator.clipboard?.writeText(text);
    showToast(`Copied credentials for ${importedResult.length} member(s)!`);
  };

  const exportImportedCsv = () => {
    if (!importedResult?.length) return;
    exportToCSV(
      `imported-credentials-${new Date().toISOString().slice(0, 10)}.csv`,
      importedResult.map((r, i) => ({
        Sl_No: i + 1,
        Type: ENTITY_META[r.entityType]?.label || r.entityType,
        ID_Number: r.idNumber,
        Member_Code: r.memberCode,
        Name: r.name,
        Department_Or_Unit: r.deptOrUnit,
        Role_Or_Semester: r.roleOrSem,
        Official_Email: r.email,
        Default_Password: r.password,
        Phone: r.phone || '',
      }))
    );
  };

  const modeTitle = {
    all: 'All-in-One Smart Excel Import (Students, Teachers & HOD, Office & College Workers)',
    student: 'Import Students Admission from Excel (.xlsx / .csv)',
    teacher: 'Import Teachers & HOD from Excel (.xlsx / .csv)',
    office: 'Import Office Workers from Excel (.xlsx / .csv)',
    worker: 'Import College Workers from Excel (.xlsx / .csv)',
  }[mode] || 'Import from Excel';

  const currentMapSheetObj = parsed?.sheets?.find((s) => s.sheetName === activeMapSheet) || parsed?.sheets?.[0];

  return (
    <Modal open={open} onClose={onClose} title={modeTitle} boxClassName="modal-box-wide">
      <div className="stack">
        {/* POST-IMPORT CREDENTIALS HANDOVER VIEW */}
        {importedResult ? (
          <div className="stack">
            <div className="alert-panel alert-success">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row">
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>Successfully Imported {importedResult.length} Member(s)!</strong>
                    <div className="card-sub">
                      Unique ID Numbers, Codes, Official College Emails &amp; Default Passwords have been auto-fetched &amp; activated across all portals.
                    </div>
                  </div>
                </div>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => exportCredentialsToExcel(importedResult, db.masterSettings.institutionName || 'Campus')}
                  >
                    <Download size={13} /> Download Credentials Excel (.xlsx)
                  </button>
                  <button type="button" className="btn btn-sm" onClick={exportImportedCsv}>
                    <Download size={13} /> CSV
                  </button>
                  <button type="button" className="btn btn-sm" onClick={copyAllImportedCredentials}>
                    <Copy size={13} /> Copy All
                  </button>
                </div>
              </div>
            </div>

            <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Portal Type</th>
                    <th>ID &amp; Code</th>
                    <th>Full Name</th>
                    <th>Dept / Role / Sem</th>
                    <th>Official Login Email</th>
                    <th>Default Password</th>
                  </tr>
                </thead>
                <tbody>
                  {importedResult.map((r, i) => (
                    <tr key={`done-${r.rowKey}`}>
                      <td>{i + 1}</td>
                      <td><span className={`badge ${ENTITY_META[r.entityType]?.badge || ''}`}>{ENTITY_META[r.entityType]?.label}</span></td>
                      <td><code>{r.idNumber}</code><div className="card-sub">{r.memberCode}</div></td>
                      <td><strong>{r.name}</strong><div className="card-sub">{r.phone || '—'}</div></td>
                      <td>{r.deptOrUnit}<div className="card-sub">{r.roleOrSem}</div></td>
                      <td><strong>{r.email}</strong></td>
                      <td><code>{r.password}</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn"
                onClick={() => { setImportedResult(null); setParsed(null); }}
              >
                Import Another File
              </button>
              <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <>
            {/* MODE SWITCHER & TEMPLATE DOWNLOAD BAR */}
            <div className="emp-section stack" style={{ gap: 10 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row" style={{ gap: 6 }}>
                  {[
                    { id: 'all', label: 'All-in-One Auto-Detect' },
                    { id: 'student', label: 'Students' },
                    { id: 'teacher', label: 'Teachers & HOD' },
                    { id: 'office', label: 'Office Workers' },
                    { id: 'worker', label: 'College Workers' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`btn btn-sm ${mode === m.id ? 'btn-primary' : ''}`}
                      onClick={() => { setMode(m.id); setRowTypeOverrides({}); }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-success"
                  onClick={() => downloadExcelTemplate(mode, db)}
                >
                  <Download size={13} /> Download {mode === 'all' ? 'All-in-One' : ENTITY_META[mode]?.label} Excel Template (.xlsx)
                </button>
              </div>
              <div className="card-sub">
                {mode === 'all'
                  ? 'Upload ANY multi-sheet workbook (Students / Teachers / Office / College Workers) OR a single combined sheet with a Record Type / Role / Designation column — every row is auto-classified and assigned unique ID, Code, Official Email & Default Password.'
                  : `Upload our ${ENTITY_META[mode]?.label} Excel template OR any existing college Excel/CSV sheet — columns auto-map and missing IDs, Codes, Emails & Passwords auto-generate.`}
              </div>
            </div>

            {/* DRAG & DROP / FILE UPLOAD ZONE */}
            <div
              className={`excel-dropzone ${dragOver ? 'drag-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileSelected(f);
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <FileSpreadsheet size={28} color="var(--accent)" />
              <div>
                <strong>{busy ? 'Reading Excel workbook...' : parsed ? `Loaded: ${parsed.fileName} (${parsed.sheets.length} sheet(s), ${previewRows.length} row(s))` : 'Click to Browse or Drag & Drop Excel / CSV File Here'}</strong>
                <div className="card-sub">Supports .xlsx, .xls, .csv, .ods — Click here to choose a different file anytime</div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.ods"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelected(f);
                  e.target.value = '';
                }}
              />
            </div>

            {error && (
              <div className="alert-panel alert-danger">
                <div className="row"><AlertTriangle size={16} /><span>{error}</span></div>
              </div>
            )}

            {/* PREVIEW & COLUMN MAPPER */}
            {parsed && previewRows.length > 0 && (
              <div className="stack">
                {/* Summary & Import Options */}
                <div className="row" style={{ justifyContent: 'space-between', padding: '10px 12px', borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="badge badge-success">Ready: {stats.ready}</span>
                    {stats.students > 0 && <span className="badge badge-info">Students: {stats.students}</span>}
                    {stats.teachers > 0 && <span className="badge badge-success">Teachers: {stats.teachers}</span>}
                    {stats.office > 0 && <span className="badge badge-warning">Office: {stats.office}</span>}
                    {stats.workers > 0 && <span className="badge">College Workers: {stats.workers}</span>}
                    {stats.skipCount > 0 && <span className="badge badge-warning">Skipped: {stats.skipCount}</span>}
                    {stats.errorCount > 0 && <span className="badge badge-danger">Errors: {stats.errorCount}</span>}
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <select
                      className="select"
                      style={{ width: 175, padding: '5px 8px', fontSize: 12 }}
                      value={duplicateMode}
                      onChange={(e) => setDuplicateMode(e.target.value)}
                    >
                      <option value="skip">Duplicates: Skip Existing</option>
                      <option value="update">Duplicates: Update Existing</option>
                    </select>
                    <label className="row" style={{ fontSize: 12, cursor: 'pointer' }}>
                      <input type="checkbox" checked={autoAddOptions} onChange={(e) => setAutoAddOptions(e.target.checked)} />
                      <span>Auto-add new Depts/Routes</span>
                    </label>
                    <button type="button" className="btn btn-sm" onClick={() => setShowMapper((p) => !p)}>
                      <Sliders size={13} /> Column Mapper {showMapper ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                  </div>
                </div>

                {/* OPTIONAL INTERACTIVE COLUMN MAPPER (FOR CUSTOM / DIFFERENT EXCEL SHEETS) */}
                {showMapper && currentMapSheetObj && (
                  <div className="emp-section stack" style={{ gap: 10 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>Smart Column Mapping — Remap Any Non-Standard Excel Header</strong>
                      {parsed.sheets.length > 1 && (
                        <div className="row">
                          {parsed.sheets.map((s) => (
                            <button
                              key={s.sheetName}
                              type="button"
                              className={`btn btn-sm ${activeMapSheet === s.sheetName ? 'btn-primary' : ''}`}
                              onClick={() => setActiveMapSheet(s.sheetName)}
                            >
                              {s.sheetName}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="grid-3">
                      {currentMapSheetObj.headers.map((h) => {
                        const mappedKey = customMapsBySheet[currentMapSheetObj.sheetName]?.[h] || '__ignore__';
                        return (
                          <div key={h} className="field">
                            <label>Excel Column: <code>{h}</code></label>
                            <select
                              className="select"
                              style={{ padding: '5px 8px', fontSize: 12 }}
                              value={mappedKey}
                              onChange={(e) =>
                                setCustomMapsBySheet((prev) => ({
                                  ...prev,
                                  [currentMapSheetObj.sheetName]: {
                                    ...(prev[currentMapSheetObj.sheetName] || {}),
                                    [h]: e.target.value,
                                  },
                                }))
                              }
                            >
                              <option value="__ignore__">— Ignore Column —</option>
                              {CANONICAL_FIELDS.map((cf) => (
                                <option key={cf.key} value={cf.key}>{cf.label}</option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* LIVE PREVIEW TABLE WITH AUTO-GENERATED CREDENTIALS */}
                <div className="table-wrap" style={{ maxHeight: 340, overflowY: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Target Type</th>
                        <th>Full Name &amp; Phone</th>
                        <th>Dept / Role / Sem</th>
                        <th>Auto-Fetched ID &amp; Code</th>
                        <th>Auto-Fetched Email &amp; Pass</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((r) => (
                        <tr key={r.rowKey}>
                          <td>{r.rowNo}<div className="card-sub" style={{ fontSize: 10 }}>{r.sheetName.slice(0, 10)}</div></td>
                          <td>
                            <select
                              className="select"
                              style={{ padding: '4px 6px', fontSize: 12, minWidth: 128 }}
                              value={r.entityType}
                              onChange={(e) => setRowTypeOverrides((p) => ({ ...p, [r.rowKey]: e.target.value }))}
                            >
                              <option value="student">Student</option>
                              <option value="teacher">Teacher &amp; HOD</option>
                              <option value="office">Office Worker</option>
                              <option value="worker">College Worker</option>
                            </select>
                          </td>
                          <td>
                            <strong>{r.name || '—'}</strong>
                            <div className="card-sub">{r.phone || '—'}</div>
                          </td>
                          <td>
                            <div>{r.deptOrUnit || '—'}</div>
                            <div className="card-sub">{r.roleOrSem || '—'} • {r.facilitySummary || ''}</div>
                          </td>
                          <td>
                            {r.idNumber ? (
                              <>
                                <code>{r.idNumber}</code>
                                <div className="card-sub">{r.memberCode}</div>
                              </>
                            ) : '—'}
                          </td>
                          <td>
                            {r.email ? (
                              <>
                                <div style={{ fontSize: 12 }}><strong>{r.email}</strong></div>
                                <div className="card-sub">Pass: <code>{r.password}</code></div>
                              </>
                            ) : '—'}
                          </td>
                          <td>
                            <span className={`badge ${r.status === 'new' ? 'badge-success' : r.status === 'update' ? 'badge-info' : r.status === 'skip' ? 'badge-warning' : 'badge-danger'}`}>
                              {r.status === 'new' ? 'New' : r.status === 'update' ? 'Update' : r.status === 'skip' ? 'Skip' : 'Error'}
                            </span>
                            {r.status !== 'new' && <div className="card-sub" style={{ fontSize: 11 }}>{r.reason}</div>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="card-sub">
                    All credentials shown above are unique and will activate login immediately on import.
                  </span>
                  <div className="row">
                    <button type="button" className="btn" onClick={() => { setParsed(null); setError(''); }}>
                      <RefreshCw size={13} /> Clear
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={stats.ready === 0}
                      onClick={handleConfirmImport}
                    >
                      <Upload size={14} /> Confirm Import ({stats.ready} Record{stats.ready === 1 ? '' : 's'})
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

/**
 * Reusable Excel Import & Template Strip for any People tab (Students, Teachers, Office, College Workers, or All-in-One)
 */
export function ExcelActionStrip({ mode = 'all', onOpenImport }) {
  const { db, showToast } = useCampusStore();
  const isAll = mode === 'all';
  const label = isAll ? 'All-in-One Smart Excel Import & Export' : `${ENTITY_META[mode]?.plural || ''} Bulk Excel Import & Export`;

  const handleExportExcel = () => {
    const mapStudent = (s) => ({
      'Record Type': 'Student',
      'ID Number': s.idNumber || s.usn,
      'Member Code': s.memberCode || '',
      'Name': s.name,
      'Department': s.dept || '',
      'Semester': s.semester || '',
      'Phone': s.phone || '',
      'Official Email': s.email || '',
      'Default Password': s.password || '',
      'Hostel': s.requiresHostel ? `${s.hostelBlock || 'Yes'} ${s.hostelRoomNo || ''}`.trim() : 'No',
      'Mess': s.requiresMess ? `${s.messUnit || 'Yes'} (${s.mealPreference || ''})` : 'No',
      'Bus': s.requiresBus ? `${s.busRoute || 'Yes'} ${s.busVehicle || ''}`.trim() : 'No',
      'Fee Total': s.feeTotal ?? 0,
      'Fee Paid': s.feePaid ?? 0,
      'Status': s.isActive === false ? 'Inactive' : 'Active',
    });
    const mapEmp = (typeLabel) => (x) => ({
      'Record Type': typeLabel,
      'ID Number': x.idNumber || x.id,
      'Member Code': x.memberCode || '',
      'Name': x.name,
      'Department / Unit': x.dept || x.assignedHostelBlock || x.assignedMessUnit || x.assignedBusRoute || '',
      'Roles / Designation': (x.roles?.length ? x.roles.join(', ') : (x.designation || x.role || '')),
      'Phone': x.phone || '',
      'Official Email': x.email || '',
      'Default Password': x.password || '',
      'Shift / Category': x.workerShift || x.staffCategory || '',
      'Actual Pay': x.actualPay ?? '',
      'Status': x.isActive === false ? 'Inactive' : 'Active',
    });

    let rows = [];
    if (mode === 'student') rows = (db.students || []).map(mapStudent);
    else if (mode === 'teacher') rows = (db.teachers || []).map(mapEmp('Teacher'));
    else if (mode === 'office') rows = (db.officeWorkers || []).map(mapEmp('Office Worker'));
    else if (mode === 'worker') rows = (db.collegeWorkers || []).map(mapEmp('College Worker'));
    else {
      rows = [
        ...(db.students || []).map(mapStudent),
        ...(db.teachers || []).map(mapEmp('Teacher')),
        ...(db.officeWorkers || []).map(mapEmp('Office Worker')),
        ...(db.collegeWorkers || []).map(mapEmp('College Worker')),
      ];
    }

    if (!rows.length) {
      showToast('No records available to export yet.', 'error');
      return;
    }
    const slug = (db.masterSettings?.institutionCode || 'CAMPUS').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    exportDataToExcel(`${slug}-${mode}-directory-${new Date().toISOString().slice(0, 10)}.xlsx`, rows, mode === 'all' ? 'All_Members' : ENTITY_META[mode]?.plural || 'Export');
    showToast(`Exported ${rows.length} record(s) to Excel (.xlsx)!`);
  };

  return (
    <div className={`card excel-strip ${isAll ? 'excel-strip-all' : ''}`}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
        <div className="row" style={{ gap: 10, minWidth: 0 }}>
          {isAll ? <Layers size={18} color="var(--accent)" /> : <FileSpreadsheet size={18} color="var(--accent)" />}
          <div style={{ minWidth: 0 }}>
            <strong style={{ fontSize: 13.5 }}>{label}</strong>
            <div className="card-sub">
              {isAll
                ? 'Upload ONE Excel workbook (multi-sheet or combined) to auto-add Students, Teachers & HOD, Office Workers & College Workers with auto-fetched IDs, Codes, Emails & Passwords.'
                : `Download the Required Format (.xlsx), import any ${ENTITY_META[mode]?.label} Excel/CSV sheet, or export current records to Excel.`}
            </div>
          </div>
        </div>
        <div className="row" style={{ flexShrink: 0 }}>
          <button type="button" className="btn btn-sm" onClick={() => downloadExcelTemplate(mode, db)}>
            <Download size={13} /> {isAll ? 'All-in-One Required Format (.xlsx)' : 'Required Format (.xlsx)'}
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => onOpenImport(mode)}>
            <Upload size={13} /> {isAll ? 'All-in-One Import Excel' : 'Import Excel'}
          </button>
          <button type="button" className="btn btn-sm" onClick={handleExportExcel}>
            <FileSpreadsheet size={13} /> Export Excel
          </button>
        </div>
      </div>
    </div>
  );
}
