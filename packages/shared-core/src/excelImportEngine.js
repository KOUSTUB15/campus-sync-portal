import * as XLSX from 'xlsx';
import {
  getTerminology,
  getServiceOptions,
  getAdmissionOptions,
  getFacilityOptions,
  getTeacherRoleNames,
  getCollegeWorkerRoleNames,
  buildFullName,
  generateMemberCredentials,
  semesterToYearLevel,
} from './initialData.js';

export const ENTITY_META = {
  student: { id: 'student', label: 'Student', plural: 'Students Admission', portal: 'student', badge: 'badge-info' },
  teacher: { id: 'teacher', label: 'Teacher & HOD', plural: 'Teachers & HOD', portal: 'teacher', badge: 'badge-success' },
  office: { id: 'office', label: 'Office Worker', plural: 'Office Workers', portal: 'college', badge: 'badge-warning' },
  worker: { id: 'worker', label: 'College Worker', plural: 'College Workers', portal: 'worker', badge: '' },
};

// All canonical fields supported across Student, Teacher, Office Worker & College Worker imports
export const CANONICAL_FIELDS = [
  { key: 'recordType', label: 'Record Type (Student / Teacher / Office / Worker)' },
  { key: 'title', label: 'Title (MR. / MS. / DR.)' },
  { key: 'fullName', label: 'Full Name' },
  { key: 'firstName', label: 'First Name' },
  { key: 'middleName', label: 'Middle Name' },
  { key: 'lastName', label: 'Last Name' },
  { key: 'phone', label: 'Mobile / Phone' },
  { key: 'altPhone', label: 'Alternate Phone' },
  { key: 'personalEmail', label: 'Personal Email' },
  { key: 'parentEmail', label: 'Parent Email' },
  { key: 'email', label: 'Official College Email (Optional)' },
  { key: 'password', label: 'Login Password (Optional)' },
  { key: 'idNumber', label: 'ID Number / USN (Optional)' },
  { key: 'memberCode', label: 'Member Code (Optional)' },
  { key: 'gender', label: 'Gender' },
  { key: 'dob', label: 'Date of Birth' },
  { key: 'bloodGroup', label: 'Blood Group' },
  { key: 'motherTongue', label: 'Mother Tongue' },
  { key: 'nationality', label: 'Nationality' },
  { key: 'aadharNo', label: 'Aadhaar Number' },
  { key: 'panNo', label: 'PAN Number' },
  { key: 'penNumber', label: 'PEN Number (Student)' },
  { key: 'rfidBiometricNo', label: 'RFID / Biometric No' },
  { key: 'stateOfDomicile', label: 'Domicile State' },
  { key: 'careerGoal', label: 'Career Goal' },
  { key: 'isScholar', label: 'Is Scholar (Yes/No)' },
  { key: 'dept', label: 'Department / Course' },
  { key: 'semester', label: 'Semester / Year / Term' },
  { key: 'admissionDate', label: 'Admission Date' },
  { key: 'admissionQuota', label: 'Admission Quota' },
  { key: 'admissionType', label: 'Admission Type' },
  { key: 'previousInstitution', label: 'Previous School / College' },
  { key: 'parentName', label: 'Parent / Guardian Name' },
  { key: 'parentPhone', label: 'Parent / Guardian Phone' },
  { key: 'parentOccupation', label: 'Parent Occupation' },
  { key: 'address', label: 'Address' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'pincode', label: 'Pincode' },
  { key: 'feeTotal', label: 'Annual Fee Total (₹)' },
  { key: 'feePaid', label: 'Fee Paid (₹)' },
  { key: 'scholarship', label: 'Scholarship' },
  { key: 'qualification', label: 'Qualification' },
  { key: 'experience', label: 'Experience' },
  { key: 'specification', label: 'Specialization / Skills' },
  { key: 'staffCategory', label: 'Staff Category' },
  { key: 'appointmentType', label: 'Appointment Type' },
  { key: 'designation', label: 'Designation' },
  { key: 'roles', label: 'Portal Roles (comma separated)' },
  { key: 'userType', label: 'User Type' },
  { key: 'workerShift', label: 'Duty Shift' },
  { key: 'dutyNotes', label: 'Desk / Duty Notes' },
  { key: 'customRulesNote', label: 'Master Rule Note' },
  { key: 'drivingLicenseNo', label: 'Driving License / Badge No' },
  { key: 'emergencyContactName', label: 'Emergency Contact Name' },
  { key: 'emergencyContactPhone', label: 'Emergency Contact Phone' },
  { key: 'requiresHostel', label: 'Requires Hostel (Yes/No)' },
  { key: 'hostelBlock', label: 'Hostel Block' },
  { key: 'hostelRoomType', label: 'Hostel Room Type' },
  { key: 'hostelRoomNo', label: 'Hostel Room No' },
  { key: 'hostelFee', label: 'Hostel Fee (₹)' },
  { key: 'requiresMess', label: 'Requires Mess (Yes/No)' },
  { key: 'messUnit', label: 'Mess Unit / Hall' },
  { key: 'messPlan', label: 'Mess Plan' },
  { key: 'mealPreference', label: 'Meal Preference' },
  { key: 'messDietaryNotes', label: 'Dietary Notes' },
  { key: 'messFee', label: 'Mess Fee (₹)' },
  { key: 'requiresBus', label: 'Requires Bus (Yes/No)' },
  { key: 'busRoute', label: 'Bus Route' },
  { key: 'busVehicle', label: 'Bus Vehicle No' },
  { key: 'busStop', label: 'Bus Stop' },
  { key: 'busPassNo', label: 'Bus Pass No' },
  { key: 'busFee', label: 'Bus Fee (₹)' },
  { key: 'assignedHostelBlock', label: 'Assigned Hostel Block (Worker)' },
  { key: 'assignedMessUnit', label: 'Assigned Mess Unit (Worker)' },
  { key: 'assignedBusRoute', label: 'Assigned Bus Route (Worker)' },
  { key: 'assignedVehicleNo', label: 'Assigned Bus Vehicle (Worker)' },
  { key: 'assignedAmbulanceNo', label: 'Assigned Ambulance (Worker)' },
  { key: 'bankName', label: 'Bank Name' },
  { key: 'accountName', label: 'Bank Account Name' },
  { key: 'accountNo', label: 'Bank Account No' },
  { key: 'ifscNo', label: 'IFSC Code' },
  { key: 'pfNo', label: 'PF / UAN No' },
  { key: 'esicNo', label: 'ESIC No' },
  { key: 'basicPay', label: 'Basic Pay (₹)' },
  { key: 'actualPay', label: 'Actual Pay / Salary (₹)' },
  { key: 'isActive', label: 'Account Active (Yes/No)' },
];

// Normalized header synonyms so virtually ANY college Excel sheet maps automatically!
const HEADER_SYNONYMS = {
  recordType: ['recordtype', 'type', 'membertype', 'portal', 'portaltype', 'categorytype', 'personcategory', 'entitytype', 'persontype', 'employeetype', 'group'],
  title: ['title', 'salutation', 'prefix'],
  fullName: ['fullname', 'name', 'studentname', 'employeename', 'staffname', 'teachername', 'workername', 'candidatename', 'membername', 'nameofstudent', 'nameofemployee'],
  firstName: ['firstname', 'fname', 'givenname', 'first'],
  middleName: ['middlename', 'mname', 'fatherinitial', 'middle'],
  lastName: ['lastname', 'lname', 'surname', 'familyname', 'last'],
  phone: ['phone', 'mobile', 'mobileno', 'mobilenumber', 'phonenumber', 'contact', 'contactno', 'contactnumber', 'whatsapp', 'studentmobile', 'cell'],
  altPhone: ['altphone', 'alternatephone', 'alternatemobile', 'secondaryphone', 'landline', 'homephone'],
  personalEmail: ['personalemail', 'emailid', 'privateemail', 'studentemail', 'secondaryemail', 'gmail'],
  parentEmail: ['parentemail', 'guardianemail', 'fatheremail'],
  email: ['officialemail', 'collegeemail', 'loginemail', 'institutionalemail', 'workemail', 'email', 'officialcollegeemail'],
  password: ['password', 'defaultpassword', 'loginpassword', 'pass', 'pwd'],
  idNumber: ['idnumber', 'usn', 'rollno', 'rollnumber', 'regno', 'registrationno', 'enrollmentno', 'studentid', 'employeeid', 'empid', 'staffid', 'workerid', 'id', 'idno'],
  memberCode: ['membercode', 'studentcode', 'employeecode', 'staffcode', 'workercode', 'code', 'empcode'],
  gender: ['gender', 'sex'],
  dob: ['dob', 'dateofbirth', 'birthdate', 'birthday'],
  bloodGroup: ['bloodgroup', 'blood', 'bg'],
  motherTongue: ['mothertongue', 'language', 'nativelanguage'],
  nationality: ['nationality', 'country', 'citizenship'],
  aadharNo: ['aadharno', 'aadhaarno', 'aadhar', 'aadhaar', 'aadharnumber', 'aadhaarnumber', 'uid'],
  panNo: ['panno', 'pan', 'pannumber'],
  penNumber: ['pennumber', 'pen', 'penno', 'apaarid'],
  rfidBiometricNo: ['rfidbiometricno', 'rfid', 'biometric', 'biometricno', 'rfidno', 'smartcard', 'cardno'],
  stateOfDomicile: ['stateofdomicile', 'domicile', 'domicilestate'],
  careerGoal: ['careergoal', 'goal', 'aspiration'],
  isScholar: ['isscholar', 'scholar'],
  dept: ['dept', 'department', 'branch', 'course', 'basiccourse', 'stream', 'speciality', 'program', 'programme', 'facultydept'],
  semester: ['semester', 'sem', 'term', 'phase', 'prof', 'yearstandardsem', 'year', 'class', 'standard', 'currentsem', 'admittedsem'],
  admissionDate: ['admissiondate', 'dateofadmission', 'doj', 'joiningdate', 'joineddate', 'dateofjoining'],
  admissionQuota: ['admissionquota', 'quota', 'seatquota', 'seatcategory', 'category'],
  admissionType: ['admissiontype', 'entrytype', 'admtype'],
  previousInstitution: ['previousinstitution', 'previousschool', 'previouscollege', 'lastschool', 'lastcollege'],
  parentName: ['parentname', 'guardianname', 'fathername', 'mothername', 'parentguardianname'],
  parentPhone: ['parentphone', 'parentmobile', 'guardianphone', 'guardianmobile', 'fatherphone', 'fathermobile'],
  parentOccupation: ['parentoccupation', 'fatheroccupation', 'guardianoccupation'],
  address: ['address', 'residentialaddress', 'presentaddress', 'homeaddress', 'streetaddress', 'localaddress'],
  city: ['city', 'town', 'taluk', 'district'],
  state: ['state', 'province'],
  pincode: ['pincode', 'pin', 'zip', 'zipcode', 'postalcode'],
  feeTotal: ['feetotal', 'totalfee', 'annualfee', 'tuitionfee', 'fees', 'annualtuitionfee'],
  feePaid: ['feepaid', 'paidfee', 'amountpaid', 'paid'],
  scholarship: ['scholarship', 'scholarshipname'],
  qualification: ['qualification', 'degree', 'education', 'highestqualification'],
  experience: ['experience', 'exp', 'yearsofexperience', 'experienceyears'],
  specification: ['specification', 'specialization', 'skills', 'domain', 'expertise', 'subjectexpertise'],
  staffCategory: ['staffcategory', 'employeecategory', 'workercategory'],
  appointmentType: ['appointmenttype', 'employmenttype', 'jobtype', 'contracttype'],
  designation: ['designation', 'post', 'position', 'jobtitle', 'rank'],
  roles: ['roles', 'portalroles', 'officeroles', 'teacherroles', 'workerroles', 'role', 'assignedroles', 'accessroles'],
  userType: ['usertype', 'accounttype'],
  workerShift: ['workershift', 'shift', 'dutyshift', 'shifttiming'],
  dutyNotes: ['dutynotes', 'worknotes', 'desknotes', 'desk', 'workscope', 'dutyinstructions', 'remarks', 'notes'],
  customRulesNote: ['customrulesnote', 'rulenote', 'masterrulenote', 'specialrule'],
  drivingLicenseNo: ['drivinglicenseno', 'drivinglicense', 'licenseno', 'license', 'dlno', 'dl', 'badgeno'],
  emergencyContactName: ['emergencycontactname', 'emergencyname', 'icecontact'],
  emergencyContactPhone: ['emergencycontactphone', 'emergencyphone', 'emergencymobile', 'emergencyno'],
  requiresHostel: ['requireshostel', 'hostelrequired', 'hostel', 'hostelaccess', 'isHosteller', 'ishosteller', 'needshostel'],
  hostelBlock: ['hostelblock', 'hostelname', 'hostelbuilding', 'block'],
  hostelRoomType: ['hostelroomtype', 'roomtype', 'sharingtype'],
  hostelRoomNo: ['hostelroomno', 'roomno', 'roomnumber', 'bedno', 'room'],
  hostelFee: ['hostelfee', 'hostelfees'],
  requiresMess: ['requiresmess', 'messrequired', 'mess', 'messaccess', 'needsmess'],
  messUnit: ['messunit', 'messhall', 'messname', 'dininghall'],
  messPlan: ['messplan', 'mealplan'],
  mealPreference: ['mealpreference', 'diet', 'dietpreference', 'foodpreference', 'vegnonveg'],
  messDietaryNotes: ['messdietarynotes', 'dietarynotes', 'allergy', 'foodnotes'],
  messFee: ['messfee', 'messfees'],
  requiresBus: ['requiresbus', 'busrequired', 'collegebus', 'bus', 'busaccess', 'transport', 'needsbus'],
  busRoute: ['busroute', 'route', 'routename', 'transportroute'],
  busVehicle: ['busvehicle', 'busno', 'busnumber', 'vehicleno', 'vehiclenumber'],
  busStop: ['busstop', 'boardingstop', 'pickupstop', 'stop', 'pickuppoint'],
  busPassNo: ['buspassno', 'buspass', 'passno'],
  busFee: ['busfee', 'transportfee', 'busfees'],
  assignedHostelBlock: ['assignedhostelblock', 'managedhostel', 'wardenblock'],
  assignedMessUnit: ['assignedmessunit', 'managedmess'],
  assignedBusRoute: ['assignedbusroute', 'driverroute'],
  assignedVehicleNo: ['assignedvehicleno', 'assignedbus', 'assignedvehicle'],
  assignedAmbulanceNo: ['assignedambulanceno', 'assignedambulance', 'ambulance', 'ambulanceno'],
  bankName: ['bankname', 'bank'],
  accountName: ['accountname', 'accountholder', 'accountholdername', 'bankholder'],
  accountNo: ['accountno', 'accountnumber', 'bankaccount', 'bankaccountno', 'acno'],
  ifscNo: ['ifscno', 'ifsc', 'ifsccode'],
  pfNo: ['pfno', 'pf', 'uanno', 'uan', 'epf'],
  esicNo: ['esicno', 'esic', 'esci'],
  basicPay: ['basicpay', 'basic', 'basicsalary'],
  actualPay: ['actualpay', 'salary', 'monthlypay', 'monthlysalary', 'grosssalary', 'netpay', 'pay', 'ctc'],
  isActive: ['isactive', 'active', 'status', 'accountstatus'],
};

function normHeader(h) {
  return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanVal(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return v.toISOString().slice(0, 10);
  }
  return String(v).trim();
}

export function parseBoolFlag(v, defaultVal = false) {
  if (typeof v === 'boolean') return v;
  const s = cleanVal(v).toLowerCase();
  if (!s) return defaultVal;
  if (['yes', 'y', 'true', '1', 'required', 'allotted', 'active', 'on', 'enabled'].includes(s)) return true;
  if (['no', 'n', 'false', '0', 'none', 'na', 'n/a', 'inactive', 'off', 'disabled', 'day scholar'].includes(s)) return false;
  return defaultVal;
}

export function autoMapHeaders(headers = []) {
  const map = {};
  const usedTargets = new Set();

  headers.forEach((rawHeader) => {
    const n = normHeader(rawHeader);
    if (!n) return;

    // 1. Exact synonym match
    for (const [fieldKey, syns] of Object.entries(HEADER_SYNONYMS)) {
      if (syns.some((syn) => syn.toLowerCase() === n)) {
        if (!usedTargets.has(fieldKey)) {
          map[rawHeader] = fieldKey;
          usedTargets.add(fieldKey);
          return;
        }
      }
    }

    // 2. Partial contains match (for headers like "Official Email (Optional)" or "Student Mobile Number")
    for (const [fieldKey, syns] of Object.entries(HEADER_SYNONYMS)) {
      if (usedTargets.has(fieldKey)) continue;
      if (syns.some((syn) => syn.length >= 4 && (n.includes(syn.toLowerCase()) || syn.toLowerCase().includes(n)))) {
        map[rawHeader] = fieldKey;
        usedTargets.add(fieldKey);
        return;
      }
    }
  });

  return map;
}

export function detectEntityTypeFromSheetName(sheetName = '') {
  const s = normHeader(sheetName);
  if (!s) return '';
  if (s.includes('instruction') || s.includes('readme') || s.includes('guide') || s.includes('help') || s.includes('note')) return 'SKIP_SHEET';
  if (s.includes('allinone') || s.includes('combined') || s.includes('masterlist')) return '';
  if (s.includes('student') || s.includes('admission') || s.includes('learner')) return 'student';
  if (s.includes('teacher') || s.includes('faculty') || s.includes('hod') || s.includes('prof')) return 'teacher';
  if (s.includes('collegeworker') || s.includes('hostel') || s.includes('mess') || s.includes('driver') || s.includes('ambulance') || s.includes('security')) return 'worker';
  if (s.includes('office') || s.includes('accountant') || s.includes('clerk') || s.includes('librarian') || s.includes('peon') || s.includes('adminstaff')) return 'office';
  return '';
}

export function detectEntityTypeForRow(mappedRow, sheetHint = '', forcedMode = 'all') {
  if (forcedMode && forcedMode !== 'all') return forcedMode;
  if (sheetHint && sheetHint !== 'SKIP_SHEET') return sheetHint;

  const explicit = [
    mappedRow.recordType,
    mappedRow.userType,
    mappedRow.staffCategory,
    mappedRow.roles,
    mappedRow.designation,
  ]
    .map((x) => String(x || '').toLowerCase())
    .join(' ');

  if (/\b(student|learner|undergrad|ug|pg student|scholar)\b/.test(explicit)) return 'student';
  if (/\b(college worker|warden|hostel head|hostel manager|hostel warden|mess manager|mess staff|cook|bus driver|ambulance|driver|watchman|security|gardener|sweeper|housekeeping)\b/.test(explicit)) return 'worker';
  if (/\b(hod|head of department|professor|faculty|lecturer|teacher|teaching|lab instructor|practical instructor|class coordinator|exam coordinator)\b/.test(explicit)) return 'teacher';
  if (/\b(office|college admin|accountant|clerk|librarian|peon|registrar|cashier|office worker|non-teaching|administrative)\b/.test(explicit)) return 'office';

  // Heuristic from populated columns
  if (mappedRow.drivingLicenseNo || mappedRow.assignedHostelBlock || mappedRow.assignedMessUnit || mappedRow.assignedBusRoute || mappedRow.assignedAmbulanceNo || mappedRow.workerShift) {
    return 'worker';
  }
  if (mappedRow.semester || mappedRow.admissionQuota || mappedRow.parentName || mappedRow.penNumber || mappedRow.feeTotal) {
    return 'student';
  }
  if (mappedRow.basicPay || mappedRow.actualPay || mappedRow.qualification || mappedRow.designation) {
    return 'teacher';
  }
  return 'student';
}

function splitName(mappedRow) {
  let first = cleanVal(mappedRow.firstName);
  let middle = cleanVal(mappedRow.middleName);
  let last = cleanVal(mappedRow.lastName);
  const full = cleanVal(mappedRow.fullName);

  if (!first && full) {
    // Strip leading title if embedded (e.g. "Dr. Rahul Sharma")
    const cleaned = full.replace(/^(mr|ms|mrs|dr|prof)\.?\s+/i, '').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    first = parts[0] || '';
    if (parts.length === 2) {
      last = parts[1];
    } else if (parts.length > 2) {
      middle = parts.slice(1, -1).join(' ');
      last = parts[parts.length - 1];
    }
  }
  const built = buildFullName({ firstName: first, middleName: middle, lastName: last, name: full });
  return { firstName: first, middleName: middle, lastName: last, name: built };
}

function parseRolesList(val, fallback) {
  const raw = cleanVal(val);
  if (!raw) return fallback ? [fallback] : [];
  return raw
    .split(/[,;+|/]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/**
 * Parses an uploaded Excel (.xlsx/.xls) or CSV file into sheet metadata + normalized raw rows.
 */
export async function parseExcelFile(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheets = [];

  wb.SheetNames.forEach((sheetName) => {
    const sheetHint = detectEntityTypeFromSheetName(sheetName);
    if (sheetHint === 'SKIP_SHEET') return;

    const ws = wb.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    if (!matrix || matrix.length < 2) return;

    // Find first non-empty header row (in case row 1 is a title banner)
    let headerRowIdx = 0;
    for (let i = 0; i < Math.min(5, matrix.length); i++) {
      const nonEmpty = matrix[i].filter((c) => cleanVal(c) !== '').length;
      if (nonEmpty >= 2) {
        headerRowIdx = i;
        break;
      }
    }

    const headers = matrix[headerRowIdx].map((h, idx) => cleanVal(h) || `Column_${idx + 1}`);
    const rawRows = [];
    for (let r = headerRowIdx + 1; r < matrix.length; r++) {
      const arr = matrix[r];
      if (!arr || arr.every((c) => cleanVal(c) === '')) continue;
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = arr[idx] ?? '';
      });
      rawRows.push(obj);
    }

    if (rawRows.length > 0) {
      sheets.push({
        sheetName,
        sheetHint,
        headers,
        autoMap: autoMapHeaders(headers),
        rawRows,
      });
    }
  });

  return { fileName: file.name, sheets };
}

/**
 * Builds preview rows with auto-fetched / auto-generated IDs, Codes, Official Emails & Default Passwords,
 * guaranteeing uniqueness across both existing DB records and the entire imported batch.
 */
export function buildImportPreview(sheets, customMapsBySheet, rowTypeOverrides, mode, db, duplicateMode = 'skip') {
  const serviceOpts = getServiceOptions(db);
  const admOpts = getAdmissionOptions(db);
  const facOpts = getFacilityOptions(db);
  const teacherRoleNames = getTeacherRoleNames(db);
  const workerRoleNames = getCollegeWorkerRoleNames(db);
  const officeRoleNames = (db.officeRoles && db.officeRoles.length)
    ? db.officeRoles.map((r) => r.name)
    : ['College Admin', 'Accountant', 'Peon', 'Clerk', 'Librarian'];

  const firstDept = db.departments[0]?.code || '';
  const firstSem = db.masterSettings.activeSemester || db.masterSettings.semesters[0] || '1st Sem';

  // Working shadow copy of DB so generateMemberCredentials produces unique sequential IDs & emails across the whole batch
  const shadowDb = {
    ...db,
    teachers: [...(db.teachers || [])],
    students: [...(db.students || [])],
    officeWorkers: [...(db.officeWorkers || [])],
    collegeWorkers: [...(db.collegeWorkers || [])],
    users: [...(db.users || [])],
  };

  const existingEmailMap = new Map();
  const existingIdMap = new Map();
  (db.users || []).forEach((u) => {
    if (u.email) existingEmailMap.set(u.email.toLowerCase(), u);
    if (u.refId) existingIdMap.set(String(u.refId).toUpperCase(), u);
  });

  const previewRows = [];
  let rowIndex = 0;

  sheets.forEach((sheet) => {
    const colMap = customMapsBySheet?.[sheet.sheetName] || sheet.autoMap;

    sheet.rawRows.forEach((rawObj) => {
      rowIndex += 1;
      const rowKey = `${sheet.sheetName}::${rowIndex}`;
      const mapped = {};
      Object.entries(colMap).forEach(([excelCol, fieldKey]) => {
        if (!fieldKey || fieldKey === '__ignore__') return;
        const val = rawObj[excelCol];
        if (cleanVal(val) !== '') {
          mapped[fieldKey] = val;
        }
      });

      const entityType = rowTypeOverrides?.[rowKey] || detectEntityTypeForRow(mapped, sheet.sheetHint, mode);
      const { firstName, middleName, lastName, name } = splitName(mapped);

      if (!name) {
        previewRows.push({
          rowKey,
          rowNo: rowIndex,
          sheetName: sheet.sheetName,
          entityType,
          name: '',
          status: 'error',
          reason: 'Missing Name (First Name or Full Name required)',
        });
        return;
      }

      const deptRaw = cleanVal(mapped.dept).toUpperCase();
      const dept = deptRaw || (entityType === 'office' ? 'College Office' : entityType === 'worker' ? 'CAMPUS-OPS' : firstDept || 'GEN');
      const phone = cleanVal(mapped.phone);
      const dob = cleanVal(mapped.dob);

      // Determine roles & designation per entity type
      let roles = [];
      let designation = cleanVal(mapped.designation);
      if (entityType === 'teacher') {
        roles = parseRolesList(mapped.roles, designation || (teacherRoleNames.includes('Faculty') ? 'Faculty' : teacherRoleNames[0] || 'Faculty'));
        designation = designation || roles[0] || 'Faculty';
      } else if (entityType === 'office') {
        roles = parseRolesList(mapped.roles, designation || officeRoleNames[0] || 'College Admin');
        designation = designation || roles[0] || 'College Admin';
      } else if (entityType === 'worker') {
        roles = parseRolesList(mapped.roles, designation || workerRoleNames[0] || 'Hostel Warden');
        designation = designation || roles[0] || 'Hostel Warden';
      } else {
        roles = ['Student'];
        designation = 'Student';
      }

      const explicitId = cleanVal(mapped.idNumber).toUpperCase();
      const explicitCode = cleanVal(mapped.memberCode).toUpperCase();
      const explicitEmail = cleanVal(mapped.email).toLowerCase();
      const explicitPass = cleanVal(mapped.password);

      // Check existing match for duplicate handling
      const existingMatch =
        (explicitId && existingIdMap.get(explicitId)) ||
        (explicitEmail && existingEmailMap.get(explicitEmail)) ||
        null;

      let status = 'new';
      let reason = 'Ready to Import';
      if (existingMatch) {
        if (duplicateMode === 'skip') {
          status = 'skip';
          reason = `Already exists (${existingMatch.refId} / ${existingMatch.email})`;
        } else {
          status = 'update';
          reason = `Will update existing ${existingMatch.portal} record (${existingMatch.refId})`;
        }
      }

      // Auto-generate ID, Code, Official College Email & Default Password
      const gen = generateMemberCredentials(shadowDb, entityType, {
        firstName: firstName || name.split(' ')[0],
        lastName: lastName || name.split(' ').slice(-1)[0] || '',
        dept,
        designation,
        userType: cleanVal(mapped.userType) || designation,
        phone,
        dob,
      });

      const finalId = status === 'update'
        ? existingMatch.refId
        : (explicitId || gen.idNumber);
      const finalCode = explicitCode || gen.memberCode;
      const finalEmail = status === 'update'
        ? (explicitEmail || existingMatch.email)
        : (explicitEmail && !shadowDb.users.some((u) => (u.email || '').toLowerCase() === explicitEmail) ? explicitEmail : gen.collegeEmail);
      const finalPassword = explicitPass.length >= 6 ? explicitPass : gen.defaultPassword;

      // Reserve credentials inside shadowDb so subsequent rows in this Excel batch get unique IDs & emails
      if (status !== 'skip') {
        const portalKey = entityType === 'office' ? 'college' : entityType;
        shadowDb.users.push({ id: `USR-${finalId}`, refId: finalId, portal: portalKey, email: finalEmail });
        if (entityType === 'student') shadowDb.students.push({ usn: finalId, idNumber: finalId });
        else if (entityType === 'teacher') shadowDb.teachers.push({ id: finalId, idNumber: finalId });
        else if (entityType === 'office') shadowDb.officeWorkers.push({ id: finalId, idNumber: finalId });
        else if (entityType === 'worker') shadowDb.collegeWorkers.push({ id: finalId, idNumber: finalId });
      }

      // Build complete hydrated payload per entityType
      const reqHostel = parseBoolFlag(mapped.requiresHostel, Boolean(cleanVal(mapped.hostelBlock) || cleanVal(mapped.hostelRoomNo)));
      const reqMess = parseBoolFlag(mapped.requiresMess, Boolean(cleanVal(mapped.messUnit) || cleanVal(mapped.messPlan)));
      const reqBus = parseBoolFlag(mapped.requiresBus, Boolean(cleanVal(mapped.busRoute) || cleanVal(mapped.busVehicle) || cleanVal(mapped.busStop)));
      const isActive = parseBoolFlag(mapped.isActive, true);
      const today = new Date().toISOString().slice(0, 10);

      let payload;
      if (entityType === 'student') {
        const sem = cleanVal(mapped.semester) || firstSem;
        payload = {
          usn: finalId,
          idNumber: finalId,
          memberCode: finalCode,
          title: cleanVal(mapped.title).toUpperCase() || 'MR.',
          firstName,
          middleName,
          lastName,
          name,
          gender: cleanVal(mapped.gender) || 'MALE',
          phone,
          altPhone: cleanVal(mapped.altPhone),
          personalEmail: cleanVal(mapped.personalEmail),
          parentEmail: cleanVal(mapped.parentEmail),
          email: finalEmail,
          password: finalPassword,
          dob,
          motherTongue: cleanVal(mapped.motherTongue),
          bloodGroup: cleanVal(mapped.bloodGroup),
          nationality: cleanVal(mapped.nationality) || 'Indian',
          aadharNo: cleanVal(mapped.aadharNo),
          panNo: cleanVal(mapped.panNo).toUpperCase(),
          penNumber: cleanVal(mapped.penNumber),
          rfidBiometricNo: cleanVal(mapped.rfidBiometricNo),
          stateOfDomicile: cleanVal(mapped.stateOfDomicile),
          careerGoal: cleanVal(mapped.careerGoal),
          isScholar: parseBoolFlag(mapped.isScholar, false) ? 'Yes' : 'No',
          admissionDate: cleanVal(mapped.admissionDate) || today,
          academicYear: db.masterSettings.academicYear || '2026-2027',
          dept,
          semester: sem,
          academicYearLevel: semesterToYearLevel(sem, db.masterSettings.semesters),
          admissionQuota: cleanVal(mapped.admissionQuota) || admOpts.admissionQuotas[0] || 'General Merit',
          admissionType: cleanVal(mapped.admissionType) || admOpts.admissionTypes[0] || 'Regular Admission',
          previousInstitution: cleanVal(mapped.previousInstitution),
          parentName: cleanVal(mapped.parentName),
          parentPhone: cleanVal(mapped.parentPhone),
          parentOccupation: cleanVal(mapped.parentOccupation),
          address: cleanVal(mapped.address),
          city: cleanVal(mapped.city),
          state: cleanVal(mapped.state),
          pincode: cleanVal(mapped.pincode),
          feeTotal: Number(mapped.feeTotal) || 0,
          feePaid: Number(mapped.feePaid) || 0,
          scholarship: cleanVal(mapped.scholarship) || 'None',
          requiresHostel: reqHostel,
          hostelBlock: reqHostel ? (cleanVal(mapped.hostelBlock) || facOpts.hostelBlocks[0] || '') : '',
          hostelRoomType: reqHostel ? (cleanVal(mapped.hostelRoomType) || facOpts.hostelRoomTypes[0] || '') : '',
          hostelRoomNo: reqHostel ? cleanVal(mapped.hostelRoomNo) : '',
          hostelFee: reqHostel ? (Number(mapped.hostelFee) || 0) : 0,
          requiresMess: reqMess,
          messUnit: reqMess ? (cleanVal(mapped.messUnit) || facOpts.messUnits[0] || '') : '',
          messPlan: reqMess ? (cleanVal(mapped.messPlan) || facOpts.messPlans[0] || '') : '',
          mealPreference: reqMess ? (cleanVal(mapped.mealPreference) || facOpts.mealPreferences[0] || 'Pure Veg') : '',
          messDietaryNotes: reqMess ? cleanVal(mapped.messDietaryNotes) : '',
          messFee: reqMess ? (Number(mapped.messFee) || 0) : 0,
          requiresBus: reqBus,
          busRoute: reqBus ? (cleanVal(mapped.busRoute) || facOpts.busRoutes[0] || '') : '',
          busVehicle: reqBus ? (cleanVal(mapped.busVehicle) || facOpts.busVehicles[0] || '') : '',
          busStop: reqBus ? (cleanVal(mapped.busStop) || facOpts.busStops[0] || '') : '',
          busPassNo: reqBus ? cleanVal(mapped.busPassNo) : '',
          busFee: reqBus ? (Number(mapped.busFee) || 0) : 0,
          eligibilityStatus: 'Eligible',
          admissionDocs: [],
          documents: [],
          examinations: [],
          isActive,
        };
      } else {
        const defaultStaffCat = entityType === 'teacher'
          ? (serviceOpts.staffCategories.find((x) => x.toLowerCase().includes('teaching')) || 'Teaching Staff')
          : entityType === 'office'
            ? (serviceOpts.staffCategories.find((x) => x.toLowerCase().includes('non-teaching') || x.toLowerCase().includes('admin')) || 'Non-Teaching Staff')
            : 'Campus Operations / Worker';

        payload = {
          id: finalId,
          idNumber: finalId,
          memberCode: finalCode,
          title: cleanVal(mapped.title).toUpperCase() || 'MR.',
          firstName,
          middleName,
          lastName,
          name,
          phone,
          altPhone: cleanVal(mapped.altPhone),
          personalEmail: cleanVal(mapped.personalEmail),
          email: finalEmail,
          password: finalPassword,
          bloodGroup: cleanVal(mapped.bloodGroup),
          dob,
          gender: cleanVal(mapped.gender) || 'Male',
          qualification: cleanVal(mapped.qualification),
          experience: cleanVal(mapped.experience),
          specification: cleanVal(mapped.specification),
          drivingLicenseNo: cleanVal(mapped.drivingLicenseNo),
          emergencyContactName: cleanVal(mapped.emergencyContactName),
          emergencyContactPhone: cleanVal(mapped.emergencyContactPhone),
          rfidBiometricNo: cleanVal(mapped.rfidBiometricNo),
          aadharNo: cleanVal(mapped.aadharNo),
          address: cleanVal(mapped.address),
          staffCategory: cleanVal(mapped.staffCategory) || defaultStaffCat,
          appointmentType: cleanVal(mapped.appointmentType) || serviceOpts.appointmentTypes[0] || 'Permanent',
          dept,
          designation,
          role: roles[0] || designation,
          roles,
          userType: cleanVal(mapped.userType) || (entityType === 'worker' ? 'College Worker' : roles[0] || designation),
          workerShift: cleanVal(mapped.workerShift) || (entityType === 'worker' ? facOpts.workerShifts[0] || 'Morning Shift' : ''),
          dutyNotes: cleanVal(mapped.dutyNotes),
          customRulesNote: cleanVal(mapped.customRulesNote),
          assignedHostelBlock: cleanVal(mapped.assignedHostelBlock) || (entityType === 'worker' ? cleanVal(mapped.hostelBlock) : ''),
          assignedMessUnit: cleanVal(mapped.assignedMessUnit) || (entityType === 'worker' ? cleanVal(mapped.messUnit) : ''),
          assignedBusRoute: cleanVal(mapped.assignedBusRoute) || (entityType === 'worker' ? cleanVal(mapped.busRoute) : ''),
          assignedVehicleNo: cleanVal(mapped.assignedVehicleNo) || (entityType === 'worker' ? cleanVal(mapped.busVehicle) : ''),
          assignedAmbulanceNo: cleanVal(mapped.assignedAmbulanceNo),
          requiresHostel: entityType !== 'worker' ? reqHostel : false,
          hostelBlock: entityType !== 'worker' && reqHostel ? (cleanVal(mapped.hostelBlock) || facOpts.hostelBlocks[0] || '') : '',
          hostelRoomType: entityType !== 'worker' && reqHostel ? (cleanVal(mapped.hostelRoomType) || facOpts.hostelRoomTypes[0] || '') : '',
          hostelRoomNo: entityType !== 'worker' && reqHostel ? cleanVal(mapped.hostelRoomNo) : '',
          requiresMess: entityType !== 'worker' ? reqMess : false,
          messUnit: entityType !== 'worker' && reqMess ? (cleanVal(mapped.messUnit) || facOpts.messUnits[0] || '') : '',
          messPlan: entityType !== 'worker' && reqMess ? (cleanVal(mapped.messPlan) || facOpts.messPlans[0] || '') : '',
          mealPreference: entityType !== 'worker' && reqMess ? (cleanVal(mapped.mealPreference) || facOpts.mealPreferences[0] || 'Pure Veg') : '',
          requiresBus: entityType !== 'worker' ? reqBus : false,
          busRoute: entityType !== 'worker' && reqBus ? (cleanVal(mapped.busRoute) || facOpts.busRoutes[0] || '') : '',
          busVehicle: entityType !== 'worker' && reqBus ? (cleanVal(mapped.busVehicle) || facOpts.busVehicles[0] || '') : '',
          busStop: entityType !== 'worker' && reqBus ? (cleanVal(mapped.busStop) || facOpts.busStops[0] || '') : '',
          bankName: cleanVal(mapped.bankName),
          accountName: cleanVal(mapped.accountName),
          accountNo: cleanVal(mapped.accountNo),
          ifscNo: cleanVal(mapped.ifscNo).toUpperCase(),
          panNo: cleanVal(mapped.panNo).toUpperCase(),
          pfNo: cleanVal(mapped.pfNo),
          esicNo: cleanVal(mapped.esicNo),
          basicPay: cleanVal(mapped.basicPay) === '' ? '' : Number(mapped.basicPay),
          actualPay: cleanVal(mapped.actualPay) === '' ? '' : Number(mapped.actualPay),
          documents: [],
          joinedDate: cleanVal(mapped.admissionDate) || today,
          isActive,
        };
      }

      const portalKey = entityType === 'office' ? 'college' : entityType;
      const userAccount = {
        id: `USR-${finalId}`,
        refId: finalId,
        portal: portalKey,
        subRole: entityType === 'student' ? 'Student' : roles.join(' + '),
        name,
        email: finalEmail,
        password: finalPassword,
        phone,
        dept: entityType === 'worker'
          ? (payload.assignedHostelBlock || payload.assignedMessUnit || payload.assignedBusRoute || payload.assignedAmbulanceNo || 'Campus Ops')
          : dept,
        isActive,
      };

      previewRows.push({
        rowKey,
        rowNo: rowIndex,
        sheetName: sheet.sheetName,
        entityType,
        name,
        deptOrUnit: userAccount.dept,
        roleOrSem: entityType === 'student' ? payload.semester : roles.join(' + '),
        idNumber: finalId,
        memberCode: finalCode,
        email: finalEmail,
        password: finalPassword,
        phone,
        facilitySummary: entityType === 'student'
          ? [payload.requiresHostel && 'Hostel', payload.requiresMess && 'Mess', payload.requiresBus && 'Bus'].filter(Boolean).join(', ') || 'Day Scholar'
          : (entityType === 'worker' ? (payload.workerShift || 'Standard') : (payload.staffCategory || '—')),
        status,
        reason,
        payload,
        userAccount,
      });
    });
  });

  return previewRows;
}

/**
 * Generates and downloads a formatted Excel (.xlsx) template for Student, Teacher, Office Worker,
 * College Worker, or All-in-One Multi-Sheet import.
 */
export function downloadExcelTemplate(mode = 'all', db = null) {
  const terms = getTerminology(db);
  const facOpts = getFacilityOptions(db);
  const firstDept = db?.departments?.[0]?.code || 'CSE';
  const firstSem = db?.masterSettings?.activeSemester || '1st Sem';
  const instSlug = (db?.masterSettings?.institutionCode || 'CAMPUS').replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'CAMPUS';

  const studentSample = [
    {
      'Title': 'MR.',
      'First Name': 'Aarav',
      'Middle Name': '',
      'Last Name': 'Patil',
      'Gender': 'MALE',
      'Mobile': '+91 9876543210',
      'Personal Email': 'aarav.patil@gmail.com',
      'DOB': '2006-05-14',
      'Blood Group': 'O+',
      'Mother Tongue': 'Kannada',
      'Nationality': 'Indian',
      'Aadhaar No': '1234-5678-9012',
      'PEN Number': 'PEN2026001',
      [terms.deptLabel]: firstDept,
      [terms.termLabel]: firstSem,
      'Admission Quota': 'Govt / CET / NEET',
      'Admission Type': 'Regular Admission',
      'Parent Name': 'Suresh Patil',
      'Parent Phone': '+91 9876500001',
      'Address': 'MG Road, Belagavi',
      'City': 'Belagavi',
      'State': 'Karnataka',
      'Pincode': '590001',
      'Fee Total': 95000,
      'Fee Paid': 50000,
      'Scholarship': 'None',
      'Requires Hostel': 'Yes',
      'Hostel Block': facOpts.hostelBlocks[0] || 'Boys Hostel — Block A',
      'Hostel Room Type': 'Double Sharing',
      'Hostel Room No': 'A-101',
      'Requires Mess': 'Yes',
      'Mess Unit': facOpts.messUnits[0] || 'Main Campus Mess',
      'Mess Plan': facOpts.messPlans[0] || 'Full Meal Plan (All Meals)',
      'Meal Preference': 'Pure Veg',
      'Requires Bus': 'No',
      'Bus Route': '',
      'Bus Vehicle': '',
      'Bus Stop': '',
      'ID Number (Optional - Auto Generated)': '',
      'Official Email (Optional - Auto Generated)': '',
      'Password (Optional - Auto Generated)': '',
    },
  ];

  const teacherSample = [
    {
      'Title': 'DR.',
      'First Name': 'Priya',
      'Middle Name': '',
      'Last Name': 'Deshmukh',
      'Phone': '+91 9845011122',
      'Personal Email': 'priya.deshmukh@gmail.com',
      'Blood Group': 'B+',
      'DOB': '1986-08-21',
      'Gender': 'Female',
      'Qualification': 'Ph.D (CSE)',
      'Experience': '10 Years',
      'Specialization': 'AI & Machine Learning',
      'Aadhaar No': '4321-8765-2109',
      'Address': 'Tilakwadi, Belagavi',
      'Staff Category': 'Teaching Staff',
      'Appointment Type': 'Permanent',
      [terms.deptLabel]: firstDept,
      'Designation': 'HOD',
      'Portal Roles': 'HOD, Faculty',
      'Bank Name': 'State Bank of India',
      'Account Name': 'Priya Deshmukh',
      'Account No': '30124567890',
      'IFSC': 'SBIN0001234',
      'PAN No': 'ABCDE1234F',
      'Basic Pay': 68000,
      'Actual Pay': 85000,
      'Requires Bus': 'No',
      'ID Number (Optional - Auto Generated)': '',
      'Official Email (Optional - Auto Generated)': '',
      'Password (Optional - Auto Generated)': '',
    },
  ];

  const officeSample = [
    {
      'Title': 'MR.',
      'First Name': 'Ramesh',
      'Middle Name': '',
      'Last Name': 'Kulkarni',
      'Phone': '+91 9845022233',
      'Personal Email': 'ramesh.kulkarni@gmail.com',
      'Blood Group': 'A+',
      'DOB': '1990-03-11',
      'Gender': 'Male',
      'Qualification': 'M.Com',
      'Experience': '7 Years',
      'Aadhaar No': '5555-6666-7777',
      'Address': 'Shahapur, Belagavi',
      'Staff Category': 'Administrative Staff',
      'Appointment Type': 'Permanent',
      'Department': 'College Office',
      'Designation': 'Accountant',
      'Office Roles': 'Accountant, Clerk',
      'Desk / Duty Notes': 'Fee Counter & Receipts Desk',
      'Bank Name': 'Canara Bank',
      'Account Name': 'Ramesh Kulkarni',
      'Account No': '112233445566',
      'IFSC': 'CNRB0001234',
      'Basic Pay': 32000,
      'Actual Pay': 38000,
      'ID Number (Optional - Auto Generated)': '',
      'Official Email (Optional - Auto Generated)': '',
      'Password (Optional - Auto Generated)': '',
    },
  ];

  const workerSample = [
    {
      'Title': 'MR.',
      'First Name': 'Mahesh',
      'Middle Name': '',
      'Last Name': 'Jadhav',
      'Phone': '+91 9845033344',
      'Personal Email': 'mahesh.jadhav@gmail.com',
      'Blood Group': 'O+',
      'DOB': '1988-11-05',
      'Gender': 'Male',
      'Qualification': 'Heavy Vehicle License',
      'Experience': '8 Years',
      'Driving License No': 'KA22-20160045123',
      'Emergency Contact Name': 'Sunita Jadhav',
      'Emergency Contact Phone': '+91 9845033399',
      'Aadhaar No': '8888-7777-6666',
      'Address': 'Kittur Road, Belagavi',
      'Staff Category': 'Transport & Driver Staff',
      'Appointment Type': 'Permanent',
      'Designation': 'College Bus Driver',
      'Worker Roles': 'College Bus Driver',
      'Duty Shift': facOpts.workerShifts[0] || 'Morning Shift',
      'Assigned Hostel Block': '',
      'Assigned Mess Unit': '',
      'Assigned Bus Route': facOpts.busRoutes[0] || 'Route 1 — City Center',
      'Assigned Bus Vehicle': facOpts.busVehicles[0] || 'BUS-01',
      'Assigned Ambulance': '',
      'Duty Notes': 'Morning Pickup & Evening Drop',
      'Bank Name': 'Union Bank',
      'Account No': '998877665544',
      'IFSC': 'UBIN0531234',
      'Basic Pay': 20000,
      'Actual Pay': 24000,
      'ID Number (Optional - Auto Generated)': '',
      'Official Email (Optional - Auto Generated)': '',
      'Password (Optional - Auto Generated)': '',
    },
  ];

  const combinedSample = [
    {
      'Record Type': 'Student',
      'Title': 'MS.',
      'First Name': 'Ananya',
      'Last Name': 'Desai',
      'Phone': '+91 9900112233',
      'DOB': '2006-07-19',
      'Gender': 'Female',
      [terms.deptLabel]: firstDept,
      [terms.termLabel]: firstSem,
      'Designation': 'Student',
      'Portal Roles': 'Student',
      'Parent Name': 'Prakash Desai',
      'Parent Phone': '+91 9900112299',
      'Fee Total': 95000,
      'Fee Paid': 95000,
      'Requires Hostel': 'Yes',
      'Hostel Block': facOpts.hostelBlocks[2] || 'Girls Hostel — Block A',
      'Requires Mess': 'Yes',
      'Mess Unit': facOpts.messUnits[0] || 'Main Campus Mess',
      'Meal Preference': 'Pure Veg',
      'Requires Bus': 'No',
      'Bus Route': '',
      'Duty Shift': '',
      'Driving License No': '',
      'Actual Pay': '',
      'ID Number (Optional)': '',
      'Official Email (Optional)': '',
      'Password (Optional)': '',
    },
    {
      'Record Type': 'Teacher',
      'Title': 'PROF.',
      'First Name': 'Vikram',
      'Last Name': 'Naik',
      'Phone': '+91 9900223344',
      'DOB': '1989-02-14',
      'Gender': 'Male',
      [terms.deptLabel]: firstDept,
      [terms.termLabel]: '',
      'Designation': 'Assistant Professor',
      'Portal Roles': 'Faculty',
      'Parent Name': '',
      'Parent Phone': '',
      'Fee Total': '',
      'Fee Paid': '',
      'Requires Hostel': 'No',
      'Hostel Block': '',
      'Requires Mess': 'No',
      'Mess Unit': '',
      'Meal Preference': '',
      'Requires Bus': 'No',
      'Bus Route': '',
      'Duty Shift': '',
      'Driving License No': '',
      'Actual Pay': 62000,
      'ID Number (Optional)': '',
      'Official Email (Optional)': '',
      'Password (Optional)': '',
    },
    {
      'Record Type': 'Office Worker',
      'Title': 'MR.',
      'First Name': 'Sandeep',
      'Last Name': 'Joshi',
      'Phone': '+91 9900334455',
      'DOB': '1991-09-25',
      'Gender': 'Male',
      [terms.deptLabel]: 'College Office',
      [terms.termLabel]: '',
      'Designation': 'Librarian',
      'Portal Roles': 'Librarian',
      'Parent Name': '',
      'Parent Phone': '',
      'Fee Total': '',
      'Fee Paid': '',
      'Requires Hostel': 'No',
      'Hostel Block': '',
      'Requires Mess': 'No',
      'Mess Unit': '',
      'Meal Preference': '',
      'Requires Bus': 'No',
      'Bus Route': '',
      'Duty Shift': '',
      'Driving License No': '',
      'Actual Pay': 34000,
      'ID Number (Optional)': '',
      'Official Email (Optional)': '',
      'Password (Optional)': '',
    },
    {
      'Record Type': 'College Worker',
      'Title': 'MR.',
      'First Name': 'Basavaraj',
      'Last Name': 'Gowda',
      'Phone': '+91 9900445566',
      'DOB': '1985-04-10',
      'Gender': 'Male',
      [terms.deptLabel]: 'CAMPUS-OPS',
      [terms.termLabel]: '',
      'Designation': 'Hostel Warden',
      'Portal Roles': 'Hostel Warden',
      'Parent Name': '',
      'Parent Phone': '',
      'Fee Total': '',
      'Fee Paid': '',
      'Requires Hostel': 'No',
      'Hostel Block': facOpts.hostelBlocks[0] || 'Boys Hostel — Block A',
      'Requires Mess': 'No',
      'Mess Unit': '',
      'Meal Preference': '',
      'Requires Bus': 'No',
      'Bus Route': '',
      'Duty Shift': facOpts.workerShifts[2] || 'Night Shift',
      'Driving License No': '',
      'Actual Pay': 26000,
      'ID Number (Optional)': '',
      'Official Email (Optional)': '',
      'Password (Optional)': '',
    },
  ];

  const instructions = [
    { 'Step': '1', 'Topic': 'How to Use This Template', 'Details': 'Replace the sample row(s) with your real data and save as .xlsx or .csv. You can also upload ANY existing college Excel sheet — our Smart Importer auto-maps columns!' },
    { 'Step': '2', 'Topic': 'Auto-Generated Credentials', 'Details': 'Leave ID Number, Code, Official Email, and Password blank to auto-generate unique credentials for every Student, Teacher/HOD, Office Worker & College Worker.' },
    { 'Step': '3', 'Topic': 'All-in-One Multi-Sheet or Combined', 'Details': 'Use either the 4 separate sheets (Students, Teachers_HOD, Office_Workers, College_Workers) OR put everyone in All_In_One_Combined with the Record Type column.' },
    { 'Step': '4', 'Topic': 'Hostel, Mess & Bus Columns', 'Details': 'Put Yes or No in Requires Hostel / Requires Mess / Requires Bus. Enabled students are automatically allotted to Hostel, Mess & Bus desks.' },
    { 'Step': '5', 'Topic': 'Multiple Roles', 'Details': 'Separate multiple roles with commas (e.g. "HOD, Faculty" or "Accountant, Clerk" or "Hostel Head, Mess Manager").' },
  ];

  const wb = XLSX.utils.book_new();

  const appendStyledSheet = (name, rows) => {
    const ws = XLSX.utils.json_to_sheet(rows);
    const keys = Object.keys(rows[0] || {});
    ws['!cols'] = keys.map((k) => ({ wch: Math.max(16, Math.min(34, k.length + 5)) }));
    XLSX.utils.book_append_sheet(wb, ws, name);
  };

  if (mode === 'student') {
    appendStyledSheet('Students', studentSample);
    appendStyledSheet('Instructions', instructions);
    XLSX.writeFile(wb, `${instSlug}-Students-Import-Template.xlsx`);
  } else if (mode === 'teacher') {
    appendStyledSheet('Teachers_HOD', teacherSample);
    appendStyledSheet('Instructions', instructions);
    XLSX.writeFile(wb, `${instSlug}-Teachers-HOD-Import-Template.xlsx`);
  } else if (mode === 'office') {
    appendStyledSheet('Office_Workers', officeSample);
    appendStyledSheet('Instructions', instructions);
    XLSX.writeFile(wb, `${instSlug}-Office-Workers-Import-Template.xlsx`);
  } else if (mode === 'worker') {
    appendStyledSheet('College_Workers', workerSample);
    appendStyledSheet('Instructions', instructions);
    XLSX.writeFile(wb, `${instSlug}-College-Workers-Import-Template.xlsx`);
  } else {
    appendStyledSheet('All_In_One_Combined', combinedSample);
    appendStyledSheet('Students', studentSample);
    appendStyledSheet('Teachers_HOD', teacherSample);
    appendStyledSheet('Office_Workers', officeSample);
    appendStyledSheet('College_Workers', workerSample);
    appendStyledSheet('Instructions', instructions);
    XLSX.writeFile(wb, `${instSlug}-All-In-One-Campus-Import-Template.xlsx`);
  }
}

/**
 * Exports all newly imported/updated records with their auto-generated IDs, Codes,
 * Official Emails, and Default Passwords as a formatted Excel (.xlsx) workbook.
 */
export function exportCredentialsToExcel(importedRows, institutionName = 'Campus') {
  if (!importedRows || !importedRows.length) return;
  const slug = institutionName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 12) || 'CAMPUS';
  const rows = importedRows.map((r, i) => ({
    'Sl No': i + 1,
    'Portal / Type': ENTITY_META[r.entityType]?.label || r.entityType,
    'ID Number': r.idNumber,
    'Member Code': r.memberCode,
    'Full Name': r.name,
    'Department / Unit': r.deptOrUnit,
    'Role / Semester': r.roleOrSem,
    'Official Login Email': r.email,
    'Default Password': r.password,
    'Phone': r.phone || '',
    'Facilities / Shift': r.facilitySummary || '',
    'Import Action': r.status === 'update' ? 'Updated' : 'Created',
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  const keys = Object.keys(rows[0]);
  ws['!cols'] = keys.map((k) => ({ wch: Math.max(15, Math.min(32, k.length + 6)) }));
  XLSX.utils.book_append_sheet(wb, ws, 'Issued_Credentials');
  XLSX.writeFile(wb, `${slug}-Imported-Credentials-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
