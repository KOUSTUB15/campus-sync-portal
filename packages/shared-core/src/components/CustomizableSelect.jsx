import React, { useState } from 'react';
import { Sliders, Trash2, Plus, X } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import {
  getServiceOptions,
  getAdmissionOptions,
  getCustomSelectOptions,
} from '../initialData.js';

const SERVICE_KEYS = new Set(['staffCategories', 'appointmentTypes', 'designations', 'userTypes']);
const ADMISSION_KEYS = new Set(['admissionQuotas', 'admissionTypes', 'motherTongues', 'nationalities', 'careerGoals']);

/**
 * Pure reusable dropdown with explicit "Customize" and "Remove" buttons.
 * - Customize opens an inline drawer to add a new option or delete any option chip.
 * - Remove directly deletes the currently selected option from the list.
 */
export function CustomizableSelect({
  label,
  value,
  onChange,
  options = [],
  onAddOption,
  onRemoveOption,
  placeholder,
  required = false,
  disabled = false,
  allowEmpty = true,
  emptyLabel,
  hideActions = false,
  className = '',
  style,
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const normalized = options.map((opt) =>
    typeof opt === 'object' && opt !== null
      ? { value: String(opt.value), label: String(opt.label ?? opt.value) }
      : { value: String(opt), label: String(opt) }
  );

  const hasCurrentInList = value && normalized.some((o) => o.value === String(value));

  const handleAdd = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (onAddOption) onAddOption(clean);
    if (onChange) onChange(clean);
    setDraft('');
  };

  const handleRemoveSelected = () => {
    if (!value || !onRemoveOption) return;
    const removedVal = String(value);
    const remaining = normalized.filter((o) => o.value !== removedVal);
    onRemoveOption(removedVal);
    if (onChange) {
      onChange(allowEmpty ? '' : (remaining[0]?.value || ''));
    }
  };

  const handleRemoveChip = (val) => {
    if (!onRemoveOption) return;
    const remaining = normalized.filter((o) => o.value !== val);
    onRemoveOption(val);
    if (String(value) === val && onChange) {
      onChange(allowEmpty ? '' : (remaining[0]?.value || ''));
    }
  };

  return (
    <div className={`field ${className}`} style={style}>
      <div className="custom-select-head">
        {label ? <label>{label}{required ? ' *' : ''}</label> : <span />}
        {!hideActions && (
        <div className="custom-select-actions">
          {onAddOption && (
            <button
              type="button"
              className={`btn btn-xs ${open ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setOpen((o) => !o)}
              disabled={disabled}
              title={`Customize ${label || 'options'}`}
            >
              <Sliders size={11} /> Customize
            </button>
          )}
          {onRemoveOption && (
            <button
              type="button"
              className="btn btn-xs btn-danger"
              onClick={handleRemoveSelected}
              disabled={disabled || !value || !hasCurrentInList}
              title={value ? `Remove "${value}" from list` : 'Select an option to remove'}
            >
              <Trash2 size={11} /> Remove
            </button>
          )}
        </div>
        )}
      </div>

      <select
        className="select"
        value={value ?? ''}
        onChange={(e) => onChange && onChange(e.target.value)}
        required={required}
        disabled={disabled}
      >
        {allowEmpty && (
          <option value="">{emptyLabel || placeholder || `Select ${label || 'Option'}...`}</option>
        )}
        {normalized.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
        {value && !hasCurrentInList && (
          <option value={value}>{value}</option>
        )}
      </select>

      {open && (
        <div className="custom-select-drawer">
          <div className="row" style={{ flexWrap: 'nowrap', gap: 6 }}>
            <input
              type="text"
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
            <button type="button" className="btn btn-sm btn-primary" onClick={handleAdd}>
              <Plus size={12} /> Add
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setOpen(false)} aria-label="Close customize">
              <X size={12} />
            </button>
          </div>
          {normalized.length > 0 && onRemoveOption && (
            <div className="row" style={{ gap: 5, marginTop: 6 }}>
              {normalized.map((opt) => (
                <span key={opt.value} className="badge" style={{ fontSize: 11 }}>
                  {opt.label}
                  <button
                    type="button"
                    className="chip-x-btn"
                    onClick={() => handleRemoveChip(opt.value)}
                    title={`Remove ${opt.label}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Store-backed CustomizableSelect. Persists added/removed options straight into
 * db.masterSettings (or db.departments) and syncs live across all 4 portals.
 */
export function MasterSelect({
  optionKey,
  label,
  value,
  onChange,
  extraOptions = [],
  placeholder,
  emptyLabel,
  required = false,
  disabled = false,
  allowEmpty = true,
  hideActions = false,
  className = '',
  style,
}) {
  const { db, updateDb, showToast } = useCampusStore();

  let baseOptions = [];
  if (optionKey === 'departments') {
    baseOptions = (db.departments || []).map((d) => ({ value: d.code, label: d.name && d.name !== d.code ? `${d.code} — ${d.name}` : d.code }));
  } else if (optionKey === 'semesters') {
    baseOptions = db.masterSettings?.semesters || [];
  } else if (SERVICE_KEYS.has(optionKey)) {
    baseOptions = getServiceOptions(db)[optionKey] || [];
  } else if (ADMISSION_KEYS.has(optionKey)) {
    baseOptions = getAdmissionOptions(db)[optionKey] || [];
  } else {
    baseOptions = getCustomSelectOptions(db, optionKey);
  }

  const combined = [...baseOptions];
  extraOptions.forEach((eo) => {
    const val = typeof eo === 'object' ? eo.value : eo;
    const exists = combined.some((o) => (typeof o === 'object' ? o.value : o) === val);
    if (!exists) combined.push(eo);
  });

  const handleAddOption = (rawVal) => {
    const val = rawVal.trim();
    if (!val) return;
    if (optionKey === 'departments') {
      const code = val.toUpperCase();
      if ((db.departments || []).some((d) => d.code.toUpperCase() === code)) {
        showToast(`"${code}" already exists.`, 'error');
        return;
      }
      updateDb((prev) => ({
        ...prev,
        departments: [...(prev.departments || []), { id: `DEPT-${Date.now().toString().slice(-4)}`, code, name: val }],
      }), `Added "${code}" to ${label || 'Basic Course'} list`);
      if (onChange) onChange(code);
      return;
    }

    if (optionKey === 'semesters') {
      const curr = db.masterSettings?.semesters || [];
      if (curr.some((x) => x.toLowerCase() === val.toLowerCase())) return;
      updateDb((prev) => ({
        ...prev,
        masterSettings: { ...prev.masterSettings, semesters: [...(prev.masterSettings.semesters || []), val] },
      }), `Added "${val}" to ${label || 'Year/Standard/Sem'}`);
      return;
    }

    if (SERVICE_KEYS.has(optionKey)) {
      const curr = getServiceOptions(db)[optionKey] || [];
      if (curr.some((x) => x.toLowerCase() === val.toLowerCase())) return;
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          serviceOptions: { ...getServiceOptions(prev), [optionKey]: [...(getServiceOptions(prev)[optionKey] || []), val] },
        },
      }), `Added "${val}" to ${label || optionKey}`);
      return;
    }

    if (ADMISSION_KEYS.has(optionKey)) {
      const curr = getAdmissionOptions(db)[optionKey] || [];
      if (curr.some((x) => x.toLowerCase() === val.toLowerCase())) return;
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          admissionOptions: { ...getAdmissionOptions(prev), [optionKey]: [...(getAdmissionOptions(prev)[optionKey] || []), val] },
        },
      }), `Added "${val}" to ${label || optionKey}`);
      return;
    }

    const curr = getCustomSelectOptions(db, optionKey);
    if (curr.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        customSelectOptions: {
          ...(prev.masterSettings.customSelectOptions || {}),
          [optionKey]: [...getCustomSelectOptions(prev, optionKey), val],
        },
      },
    }), `Added "${val}" to ${label || 'options'}`);
  };

  const handleRemoveOption = (valToRemove) => {
    if (!valToRemove) return;
    if (optionKey === 'departments') {
      updateDb((prev) => ({
        ...prev,
        departments: (prev.departments || []).filter((d) => d.code !== valToRemove),
      }), `Removed "${valToRemove}" from ${label || 'Basic Course'} list`);
      return;
    }

    if (optionKey === 'semesters') {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          semesters: (prev.masterSettings.semesters || []).filter((x) => x !== valToRemove),
        },
      }), `Removed "${valToRemove}"`);
      return;
    }

    if (SERVICE_KEYS.has(optionKey)) {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          serviceOptions: {
            ...getServiceOptions(prev),
            [optionKey]: (getServiceOptions(prev)[optionKey] || []).filter((x) => x !== valToRemove),
          },
        },
      }), `Removed "${valToRemove}"`);
      return;
    }

    if (ADMISSION_KEYS.has(optionKey)) {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          admissionOptions: {
            ...getAdmissionOptions(prev),
            [optionKey]: (getAdmissionOptions(prev)[optionKey] || []).filter((x) => x !== valToRemove),
          },
        },
      }), `Removed "${valToRemove}"`);
      return;
    }

    updateDb((prev) => ({
      ...prev,
      masterSettings: {
        ...prev.masterSettings,
        customSelectOptions: {
          ...(prev.masterSettings.customSelectOptions || {}),
          [optionKey]: getCustomSelectOptions(prev, optionKey).filter((x) => x !== valToRemove),
        },
      },
    }), `Removed "${valToRemove}"`);
  };

  return (
    <CustomizableSelect
      label={label}
      value={value}
      onChange={onChange}
      options={combined}
      onAddOption={handleAddOption}
      onRemoveOption={handleRemoveOption}
      placeholder={placeholder}
      emptyLabel={emptyLabel}
      required={required}
      disabled={disabled}
      allowEmpty={allowEmpty}
      hideActions={hideActions}
      className={className}
      style={style}
    />
  );
}
