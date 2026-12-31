import * as XLSX from 'xlsx';

function normH(h) {
  return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanCell(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return v.toISOString().slice(0, 10);
  }
  return String(v).trim();
}

/**
 * Exports any array of objects as a formatted Excel (.xlsx) workbook with auto column widths.
 */
export function exportDataToExcel(filename, rows, sheetName = 'Data') {
  if (!rows || !rows.length) return;
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  const keys = Object.keys(rows[0] || {});
  ws['!cols'] = keys.map((k) => {
    const maxLen = Math.max(
      k.length,
      ...rows.slice(0, 50).map((r) => String(r[k] ?? '').length)
    );
    return { wch: Math.max(14, Math.min(38, maxLen + 4)) };
  });
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || 'Data');
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, safeName);
}

/**
 * Downloads a Required Format (.xlsx) template containing sample row(s) + Instructions sheet.
 */
export function downloadGenericExcelTemplate(fileBaseName, sheetName, columns, sampleRows = []) {
  const sample = sampleRows.length
    ? sampleRows
    : [
        columns.reduce((acc, col) => {
          acc[col.label] = col.sample ?? '';
          return acc;
        }, {}),
      ];

  const instructions = [
    { Step: '1', Column: 'Required Format', Details: 'Keep the header row (Row 1) and replace the sample row(s) with your data, or upload any existing Excel/CSV sheet and remap columns in the preview.' },
    ...columns.map((c, idx) => ({
      Step: String(idx + 2),
      Column: c.label + (c.required ? ' (Required)' : ' (Optional)'),
      Details: c.hint || `Example: ${c.sample ?? '—'}`,
    })),
  ];

  const wb = XLSX.utils.book_new();
  const wsData = XLSX.utils.json_to_sheet(sample);
  wsData['!cols'] = Object.keys(sample[0] || {}).map((k) => ({ wch: Math.max(16, Math.min(34, k.length + 6)) }));
  XLSX.utils.book_append_sheet(wb, wsData, (sheetName || 'Template').slice(0, 31));

  const wsInst = XLSX.utils.json_to_sheet(instructions);
  wsInst['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 68 }];
  XLSX.utils.book_append_sheet(wb, wsInst, 'Instructions');

  const safeName = fileBaseName.endsWith('.xlsx') ? fileBaseName : `${fileBaseName}-Required-Format.xlsx`;
  XLSX.writeFile(wb, safeName);
}

/**
 * Parses an Excel/CSV file for generic entity import and auto-maps headers against column definitions.
 */
export async function parseGenericExcelFile(file, columns) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const targetSheetName = wb.SheetNames.find((n) => !/instruction|readme|guide|help/i.test(n)) || wb.SheetNames[0];
  if (!targetSheetName) return { fileName: file.name, headers: [], autoMap: {}, rawRows: [] };

  const ws = wb.Sheets[targetSheetName];
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!matrix || matrix.length < 2) return { fileName: file.name, headers: [], autoMap: {}, rawRows: [] };

  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(5, matrix.length); i++) {
    if (matrix[i].filter((c) => cleanCell(c) !== '').length >= 2) {
      headerRowIdx = i;
      break;
    }
  }

  const headers = matrix[headerRowIdx].map((h, i) => cleanCell(h) || `Column_${i + 1}`);
  const rawRows = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const arr = matrix[r];
    if (!arr || arr.every((c) => cleanCell(c) === '')) continue;
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = cleanCell(arr[i]);
    });
    rawRows.push(obj);
  }

  const autoMap = {};
  const usedKeys = new Set();
  headers.forEach((rawH) => {
    const nh = normH(rawH);
    if (!nh) return;
    // 1. Exact match on key, label, or aliases
    for (const col of columns) {
      if (usedKeys.has(col.key)) continue;
      const syns = [col.key, col.label, ...(col.aliases || [])].map(normH);
      if (syns.includes(nh)) {
        autoMap[rawH] = col.key;
        usedKeys.add(col.key);
        return;
      }
    }
    // 2. Partial contains match
    for (const col of columns) {
      if (usedKeys.has(col.key)) continue;
      const syns = [col.key, col.label, ...(col.aliases || [])].map(normH).filter((s) => s.length >= 3);
      if (syns.some((s) => nh.includes(s) || s.includes(nh))) {
        autoMap[rawH] = col.key;
        usedKeys.add(col.key);
        return;
      }
    }
  });

  return { fileName: file.name, sheetName: targetSheetName, headers, autoMap, rawRows };
}
