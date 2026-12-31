import React, { useState } from 'react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getFacilityOptions,
  getServiceOptions,
  getAdmissionOptions,
} from '../initialData.js';

/**
 * Reusable Select Field that:
 * - Reads Master-customized options across ALL portals
 * - Displays an inline "+ Custom" button ONLY inside Master Portal (portalRole === 'master'),
 *   so Master can customize every select field and reflect new options to every other portal
 *   without exposing customize buttons on non-Master portals.
 *
 * Supported optionGroup values:
 *   'facility'     -> db.masterSettings.facilityOptions[listKey]
 *   'service'      -> db.masterSettings.serviceOptions[listKey]
 *   'admission'    -> db.masterSettings.admissionOptions[listKey]
 *   'departments'  -> db.departments (stores { code, name })
 *   'semesters'    -> db.masterSettings.semesters
 *   'days'         -> db.timetable.days
 *   'slots'        -> db.timetable.slots
 *   'rooms'        -> db.buildingRooms
 */
export function MasterCustomSelect({
  label,
  value,
  onChange,
  options = [],
  optionGroup = 'facility',
  listKey = '',
  placeholder = '',
  required = false,
  allowEmpty = false,
  emptyLabel = '',
  disabled = false,
  style,
  selectStyle,
  allowCustomize,
}) {
  const { db, updateDb, portalRole } = useCampusStore();
  const [openCustom, setOpenCustom] = useState(false);
  const [draft, setDraft] = useState('');

  // Strictly show "+ Custom" ONLY in Master Portal unless explicitly overridden
  const canCustomize = allowCustomize !== undefined ? allowCustomize : portalRole === 'master';

  // Normalize options into [{ value, label }]
  const normalizedOptions = (options || []).map((opt) =>
    typeof opt === 'object' && opt !== null
      ? { value: String(opt.value ?? ''), label: String(opt.label ?? opt.value ?? '') }
      : { value: String(opt), label: String(opt) }
  );

  const hasCurrentValue = value !== '' && value !== undefined && value !== null;
  const currentInList = normalizedOptions.some((o) => o.value === String(value));

  const handleAddCustom = () => {
    const clean = draft.trim();
    if (!clean) return;

    if (optionGroup === 'departments') {
      const code = clean.toUpperCase();
      if (!(db.departments || []).some((d) => d.code.toUpperCase() === code)) {
        updateDb((prev) => ({
          ...prev,
          departments: [...(prev.departments || []), { id: `DEPT-${Date.now().toString().slice(-4)}`, code, name: clean }],
        }), `Added "${code}" across all portals!`);
      }
      onChange?.(code);
    } else if (optionGroup === 'semesters') {
      const curr = db.masterSettings?.semesters || [];
      if (!curr.some((x) => x.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: { ...prev.masterSettings, semesters: [...(prev.masterSettings.semesters || []), clean] },
        }), `Added "${clean}" across all portals!`);
      }
      onChange?.(clean);
    } else if (optionGroup === 'days') {
      const curr = db.timetable?.days || [];
      if (!curr.some((x) => x.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          timetable: { ...prev.timetable, days: [...(prev.timetable?.days || []), clean] },
        }), `Added day "${clean}"!`);
      }
      onChange?.(clean);
    } else if (optionGroup === 'slots') {
      const curr = db.timetable?.slots || [];
      if (!curr.includes(clean)) {
        updateDb((prev) => ({
          ...prev,
          timetable: { ...prev.timetable, slots: [...(prev.timetable?.slots || []), clean] },
        }), `Added slot "${clean}"!`);
      }
      onChange?.(clean);
    } else if (optionGroup === 'service' && listKey) {
      const curr = getServiceOptions(db)[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            serviceOptions: { ...getServiceOptions(prev), [listKey]: [...(getServiceOptions(prev)[listKey] || []), clean] },
          },
        }), `Added "${clean}" across all portals!`);
      }
      onChange?.(clean);
    } else if (optionGroup === 'admission' && listKey) {
      const curr = getAdmissionOptions(db)[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            admissionOptions: { ...getAdmissionOptions(prev), [listKey]: [...(getAdmissionOptions(prev)[listKey] || []), clean] },
          },
        }), `Added "${clean}" across all portals!`);
      }
      onChange?.(clean);
    } else if (optionGroup === 'facility' && listKey) {
      const curr = getFacilityOptions(db)[listKey] || [];
      if (!curr.some((x) => x.toLowerCase() === clean.toLowerCase())) {
        updateDb((prev) => ({
          ...prev,
          masterSettings: {
            ...prev.masterSettings,
            facilityOptions: { ...getFacilityOptions(prev), [listKey]: [...(getFacilityOptions(prev)[listKey] || []), clean] },
          },
        }), `Added "${clean}" across all portals!`);
      }
      onChange?.(clean);
    } else if (optionGroup === 'rooms') {
      const code = clean.toUpperCase();
      if (!(db.buildingRooms || []).some((r) => (r.roomNo || '').toUpperCase() === code)) {
        updateDb((prev) => ({
          ...prev,
          buildingRooms: [
            { id: `SPC-${Date.now().toString().slice(-5)}`, buildingId: '', buildingName: 'Campus', roomNo: code, name: clean, floor: 'Ground Floor', dept: '', spaceType: 'Classroom', capacity: 60, equipment: '', status: 'Active' },
            ...(prev.buildingRooms || []),
          ],
        }), `Added room "${code}" across all portals!`);
      }
      onChange?.(code);
    }

    setDraft('');
    setOpenCustom(false);
  };

  return (
    <div className="field" style={style}>
      {(label || canCustomize) && (
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', gap: 6 }}>
          {label ? <label>{label}{required ? ' *' : ''}</label> : <span />}
          {canCustomize && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ padding: '1px 6px', fontSize: 11, flexShrink: 0 }}
              onClick={() => setOpenCustom((p) => !p)}
              title={`Add custom option to ${label || 'this select'}`}
            >
              + Custom
            </button>
          )}
        </div>
      )}
      <select
        className="select"
        style={selectStyle}
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        required={required}
        disabled={disabled}
      >
        {(allowEmpty || placeholder) && (
          <option value="">{emptyLabel || placeholder || `Select ${label || 'option'}...`}</option>
        )}
        {normalizedOptions.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
        {hasCurrentValue && !currentInList && (
          <option value={String(value)}>{String(value)}</option>
        )}
      </select>
      {canCustomize && openCustom && (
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
                handleAddCustom();
              }
            }}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCustom}>
            Add
          </button>
        </div>
      )}
    </div>
  );
}
