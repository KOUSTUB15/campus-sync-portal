import React, { useState, useMemo } from 'react';
import {
  Bus,
  Wrench,
  AlertTriangle,
  Wallet,
  Plus,
  Edit3,
  Trash2,
  Download,
  Printer,
  CheckCircle2,
} from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  PageHeader,
  StatCard,
  EmptyState,
  exportToCSV,
  escapeHtml,
  printDocumentHtml,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function VehicleFleetManager() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);

  const [subTab, setSubTab] = useState('fleet'); // fleet | maintenance
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [customDraft, setCustomDraft] = useState({});
  const [showCustom, setShowCustom] = useState({});

  const emptyVeh = {
    vehicleCode: '',
    regNo: '',
    vehicleType: facOpts.vehicleTypes[0] || 'College Bus',
    makeModel: '',
    capacity: 40,
    fuelType: facOpts.fuelTypes[0] || 'Diesel',
    assignedRoute: '',
    assignedDriverId: '',
    odometerKm: '',
    insuranceExpiry: '',
    fitnessExpiry: '',
    pucExpiry: '',
    lastServiceDate: '',
    nextServiceDate: '',
    status: facOpts.vehicleStatuses[0] || 'Active',
    notes: '',
  };
  const [vForm, setVForm] = useState(emptyVeh);
  const [editVehId, setEditVehId] = useState(null);

  const emptyMaint = {
    vehicleId: '',
    date: new Date().toISOString().slice(0, 10),
    maintenanceType: facOpts.maintenanceTypes[0] || 'Routine Service',
    vendorName: '',
    cost: '',
    odometerKm: '',
    nextServiceDueDate: '',
    status: 'Scheduled',
    notes: '',
  };
  const [mForm, setMForm] = useState(emptyMaint);
  const [editMaintId, setEditMaintId] = useState(null);

  const vehicles = db.vehicles || [];
  const maintenanceLogs = db.vehicleMaintenance || [];
  const drivers = (db.collegeWorkers || []).filter((w) =>
    (w.roles || [w.role || '']).some((r) => /driver|bus|ambulance|transport/i.test(r)) || true
  );

  const addCustomFacOption = (listKey, formSetter, fieldName) => {
    const val = (customDraft[listKey] || '').trim();
    if (!val) return;
    const curr = facOpts[listKey] || [];
    if (!curr.some((x) => x.toLowerCase() === val.toLowerCase())) {
      updateDb((prev) => ({
        ...prev,
        masterSettings: {
          ...prev.masterSettings,
          facilityOptions: { ...getFacilityOptions(prev), [listKey]: [...curr, val] },
        },
      }), `Added custom option "${val}"`);
    }
    formSetter((p) => ({ ...p, [fieldName]: val }));
    setCustomDraft((p) => ({ ...p, [listKey]: '' }));
    setShowCustom((p) => ({ ...p, [listKey]: false }));
  };

  const saveVehicle = (e) => {
    e.preventDefault();
    const code = vForm.vehicleCode.trim().toUpperCase() || `VEH-${Date.now().toString().slice(-3)}`;
    const regNo = vForm.regNo.trim().toUpperCase();
    if (!regNo) return;
    const driver = (db.collegeWorkers || []).find((w) => w.id === vForm.assignedDriverId);
    const rec = {
      id: editVehId || `VEH-${Date.now().toString().slice(-4)}`,
      ...vForm,
      vehicleCode: code,
      regNo,
      capacity: Number(vForm.capacity) || 0,
      assignedDriverName: driver ? driver.name : '',
      assignedDriverPhone: driver ? driver.phone : '',
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    const vehicleLabel = `${code} (${regNo})`;
    updateDb((prev) => {
      const nextVehicles = editVehId
        ? (prev.vehicles || []).map((v) => (v.id === editVehId ? rec : v))
        : [rec, ...(prev.vehicles || [])];

      // Auto-sync into facilityOptions busVehicles / ambulanceVehicles so Student Admission & Worker Portal see it immediately
      const prevFac = getFacilityOptions(prev);
      const nextFac = { ...prevFac };
      if (/ambulance/i.test(rec.vehicleType)) {
        if (!nextFac.ambulanceVehicles.includes(vehicleLabel)) {
          nextFac.ambulanceVehicles = [...nextFac.ambulanceVehicles, vehicleLabel];
        }
      } else if (/bus|shuttle|van/i.test(rec.vehicleType)) {
        if (!nextFac.busVehicles.includes(vehicleLabel)) {
          nextFac.busVehicles = [...nextFac.busVehicles, vehicleLabel];
        }
      }

      // Sync driver's assigned vehicle/route if selected
      const nextWorkers = driver
        ? (prev.collegeWorkers || []).map((w) =>
            w.id === driver.id
              ? {
                  ...w,
                  assignedBusRoute: rec.assignedRoute || w.assignedBusRoute,
                  assignedVehicleNo: /ambulance/i.test(rec.vehicleType) ? w.assignedVehicleNo : vehicleLabel,
                  assignedAmbulanceNo: /ambulance/i.test(rec.vehicleType) ? vehicleLabel : w.assignedAmbulanceNo,
                }
              : w
          )
        : (prev.collegeWorkers || []);

      return {
        ...prev,
        vehicles: nextVehicles,
        collegeWorkers: nextWorkers,
        masterSettings: { ...prev.masterSettings, facilityOptions: nextFac },
      };
    }, editVehId ? `Vehicle ${code} updated & synced across portals!` : `Vehicle ${code} (${regNo}) added & synced across portals!`);

    setVForm(emptyVeh);
    setEditVehId(null);
  };

  const deleteVehicle = (id) => {
    updateDb((prev) => ({
      ...prev,
      vehicles: (prev.vehicles || []).filter((v) => v.id !== id),
    }), 'Vehicle removed.');
  };

  const saveMaintenance = (e) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === mForm.vehicleId);
    if (!veh) return;
    const rec = {
      id: editMaintId || `VM-${Date.now().toString().slice(-4)}`,
      ...mForm,
      vehicleCode: veh.vehicleCode,
      vehicleRegNo: veh.regNo,
      vehicleType: veh.vehicleType,
      cost: Number(mForm.cost) || 0,
      loggedBy: currentUser?.name || 'Master Admin',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    updateDb((prev) => ({
      ...prev,
      vehicleMaintenance: editMaintId
        ? (prev.vehicleMaintenance || []).map((m) => (m.id === editMaintId ? rec : m))
        : [rec, ...(prev.vehicleMaintenance || [])],
      vehicles: (prev.vehicles || []).map((v) => {
        if (v.id !== veh.id) return v;
        return {
          ...v,
          odometerKm: mForm.odometerKm || v.odometerKm,
          lastServiceDate: mForm.status === 'Completed' ? mForm.date : v.lastServiceDate,
          nextServiceDate: mForm.nextServiceDueDate || v.nextServiceDate,
          status: mForm.status === 'In Progress' ? 'Under Maintenance' : mForm.status === 'Completed' ? 'Active' : v.status,
        };
      }),
    }), editMaintId ? 'Maintenance record updated!' : `Maintenance logged for ${veh.vehicleCode}!`);
    setMForm(emptyMaint);
    setEditMaintId(null);
  };

  const toggleMaintComplete = (rec) => {
    const nextStatus = rec.status === 'Completed' ? 'In Progress' : 'Completed';
    updateDb((prev) => ({
      ...prev,
      vehicleMaintenance: (prev.vehicleMaintenance || []).map((m) => (m.id === rec.id ? { ...m, status: nextStatus } : m)),
      vehicles: (prev.vehicles || []).map((v) =>
        v.id === rec.vehicleId
          ? { ...v, status: nextStatus === 'Completed' ? 'Active' : 'Under Maintenance', lastServiceDate: nextStatus === 'Completed' ? rec.date : v.lastServiceDate }
          : v
      ),
    }), `Maintenance marked ${nextStatus}.`);
  };

  const today = new Date().toISOString().slice(0, 10);
  const isExpiringSoon = (d) => {
    if (!d) return false;
    const diff = (new Date(d) - new Date(today)) / (1000 * 60 * 60 * 24);
    return diff <= 30;
  };

  const alertsCount = vehicles.filter(
    (v) => isExpiringSoon(v.insuranceExpiry) || isExpiringSoon(v.fitnessExpiry) || isExpiringSoon(v.pucExpiry) || isExpiringSoon(v.nextServiceDate) || v.status === 'Under Maintenance'
  ).length;

  const totalMaintSpend = maintenanceLogs.reduce((acc, m) => acc + (Number(m.cost) || 0), 0);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (typeFilter && v.vehicleType !== typeFilter) return false;
      if (q && !`${v.vehicleCode} ${v.regNo} ${v.vehicleType} ${v.makeModel} ${v.assignedRoute} ${v.assignedDriverName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [vehicles, typeFilter, search]);

  const printFleetReport = () => {
    const inst = db.masterSettings.institutionName || 'Campus Institution';
    const logo = db.masterSettings.institutionLogoDataUrl
      ? `<img src="${db.masterSettings.institutionLogoDataUrl}" style="height:48px;object-fit:contain;display:block;margin:0 auto 6px;" />`
      : '';
    const rowsHtml = vehicles.map((v, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(v.vehicleCode)}</strong><br/>${escapeHtml(v.regNo)}</td>
        <td>${escapeHtml(v.vehicleType)}<br/><small>${escapeHtml(v.makeModel || '')}</small></td>
        <td>${escapeHtml(v.assignedRoute || '—')}</td>
        <td>${escapeHtml(v.assignedDriverName || 'Unassigned')}</td>
        <td>Ins: ${escapeHtml(v.insuranceExpiry || '—')}<br/>Fit: ${escapeHtml(v.fitnessExpiry || '—')}</td>
        <td>${escapeHtml(v.status)}</td>
      </tr>
    `).join('');
    printDocumentHtml('Campus Fleet & Vehicle Report', `
      <div class="doc-box" style="max-width:100%;">
        ${logo}
        <h1>${escapeHtml(inst)}</h1>
        <div class="sub"><strong>CAMPUS FLEET &amp; VEHICLE MAINTENANCE REGISTER</strong> &middot; Total Vehicles: ${vehicles.length} &middot; Total Maintenance Spend: ₹${totalMaintSpend.toLocaleString()}</div>
        <table>
          <thead><tr><th>#</th><th>Code &amp; Reg No</th><th>Type &amp; Model</th><th>Route</th><th>Driver</th><th>Compliance</th><th>Status</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `);
  };

  const renderInlineCustomSelect = (label, listKey, value, onChange, formSetter, fieldName, allowEmpty = false) => (
    <div className="field">
      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <label>{label}</label>
        <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '1px 6px', fontSize: 11 }} onClick={() => setShowCustom((p) => ({ ...p, [listKey]: !p[listKey] }))}>+ Custom</button>
      </div>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {allowEmpty && <option value="">None / Select...</option>}
        {(facOpts[listKey] || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
        {value && !(facOpts[listKey] || []).includes(value) && <option value={value}>{value}</option>}
      </select>
      {showCustom[listKey] && (
        <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
          <input className="input" style={{ padding: '4px 7px', fontSize: 12 }} placeholder={`New ${label}...`} value={customDraft[listKey] || ''} onChange={(e) => setCustomDraft((p) => ({ ...p, [listKey]: e.target.value }))} />
          <button type="button" className="btn btn-sm btn-primary" onClick={() => addCustomFacOption(listKey, formSetter, fieldName)}>Add</button>
        </div>
      )}
    </div>
  );

  return (
    <div className="stack">
      <PageHeader
        title="Vehicles, Fleet &amp; Maintenance Manager"
        subtitle="Add & manage College Buses, Ambulances, Vans & Utility Vehicles, track Insurance/Fitness/PUC expiries, assign Drivers & Routes, and log maintenance — synced live to Driver & Student portals."
        actions={
          <div className="row">
            {vehicles.length > 0 && (
              <>
                <button type="button" className="btn btn-sm" onClick={() => exportToCSV('campus-vehicles.csv', vehicles)}><Download size={14} /> Export CSV</button>
                <button type="button" className="btn btn-sm btn-primary" onClick={printFleetReport}><Printer size={14} /> Fleet PDF</button>
              </>
            )}
          </div>
        }
      />

      <div className="grid-4">
        <StatCard label="Total Fleet Vehicles" value={vehicles.length} hint={`${vehicles.filter((v) => v.status === 'Active').length} active`} icon={Bus} />
        <StatCard label="Service / Expiry Alerts" value={alertsCount} hint="Due within 30 days or in shop" icon={AlertTriangle} tone={alertsCount ? 'warning' : 'success'} />
        <StatCard label="Maintenance Logs" value={maintenanceLogs.length} hint={`${maintenanceLogs.filter((m) => m.status !== 'Completed').length} open`} icon={Wrench} />
        <StatCard label="Maintenance Spend" value={`₹${totalMaintSpend.toLocaleString()}`} icon={Wallet} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'fleet' ? 'active' : ''}`} onClick={() => setSubTab('fleet')}>
          1. Fleet Register ({vehicles.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'maintenance' ? 'active' : ''}`} onClick={() => setSubTab('maintenance')}>
          2. Vehicle Maintenance &amp; Service Logs ({maintenanceLogs.length})
        </button>
      </div>

      {/* TAB 1: FLEET REGISTER */}
      {subTab === 'fleet' && (
        <div className="stack">
          <UniversalExcelBar
            title="Campus Vehicles — Bulk Excel Import & Export"
            fileBaseName="Campus-Vehicles"
            sheetName="Vehicles"
            columns={[
              { key: 'vehicleCode', label: 'Vehicle Code', required: true, sample: 'BUS-05', aliases: ['code'] },
              { key: 'regNo', label: 'Registration No', required: true, sample: 'KA-22-F-4012', aliases: ['plate', 'regno', 'number'] },
              { key: 'vehicleType', label: 'Vehicle Type', sample: 'College Bus', aliases: ['type'] },
              { key: 'makeModel', label: 'Make / Model', sample: 'Tata Starbus 2024', aliases: ['model'] },
              { key: 'capacity', label: 'Capacity', sample: '40', aliases: ['seats'] },
              { key: 'fuelType', label: 'Fuel Type', sample: 'Diesel', aliases: ['fuel'] },
              { key: 'assignedRoute', label: 'Assigned Route', sample: 'Route 1 — City Center', aliases: ['route'] },
              { key: 'insuranceExpiry', label: 'Insurance Expiry', sample: '2027-06-30', aliases: ['insurance'] },
              { key: 'fitnessExpiry', label: 'Fitness Expiry', sample: '2027-06-30', aliases: ['fitness'] },
              { key: 'status', label: 'Status', sample: 'Active' },
            ]}
            exportRows={vehicles.map((v) => ({
              'Vehicle Code': v.vehicleCode,
              'Registration No': v.regNo,
              'Vehicle Type': v.vehicleType,
              'Make / Model': v.makeModel || '',
              'Capacity': v.capacity,
              'Fuel Type': v.fuelType,
              'Assigned Route': v.assignedRoute || '',
              'Driver': v.assignedDriverName || '',
              'Insurance Expiry': v.insuranceExpiry || '',
              'Fitness Expiry': v.fitnessExpiry || '',
              'Next Service': v.nextServiceDate || '',
              'Status': v.status,
            }))}
            onImportRows={(rows) => {
              updateDb((prev) => {
                const nextVeh = [...(prev.vehicles || [])];
                const prevFac = getFacilityOptions(prev);
                const nextBus = [...prevFac.busVehicles];
                const nextAmb = [...prevFac.ambulanceVehicles];
                rows.forEach((r, idx) => {
                  const code = String(r.vehicleCode || `VEH-${idx + 1}`).trim().toUpperCase();
                  const regNo = String(r.regNo || '').trim().toUpperCase();
                  if (!regNo) return;
                  const vType = String(r.vehicleType || 'College Bus').trim();
                  const label = `${code} (${regNo})`;
                  if (/ambulance/i.test(vType) && !nextAmb.includes(label)) nextAmb.push(label);
                  else if (!/ambulance/i.test(vType) && !nextBus.includes(label)) nextBus.push(label);
                  nextVeh.unshift({
                    id: `VEH-${Date.now().toString().slice(-4)}-${idx}`,
                    vehicleCode: code,
                    regNo,
                    vehicleType: vType,
                    makeModel: String(r.makeModel || '').trim(),
                    capacity: Number(r.capacity) || 40,
                    fuelType: String(r.fuelType || 'Diesel').trim(),
                    assignedRoute: String(r.assignedRoute || '').trim(),
                    assignedDriverId: '',
                    assignedDriverName: '',
                    assignedDriverPhone: '',
                    odometerKm: '',
                    insuranceExpiry: String(r.insuranceExpiry || '').trim(),
                    fitnessExpiry: String(r.fitnessExpiry || '').trim(),
                    pucExpiry: '',
                    lastServiceDate: '',
                    nextServiceDate: '',
                    status: String(r.status || 'Active').trim(),
                    notes: '',
                    updatedAt: new Date().toISOString().slice(0, 10),
                  });
                });
                return {
                  ...prev,
                  vehicles: nextVeh,
                  masterSettings: { ...prev.masterSettings, facilityOptions: { ...prevFac, busVehicles: nextBus, ambulanceVehicles: nextAmb } },
                };
              }, `Imported ${rows.length} vehicle(s) & synced to portals!`);
            }}
          />
          <form className="card stack" onSubmit={saveVehicle}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">{editVehId ? `Edit Vehicle (${vForm.vehicleCode})` : 'Add New Campus Vehicle'}</span>
              {editVehId && <button type="button" className="btn btn-sm" onClick={() => { setEditVehId(null); setVForm(emptyVeh); }}>Cancel Edit</button>}
            </div>

            <div className="grid-4">
              <div className="field"><label>Vehicle Code *</label><input className="input" placeholder="e.g. BUS-05 / AMB-03" value={vForm.vehicleCode} onChange={(e) => setVForm({ ...vForm, vehicleCode: e.target.value })} required /></div>
              <div className="field"><label>Registration / Plate No. *</label><input className="input" placeholder="e.g. KA-22-F-4012" value={vForm.regNo} onChange={(e) => setVForm({ ...vForm, regNo: e.target.value })} required /></div>
              {renderInlineCustomSelect('Vehicle Type', 'vehicleTypes', vForm.vehicleType, (val) => setVForm((p) => ({ ...p, vehicleType: val })), setVForm, 'vehicleType')}
              {renderInlineCustomSelect('Fuel Type', 'fuelTypes', vForm.fuelType, (val) => setVForm((p) => ({ ...p, fuelType: val })), setVForm, 'fuelType')}
              <div className="field"><label>Make / Model / Year</label><input className="input" placeholder="e.g. Tata Starbus 2024 / Force Traveller" value={vForm.makeModel} onChange={(e) => setVForm({ ...vForm, makeModel: e.target.value })} /></div>
              <div className="field"><label>Seating / Bed Capacity</label><input type="number" className="input" value={vForm.capacity} onChange={(e) => setVForm({ ...vForm, capacity: e.target.value })} /></div>
              {renderInlineCustomSelect('Assigned Bus Route', 'busRoutes', vForm.assignedRoute, (val) => setVForm((p) => ({ ...p, assignedRoute: val })), setVForm, 'assignedRoute', true)}
              <div className="field">
                <label>Assigned Driver (College Worker)</label>
                <select className="select" value={vForm.assignedDriverId} onChange={(e) => setVForm({ ...vForm, assignedDriverId: e.target.value })}>
                  <option value="">Unassigned</option>
                  {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} ({(d.roles || [d.role]).join(', ')})</option>)}
                </select>
              </div>
              <div className="field"><label>Current Odometer (km)</label><input type="number" className="input" placeholder="e.g. 42500" value={vForm.odometerKm} onChange={(e) => setVForm({ ...vForm, odometerKm: e.target.value })} /></div>
              <div className="field"><label>Insurance Expiry Date</label><input type="date" className="input" value={vForm.insuranceExpiry} onChange={(e) => setVForm({ ...vForm, insuranceExpiry: e.target.value })} /></div>
              <div className="field"><label>Fitness Certificate Expiry</label><input type="date" className="input" value={vForm.fitnessExpiry} onChange={(e) => setVForm({ ...vForm, fitnessExpiry: e.target.value })} /></div>
              <div className="field"><label>PUC / Pollution Expiry</label><input type="date" className="input" value={vForm.pucExpiry} onChange={(e) => setVForm({ ...vForm, pucExpiry: e.target.value })} /></div>
              <div className="field"><label>Next Scheduled Service</label><input type="date" className="input" value={vForm.nextServiceDate} onChange={(e) => setVForm({ ...vForm, nextServiceDate: e.target.value })} /></div>
              {renderInlineCustomSelect('Vehicle Status', 'vehicleStatuses', vForm.status, (val) => setVForm((p) => ({ ...p, status: val })), setVForm, 'status')}
              <div className="field" style={{ gridColumn: 'span 2' }}><label>Equipment / Notes (GPS, CCTV, Oxygen, First-Aid)</label><input className="input" placeholder="e.g. GPS enabled, CCTV, Fire Extinguisher" value={vForm.notes} onChange={(e) => setVForm({ ...vForm, notes: e.target.value })} /></div>
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> {editVehId ? 'Update Vehicle' : 'Add Vehicle & Sync Portals'}</button></div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Campus Vehicles ({filteredVehicles.length})</span>
              <div className="row">
                <select className="select" style={{ width: 185 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="">All Vehicle Types</option>
                  {facOpts.vehicleTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <input className="input" style={{ width: 200 }} placeholder="Search plate, code, driver..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>

            {filteredVehicles.length === 0 ? (
              <EmptyState title="No Vehicles Registered Yet" message="Add a College Bus, Ambulance, Van, or Utility Vehicle above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code &amp; Reg No.</th>
                      <th>Type &amp; Specs</th>
                      <th>Route &amp; Driver</th>
                      <th>Compliance &amp; Next Service</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVehicles.map((v) => {
                      const insWarn = isExpiringSoon(v.insuranceExpiry);
                      const fitWarn = isExpiringSoon(v.fitnessExpiry);
                      const srvWarn = isExpiringSoon(v.nextServiceDate);
                      return (
                        <tr key={v.id}>
                          <td><strong>{v.vehicleCode}</strong><div><code>{v.regNo}</code></div></td>
                          <td>
                            <span className="badge badge-info">{v.vehicleType}</span>
                            <div className="card-sub">{v.makeModel || '—'} • {v.capacity} seats • {v.fuelType}</div>
                            {v.odometerKm && <div className="card-sub">Odo: {Number(v.odometerKm).toLocaleString()} km</div>}
                          </td>
                          <td>
                            <div>{v.assignedRoute || 'No Fixed Route'}</div>
                            <div className="card-sub">Driver: <strong>{v.assignedDriverName || 'Unassigned'}</strong> {v.assignedDriverPhone ? `(${v.assignedDriverPhone})` : ''}</div>
                          </td>
                          <td>
                            <div className="card-sub">Ins: <span className={insWarn ? 'badge badge-danger' : ''}>{v.insuranceExpiry || '—'}</span></div>
                            <div className="card-sub">Fit: <span className={fitWarn ? 'badge badge-danger' : ''}>{v.fitnessExpiry || '—'}</span></div>
                            <div className="card-sub">Service: <span className={srvWarn ? 'badge badge-warning' : ''}>{v.nextServiceDate || '—'}</span></div>
                          </td>
                          <td>
                            <span className={`badge ${v.status === 'Active' ? 'badge-success' : v.status === 'Under Maintenance' ? 'badge-warning' : 'badge-danger'}`}>
                              {v.status}
                            </span>
                          </td>
                          <td className="row">
                            <button type="button" className="btn btn-sm" onClick={() => { setEditVehId(v.id); setVForm({ ...emptyVeh, ...v }); }}><Edit3 size={13} /></button>
                            <button type="button" className="btn btn-sm" title="Log Maintenance" onClick={() => { setMForm((p) => ({ ...p, vehicleId: v.id, odometerKm: v.odometerKm || '' })); setSubTab('maintenance'); }}><Wrench size={13} /></button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteVehicle(v.id)}><Trash2 size={13} /></button>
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

      {/* TAB 2: VEHICLE MAINTENANCE & SERVICE LOGS */}
      {subTab === 'maintenance' && (
        <div className="stack">
          <form className="card stack" onSubmit={saveMaintenance}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">{editMaintId ? 'Edit Maintenance Record' : 'Schedule or Log Vehicle Maintenance'}</span>
              {editMaintId && <button type="button" className="btn btn-sm" onClick={() => { setEditMaintId(null); setMForm(emptyMaint); }}>Cancel</button>}
            </div>

            <div className="grid-4">
              <div className="field">
                <label>Select Vehicle *</label>
                <select className="select" value={mForm.vehicleId} onChange={(e) => setMForm({ ...mForm, vehicleId: e.target.value })} required>
                  <option value="">Choose Vehicle...</option>
                  {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicleCode} — {v.regNo} ({v.vehicleType})</option>)}
                </select>
              </div>
              {renderInlineCustomSelect('Maintenance Type', 'maintenanceTypes', mForm.maintenanceType, (val) => setMForm((p) => ({ ...p, maintenanceType: val })), setMForm, 'maintenanceType')}
              <div className="field"><label>Service Date *</label><input type="date" className="input" value={mForm.date} onChange={(e) => setMForm({ ...mForm, date: e.target.value })} required /></div>
              <div className="field">
                <label>Status</label>
                <select className="select" value={mForm.status} onChange={(e) => setMForm({ ...mForm, status: e.target.value })}>
                  <option>Scheduled</option><option>In Progress</option><option>Completed</option>
                </select>
              </div>
              <div className="field"><label>Workshop / Service Center</label><input className="input" placeholder="Garage / Authorized Center" value={mForm.vendorName} onChange={(e) => setMForm({ ...mForm, vendorName: e.target.value })} /></div>
              <div className="field"><label>Cost (₹)</label><input type="number" className="input" placeholder="e.g. 4500" value={mForm.cost} onChange={(e) => setMForm({ ...mForm, cost: e.target.value })} /></div>
              <div className="field"><label>Odometer at Service (km)</label><input type="number" className="input" value={mForm.odometerKm} onChange={(e) => setMForm({ ...mForm, odometerKm: e.target.value })} /></div>
              <div className="field"><label>Next Service Due Date</label><input type="date" className="input" value={mForm.nextServiceDueDate} onChange={(e) => setMForm({ ...mForm, nextServiceDueDate: e.target.value })} /></div>
            </div>
            <div className="custom-input-row">
              <input className="input" placeholder="Parts replaced, driver issue notes, bill/invoice reference..." value={mForm.notes} onChange={(e) => setMForm({ ...mForm, notes: e.target.value })} />
              <button type="submit" className="btn btn-primary"><Plus size={14} /> {editMaintId ? 'Update Log' : 'Save Maintenance'}</button>
            </div>
          </form>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Maintenance &amp; Service History ({maintenanceLogs.length})</span>
              {maintenanceLogs.length > 0 && (
                <button type="button" className="btn btn-sm" onClick={() => exportToCSV('vehicle-maintenance-logs.csv', maintenanceLogs)}>
                  <Download size={13} /> Export CSV
                </button>
              )}
            </div>
            {maintenanceLogs.length === 0 ? (
              <EmptyState title="No Maintenance Logs Yet" message="Log scheduled services, tyre/brake repairs, or driver-reported breakdowns above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date &amp; Vehicle</th><th>Service Type</th><th>Workshop &amp; Details</th><th>Cost &amp; Next Due</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {maintenanceLogs.map((m) => (
                      <tr key={m.id}>
                        <td><strong>{m.vehicleCode}</strong> <code>{m.vehicleRegNo}</code><div className="card-sub">{m.date} • By {m.loggedBy}</div></td>
                        <td><span className="badge badge-info">{m.maintenanceType}</span></td>
                        <td><strong>{m.vendorName || 'Campus Workshop'}</strong><div className="card-sub">{m.notes || '—'} {m.odometerKm ? `• ${m.odometerKm} km` : ''}</div></td>
                        <td><strong>₹{(Number(m.cost) || 0).toLocaleString()}</strong><div className="card-sub">Next: {m.nextServiceDueDate || '—'}</div></td>
                        <td><span className={`badge ${m.status === 'Completed' ? 'badge-success' : m.status === 'In Progress' ? 'badge-warning' : 'badge-info'}`}>{m.status}</span></td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" title="Toggle Complete" onClick={() => toggleMaintComplete(m)}><CheckCircle2 size={13} /></button>
                          <button type="button" className="btn btn-sm" onClick={() => { setEditMaintId(m.id); setMForm({ ...emptyMaint, ...m }); }}><Edit3 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, vehicleMaintenance: (prev.vehicleMaintenance || []).filter((x) => x.id !== m.id) }), 'Log deleted')}><Trash2 size={13} /></button>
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
    </div>
  );
}
