import React, { useState } from 'react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getFacilityOptions,
  getServiceOptions,
  getAdmissionOptions,
  getTerminology,
} from '../initialData.js';

/**
 * Universal CustomizableSelect:
 * - In MASTER PORTAL (portalRole === 'master'), shows the "+ Custom" button beside the label so
 *   Master can add new options on the fly. Added options persist in db.masterSettings (or departments/semesters)
 *   and immediately reflect in every other portal.
 * - In ALL OTHER PORTALS (College, Teacher, Student, College Worker), shows the exact same dropdown
 *   with all Master-added options, WITHOUT the "+ Custom" button.
 */
export function CustomizableSelect({
  label,
  group = 'facility', // 'facility' | 'service' | 'admission' | 'departments' | 'semesters'
  listKey,
  value,
  onChange,
  options: explicitOptions,
  required = false,
  allowEmpty = false,
  emptyLabel = '',
  disabled = false,
  style,
}) {
  const { db, updateDb, portalRole } = useCampusStore();
  const terms = getTerminology(db);
  const canCustomize = portalRole === 'master' && !disabled;

  const [openAdd, setOpenAdd] = useState(false);
  const [draft, setDraft] = useState('');

  const resolvedOptions = (() => {
    if (Array.isArray(explicitOptions)) return explicitOptions;
    if (group === 'departments') return (db.departments || []).map((d) => d.code);
    if (group === 'semesters') return db.masterSettings?.semesters || [];
    if (group === 'service') return getServiceOptions(db)[listKey] || [];
    if (group === 'admission') return getAdmissionOptions(db)[listKey] || [];
    return getFacilityOptions(db)[listKey] || [];
  })();

  const handleAdd = () => {
    const val = draft.trim();
    if (!val) return;
    if (group === 'departments') {
      const code = val.toUpperCase();
      if (!(db.departments || []).some((d) => d.code.toUpperCase() === code)) {
        updateDb((prev) => ({
          ...prev,
          departments: [...(prev.departments || []), { id: `DEPT-${Date.now().toString().slice(-4)}`, code, name: val }],
        }), `Added ${terms.deptLabel} "${code}"`);
      }
      onChange(code);
    } else if (group === 'semesters') {
      const curr = db.masterSettings?.semesters || [];
      if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: { ...prev.masterSettings, semesters: [...(prev.masterSettings.semesters || []), val] },
        }), `Added "${val}" to ${terms.termLabel}s`);
      }
      onChange(val);
    } else if (group === 'service') {
      const curr = getServiceOptions(db)[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            serviceOptions: { ...getServiceOptions(prev), [listKey]: [...(getServiceOptions(prev)[listKey] || []), val] },
          },
        }), `Added "${val}"`);
      }
      onChange(val);
    } else if (group === 'admission') {
      const curr = getAdmissionOptions(db)[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            admissionOptions: { ...getAdmissionOptions(prev), [listKey]: [...(getAdmissionOptions(prev)[listKey] || []), val] },
          },
        }), `Added "${val}"`);
      }
      onChange(val);
    } else {
      const curr = getFacilityOptions(db)[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            facilityOptions: { ...getFacilityOptions(prev), [listKey]: [...(getFacilityOptions(prev)[listKey] || []), val] },
          },
        }), `Added "${val}"`);
      }
      onChange(val);
    }
    setDraft('');
    setOpenAdd(false);
  };

  return (
    <div className="field" style={style}>
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        {label && <label>{label}{required ? ' *' : ''}</label>}
        {canCustomize && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ padding: '1px 6px', fontSize: 11 }}
            onClick={() => setOpenAdd((p) => !p)}
            title={`Customize ${label || 'options'} (Master Portal)`}
          >
            + Custom
          </button>
        )}
      </div>
      <select
        className="select"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        disabled={disabled}
      >
        {allowEmpty && <option value="">{emptyLabel || `Select ${label || 'option'}...`}</option>}
        {resolvedOptions.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
        {value && !resolvedOptions.includes(value) && (
          <option value={value}>{value}</option>
        )}
      </select>
      {canCustomize && openAdd && (
        <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
          <input
            className="input"
            style={{ padding: '5px 8px', fontSize: 12 }}
            placeholder={`Add custom ${label || 'option'}...`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={handleAdd}>Add</button>
        </div>
      )}
    </div>
  );
}
