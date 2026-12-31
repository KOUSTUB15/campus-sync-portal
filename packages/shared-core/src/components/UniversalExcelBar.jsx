import React, { useState, useMemo, useRef } from 'react';
import { FileSpreadsheet, Upload, Download, CheckCircle2, AlertTriangle, Sliders, ChevronDown, ChevronUp } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getUniversalSchemas,
  downloadUniversalTemplate,
  exportUniversalExcel,
  parseUniversalExcel,
} from '../universalExcelEngine.js';
import { Modal } from './UI.jsx';

/**
 * Drop-in toolbar for ANY section across the portals providing:
 * 1. Required Format (.xlsx) button
 * 2. Import Excel (.xlsx / .csv) modal with live preview & column mapper
 * 3. Export Excel (.xlsx) button
 */
export function UniversalExcelBar({
  datasetKey,
  label = '',
  customExportRows = null,
  onAfterImport = null,
  compact = false,
}) {
  const { db, updateDb, showToast } = useCampusStore();
  const schemas = useMemo(() => getUniversalSchemas(db), [db]);
  const schema = schemas[datasetKey];

  const [open, setOpen] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [colMap, setColMap] = useState({});
  const [showMapper, setShowMapper] = useState(false);
  const [dupMode, setDupMode] = useState('skip'); // skip | replace
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  if (!schema) return null;

  const existingRecords = Array.isArray(customExportRows) ? customExportRows : (db?.[schema.dbField] || []);

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    try {
      const res = await parseUniversalExcel(file, datasetKey, db);
      setParsed(res);
      setColMap(res.autoMap);
    } catch (err) {
      setError(err.message);
      setParsed(null);
    }
  };

  const previewRows = useMemo(() => {
    if (!parsed?.rawRows?.length) return [];
    const existingKeys = new Set((db?.[schema.dbField] || []).map((rec) => schema.dedupeKey(rec)));
    const batchKeys = new Set();

    return parsed.rawRows.map((raw, idx) => {
      const mapped = {};
      Object.entries(colMap).forEach(([excelCol, field]) => {
        if (!field || field === '__ignore__') return;
        mapped[field] = raw[excelCol];
      });

      const missingReq = schema.columns.filter((c) => c.required && !String(mapped[c.field] ?? '').trim());
      if (missingReq.length > 0) {
        return {
          idx: idx + 1,
          status: 'error',
          reason: `Missing ${missingReq.map((c) => c.header).join(', ')}`,
          record: null,
        };
      }

      const record = schema.buildRecord(mapped, db);
      const dk = schema.dedupeKey(record);
      const isDup = existingKeys.has(dk) || batchKeys.has(dk);
      batchKeys.add(dk);

      if (isDup && dupMode === 'skip') {
        return { idx: idx + 1, status: 'skip', reason: 'Duplicate entry', record };
      }
      return { idx: idx + 1, status: isDup ? 'update' : 'new', reason: isDup ? 'Will update existing' : 'Ready', record };
    });
  }, [parsed, colMap, db, schema, dupMode]);

  const readyRows = previewRows.filter((r) => r.status === 'new' || r.status === 'update');

  const handleConfirmImport = () => {
    if (!readyRows.length) {
      showToast('No valid rows ready to import.', 'error');
      return;
    }
    updateDb((prev) => {
      let arr = [...(prev[schema.dbField] || [])];
      const existingByKey = new Map(arr.map((rec, i) => [schema.dedupeKey(rec), i]));

      readyRows.forEach(({ record }) => {
        const dk = schema.dedupeKey(record);
        if (existingByKey.has(dk)) {
          const pos = existingByKey.get(dk);
          arr[pos] = { ...arr[pos], ...record, id: arr[pos].id };
        } else {
          arr = [record, ...arr];
        }
      });

      // Keep finance student feePaid updated if importing financeRecords
      let nextStudents = prev.students;
      if (schema.dbField === 'financeRecords') {
        readyRows.forEach(({ record }) => {
          if (record.type === 'Fee Receipt' && record.usnOrId) {
            nextStudents = nextStudents.map((s) =>
              (s.usn || '').toUpperCase() === record.usnOrId.toUpperCase()
                ? { ...s, feePaid: (Number(s.feePaid) || 0) + (Number(record.amount) || 0) }
                : s
            );
          }
        });
      }

      return { ...prev, [schema.dbField]: arr, students: nextStudents };
    }, `Imported ${readyRows.length} ${schema.title} record(s) from Excel!`);

    if (onAfterImport) onAfterImport(readyRows.map((r) => r.record));
    setOpen(false);
    setParsed(null);
    setError('');
  };

  const handleExport = () => {
    const ok = exportUniversalExcel(datasetKey, db, customExportRows);
    if (!ok) showToast(`No ${schema.title} records to export yet.`, 'error');
  };

  return (
    <>
      {compact ? (
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn-sm" onClick={() => downloadUniversalTemplate(datasetKey, db)} title="Download Required Excel Format">
            <Download size={13} /> Required Format
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => { setOpen(true); setParsed(null); setError(''); }}>
            <Upload size={13} /> Import Excel
          </button>
          <button type="button" className="btn btn-sm" disabled={!existingRecords.length} onClick={handleExport}>
            <FileSpreadsheet size={13} /> Export Excel ({existingRecords.length})
          </button>
        </div>
      ) : (
        <div className="card excel-strip">
          <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
            <div className="row" style={{ gap: 9, minWidth: 0 }}>
              <FileSpreadsheet size={17} color="var(--accent)" />
              <div style={{ minWidth: 0 }}>
                <strong style={{ fontSize: 13.5 }}>{label || `${schema.title} — Excel Import / Export`}</strong>
                <div className="card-sub">Download the required .xlsx format template, bulk import any Excel/CSV sheet, or export current records to Excel.</div>
              </div>
            </div>
            <div className="row" style={{ flexShrink: 0, gap: 6 }}>
              <button type="button" className="btn btn-sm" onClick={() => downloadUniversalTemplate(datasetKey, db)}>
                <Download size={13} /> Required Format (.xlsx)
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => { setOpen(true); setParsed(null); setError(''); }}>
                <Upload size={13} /> Import Excel
              </button>
              <button type="button" className="btn btn-sm" disabled={!existingRecords.length} onClick={handleExport}>
                <FileSpreadsheet size={13} /> Export Excel ({existingRecords.length})
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`Import Excel — ${schema.title}`} boxClassName="modal-box-wide">
        <div className="stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="card-sub">Required columns: <strong>{schema.columns.filter((c) => c.required).map((c) => c.header).join(', ')}</strong></span>
            <button type="button" className="btn btn-sm btn-success" onClick={() => downloadUniversalTemplate(datasetKey, db)}>
              <Download size={13} /> Download Required Format (.xlsx)
            </button>
          </div>

          <div
            className={`excel-dropzone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            onClick={() => fileRef.current?.click()}
          >
            <FileSpreadsheet size={26} color="var(--accent)" />
            <strong>{parsed ? `Loaded: ${parsed.fileName} (${parsed.rawRows.length} rows)` : 'Click to Browse or Drag & Drop Excel / CSV File'}</strong>
            <div className="card-sub">Supports .xlsx, .xls, .csv, .ods</div>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv,.ods"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = '';
              }}
            />
          </div>

          {error && (
            <div className="alert-panel alert-danger">
              <div className="row"><AlertTriangle size={15} /><span>{error}</span></div>
            </div>
          )}

          {parsed && previewRows.length > 0 && (
            <div className="stack">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row">
                  <span className="badge badge-success">Ready: {readyRows.length}</span>
                  <span className="badge badge-warning">Skip: {previewRows.filter((r) => r.status === 'skip').length}</span>
                  <span className="badge badge-danger">Error: {previewRows.filter((r) => r.status === 'error').length}</span>
                </div>
                <div className="row">
                  <select className="select" style={{ width: 170, padding: '5px 8px', fontSize: 12 }} value={dupMode} onChange={(e) => setDupMode(e.target.value)}>
                    <option value="skip">Duplicates: Skip</option>
                    <option value="replace">Duplicates: Update</option>
                  </select>
                  <button type="button" className="btn btn-sm" onClick={() => setShowMapper((p) => !p)}>
                    <Sliders size={13} /> Map Columns {showMapper ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                </div>
              </div>

              {showMapper && (
                <div className="emp-section grid-3">
                  {parsed.headers.map((h) => (
                    <div key={h} className="field">
                      <label>Excel Col: <code>{h}</code></label>
                      <select
                        className="select"
                        style={{ padding: '5px 8px', fontSize: 12 }}
                        value={colMap[h] || '__ignore__'}
                        onChange={(e) => setColMap((p) => ({ ...p, [h]: e.target.value }))}
                      >
                        <option value="__ignore__">— Ignore —</option>
                        {schema.columns.map((c) => <option key={c.field} value={c.field}>{c.header}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              )}

              <div className="table-wrap" style={{ maxHeight: 300, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      {schema.columns.slice(0, 5).map((c) => <th key={c.field}>{c.header}</th>)}
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.slice(0, 60).map((r) => (
                      <tr key={r.idx}>
                        <td>{r.idx}</td>
                        {schema.columns.slice(0, 5).map((c) => {
                          let val = r.record?.[c.field];
                          if (c.field === 'facultyRef') val = r.record?.facultyName;
                          if (c.field === 'subjectCode') val = r.record?.subjectName;
                          if (c.field === 'invigilator') val = r.record?.invigilatorName;
                          if (Array.isArray(val)) val = val.join(', ');
                          return <td key={c.field}>{val ?? '—'}</td>;
                        })}
                        <td>
                          <span className={`badge ${r.status === 'new' ? 'badge-success' : r.status === 'update' ? 'badge-info' : r.status === 'skip' ? 'badge-warning' : 'badge-danger'}`}>
                            {r.status}
                          </span>
                          {r.status !== 'new' && <div className="card-sub" style={{ fontSize: 11 }}>{r.reason}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
                <button type="button" className="btn btn-primary" disabled={!readyRows.length} onClick={handleConfirmImport}>
                  <CheckCircle2 size={14} /> Confirm Import ({readyRows.length})
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
