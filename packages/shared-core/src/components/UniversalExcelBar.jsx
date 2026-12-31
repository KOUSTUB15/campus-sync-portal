import React, { useState, useRef } from 'react';
import { FileSpreadsheet, Upload, Download, Sliders, ChevronDown, ChevronUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  exportDataToExcel,
  downloadGenericExcelTemplate,
  parseGenericExcelFile,
} from '../universalExcel.js';
import { Modal } from './UI.jsx';

/**
 * Reusable Excel Action Bar for ANY section across all portals:
 * - Required Format (.xlsx) button
 * - Import Excel (.xlsx / .csv) button with drag-and-drop, column mapper & preview
 * - Export Excel (.xlsx) button
 */
export function UniversalExcelBar({
  title = 'Excel Import / Export',
  fileBaseName = 'Campus-Data',
  sheetName = 'Data',
  columns = [],
  sampleRows = [],
  exportRows = [],
  onImportRows,
  compact = false,
}) {
  const { showToast } = useCampusStore();
  const fileRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [colMap, setColMap] = useState({});
  const [showMapper, setShowMapper] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    setErr('');
    try {
      const res = await parseGenericExcelFile(file, columns);
      if (!res.rawRows.length) {
        setErr('No data rows found. Make sure Row 1 has headers and Row 2+ has records.');
        setParsed(null);
        return;
      }
      setParsed(res);
      setColMap(res.autoMap);
    } catch (e) {
      setErr(`Failed to read file: ${e.message}`);
      setParsed(null);
    }
  };

  const mappedRows = (() => {
    if (!parsed?.rawRows?.length) return [];
    return parsed.rawRows.map((raw, idx) => {
      const rec = {};
      Object.entries(colMap).forEach(([excelCol, fieldKey]) => {
        if (fieldKey && fieldKey !== '__ignore__') {
          rec[fieldKey] = raw[excelCol] ?? '';
        }
      });
      const missingReq = columns.filter((c) => c.required && !String(rec[c.key] ?? '').trim());
      return { _rowNo: idx + 1, _valid: missingReq.length === 0, _missing: missingReq.map((m) => m.label), ...rec };
    });
  })();

  const validRows = mappedRows.filter((r) => r._valid);

  const confirmImport = () => {
    if (!validRows.length) {
      showToast('No valid rows to import.', 'error');
      return;
    }
    const cleanRows = validRows.map(({ _rowNo, _valid, _missing, ...rest }) => rest);
    onImportRows?.(cleanRows);
    setParsed(null);
    setOpen(false);
  };

  const handleExport = () => {
    if (!exportRows || !exportRows.length) {
      showToast('No records available to export yet.', 'error');
      return;
    }
    exportDataToExcel(`${fileBaseName}-${new Date().toISOString().slice(0, 10)}.xlsx`, exportRows, sheetName);
    showToast(`Exported ${exportRows.length} row(s) to Excel (.xlsx)!`);
  };

  return (
    <>
      {compact ? (
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn-sm" onClick={() => downloadGenericExcelTemplate(fileBaseName, sheetName, columns, sampleRows)}>
            <Download size={13} /> Required Format (.xlsx)
          </button>
          {onImportRows && (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => { setParsed(null); setErr(''); setOpen(true); }}>
              <Upload size={13} /> Import Excel
            </button>
          )}
          <button type="button" className="btn btn-sm" disabled={!exportRows?.length} onClick={handleExport}>
            <FileSpreadsheet size={13} /> Export Excel
          </button>
        </div>
      ) : (
        <div className="card excel-strip">
          <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
            <div className="row" style={{ gap: 9 }}>
              <FileSpreadsheet size={17} color="var(--accent)" />
              <div>
                <strong style={{ fontSize: 13 }}>{title}</strong>
                <div className="card-sub">Download the Required Format (.xlsx), upload any Excel/CSV sheet to bulk-add, or export current data to Excel.</div>
              </div>
            </div>
            <div className="row" style={{ flexShrink: 0 }}>
              <button type="button" className="btn btn-sm" onClick={() => downloadGenericExcelTemplate(fileBaseName, sheetName, columns, sampleRows)}>
                <Download size={13} /> Required Format (.xlsx)
              </button>
              {onImportRows && (
                <button type="button" className="btn btn-sm btn-primary" onClick={() => { setParsed(null); setErr(''); setOpen(true); }}>
                  <Upload size={13} /> Import Excel
                </button>
              )}
              <button type="button" className="btn btn-sm" disabled={!exportRows?.length} onClick={handleExport}>
                <FileSpreadsheet size={13} /> Export Excel ({exportRows?.length || 0})
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`${title} — Import Excel (.xlsx / .csv)`} boxClassName="modal-box-wide">
        <div className="stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="card-sub">Upload our Required Format or any existing Excel/CSV sheet — columns auto-map and can be adjusted below.</span>
            <button type="button" className="btn btn-sm btn-success" onClick={() => downloadGenericExcelTemplate(fileBaseName, sheetName, columns, sampleRows)}>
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
            <FileSpreadsheet size={24} color="var(--accent)" />
            <strong>{parsed ? `Loaded: ${parsed.fileName} (${parsed.rawRows.length} rows)` : 'Click to Browse or Drag & Drop Excel / CSV File'}</strong>
            <span className="card-sub">Supports .xlsx, .xls, .csv, .ods</span>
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

          {err && (
            <div className="alert-panel alert-danger">
              <div className="row"><AlertTriangle size={15} /><span>{err}</span></div>
            </div>
          )}

          {parsed && mappedRows.length > 0 && (
            <div className="stack">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row">
                  <span className="badge badge-success">Valid: {validRows.length}</span>
                  {mappedRows.length - validRows.length > 0 && (
                    <span className="badge badge-danger">Missing Required: {mappedRows.length - validRows.length}</span>
                  )}
                </div>
                <button type="button" className="btn btn-sm" onClick={() => setShowMapper((p) => !p)}>
                  <Sliders size={13} /> Column Mapper {showMapper ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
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
                        {columns.map((c) => <option key={c.key} value={c.key}>{c.label}{c.required ? ' *' : ''}</option>)}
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
                      {columns.slice(0, 6).map((c) => <th key={c.key}>{c.label}</th>)}
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mappedRows.slice(0, 100).map((r) => (
                      <tr key={r._rowNo}>
                        <td>{r._rowNo}</td>
                        {columns.slice(0, 6).map((c) => <td key={c.key}>{r[c.key] || '—'}</td>)}
                        <td>
                          {r._valid
                            ? <span className="badge badge-success"><CheckCircle2 size={11} /> Ready</span>
                            : <span className="badge badge-danger">Missing: {r._missing.join(', ')}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={() => setParsed(null)}>Clear</button>
                <button type="button" className="btn btn-primary" disabled={!validRows.length} onClick={confirmImport}>
                  <Upload size={14} /> Import {validRows.length} Record(s)
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
