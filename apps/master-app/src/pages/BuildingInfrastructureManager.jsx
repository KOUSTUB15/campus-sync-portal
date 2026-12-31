import React, { useState } from 'react';
import {
  Building2,
  Home,
  Utensils,
  Layers,
  Wrench,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Users,
} from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  getTerminology,
  PageHeader,
  StatCard,
  EmptyState,
  CustomizableSelect,
  UniversalExcelBar,
} from '@campus/shared-core';

export default function BuildingInfrastructureManager() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const terms = getTerminology(db);

  const [subTab, setSubTab] = useState('hostels'); // hostels | mess | academic | maintenance
  const [customDraft, setCustomDraft] = useState({});
  const [showCustom, setShowCustom] = useState({});

  // 1. Hostel Buildings & Rooms
  const emptyHostel = {
    name: '',
    code: '',
    category: 'Boys Hostel',
    floors: 3,
    wardenId: '',
    amenities: ['Wi-Fi', 'RO Drinking Water', 'CCTV Surveillance'],
    status: 'Active',
    notes: '',
  };
  const [hForm, setHForm] = useState(emptyHostel);
  const [editHostelId, setEditHostelId] = useState(null);

  const emptyRoom = {
    hostelId: '',
    roomNo: '',
    floor: '1st Floor',
    roomType: facOpts.hostelRoomTypes[1] || 'Double Sharing',
    capacity: 2,
    annualFee: '',
    amenities: 'Attached Bath, Study Table, Fan',
    status: 'Available',
  };
  const [rmForm, setRmForm] = useState(emptyRoom);
  const [allotRoomPick, setAllotRoomPick] = useState({ studentUsn: '', roomId: '' });

  // 2. Mess Halls
  const emptyMess = {
    name: '',
    code: '',
    buildingLocation: '',
    seatingCapacity: 150,
    mealTypes: ['Pure Veg'],
    linkedHostels: [],
    managerId: '',
    timings: 'Breakfast 07:30-09:00 | Lunch 12:30-14:00 | Dinner 19:30-21:00',
    status: 'Operational',
    notes: '',
  };
  const [msForm, setMsForm] = useState(emptyMess);
  const [editMessId, setEditMessId] = useState(null);
  const [allotMessPick, setAllotMessPick] = useState({ studentUsn: '', messName: '' });

  // 3. College Academic Buildings (Department-wise) & Spaces/Labs/Classrooms
  const emptyAcad = {
    name: '',
    code: '',
    buildingType: facOpts.buildingTypes[0] || 'Academic Block',
    departments: [],
    floors: 3,
    inchargeName: '',
    amenities: ['Wi-Fi', 'Power Backup / Generator', 'Fire Safety'],
    status: 'Operational',
    notes: '',
  };
  const [abForm, setAbForm] = useState(emptyAcad);
  const [editAbId, setEditAbId] = useState(null);

  const emptySpace = {
    buildingId: '',
    roomNo: '',
    name: '',
    floor: 'Ground Floor',
    dept: '',
    spaceType: facOpts.spaceTypes[0] || 'Classroom',
    capacity: 60,
    equipment: 'Projector, Whiteboard',
    status: 'Active',
  };
  const [spForm, setSpForm] = useState(emptySpace);

  // 4. Building Maintenance
  const [bmForm, setBmForm] = useState({
    buildingRef: '',
    roomOrArea: '',
    issueType: 'Electrical / Lighting',
    priority: 'Normal',
    vendorOrStaff: '',
    cost: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'Open',
    notes: '',
  });

  const hostels = db.hostelBuildings || [];
  const hostelRooms = db.hostelRooms || [];
  const messHalls = db.messHalls || [];
  const collegeBuildings = db.collegeBuildings || [];
  const buildingRooms = db.buildingRooms || [];
  const bMaint = db.buildingMaintenance || [];
  const workers = db.collegeWorkers || [];

  const addCustomFac = (listKey, setter, fieldName) => {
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
    if (setter && fieldName) setter((p) => ({ ...p, [fieldName]: val }));
    setCustomDraft((p) => ({ ...p, [listKey]: '' }));
    setShowCustom((p) => ({ ...p, [listKey]: false }));
  };

  // --- HOSTEL & ROOMS HANDLERS ---
  const saveHostel = (e) => {
    e.preventDefault();
    const name = hForm.name.trim();
    if (!name) return;
    const warden = workers.find((w) => w.id === hForm.wardenId);
    const rec = {
      id: editHostelId || `HST-${Date.now().toString().slice(-4)}`,
      ...hForm,
      name,
      code: hForm.code.trim().toUpperCase() || `HB-${Date.now().toString().slice(-3)}`,
      floors: Number(hForm.floors) || 1,
      wardenName: warden ? warden.name : '',
      wardenPhone: warden ? warden.phone : '',
    };
    updateDb((prev) => {
      const nextHostels = editHostelId
        ? (prev.hostelBuildings || []).map((h) => (h.id === editHostelId ? rec : h))
        : [rec, ...(prev.hostelBuildings || [])];
      const prevFac = getFacilityOptions(prev);
      const nextBlocks = prevFac.hostelBlocks.includes(name) ? prevFac.hostelBlocks : [...prevFac.hostelBlocks, name];
      return {
        ...prev,
        hostelBuildings: nextHostels,
        masterSettings: { ...prev.masterSettings, facilityOptions: { ...prevFac, hostelBlocks: nextBlocks } },
      };
    }, editHostelId ? `Hostel "${name}" updated!` : `Hostel "${name}" created & synced to Admission & Warden Desk!`);
    setHForm(emptyHostel);
    setEditHostelId(null);
  };

  const addHostelRoom = (e) => {
    e.preventDefault();
    const h = hostels.find((x) => x.id === rmForm.hostelId);
    if (!h || !rmForm.roomNo.trim()) return;
    const rec = {
      id: `HRM-${Date.now().toString().slice(-5)}`,
      ...rmForm,
      hostelName: h.name,
      roomNo: rmForm.roomNo.trim().toUpperCase(),
      capacity: Math.max(1, Number(rmForm.capacity) || 1),
      annualFee: Number(rmForm.annualFee) || 0,
    };
    updateDb((prev) => ({
      ...prev,
      hostelRooms: [rec, ...(prev.hostelRooms || [])],
    }), `Room ${rec.roomNo} added to ${h.name}!`);
    setRmForm((p) => ({ ...p, roomNo: '' }));
  };

  const getRoomOccupants = (room) =>
    (db.students || []).filter(
      (s) => s.requiresHostel && s.hostelBlock === room.hostelName && (s.hostelRoomNo || '').toUpperCase() === room.roomNo.toUpperCase()
    );

  const allotStudentToRoom = (e) => {
    e.preventDefault();
    const room = hostelRooms.find((r) => r.id === allotRoomPick.roomId);
    if (!room || !allotRoomPick.studentUsn) return;
    updateDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.usn === allotRoomPick.studentUsn
          ? {
              ...s,
              requiresHostel: true,
              hostelBlock: room.hostelName,
              hostelRoomType: room.roomType,
              hostelRoomNo: room.roomNo,
              hostelFee: room.annualFee || s.hostelFee || 0,
            }
          : s
      ),
    }), `Allotted student to ${room.hostelName} — Room ${room.roomNo}!`);
    setAllotRoomPick({ studentUsn: '', roomId: '' });
  };

  // --- MESS HALL HANDLERS ---
  const saveMessHall = (e) => {
    e.preventDefault();
    const name = msForm.name.trim();
    if (!name) return;
    const mgr = workers.find((w) => w.id === msForm.managerId);
    const rec = {
      id: editMessId || `MSH-${Date.now().toString().slice(-4)}`,
      ...msForm,
      name,
      code: msForm.code.trim().toUpperCase() || `MH-${Date.now().toString().slice(-3)}`,
      seatingCapacity: Number(msForm.seatingCapacity) || 100,
      managerName: mgr ? mgr.name : '',
      managerPhone: mgr ? mgr.phone : '',
    };
    updateDb((prev) => {
      const nextMess = editMessId
        ? (prev.messHalls || []).map((m) => (m.id === editMessId ? rec : m))
        : [rec, ...(prev.messHalls || [])];
      const prevFac = getFacilityOptions(prev);
      const nextUnits = prevFac.messUnits.includes(name) ? prevFac.messUnits : [...prevFac.messUnits, name];
      return {
        ...prev,
        messHalls: nextMess,
        masterSettings: { ...prev.masterSettings, facilityOptions: { ...prevFac, messUnits: nextUnits } },
      };
    }, editMessId ? `Mess Hall "${name}" updated!` : `Mess Hall "${name}" created & synced!`);
    setMsForm(emptyMess);
    setEditMessId(null);
  };

  const allotStudentToMess = (e) => {
    e.preventDefault();
    if (!allotMessPick.studentUsn || !allotMessPick.messName) return;
    updateDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.usn === allotMessPick.studentUsn
          ? { ...s, requiresMess: true, messUnit: allotMessPick.messName }
          : s
      ),
    }), `Student allotted to ${allotMessPick.messName}!`);
    setAllotMessPick({ studentUsn: '', messName: '' });
  };

  // --- ACADEMIC / DEPARTMENT BUILDINGS HANDLERS ---
  const saveAcadBuilding = (e) => {
    e.preventDefault();
    const name = abForm.name.trim();
    if (!name) return;
    const rec = {
      id: editAbId || `BLD-${Date.now().toString().slice(-4)}`,
      ...abForm,
      name,
      code: abForm.code.trim().toUpperCase() || `AB-${Date.now().toString().slice(-3)}`,
      floors: Number(abForm.floors) || 1,
    };
    updateDb((prev) => ({
      ...prev,
      collegeBuildings: editAbId
        ? (prev.collegeBuildings || []).map((b) => (b.id === editAbId ? rec : b))
        : [rec, ...(prev.collegeBuildings || [])],
    }), editAbId ? `Building "${name}" updated!` : `College Building "${name}" added!`);
    setAbForm(emptyAcad);
    setEditAbId(null);
  };

  const addBuildingSpace = (e) => {
    e.preventDefault();
    const b = collegeBuildings.find((x) => x.id === spForm.buildingId);
    if (!b || !spForm.roomNo.trim()) return;
    const rec = {
      id: `SPC-${Date.now().toString().slice(-5)}`,
      ...spForm,
      buildingName: b.name,
      roomNo: spForm.roomNo.trim().toUpperCase(),
      name: spForm.name.trim() || `${spForm.spaceType} ${spForm.roomNo}`,
      dept: spForm.dept || (b.departments?.[0] || ''),
      capacity: Number(spForm.capacity) || 30,
    };
    updateDb((prev) => ({
      ...prev,
      buildingRooms: [rec, ...(prev.buildingRooms || [])],
    }), `Added ${rec.spaceType} "${rec.roomNo}" to ${b.name}!`);
    setSpForm((p) => ({ ...p, roomNo: '', name: '' }));
  };

  const addBuildingMaint = (e) => {
    e.preventDefault();
    if (!bmForm.buildingRef.trim()) return;
    const rec = {
      id: `BMT-${Date.now().toString().slice(-4)}`,
      ...bmForm,
      cost: Number(bmForm.cost) || 0,
      loggedBy: currentUser?.name || 'Master Admin',
    };
    updateDb((prev) => ({
      ...prev,
      buildingMaintenance: [rec, ...(prev.buildingMaintenance || [])],
    }), 'Building maintenance request logged!');
    setBmForm((p) => ({ ...p, roomOrArea: '', cost: '', notes: '' }));
  };

  const toggleMulti = (list, val) => (list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);

  const totalHostelBeds = hostelRooms.reduce((acc, r) => acc + (Number(r.capacity) || 0), 0);
  const totalMessSeats = messHalls.reduce((acc, m) => acc + (Number(m.seatingCapacity) || 0), 0);

  return (
    <div className="stack">
      <PageHeader
        title="Campus Buildings, Hostels, Rooms &amp; Mess Hall Allotment"
        subtitle="Manage Hostel Buildings & Rooms (with live bed occupancy), Mess Halls & Dining Allotments, Department-wise College Buildings (Classrooms, Labs, Seminar Halls) & Maintenance — reflected live across all 5 portals."
      />

      <div className="grid-4">
        <StatCard label="Hostels &amp; Rooms" value={`${hostels.length} / ${hostelRooms.length}`} hint={`${totalHostelBeds} total beds`} icon={Home} />
        <StatCard label="Mess Halls" value={messHalls.length} hint={`${totalMessSeats} total seating`} icon={Utensils} tone="success" />
        <StatCard label="College Dept Buildings" value={collegeBuildings.length} hint={`${buildingRooms.length} classrooms/labs`} icon={Building2} />
        <StatCard label="Open Maintenance" value={bMaint.filter((m) => m.status !== 'Resolved').length} icon={Wrench} tone="warning" />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'hostels' ? 'active' : ''}`} onClick={() => setSubTab('hostels')}>
          1. Hostels &amp; Rooms ({hostels.length} / {hostelRooms.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'mess' ? 'active' : ''}`} onClick={() => setSubTab('mess')}>
          2. Mess Halls &amp; Allotment ({messHalls.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'academic' ? 'active' : ''}`} onClick={() => setSubTab('academic')}>
          3. College Buildings — {terms.deptLabel}-wise ({collegeBuildings.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'maintenance' ? 'active' : ''}`} onClick={() => setSubTab('maintenance')}>
          4. Building Maintenance ({bMaint.length})
        </button>
      </div>

      {/* ==================== TAB 1: HOSTEL BUILDINGS & ROOMS ==================== */}
      {subTab === 'hostels' && (
        <div className="stack">
          <UniversalExcelBar
            title="Hostel Rooms — Bulk Excel Import & Export"
            fileBaseName="Hostel-Rooms"
            sheetName="Hostel_Rooms"
            columns={[
              { key: 'hostelName', label: 'Hostel Building Name', required: true, sample: hostels[0]?.name || 'Boys Hostel — Block A', aliases: ['hostel', 'block'] },
              { key: 'roomNo', label: 'Room No', required: true, sample: 'A-101', aliases: ['room'] },
              { key: 'floor', label: 'Floor', sample: '1st Floor' },
              { key: 'roomType', label: 'Room Type', sample: 'Double Sharing', aliases: ['type'] },
              { key: 'capacity', label: 'Bed Capacity', sample: '2', aliases: ['beds'] },
              { key: 'annualFee', label: 'Annual Room Fee', sample: '45000', aliases: ['fee'] },
              { key: 'amenities', label: 'Room Features', sample: 'Attached Bath, Fan, Table' },
            ]}
            exportRows={hostelRooms.map((r) => ({
              'Hostel Building Name': r.hostelName,
              'Room No': r.roomNo,
              'Floor': r.floor,
              'Room Type': r.roomType,
              'Bed Capacity': r.capacity,
              'Annual Room Fee': r.annualFee || 0,
              'Room Features': r.amenities || '',
            }))}
            onImportRows={(rows) => {
              updateDb((prev) => {
                const nextHostels = [...(prev.hostelBuildings || [])];
                const nextRooms = [...(prev.hostelRooms || [])];
                const prevFac = getFacilityOptions(prev);
                const nextBlocks = [...prevFac.hostelBlocks];
                rows.forEach((r, idx) => {
                  const hName = String(r.hostelName || '').trim();
                  const rmNo = String(r.roomNo || '').trim().toUpperCase();
                  if (!hName || !rmNo) return;
                  let h = nextHostels.find((x) => x.name.toLowerCase() === hName.toLowerCase());
                  if (!h) {
                    h = { id: `HST-${Date.now().toString().slice(-4)}-${idx}`, name: hName, code: hName.slice(0, 5).toUpperCase().replace(/[^A-Z0-9]/g, ''), category: 'Boys Hostel', floors: 3, wardenId: '', wardenName: '', wardenPhone: '', amenities: ['Wi-Fi'], status: 'Active', notes: '' };
                    nextHostels.unshift(h);
                  }
                  if (!nextBlocks.includes(h.name)) nextBlocks.push(h.name);
                  nextRooms.unshift({
                    id: `HRM-${Date.now().toString().slice(-4)}-${idx}`,
                    hostelId: h.id,
                    hostelName: h.name,
                    roomNo: rmNo,
                    floor: String(r.floor || '1st Floor').trim(),
                    roomType: String(r.roomType || 'Double Sharing').trim(),
                    capacity: Math.max(1, Number(r.capacity) || 2),
                    annualFee: Number(r.annualFee) || 0,
                    amenities: String(r.amenities || '').trim(),
                    status: 'Available',
                  });
                });
                return {
                  ...prev,
                  hostelBuildings: nextHostels,
                  hostelRooms: nextRooms,
                  masterSettings: { ...prev.masterSettings, facilityOptions: { ...prevFac, hostelBlocks: nextBlocks } },
                };
              }, `Imported ${rows.length} hostel room(s)!`);
            }}
          />
          <div className="grid-2">
            {/* Add / Edit Hostel Building */}
            <form className="card stack" onSubmit={saveHostel}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <span className="card-title">{editHostelId ? 'Edit Hostel Building' : 'Add Hostel Building / Block'}</span>
                {editHostelId && <button type="button" className="btn btn-sm" onClick={() => { setEditHostelId(null); setHForm(emptyHostel); }}>Cancel</button>}
              </div>
              <div className="grid-2">
                <div className="field"><label>Hostel Name *</label><input className="input" placeholder="e.g. Vivekananda Boys Hostel" value={hForm.name} onChange={(e) => setHForm({ ...hForm, name: e.target.value })} required /></div>
                <div className="field"><label>Short Code</label><input className="input" placeholder="e.g. VBH-A" value={hForm.code} onChange={(e) => setHForm({ ...hForm, code: e.target.value })} /></div>
                <CustomizableSelect
                  label="Hostel Category"
                  group="facility"
                  listKey="hostelCategories"
                  value={hForm.category}
                  onChange={(val) => setHForm((p) => ({ ...p, category: val }))}
                />
                <div className="field"><label>Total Floors</label><input type="number" min="1" className="input" value={hForm.floors} onChange={(e) => setHForm({ ...hForm, floors: e.target.value })} /></div>
                <div className="field">
                  <label>Assigned Warden / Hostel Head</label>
                  <select className="select" value={hForm.wardenId} onChange={(e) => setHForm({ ...hForm, wardenId: e.target.value })}>
                    <option value="">Select College Worker...</option>
                    {workers.map((w) => <option key={w.id} value={w.id}>{w.name} ({(w.roles || [w.role]).join(', ')})</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Status</label>
                  <select className="select" value={hForm.status} onChange={(e) => setHForm({ ...hForm, status: e.target.value })}>
                    <option>Active</option><option>Full</option><option>Under Renovation</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Amenities (Customizable):</label>
                <div className="row">
                  {facOpts.buildingAmenities.map((am) => (
                    <button key={am} type="button" className={`btn btn-sm ${hForm.amenities.includes(am) ? 'btn-primary' : ''}`} onClick={() => setHForm((p) => ({ ...p, amenities: toggleMulti(p.amenities, am) }))}>
                      {hForm.amenities.includes(am) ? '✓ ' : '+ '}{am}
                    </button>
                  ))}
                </div>
              </div>
              <div><button type="submit" className="btn btn-primary"><Plus size={14} /> {editHostelId ? 'Update Hostel' : 'Add Hostel Building'}</button></div>
            </form>

            {/* Add Room to Hostel + Quick Room Allotment */}
            <div className="stack">
              <form className="card stack" onSubmit={addHostelRoom}>
                <div className="card-title">Add Room Inside Hostel</div>
                <div className="grid-2">
                  <div className="field">
                    <label>Hostel Building *</label>
                    <select className="select" value={rmForm.hostelId} onChange={(e) => setRmForm({ ...rmForm, hostelId: e.target.value })} required>
                      <option value="">Select Hostel...</option>
                      {hostels.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.code})</option>)}
                    </select>
                  </div>
                  <div className="field"><label>Room No. *</label><input className="input" placeholder="e.g. A-101, G-204" value={rmForm.roomNo} onChange={(e) => setRmForm({ ...rmForm, roomNo: e.target.value })} required /></div>
                  <div className="field"><label>Floor</label><input className="input" placeholder="e.g. 1st Floor" value={rmForm.floor} onChange={(e) => setRmForm({ ...rmForm, floor: e.target.value })} /></div>
                  <CustomizableSelect
                    label="Room Type"
                    group="facility"
                    listKey="hostelRoomTypes"
                    value={rmForm.roomType}
                    onChange={(val) => setRmForm((p) => ({ ...p, roomType: val }))}
                  />
                  <div className="field"><label>Bed Capacity</label><input type="number" min="1" className="input" value={rmForm.capacity} onChange={(e) => setRmForm({ ...rmForm, capacity: e.target.value })} /></div>
                  <div className="field"><label>Annual Room Fee (₹)</label><input type="number" className="input" placeholder="e.g. 45000" value={rmForm.annualFee} onChange={(e) => setRmForm({ ...rmForm, annualFee: e.target.value })} /></div>
                </div>
                <div className="custom-input-row">
                  <input className="input" placeholder="Room features (AC, Attached Bath, Balcony)..." value={rmForm.amenities} onChange={(e) => setRmForm({ ...rmForm, amenities: e.target.value })} />
                  <button type="submit" className="btn btn-primary"><Plus size={14} /> Add Room</button>
                </div>
              </form>

              <form className="card stack" onSubmit={allotStudentToRoom}>
                <div className="card-title">Quick Room Allotment to Student</div>
                <div className="grid-2">
                  <select className="select" value={allotRoomPick.studentUsn} onChange={(e) => setAllotRoomPick((p) => ({ ...p, studentUsn: e.target.value }))} required>
                    <option value="">Select Student...</option>
                    {(db.students || []).map((s) => <option key={s.usn} value={s.usn}>{s.name} ({s.idNumber || s.usn}) {s.hostelRoomNo ? `— [${s.hostelRoomNo}]` : ''}</option>)}
                  </select>
                  <select className="select" value={allotRoomPick.roomId} onChange={(e) => setAllotRoomPick((p) => ({ ...p, roomId: e.target.value }))} required>
                    <option value="">Select Hostel Room...</option>
                    {hostelRooms.map((r) => {
                      const occ = getRoomOccupants(r).length;
                      return <option key={r.id} value={r.id}>{r.hostelName} — {r.roomNo} ({occ}/{r.capacity} beds)</option>;
                    })}
                  </select>
                </div>
                <div><button type="submit" className="btn btn-sm btn-primary"><CheckCircle2 size={13} /> Allot Room &amp; Sync</button></div>
              </form>
            </div>
          </div>

          {/* Hostels & Rooms Inventory Cards */}
          {hostels.length === 0 ? (
            <EmptyState title="No Hostel Buildings Added Yet" message="Create a Hostel Building above and add rooms to track live bed occupancy." />
          ) : (
            <div className="stack">
              {hostels.map((h) => {
                const rooms = hostelRooms.filter((r) => r.hostelId === h.id);
                const hostelResidents = (db.students || []).filter((s) => s.requiresHostel && s.hostelBlock === h.name);
                return (
                  <div key={h.id} className="infra-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <strong style={{ fontSize: 15 }}>{h.name}</strong> <code>{h.code}</code> <span className="badge badge-info">{h.category}</span> <span className="badge">{h.floors} Floor(s)</span>
                        <div className="card-sub">
                          Warden/Head: <strong>{h.wardenName || 'Unassigned'}</strong> {h.wardenPhone ? `(${h.wardenPhone})` : ''} &middot; Allotted Residents: <strong>{hostelResidents.length}</strong>
                        </div>
                      </div>
                      <div className="row">
                        <button type="button" className="btn btn-sm" onClick={() => { setEditHostelId(h.id); setHForm({ ...emptyHostel, ...h }); }}><Edit3 size={13} /></button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, hostelBuildings: (prev.hostelBuildings || []).filter((x) => x.id !== h.id) }), 'Hostel removed')}><Trash2 size={13} /></button>
                      </div>
                    </div>
                    <div className="row" style={{ gap: 5 }}>
                      {(h.amenities || []).map((am) => <span key={am} className="badge">{am}</span>)}
                    </div>
                    {rooms.length === 0 ? (
                      <div className="card-sub">No rooms added to this hostel yet.</div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead><tr><th>Room No</th><th>Floor &amp; Type</th><th>Occupancy</th><th>Occupants</th><th>Fee</th><th>Action</th></tr></thead>
                          <tbody>
                            {rooms.map((r) => {
                              const occ = getRoomOccupants(r);
                              const full = occ.length >= r.capacity;
                              return (
                                <tr key={r.id}>
                                  <td><strong>{r.roomNo}</strong><div className="card-sub">{r.amenities}</div></td>
                                  <td>{r.floor} • {r.roomType}</td>
                                  <td><span className={`badge ${full ? 'badge-danger' : occ.length > 0 ? 'badge-warning' : 'badge-success'}`}>{occ.length} / {r.capacity} Beds</span></td>
                                  <td>{occ.length ? occ.map((s) => s.name).join(', ') : <span className="card-sub">Vacant</span>}</td>
                                  <td>{r.annualFee ? `₹${Number(r.annualFee).toLocaleString()}` : '—'}</td>
                                  <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, hostelRooms: (prev.hostelRooms || []).filter((x) => x.id !== r.id) }), 'Room removed')}><Trash2 size={12} /></button></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: MESS HALLS & ALLOTMENT ==================== */}
      {subTab === 'mess' && (
        <div className="stack">
          <div className="grid-2">
            <form className="card stack" onSubmit={saveMessHall}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <span className="card-title">{editMessId ? 'Edit Mess Hall' : 'Add Mess Hall / Dining Unit'}</span>
                {editMessId && <button type="button" className="btn btn-sm" onClick={() => { setEditMessId(null); setMsForm(emptyMess); }}>Cancel</button>}
              </div>
              <div className="grid-2">
                <div className="field"><label>Mess Hall Name *</label><input className="input" placeholder="e.g. Annapurna Main Mess Hall" value={msForm.name} onChange={(e) => setMsForm({ ...msForm, name: e.target.value })} required /></div>
                <div className="field"><label>Mess Code</label><input className="input" placeholder="e.g. MH-01" value={msForm.code} onChange={(e) => setMsForm({ ...msForm, code: e.target.value })} /></div>
                <div className="field"><label>Building / Location</label><input className="input" placeholder="e.g. Ground Floor, Hostel Annex" value={msForm.buildingLocation} onChange={(e) => setMsForm({ ...msForm, buildingLocation: e.target.value })} /></div>
                <div className="field"><label>Seating Capacity</label><input type="number" className="input" value={msForm.seatingCapacity} onChange={(e) => setMsForm({ ...msForm, seatingCapacity: e.target.value })} /></div>
                <div className="field">
                  <label>Assigned Mess Manager</label>
                  <select className="select" value={msForm.managerId} onChange={(e) => setMsForm({ ...msForm, managerId: e.target.value })}>
                    <option value="">Select College Worker...</option>
                    {workers.map((w) => <option key={w.id} value={w.id}>{w.name} ({(w.roles || [w.role]).join(', ')})</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Status</label>
                  <select className="select" value={msForm.status} onChange={(e) => setMsForm({ ...msForm, status: e.target.value })}>
                    <option>Operational</option><option>Under Maintenance</option><option>Closed</option>
                  </select>
                </div>
              </div>
              <div className="field"><label>Serving Timings</label><input className="input" value={msForm.timings} onChange={(e) => setMsForm({ ...msForm, timings: e.target.value })} /></div>
              <div className="field">
                <label>Supported Meal Types:</label>
                <div className="row">
                  {facOpts.mealPreferences.map((mp) => (
                    <button key={mp} type="button" className={`btn btn-sm ${msForm.mealTypes.includes(mp) ? 'btn-primary' : ''}`} onClick={() => setMsForm((p) => ({ ...p, mealTypes: toggleMulti(p.mealTypes, mp) }))}>
                      {msForm.mealTypes.includes(mp) ? '✓ ' : '+ '}{mp}
                    </button>
                  ))}
                </div>
              </div>
              {hostels.length > 0 && (
                <div className="field">
                  <label>Linked Hostel Blocks:</label>
                  <div className="row">
                    {hostels.map((h) => (
                      <button key={h.id} type="button" className={`btn btn-sm ${msForm.linkedHostels.includes(h.name) ? 'btn-primary' : ''}`} onClick={() => setMsForm((p) => ({ ...p, linkedHostels: toggleMulti(p.linkedHostels, h.name) }))}>
                        {msForm.linkedHostels.includes(h.name) ? '✓ ' : '+ '}{h.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div><button type="submit" className="btn btn-primary"><Plus size={14} /> {editMessId ? 'Update Mess Hall' : 'Add Mess Hall'}</button></div>
            </form>

            <form className="card stack" onSubmit={allotStudentToMess}>
              <div className="card-title">Quick Mess Hall Allotment to Student</div>
              <div className="card-sub">Allotted students immediately reflect in Requirement-Based Mess Desk headcounts.</div>
              <div className="field">
                <label>Select Student *</label>
                <select className="select" value={allotMessPick.studentUsn} onChange={(e) => setAllotMessPick((p) => ({ ...p, studentUsn: e.target.value }))} required>
                  <option value="">Choose Student...</option>
                  {(db.students || []).map((s) => <option key={s.usn} value={s.usn}>{s.name} ({s.idNumber || s.usn}) {s.requiresMess ? `— [${s.messUnit}]` : ''}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Select Mess Hall *</label>
                <select className="select" value={allotMessPick.messName} onChange={(e) => setAllotMessPick((p) => ({ ...p, messName: e.target.value }))} required>
                  <option value="">Choose Mess Hall...</option>
                  {Array.from(new Set([...messHalls.map((m) => m.name), ...facOpts.messUnits])).map((mn) => (
                    <option key={mn} value={mn}>{mn}</option>
                  ))}
                </select>
              </div>
              <div><button type="submit" className="btn btn-primary"><CheckCircle2 size={14} /> Allot Student to Mess Hall</button></div>
            </form>
          </div>

          {messHalls.length === 0 ? (
            <EmptyState title="No Mess Halls Added Yet" message="Create Mess Halls above to manage seating capacity, meal types, timings & linked hostel blocks." />
          ) : (
            <div className="grid-2">
              {messHalls.map((m) => {
                const allotted = (db.students || []).filter((s) => s.requiresMess && s.messUnit === m.name).length;
                const pct = Math.min(100, Math.round((allotted / Math.max(1, m.seatingCapacity)) * 100));
                return (
                  <div key={m.id} className="infra-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <strong>{m.name}</strong> <code>{m.code}</code>
                        <div className="card-sub">{m.buildingLocation || 'Campus'} • Manager: <strong>{m.managerName || 'Unassigned'}</strong></div>
                      </div>
                      <div className="row">
                        <span className={`badge ${m.status === 'Operational' ? 'badge-success' : 'badge-warning'}`}>{m.status}</span>
                        <button type="button" className="btn btn-sm" onClick={() => { setEditMessId(m.id); setMsForm({ ...emptyMess, ...m }); }}><Edit3 size={13} /></button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, messHalls: (prev.messHalls || []).filter((x) => x.id !== m.id) }), 'Mess hall removed')}><Trash2 size={13} /></button>
                      </div>
                    </div>
                    <div className="card-sub"><strong>Timings:</strong> {m.timings}</div>
                    <div className="row" style={{ gap: 5 }}>
                      {(m.mealTypes || []).map((t) => <span key={t} className="badge badge-info">{t}</span>)}
                      {(m.linkedHostels || []).map((lh) => <span key={lh} className="badge">{lh}</span>)}
                    </div>
                    <div>
                      <div className="row" style={{ justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                        <span><Users size={12} style={{ display: 'inline' }} /> Allotted Diners: <strong>{allotted}</strong></span>
                        <span>Seating Capacity: <strong>{m.seatingCapacity}</strong> ({pct}%)</span>
                      </div>
                      <div className="progress-track"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: COLLEGE ACADEMIC BUILDINGS (DEPARTMENT-WISE) ==================== */}
      {subTab === 'academic' && (
        <div className="stack">
          <UniversalExcelBar
            title="College Buildings, Classrooms & Labs — Bulk Excel Import & Export"
            fileBaseName="College-Buildings-Rooms"
            sheetName="Classrooms_Labs"
            columns={[
              { key: 'buildingName', label: 'Building Name', required: true, sample: collegeBuildings[0]?.name || 'CSE Academic Block', aliases: ['building', 'block'] },
              { key: 'roomNo', label: 'Room / Lab No', required: true, sample: 'CS-201', aliases: ['room', 'code'] },
              { key: 'name', label: 'Room / Lab Name', sample: 'AI & ML Lab', aliases: ['title'] },
              { key: 'spaceType', label: 'Space Type', sample: 'Practical / Computer Lab', aliases: ['type'] },
              { key: 'dept', label: terms.deptLabel, sample: db.departments[0]?.code || 'CSE', aliases: ['department'] },
              { key: 'floor', label: 'Floor', sample: '2nd Floor' },
              { key: 'capacity', label: 'Capacity', sample: '60', aliases: ['seats'] },
              { key: 'equipment', label: 'Equipment', sample: 'Projector, 40 PCs' },
            ]}
            exportRows={buildingRooms.map((sp) => ({
              'Building Name': sp.buildingName,
              'Room / Lab No': sp.roomNo,
              'Room / Lab Name': sp.name,
              'Space Type': sp.spaceType,
              [terms.deptLabel]: sp.dept || 'Shared',
              'Floor': sp.floor,
              'Capacity': sp.capacity,
              'Equipment': sp.equipment || '',
            }))}
            onImportRows={(rows) => {
              updateDb((prev) => {
                const nextBlds = [...(prev.collegeBuildings || [])];
                const nextSpaces = [...(prev.buildingRooms || [])];
                rows.forEach((r, idx) => {
                  const bName = String(r.buildingName || '').trim();
                  const rmNo = String(r.roomNo || '').trim().toUpperCase();
                  if (!bName || !rmNo) return;
                  const dept = String(r.dept || '').trim().toUpperCase();
                  let b = nextBlds.find((x) => x.name.toLowerCase() === bName.toLowerCase());
                  if (!b) {
                    b = { id: `BLD-${Date.now().toString().slice(-4)}-${idx}`, name: bName, code: bName.slice(0, 5).toUpperCase().replace(/[^A-Z0-9]/g, ''), buildingType: 'Academic Block', departments: dept ? [dept] : [], floors: 3, inchargeName: '', amenities: ['Wi-Fi'], status: 'Operational', notes: '' };
                    nextBlds.unshift(b);
                  } else if (dept && !(b.departments || []).includes(dept)) {
                    b.departments = [...(b.departments || []), dept];
                  }
                  nextSpaces.unshift({
                    id: `SPC-${Date.now().toString().slice(-4)}-${idx}`,
                    buildingId: b.id,
                    buildingName: b.name,
                    roomNo: rmNo,
                    name: String(r.name || `${r.spaceType || 'Classroom'} ${rmNo}`).trim(),
                    spaceType: String(r.spaceType || 'Classroom').trim(),
                    dept,
                    floor: String(r.floor || 'Ground Floor').trim(),
                    capacity: Number(r.capacity) || 40,
                    equipment: String(r.equipment || '').trim(),
                    status: 'Active',
                  });
                });
                return { ...prev, collegeBuildings: nextBlds, buildingRooms: nextSpaces };
              }, `Imported ${rows.length} building classroom/lab space(s)!`);
            }}
          />
          <div className="grid-2">
            <form className="card stack" onSubmit={saveAcadBuilding}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <span className="card-title">{editAbId ? 'Edit College Building' : `Add College Building (${terms.deptLabel}-wise)`}</span>
                {editAbId && <button type="button" className="btn btn-sm" onClick={() => { setEditAbId(null); setAbForm(emptyAcad); }}>Cancel</button>}
              </div>
              <div className="grid-2">
                <div className="field"><label>Building Name *</label><input className="input" placeholder="e.g. Sir M. Visvesvaraya CSE Block" value={abForm.name} onChange={(e) => setAbForm({ ...abForm, name: e.target.value })} required /></div>
                <div className="field"><label>Building Code</label><input className="input" placeholder="e.g. BLK-CS" value={abForm.code} onChange={(e) => setAbForm({ ...abForm, code: e.target.value })} /></div>
                <div className="field">
                  <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                    <label>Building Type</label>
                    <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '1px 6px', fontSize: 11 }} onClick={() => setShowCustom((p) => ({ ...p, buildingTypes: !p.buildingTypes }))}>+ Custom</button>
                  </div>
                  <select className="select" value={abForm.buildingType} onChange={(e) => setAbForm({ ...abForm, buildingType: e.target.value })}>
                    {facOpts.buildingTypes.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
                  </select>
                  {showCustom.buildingTypes && (
                    <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
                      <input className="input" style={{ padding: '4px 7px', fontSize: 12 }} placeholder="New Building Type..." value={customDraft.buildingTypes || ''} onChange={(e) => setCustomDraft((p) => ({ ...p, buildingTypes: e.target.value }))} />
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => addCustomFac('buildingTypes', setAbForm, 'buildingType')}>Add</button>
                    </div>
                  )}
                </div>
                <div className="field"><label>Floors</label><input type="number" min="1" className="input" value={abForm.floors} onChange={(e) => setAbForm({ ...abForm, floors: e.target.value })} /></div>
                <div className="field"><label>Building In-Charge / Coordinator</label><input className="input" placeholder="HOD / Facility Supervisor" value={abForm.inchargeName} onChange={(e) => setAbForm({ ...abForm, inchargeName: e.target.value })} /></div>
                <div className="field">
                  <label>Status</label>
                  <select className="select" value={abForm.status} onChange={(e) => setAbForm({ ...abForm, status: e.target.value })}>
                    <option>Operational</option><option>Under Construction</option><option>Maintenance</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Assigned {terms.deptLabel}(s):</label>
                <div className="row">
                  {(db.departments || []).length === 0 ? (
                    <span className="card-sub">Add {terms.deptLabel}s in Institution Settings or Customization Center first.</span>
                  ) : (
                    db.departments.map((d) => (
                      <button key={d.id} type="button" className={`btn btn-sm ${abForm.departments.includes(d.code) ? 'btn-primary' : ''}`} onClick={() => setAbForm((p) => ({ ...p, departments: toggleMulti(p.departments, d.code) }))}>
                        {abForm.departments.includes(d.code) ? '✓ ' : '+ '}{d.code}
                      </button>
                    ))
                  )}
                </div>
              </div>
              <div><button type="submit" className="btn btn-primary"><Plus size={14} /> {editAbId ? 'Update Building' : 'Add College Building'}</button></div>
            </form>

            {/* Add Classroom / Lab / Seminar Hall inside Building */}
            <form className="card stack" onSubmit={addBuildingSpace}>
              <div className="card-title">Add Classroom, {terms.practicalLabel}, Seminar Hall or Cabin</div>
              <div className="grid-2">
                <div className="field">
                  <label>College Building *</label>
                  <select className="select" value={spForm.buildingId} onChange={(e) => setSpForm({ ...spForm, buildingId: e.target.value })} required>
                    <option value="">Select Building...</option>
                    {collegeBuildings.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.code})</option>)}
                  </select>
                </div>
                <div className="field"><label>Room / Lab No. *</label><input className="input" placeholder="e.g. CS-201 / LAB-04" value={spForm.roomNo} onChange={(e) => setSpForm({ ...spForm, roomNo: e.target.value })} required /></div>
                <div className="field"><label>Room / Lab Name</label><input className="input" placeholder="e.g. AI & ML Lab / Lecture Hall 1" value={spForm.name} onChange={(e) => setSpForm({ ...spForm, name: e.target.value })} /></div>
                <div className="field">
                  <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                    <label>Space Type</label>
                    <button type="button" className="btn btn-sm btn-ghost" style={{ padding: '1px 6px', fontSize: 11 }} onClick={() => setShowCustom((p) => ({ ...p, spaceTypes: !p.spaceTypes }))}>+ Custom</button>
                  </div>
                  <select className="select" value={spForm.spaceType} onChange={(e) => setSpForm({ ...spForm, spaceType: e.target.value })}>
                    {facOpts.spaceTypes.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  {showCustom.spaceTypes && (
                    <div className="row" style={{ flexWrap: 'nowrap', marginTop: 4 }}>
                      <input className="input" style={{ padding: '4px 7px', fontSize: 12 }} placeholder="New Space Type..." value={customDraft.spaceTypes || ''} onChange={(e) => setCustomDraft((p) => ({ ...p, spaceTypes: e.target.value }))} />
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => addCustomFac('spaceTypes', setSpForm, 'spaceType')}>Add</button>
                    </div>
                  )}
                </div>
                <div className="field">
                  <label>{terms.deptLabel}</label>
                  <select className="select" value={spForm.dept} onChange={(e) => setSpForm({ ...spForm, dept: e.target.value })}>
                    <option value="">Shared / General</option>
                    {(db.departments || []).map((d) => <option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
                  </select>
                </div>
                <div className="field"><label>Floor &amp; Capacity</label><div className="row" style={{ flexWrap: 'nowrap' }}><input className="input" placeholder="Floor" value={spForm.floor} onChange={(e) => setSpForm({ ...spForm, floor: e.target.value })} /><input type="number" className="input" style={{ width: 90 }} placeholder="Seats" value={spForm.capacity} onChange={(e) => setSpForm({ ...spForm, capacity: e.target.value })} /></div></div>
              </div>
              <div className="custom-input-row">
                <input className="input" placeholder="Equipment (Smartboard, 40 PCs, Projector, AC)..." value={spForm.equipment} onChange={(e) => setSpForm({ ...spForm, equipment: e.target.value })} />
                <button type="submit" className="btn btn-primary"><Plus size={14} /> Add Room / Lab</button>
              </div>
            </form>
          </div>

          {collegeBuildings.length === 0 ? (
            <EmptyState title="No College Academic Buildings Added Yet" message="Add department-wise college buildings and classrooms/labs above." />
          ) : (
            <div className="stack">
              {collegeBuildings.map((b) => {
                const spaces = buildingRooms.filter((r) => r.buildingId === b.id);
                return (
                  <div key={b.id} className="infra-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <strong style={{ fontSize: 15 }}>{b.name}</strong> <code>{b.code}</code> <span className="badge badge-info">{b.buildingType}</span> <span className="badge">{b.floors} Floor(s)</span>
                        <div className="card-sub">
                          {terms.deptLabel}s: <strong>{(b.departments || []).join(', ') || 'All / Shared'}</strong> &middot; In-Charge: {b.inchargeName || '—'}
                        </div>
                      </div>
                      <div className="row">
                        <span className="badge badge-success">{b.status}</span>
                        <button type="button" className="btn btn-sm" onClick={() => { setEditAbId(b.id); setAbForm({ ...emptyAcad, ...b }); }}><Edit3 size={13} /></button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, collegeBuildings: (prev.collegeBuildings || []).filter((x) => x.id !== b.id) }), 'Building removed')}><Trash2 size={13} /></button>
                      </div>
                    </div>
                    {spaces.length === 0 ? (
                      <div className="card-sub">No classrooms or labs added in this building yet.</div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead><tr><th>Room No</th><th>Name &amp; Type</th><th>{terms.deptLabel}</th><th>Floor &amp; Seats</th><th>Equipment</th><th>Action</th></tr></thead>
                          <tbody>
                            {spaces.map((sp) => (
                              <tr key={sp.id}>
                                <td><code>{sp.roomNo}</code></td>
                                <td><strong>{sp.name}</strong> <span className="badge badge-info">{sp.spaceType}</span></td>
                                <td>{sp.dept || 'Shared'}</td>
                                <td>{sp.floor} • {sp.capacity} seats</td>
                                <td><span className="card-sub">{sp.equipment || '—'}</span></td>
                                <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, buildingRooms: (prev.buildingRooms || []).filter((x) => x.id !== sp.id) }), 'Space removed')}><Trash2 size={12} /></button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: BUILDING MAINTENANCE ==================== */}
      {subTab === 'maintenance' && (
        <div className="stack">
          <form className="card stack" onSubmit={addBuildingMaint}>
            <div className="card-title">Log Building, Hostel Room, Mess Hall or Lab Maintenance</div>
            <div className="grid-4">
              <div className="field">
                <label>Building / Hostel / Mess *</label>
                <input className="input" list="all-buildings-list" placeholder="Type or pick building..." value={bmForm.buildingRef} onChange={(e) => setBmForm({ ...bmForm, buildingRef: e.target.value })} required />
                <datalist id="all-buildings-list">
                  {[...hostels.map((h) => h.name), ...messHalls.map((m) => m.name), ...collegeBuildings.map((b) => b.name)].map((n) => <option key={n} value={n} />)}
                </datalist>
              </div>
              <div className="field"><label>Room / Floor / Area</label><input className="input" placeholder="e.g. Room A-204 / Kitchen / Lab 2" value={bmForm.roomOrArea} onChange={(e) => setBmForm({ ...bmForm, roomOrArea: e.target.value })} /></div>
              <CustomizableSelect
                label="Issue Type"
                group="facility"
                listKey="maintenanceIssues"
                value={bmForm.issueType}
                onChange={(val) => setBmForm((p) => ({ ...p, issueType: val }))}
              />
              <div className="field">
                <label>Priority</label>
                <select className="select" value={bmForm.priority} onChange={(e) => setBmForm({ ...bmForm, priority: e.target.value })}>
                  <option>Normal</option><option>High</option><option>Urgent</option>
                </select>
              </div>
              <div className="field"><label>Assigned Technician / Vendor</label><input className="input" value={bmForm.vendorOrStaff} onChange={(e) => setBmForm({ ...bmForm, vendorOrStaff: e.target.value })} /></div>
              <div className="field"><label>Est. Cost (₹)</label><input type="number" className="input" value={bmForm.cost} onChange={(e) => setBmForm({ ...bmForm, cost: e.target.value })} /></div>
              <div className="field" style={{ gridColumn: 'span 2' }}><label>Details</label><input className="input" placeholder="Describe work needed..." value={bmForm.notes} onChange={(e) => setBmForm({ ...bmForm, notes: e.target.value })} /></div>
            </div>
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Log Maintenance</button></div>
          </form>

          <div className="card stack">
            <div className="card-title">Campus Building Maintenance Register ({bMaint.length})</div>
            {bMaint.length === 0 ? (
              <EmptyState title="No Maintenance Logs" message="Log building, hostel room, mess hall, or lab repairs above." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Building &amp; Area</th><th>Issue &amp; Details</th><th>Vendor &amp; Cost</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {bMaint.map((m) => (
                      <tr key={m.id}>
                        <td><strong>{m.buildingRef}</strong><div className="card-sub">{m.roomOrArea || 'General'} • {m.date}</div></td>
                        <td><span className="badge badge-info">{m.issueType}</span> <span className={`badge ${m.priority === 'Urgent' ? 'badge-danger' : ''}`}>{m.priority}</span><div className="card-sub">{m.notes || '—'}</div></td>
                        <td>{m.vendorOrStaff || 'Campus Staff'}<div className="card-sub">₹{(Number(m.cost) || 0).toLocaleString()}</div></td>
                        <td><span className={`badge ${m.status === 'Resolved' ? 'badge-success' : 'badge-warning'}`}>{m.status}</span></td>
                        <td className="row">
                          <button type="button" className="btn btn-sm" onClick={() => updateDb((prev) => ({ ...prev, buildingMaintenance: (prev.buildingMaintenance || []).map((x) => (x.id === m.id ? { ...x, status: x.status === 'Resolved' ? 'Open' : 'Resolved' } : x)) }), 'Status updated')}><CheckCircle2 size={13} /></button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, buildingMaintenance: (prev.buildingMaintenance || []).filter((x) => x.id !== m.id) }), 'Deleted')}><Trash2 size={13} /></button>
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
