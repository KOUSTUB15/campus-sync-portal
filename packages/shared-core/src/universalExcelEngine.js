import * as XLSX from 'xlsx';
import { getTerminology, getFacilityOptions } from './initialData.js';

function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function clean(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  return String(v).trim();
}

export function getUniversalSchemas(db) {
  const terms = getTerminology(db);
  const fac = getFacilityOptions(db);
  const d0 = db?.departments?.[0]?.code || 'CSE';
  const s0 = db?.masterSettings?.activeSemester || db?.masterSettings?.semesters?.[0] || '1st Sem';
  const today = new Date().toISOString().slice(0, 10);

  return {
    subjectCatalog: {
      key: 'subjectCatalog',
      dbField: 'subjectCatalog',
      title: `Master ${terms.subjectLabel}s Catalog`,
      fileSlug: 'Master-Subjects-Catalog',
      columns: [
        { field: 'code', header: 'Subject Code', required: true, synonyms: ['code', 'subjectcode', 'coursecode', 'papercode'], sample: 'BCS501' },
        { field: 'name', header: `${terms.subjectLabel} Name`, required: true, synonyms: ['name', 'subjectname', 'coursename', 'title', 'papername'], sample: 'Software Engineering & Project Management' },
        { field: 'dept', header: terms.deptLabel, required: false, synonyms: ['dept', 'department', 'branch', 'course', 'stream', 'speciality'], sample: d0 },
        { field: 'semester', header: terms.termLabel, required: false, synonyms: ['semester', 'sem', 'term', 'phase', 'prof', 'year'], sample: s0 },
        { field: 'type', header: 'Subject Type', required: false, synonyms: ['type', 'subjecttype', 'coursetype', 'category'], sample: fac.subjectTypes[0] || 'Theory' },
        { field: 'credits', header: 'Credits', required: false, synonyms: ['credits', 'credit', 'cr'], sample: '4' },
        { field: 'maxMarks', header: 'Max Marks', required: false, synonyms: ['maxmarks', 'marks', 'totalmarks'], sample: '100' },
        { field: 'hoursPerWeek', header: 'Hours / Week', required: false, synonyms: ['hoursperweek', 'hours', 'weeklyhours', 'hrs'], sample: '4' },
        { field: 'scheme', header: 'Scheme / Curriculum', required: false, synonyms: ['scheme', 'curriculum', 'syllabusscheme', 'regulation'], sample: '2022 Scheme' },
        { field: 'description', header: 'Syllabus / Remarks', required: false, synonyms: ['description', 'remarks', 'notes', 'syllabus'], sample: 'Core subject' },
      ],
      buildRecord: (row) => ({
        id: `SCAT-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 900 + 100)}`,
        code: clean(row.code).toUpperCase(),
        name: clean(row.name),
        dept: clean(row.dept).toUpperCase() || d0,
        semester: clean(row.semester) || s0,
        type: clean(row.type) || fac.subjectTypes[0] || 'Theory',
        credits: Number(row.credits) || 4,
        maxMarks: Number(row.maxMarks) || Number(db?.masterSettings?.maxMarks) || 100,
        hoursPerWeek: Number(row.hoursPerWeek) || 4,
        scheme: clean(row.scheme),
        description: clean(row.description),
        createdAt: today,
      }),
      dedupeKey: (rec) => `${(rec.code || '').toUpperCase()}::${(rec.dept || '').toUpperCase()}::${(rec.semester || '').toUpperCase()}`,
    },

    subjects: {
      key: 'subjects',
      dbField: 'subjects',
      title: `${terms.subjectLabel} Faculty Allotments`,
      fileSlug: 'Subject-Faculty-Allotments',
      columns: [
        { field: 'code', header: 'Subject Code', required: true, synonyms: ['code', 'subjectcode', 'coursecode'], sample: 'BCS501' },
        { field: 'name', header: `${terms.subjectLabel} Name`, required: true, synonyms: ['name', 'subjectname', 'coursename', 'title'], sample: 'Software Engineering' },
        { field: 'dept', header: terms.deptLabel, required: false, synonyms: ['dept', 'department', 'branch', 'course'], sample: d0 },
        { field: 'semester', header: terms.termLabel, required: false, synonyms: ['semester', 'sem', 'term', 'phase', 'year'], sample: s0 },
        { field: 'type', header: 'Subject Type', required: false, synonyms: ['type', 'subjecttype'], sample: fac.subjectTypes[0] || 'Theory' },
        { field: 'credits', header: 'Credits', required: false, synonyms: ['credits', 'credit'], sample: '4' },
        { field: 'facultyRef', header: 'Faculty Name / Email / ID', required: false, synonyms: ['facultyref', 'faculty', 'facultyname', 'teacher', 'teachername', 'facultyid', 'facultyemail'], sample: db?.teachers?.[0]?.name || '' },
        { field: 'room', header: 'Default Room / Lab', required: false, synonyms: ['room', 'roomno', 'classroom', 'lab'], sample: 'CS-201' },
      ],
      buildRecord: (row, currentDb) => {
        const code = clean(row.code).toUpperCase();
        const catMatch = (currentDb?.subjectCatalog || []).find((c) => (c.code || '').toUpperCase() === code);
        const fRef = clean(row.facultyRef).toLowerCase();
        const fac = fRef
          ? (currentDb?.teachers || []).find(
              (t) =>
                (t.id || '').toLowerCase() === fRef ||
                (t.email || '').toLowerCase() === fRef ||
                (t.name || '').toLowerCase() === fRef ||
                (t.name || '').toLowerCase().includes(fRef)
            )
          : null;
        return {
          id: `SUB-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 900 + 100)}`,
          catalogId: catMatch?.id || '',
          code,
          name: clean(row.name) || catMatch?.name || code,
          dept: clean(row.dept).toUpperCase() || catMatch?.dept || d0,
          semester: clean(row.semester) || catMatch?.semester || s0,
          type: clean(row.type) || catMatch?.type || 'Theory',
          credits: Number(row.credits) || Number(catMatch?.credits) || 4,
          facultyId: fac ? fac.id : '',
          facultyName: fac ? fac.name : (clean(row.facultyRef) || 'Unassigned'),
          room: clean(row.room),
        };
      },
      dedupeKey: (rec) => `${(rec.code || '').toUpperCase()}::${(rec.dept || '').toUpperCase()}::${(rec.semester || '').toUpperCase()}::${(rec.facultyId || '').toUpperCase()}`,
    },

    departments: {
      key: 'departments',
      dbField: 'departments',
      title: `${terms.deptLabel}s / Courses`,
      fileSlug: 'Departments-List',
      columns: [
        { field: 'code', header: `${terms.deptLabel} Code`, required: true, synonyms: ['code', 'deptcode', 'branchcode', 'coursecode'], sample: 'CSE' },
        { field: 'name', header: `Full ${terms.deptLabel} Name`, required: true, synonyms: ['name', 'deptname', 'departmentname', 'fullname', 'branch', 'course'], sample: 'Computer Science & Engineering' },
      ],
      buildRecord: (row) => ({
        id: `DEPT-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        code: clean(row.code).toUpperCase(),
        name: clean(row.name),
      }),
      dedupeKey: (rec) => (rec.code || '').toUpperCase(),
    },

    libraryBooks: {
      key: 'libraryBooks',
      dbField: 'libraryBooks',
      title: 'Library Books Catalog',
      fileSlug: 'Library-Books',
      columns: [
        { field: 'title', header: 'Book Title', required: true, synonyms: ['title', 'booktitle', 'name'], sample: 'Operating System Concepts' },
        { field: 'author', header: 'Author', required: true, synonyms: ['author', 'authors', 'writer'], sample: 'Silberschatz, Galvin' },
        { field: 'isbn', header: 'ISBN / Book Code', required: false, synonyms: ['isbn', 'bookcode', 'code'], sample: '978-1119800378' },
        { field: 'category', header: 'Category', required: false, synonyms: ['category', 'type', 'genre'], sample: fac.bookCategories[0] || 'Textbook' },
        { field: 'totalCopies', header: 'Total Copies', required: false, synonyms: ['totalcopies', 'copies', 'qty', 'quantity', 'total'], sample: '10' },
        { field: 'availableCopies', header: 'Available Copies', required: false, synonyms: ['availablecopies', 'available', 'stock'], sample: '10' },
        { field: 'shelf', header: 'Shelf / Rack No', required: false, synonyms: ['shelf', 'rack', 'location', 'rackno'], sample: 'Rack A-4' },
      ],
      buildRecord: (row) => {
        const tot = Math.max(1, Number(row.totalCopies) || 1);
        const avail = row.availableCopies !== '' && row.availableCopies !== undefined ? Math.max(0, Number(row.availableCopies) || 0) : tot;
        return {
          id: `BK-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
          title: clean(row.title),
          author: clean(row.author) || 'Unknown',
          isbn: clean(row.isbn),
          category: clean(row.category) || fac.bookCategories[0] || 'Textbook',
          totalCopies: tot,
          availableCopies: Math.min(avail, tot),
          shelf: clean(row.shelf),
        };
      },
      dedupeKey: (rec) => `${(rec.isbn || '').toUpperCase() || (rec.title || '').toUpperCase()}`,
    },

    vehicles: {
      key: 'vehicles',
      dbField: 'vehicles',
      title: 'Campus Vehicles & Fleet',
      fileSlug: 'Campus-Vehicles',
      columns: [
        { field: 'vehicleCode', header: 'Vehicle Code', required: true, synonyms: ['vehiclecode', 'code', 'busno', 'vehicleno'], sample: 'BUS-05' },
        { field: 'regNo', header: 'Registration / Plate No', required: true, synonyms: ['regno', 'registrationno', 'plateno', 'numberplate'], sample: 'KA-22-F-4012' },
        { field: 'vehicleType', header: 'Vehicle Type', required: false, synonyms: ['vehicletype', 'type'], sample: fac.vehicleTypes[0] || 'College Bus' },
        { field: 'makeModel', header: 'Make / Model', required: false, synonyms: ['makemodel', 'model', 'make'], sample: 'Tata Starbus 2024' },
        { field: 'capacity', header: 'Capacity', required: false, synonyms: ['capacity', 'seats'], sample: '40' },
        { field: 'fuelType', header: 'Fuel Type', required: false, synonyms: ['fueltype', 'fuel'], sample: 'Diesel' },
        { field: 'assignedRoute', header: 'Assigned Route', required: false, synonyms: ['assignedroute', 'route', 'busroute'], sample: fac.busRoutes[0] || '' },
        { field: 'odometerKm', header: 'Odometer (km)', required: false, synonyms: ['odometerkm', 'odometer', 'km'], sample: '24500' },
        { field: 'insuranceExpiry', header: 'Insurance Expiry (YYYY-MM-DD)', required: false, synonyms: ['insuranceexpiry', 'insurance'], sample: '2027-06-30' },
        { field: 'fitnessExpiry', header: 'Fitness Expiry (YYYY-MM-DD)', required: false, synonyms: ['fitnessexpiry', 'fitness'], sample: '2027-06-30' },
        { field: 'pucExpiry', header: 'PUC Expiry (YYYY-MM-DD)', required: false, synonyms: ['pucexpiry', 'puc'], sample: '2027-03-31' },
        { field: 'nextServiceDate', header: 'Next Service Date', required: false, synonyms: ['nextservicedate', 'nextservice'], sample: '2027-02-15' },
        { field: 'status', header: 'Status', required: false, synonyms: ['status'], sample: 'Active' },
        { field: 'notes', header: 'Notes', required: false, synonyms: ['notes', 'remarks', 'equipment'], sample: 'GPS & CCTV installed' },
      ],
      buildRecord: (row) => ({
        id: `VEH-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        vehicleCode: clean(row.vehicleCode).toUpperCase(),
        regNo: clean(row.regNo).toUpperCase(),
        vehicleType: clean(row.vehicleType) || fac.vehicleTypes[0] || 'College Bus',
        makeModel: clean(row.makeModel),
        capacity: Number(row.capacity) || 40,
        fuelType: clean(row.fuelType) || 'Diesel',
        assignedRoute: clean(row.assignedRoute),
        assignedDriverId: '',
        assignedDriverName: '',
        assignedDriverPhone: '',
        odometerKm: clean(row.odometerKm),
        insuranceExpiry: clean(row.insuranceExpiry),
        fitnessExpiry: clean(row.fitnessExpiry),
        pucExpiry: clean(row.pucExpiry),
        lastServiceDate: '',
        nextServiceDate: clean(row.nextServiceDate),
        status: clean(row.status) || 'Active',
        notes: clean(row.notes),
        updatedAt: today,
      }),
      dedupeKey: (rec) => (rec.regNo || rec.vehicleCode || '').toUpperCase(),
    },

    vehicleMaintenance: {
      key: 'vehicleMaintenance',
      dbField: 'vehicleMaintenance',
      title: 'Vehicle Maintenance Logs',
      fileSlug: 'Vehicle-Maintenance-Logs',
      columns: [
        { field: 'vehicleCode', header: 'Vehicle Code', required: true, synonyms: ['vehiclecode', 'code', 'busno'], sample: 'BUS-01' },
        { field: 'vehicleRegNo', header: 'Plate / Reg No', required: false, synonyms: ['vehicleregno', 'regno', 'plateno'], sample: 'KA-22-F-4012' },
        { field: 'date', header: 'Service Date', required: true, synonyms: ['date', 'servicedate'], sample: today },
        { field: 'maintenanceType', header: 'Maintenance Type', required: false, synonyms: ['maintenancetype', 'type', 'service'], sample: fac.maintenanceTypes[0] || 'Routine Service' },
        { field: 'vendorName', header: 'Workshop / Vendor', required: false, synonyms: ['vendorname', 'vendor', 'workshop', 'garage'], sample: 'Authorized Service Center' },
        { field: 'cost', header: 'Cost (₹)', required: false, synonyms: ['cost', 'amount', 'expense'], sample: '4500' },
        { field: 'odometerKm', header: 'Odometer (km)', required: false, synonyms: ['odometerkm', 'odometer', 'km'], sample: '25000' },
        { field: 'nextServiceDueDate', header: 'Next Service Due', required: false, synonyms: ['nextserviceduedate', 'nextdue', 'nextservice'], sample: '2027-06-01' },
        { field: 'status', header: 'Status', required: false, synonyms: ['status'], sample: 'Completed' },
        { field: 'notes', header: 'Notes', required: false, synonyms: ['notes', 'remarks'], sample: 'Oil & filter changed' },
      ],
      buildRecord: (row, currentDb) => {
        const vCode = clean(row.vehicleCode).toUpperCase();
        const veh = (currentDb?.vehicles || []).find((v) => (v.vehicleCode || '').toUpperCase() === vCode);
        return {
          id: `VM-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
          vehicleId: veh?.id || '',
          vehicleCode: vCode,
          vehicleRegNo: clean(row.vehicleRegNo).toUpperCase() || veh?.regNo || '',
          vehicleType: veh?.vehicleType || 'College Bus',
          date: clean(row.date) || today,
          maintenanceType: clean(row.maintenanceType) || fac.maintenanceTypes[0] || 'Routine Service',
          vendorName: clean(row.vendorName),
          cost: Number(row.cost) || 0,
          odometerKm: clean(row.odometerKm),
          nextServiceDueDate: clean(row.nextServiceDueDate),
          status: clean(row.status) || 'Completed',
          notes: clean(row.notes),
          loggedBy: 'Excel Import',
          updatedAt: today,
        };
      },
      dedupeKey: (rec) => `${rec.vehicleCode}::${rec.date}::${rec.maintenanceType}`,
    },

    hostelBuildings: {
      key: 'hostelBuildings',
      dbField: 'hostelBuildings',
      title: 'Hostel Buildings',
      fileSlug: 'Hostel-Buildings',
      columns: [
        { field: 'name', header: 'Hostel Name', required: true, synonyms: ['name', 'hostelname', 'blockname'], sample: 'Vivekananda Boys Hostel' },
        { field: 'code', header: 'Hostel Code', required: false, synonyms: ['code', 'hostelcode'], sample: 'VBH-A' },
        { field: 'category', header: 'Category', required: false, synonyms: ['category', 'type'], sample: 'Boys Hostel' },
        { field: 'floors', header: 'Total Floors', required: false, synonyms: ['floors', 'totalfloors'], sample: '3' },
        { field: 'wardenName', header: 'Warden Name', required: false, synonyms: ['wardenname', 'warden'], sample: '' },
        { field: 'status', header: 'Status', required: false, synonyms: ['status'], sample: 'Active' },
      ],
      buildRecord: (row) => ({
        id: `HST-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        name: clean(row.name),
        code: clean(row.code).toUpperCase() || `HB-${Math.floor(Math.random() * 900 + 100)}`,
        category: clean(row.category) || 'Boys Hostel',
        floors: Number(row.floors) || 2,
        wardenId: '',
        wardenName: clean(row.wardenName),
        wardenPhone: '',
        amenities: ['Wi-Fi', 'RO Drinking Water', 'CCTV Surveillance'],
        status: clean(row.status) || 'Active',
        notes: '',
      }),
      dedupeKey: (rec) => (rec.name || '').toUpperCase(),
    },

    hostelRooms: {
      key: 'hostelRooms',
      dbField: 'hostelRooms',
      title: 'Hostel Rooms',
      fileSlug: 'Hostel-Rooms',
      columns: [
        { field: 'hostelName', header: 'Hostel Name', required: true, synonyms: ['hostelname', 'hostel', 'block'], sample: db?.hostelBuildings?.[0]?.name || fac.hostelBlocks[0] || 'Boys Hostel — Block A' },
        { field: 'roomNo', header: 'Room No', required: true, synonyms: ['roomno', 'room', 'roomnumber'], sample: 'A-101' },
        { field: 'floor', header: 'Floor', required: false, synonyms: ['floor'], sample: '1st Floor' },
        { field: 'roomType', header: 'Room Type', required: false, synonyms: ['roomtype', 'type', 'sharing'], sample: 'Double Sharing' },
        { field: 'capacity', header: 'Bed Capacity', required: false, synonyms: ['capacity', 'beds', 'bedcapacity'], sample: '2' },
        { field: 'annualFee', header: 'Annual Room Fee (₹)', required: false, synonyms: ['annualfee', 'fee', 'roomfee'], sample: '45000' },
        { field: 'amenities', header: 'Amenities', required: false, synonyms: ['amenities', 'features'], sample: 'Attached Bath, Study Table' },
      ],
      buildRecord: (row, currentDb) => {
        const hName = clean(row.hostelName);
        const hObj = (currentDb?.hostelBuildings || []).find((h) => (h.name || '').toLowerCase() === hName.toLowerCase());
        return {
          id: `HRM-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 900 + 100)}`,
          hostelId: hObj?.id || '',
          hostelName: hObj?.name || hName,
          roomNo: clean(row.roomNo).toUpperCase(),
          floor: clean(row.floor) || '1st Floor',
          roomType: clean(row.roomType) || 'Double Sharing',
          capacity: Math.max(1, Number(row.capacity) || 2),
          annualFee: Number(row.annualFee) || 0,
          amenities: clean(row.amenities) || 'Fan, Study Table',
          status: 'Available',
        };
      },
      dedupeKey: (rec) => `${(rec.hostelName || '').toUpperCase()}::${(rec.roomNo || '').toUpperCase()}`,
    },

    messHalls: {
      key: 'messHalls',
      dbField: 'messHalls',
      title: 'Campus Mess Halls',
      fileSlug: 'Mess-Halls',
      columns: [
        { field: 'name', header: 'Mess Hall Name', required: true, synonyms: ['name', 'messname', 'messhall'], sample: 'Main Campus Mess' },
        { field: 'code', header: 'Mess Code', required: false, synonyms: ['code', 'messcode'], sample: 'MH-01' },
        { field: 'buildingLocation', header: 'Location / Building', required: false, synonyms: ['buildinglocation', 'location', 'building'], sample: 'Hostel Annex Ground Floor' },
        { field: 'seatingCapacity', header: 'Seating Capacity', required: false, synonyms: ['seatingcapacity', 'capacity', 'seats'], sample: '200' },
        { field: 'timings', header: 'Serving Timings', required: false, synonyms: ['timings', 'hours'], sample: '07:30-09:00 | 12:30-14:00 | 19:30-21:00' },
        { field: 'status', header: 'Status', required: false, synonyms: ['status'], sample: 'Operational' },
      ],
      buildRecord: (row) => ({
        id: `MSH-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        name: clean(row.name),
        code: clean(row.code).toUpperCase() || `MH-${Math.floor(Math.random() * 900 + 100)}`,
        buildingLocation: clean(row.buildingLocation),
        seatingCapacity: Number(row.seatingCapacity) || 150,
        mealTypes: ['Pure Veg'],
        linkedHostels: [],
        managerId: '',
        managerName: '',
        managerPhone: '',
        timings: clean(row.timings) || '07:30-09:00 | 12:30-14:00 | 19:30-21:00',
        status: clean(row.status) || 'Operational',
        notes: '',
      }),
      dedupeKey: (rec) => (rec.name || '').toUpperCase(),
    },

    collegeBuildings: {
      key: 'collegeBuildings',
      dbField: 'collegeBuildings',
      title: `College Academic Buildings (${terms.deptLabel}-wise)`,
      fileSlug: 'College-Buildings',
      columns: [
        { field: 'name', header: 'Building Name', required: true, synonyms: ['name', 'buildingname'], sample: 'Main Engineering Block' },
        { field: 'code', header: 'Building Code', required: false, synonyms: ['code', 'buildingcode'], sample: 'BLK-A' },
        { field: 'buildingType', header: 'Building Type', required: false, synonyms: ['buildingtype', 'type'], sample: fac.buildingTypes[0] || 'Academic Block' },
        { field: 'departments', header: `${terms.deptLabel}s (comma separated)`, required: false, synonyms: ['departments', 'dept', 'department', 'branches'], sample: d0 },
        { field: 'floors', header: 'Floors', required: false, synonyms: ['floors', 'totalfloors'], sample: '3' },
        { field: 'inchargeName', header: 'In-Charge', required: false, synonyms: ['inchargename', 'incharge', 'coordinator'], sample: '' },
        { field: 'status', header: 'Status', required: false, synonyms: ['status'], sample: 'Operational' },
      ],
      buildRecord: (row) => ({
        id: `BLD-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        name: clean(row.name),
        code: clean(row.code).toUpperCase() || `AB-${Math.floor(Math.random() * 900 + 100)}`,
        buildingType: clean(row.buildingType) || fac.buildingTypes[0] || 'Academic Block',
        departments: clean(row.departments).split(/[,;|]+/).map((x) => x.trim().toUpperCase()).filter(Boolean),
        floors: Number(row.floors) || 2,
        inchargeName: clean(row.inchargeName),
        amenities: ['Wi-Fi', 'Power Backup / Generator'],
        status: clean(row.status) || 'Operational',
        notes: '',
      }),
      dedupeKey: (rec) => (rec.name || '').toUpperCase(),
    },

    buildingRooms: {
      key: 'buildingRooms',
      dbField: 'buildingRooms',
      title: 'Classrooms, Labs & Seminar Halls',
      fileSlug: 'Classrooms-Labs',
      columns: [
        { field: 'buildingName', header: 'Building Name', required: true, synonyms: ['buildingname', 'building'], sample: db?.collegeBuildings?.[0]?.name || 'Main Engineering Block' },
        { field: 'roomNo', header: 'Room / Lab No', required: true, synonyms: ['roomno', 'room', 'labno'], sample: 'CS-201' },
        { field: 'name', header: 'Room / Lab Name', required: false, synonyms: ['name', 'roomname', 'labname'], sample: 'AI & ML Lab' },
        { field: 'spaceType', header: 'Space Type', required: false, synonyms: ['spacetype', 'type'], sample: fac.spaceTypes[0] || 'Classroom' },
        { field: 'dept', header: terms.deptLabel, required: false, synonyms: ['dept', 'department', 'branch'], sample: d0 },
        { field: 'floor', header: 'Floor', required: false, synonyms: ['floor'], sample: '2nd Floor' },
        { field: 'capacity', header: 'Seating Capacity', required: false, synonyms: ['capacity', 'seats'], sample: '60' },
        { field: 'equipment', header: 'Equipment', required: false, synonyms: ['equipment', 'facilities'], sample: 'Projector, Whiteboard' },
      ],
      buildRecord: (row, currentDb) => {
        const bName = clean(row.buildingName);
        const bObj = (currentDb?.collegeBuildings || []).find((b) => (b.name || '').toLowerCase() === bName.toLowerCase());
        return {
          id: `SPC-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 900 + 100)}`,
          buildingId: bObj?.id || '',
          buildingName: bObj?.name || bName,
          roomNo: clean(row.roomNo).toUpperCase(),
          name: clean(row.name) || `${clean(row.spaceType) || 'Room'} ${clean(row.roomNo)}`,
          spaceType: clean(row.spaceType) || fac.spaceTypes[0] || 'Classroom',
          dept: clean(row.dept).toUpperCase(),
          floor: clean(row.floor) || 'Ground Floor',
          capacity: Number(row.capacity) || 40,
          equipment: clean(row.equipment),
          status: 'Active',
        };
      },
      dedupeKey: (rec) => `${(rec.buildingName || '').toUpperCase()}::${(rec.roomNo || '').toUpperCase()}`,
    },

    exams: {
      key: 'exams',
      dbField: 'exams',
      title: 'Examination Schedule',
      fileSlug: 'Exam-Schedule',
      columns: [
        { field: 'examName', header: 'Exam Name', required: true, synonyms: ['examname', 'exam', 'title'], sample: 'IA-1 Examination' },
        { field: 'subjectCode', header: 'Subject Code / Name', required: true, synonyms: ['subjectcode', 'subject', 'subjectname', 'code'], sample: 'BCS501' },
        { field: 'date', header: 'Exam Date (YYYY-MM-DD)', required: true, synonyms: ['date', 'examdate'], sample: today },
        { field: 'time', header: 'Time', required: false, synonyms: ['time', 'slot'], sample: '10:00 AM - 11:30 AM' },
        { field: 'room', header: 'Exam Hall / Room', required: false, synonyms: ['room', 'hall', 'venue'], sample: 'Hall 101' },
        { field: 'invigilator', header: 'Invigilator Name', required: false, synonyms: ['invigilator', 'invigilatorname', 'faculty'], sample: '' },
      ],
      buildRecord: (row, currentDb) => {
        const sRef = clean(row.subjectCode).toLowerCase();
        const sub = (currentDb?.subjects || []).find((s) => (s.code || '').toLowerCase() === sRef || (s.name || '').toLowerCase() === sRef);
        const invRef = clean(row.invigilator).toLowerCase();
        const fac = invRef ? (currentDb?.teachers || []).find((t) => (t.name || '').toLowerCase().includes(invRef)) : null;
        return {
          id: `EX-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
          examName: clean(row.examName),
          subjectId: sub?.id || '',
          subjectName: sub ? `${sub.code} ${sub.name}` : clean(row.subjectCode),
          date: clean(row.date) || today,
          time: clean(row.time) || '10:00 AM',
          room: clean(row.room),
          invigilatorId: fac?.id || '',
          invigilatorName: fac ? fac.name : (clean(row.invigilator) || 'TBA'),
        };
      },
      dedupeKey: (rec) => `${rec.examName}::${rec.subjectName}::${rec.date}`,
    },

    semesterCalendar: {
      key: 'semesterCalendar',
      dbField: 'semesterCalendar',
      title: `${terms.termLabel} Calendar Events`,
      fileSlug: 'Academic-Calendar',
      columns: [
        { field: 'date', header: 'Start Date (YYYY-MM-DD)', required: true, synonyms: ['date', 'startdate'], sample: today },
        { field: 'endDate', header: 'End Date (Optional)', required: false, synonyms: ['enddate', 'todate'], sample: '' },
        { field: 'title', header: 'Event Title', required: true, synonyms: ['title', 'event', 'name'], sample: 'Commencement of Classes' },
        { field: 'category', header: 'Category', required: false, synonyms: ['category', 'type'], sample: fac.calendarCategories[0] || 'Academic' },
        { field: 'description', header: 'Description', required: false, synonyms: ['description', 'notes', 'details'], sample: 'All departments' },
      ],
      buildRecord: (row) => ({
        id: `CAL-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        date: clean(row.date) || today,
        endDate: clean(row.endDate),
        title: clean(row.title),
        category: clean(row.category) || 'Academic',
        description: clean(row.description),
      }),
      dedupeKey: (rec) => `${rec.date}::${(rec.title || '').toUpperCase()}`,
    },

    financeRecords: {
      key: 'financeRecords',
      dbField: 'financeRecords',
      title: 'Finance & Fee Ledger',
      fileSlug: 'Finance-Ledger',
      columns: [
        { field: 'type', header: 'Entry Type', required: true, synonyms: ['type', 'entrytype', 'category'], sample: 'Fee Receipt' },
        { field: 'refName', header: 'Student / Staff / Vendor Name', required: true, synonyms: ['refname', 'name', 'studentname', 'payee'], sample: 'Aarav Patil' },
        { field: 'usnOrId', header: `${terms.idLabel} / Staff ID`, required: false, synonyms: ['usnorid', 'usn', 'id', 'idnumber'], sample: '' },
        { field: 'amount', header: 'Amount (₹)', required: true, synonyms: ['amount', 'fee', 'paid', 'total'], sample: '25000' },
        { field: 'date', header: 'Date (YYYY-MM-DD)', required: false, synonyms: ['date', 'paymentdate'], sample: today },
        { field: 'mode', header: 'Payment Mode', required: false, synonyms: ['mode', 'paymentmode'], sample: 'UPI' },
        { field: 'receiptNo', header: 'Receipt / Voucher No', required: false, synonyms: ['receiptno', 'voucherno', 'receipt'], sample: 'RCPT-1001' },
        { field: 'notes', header: 'Remarks / Notes', required: false, synonyms: ['notes', 'remarks'], sample: 'Tuition installment' },
      ],
      buildRecord: (row) => ({
        id: `FIN-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        type: clean(row.type) || 'Fee Receipt',
        refName: clean(row.refName),
        usnOrId: clean(row.usnOrId).toUpperCase(),
        amount: Number(row.amount) || 0,
        date: clean(row.date) || today,
        mode: clean(row.mode) || 'UPI',
        receiptNo: clean(row.receiptNo) || `RCPT-${Date.now().toString().slice(-5)}`,
        notes: clean(row.notes),
        createdBy: 'Excel Import',
      }),
      dedupeKey: (rec) => `${rec.receiptNo}::${rec.refName}::${rec.amount}`,
    },

    facilityRules: {
      key: 'facilityRules',
      dbField: 'facilityRules',
      title: 'Hostel, Mess, Bus & Worker Rules',
      fileSlug: 'Facility-Worker-Rules',
      columns: [
        { field: 'domain', header: 'Rule Domain', required: true, synonyms: ['domain', 'category', 'ruledomain'], sample: fac.ruleDomains[0] || 'Hostel Rules' },
        { field: 'title', header: 'Rule Title', required: true, synonyms: ['title', 'name', 'rule'], sample: 'Night Curfew Compliance' },
        { field: 'priority', header: 'Priority', required: false, synonyms: ['priority', 'level'], sample: 'Mandatory' },
        { field: 'applicableRoles', header: 'Applicable Roles (comma separated)', required: false, synonyms: ['applicableroles', 'roles'], sample: 'Hostel Warden, Hostel Head' },
        { field: 'description', header: 'Rule Details / Policy', required: true, synonyms: ['description', 'policy', 'details'], sample: 'Roll call must be completed by 9:30 PM daily.' },
      ],
      buildRecord: (row) => ({
        id: `RULE-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        domain: clean(row.domain) || fac.ruleDomains[0] || 'General Worker Rules',
        title: clean(row.title),
        priority: clean(row.priority) || 'Mandatory',
        applicableRoles: clean(row.applicableRoles).split(/[,;|]+/).map((x) => x.trim()).filter(Boolean),
        description: clean(row.description),
        isActive: true,
        updatedBy: 'Excel Import',
        updatedAt: today,
      }),
      dedupeKey: (rec) => `${(rec.domain || '').toUpperCase()}::${(rec.title || '').toUpperCase()}`,
    },

    campusEvents: {
      key: 'campusEvents',
      dbField: 'campusEvents',
      title: 'Campus Events & Placement Drives',
      fileSlug: 'Campus-Events',
      columns: [
        { field: 'title', header: 'Event Title', required: true, synonyms: ['title', 'name', 'event'], sample: 'Annual Tech Hackathon' },
        { field: 'category', header: 'Category', required: false, synonyms: ['category', 'type'], sample: fac.eventCategories[0] || 'Workshop / Seminar' },
        { field: 'date', header: 'Date (YYYY-MM-DD)', required: true, synonyms: ['date', 'eventdate'], sample: today },
        { field: 'time', header: 'Time', required: false, synonyms: ['time'], sample: '10:00' },
        { field: 'venue', header: 'Venue / Hall', required: false, synonyms: ['venue', 'hall', 'location'], sample: 'Main Auditorium' },
        { field: 'dept', header: `Target ${terms.deptLabel}`, required: false, synonyms: ['dept', 'department'], sample: '' },
        { field: 'organizer', header: 'Organizer', required: false, synonyms: ['organizer', 'coordinator'], sample: 'Placement Cell' },
        { field: 'description', header: 'Details', required: false, synonyms: ['description', 'details', 'notes'], sample: 'Open for all final year students' },
      ],
      buildRecord: (row) => ({
        id: `EVT-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`,
        title: clean(row.title),
        category: clean(row.category) || fac.eventCategories[0] || 'Workshop / Seminar',
        date: clean(row.date) || today,
        time: clean(row.time) || '10:00',
        venue: clean(row.venue),
        audience: 'All Portals',
        dept: clean(row.dept).toUpperCase(),
        organizer: clean(row.organizer) || 'Administration',
        description: clean(row.description),
        registrations: [],
        registrationOpen: true,
        createdAt: today,
      }),
      dedupeKey: (rec) => `${rec.date}::${(rec.title || '').toUpperCase()}`,
    },
  };
}

export function downloadUniversalTemplate(datasetKey, db) {
  const schemas = getUniversalSchemas(db);
  const schema = schemas[datasetKey];
  if (!schema) return;
  const instSlug = (db?.masterSettings?.institutionCode || 'CAMPUS').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'CAMPUS';

  const sampleRow = {};
  schema.columns.forEach((c) => {
    sampleRow[c.header] = c.sample ?? '';
  });

  const instrRows = [
    { Step: '1', Guideline: `Required Format for ${schema.title}`, Details: 'Keep Row 1 headers intact or upload any similar Excel/CSV sheet — columns auto-map and can be adjusted in the preview.' },
    { Step: '2', Guideline: 'Required Columns', Details: schema.columns.filter((c) => c.required).map((c) => c.header).join(', ') || 'All columns optional' },
    { Step: '3', Guideline: 'Date Format', Details: 'Use YYYY-MM-DD format for date fields (e.g. 2026-12-31).' },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet([sampleRow]);
  ws['!cols'] = schema.columns.map((c) => ({ wch: Math.max(18, Math.min(36, c.header.length + 6)) }));
  XLSX.utils.book_append_sheet(wb, ws, schema.fileSlug.slice(0, 31));

  const wsInstr = XLSX.utils.json_to_sheet(instrRows);
  wsInstr['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 70 }];
  XLSX.utils.book_append_sheet(wb, wsInstr, 'Required_Format_Guide');

  XLSX.writeFile(wb, `${instSlug}-${schema.fileSlug}-Format-Template.xlsx`);
}

export function exportUniversalExcel(datasetKey, db, customRows = null) {
  const schemas = getUniversalSchemas(db);
  const schema = schemas[datasetKey];
  if (!schema) return false;
  const rows = Array.isArray(customRows) ? customRows : (db?.[schema.dbField] || []);
  if (!rows.length) return false;

  const instSlug = (db?.masterSettings?.institutionCode || 'CAMPUS').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'CAMPUS';
  const flatRows = rows.map((rec, idx) => {
    const out = { 'Sl No': idx + 1 };
    schema.columns.forEach((c) => {
      let val = rec[c.field];
      if (c.field === 'facultyRef') val = rec.facultyName || rec.facultyId || '';
      if (c.field === 'subjectCode') val = rec.subjectName || rec.subjectCode || '';
      if (c.field === 'invigilator') val = rec.invigilatorName || '';
      if (Array.isArray(val)) val = val.join(', ');
      out[c.header] = val ?? '';
    });
    return out;
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(flatRows);
  const keys = Object.keys(flatRows[0]);
  ws['!cols'] = keys.map((k) => ({ wch: Math.max(14, Math.min(34, k.length + 6)) }));
  XLSX.utils.book_append_sheet(wb, ws, schema.fileSlug.slice(0, 31));
  XLSX.writeFile(wb, `${instSlug}-${schema.fileSlug}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  return true;
}

export async function parseUniversalExcel(file, datasetKey, db) {
  const schemas = getUniversalSchemas(db);
  const schema = schemas[datasetKey];
  if (!schema) throw new Error('Unknown dataset schema');

  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const targetSheetName = wb.SheetNames.find((n) => !/guide|instruction|readme/i.test(n)) || wb.SheetNames[0];
  if (!targetSheetName) throw new Error('No worksheet found in file');

  const ws = wb.Sheets[targetSheetName];
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!matrix || matrix.length < 2) throw new Error('Worksheet must have a header row and at least 1 data row.');

  let headerIdx = 0;
  for (let i = 0; i < Math.min(5, matrix.length); i++) {
    if (matrix[i].filter((c) => clean(c) !== '').length >= 2) {
      headerIdx = i;
      break;
    }
  }

  const headers = matrix[headerIdx].map((h, idx) => clean(h) || `Column_${idx + 1}`);
  const rawRows = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const arr = matrix[r];
    if (!arr || arr.every((c) => clean(c) === '')) continue;
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = arr[idx] ?? ''; });
    rawRows.push(obj);
  }

  // Auto-map Excel headers to schema fields
  const autoMap = {};
  const used = new Set();
  headers.forEach((rawH) => {
    const n = norm(rawH);
    for (const col of schema.columns) {
      if (used.has(col.field)) continue;
      const targets = [norm(col.header), norm(col.field), ...(col.synonyms || []).map(norm)];
      if (targets.includes(n)) {
        autoMap[rawH] = col.field;
        used.add(col.field);
        return;
      }
    }
    for (const col of schema.columns) {
      if (used.has(col.field)) continue;
      const targets = [norm(col.header), norm(col.field), ...(col.synonyms || []).map(norm)];
      if (targets.some((t) => t.length >= 4 && (n.includes(t) || t.includes(n)))) {
        autoMap[rawH] = col.field;
        used.add(col.field);
        return;
      }
    }
  });

  return { fileName: file.name, sheetName: targetSheetName, headers, autoMap, rawRows };
}
