// ZERO DEMO DATA: All real records are entered by users across the 4 portals.

export const EDUCATION_FIELDS = {
  Engineering: {
    label: 'Engineering & Technology',
    idLabel: 'USN',
    deptLabel: 'Department',
    termLabel: 'Semester',
    subjectLabel: 'Subject',
    practicalLabel: 'Lab',
    projectLabel: 'Project',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'],
  },
  Medical: {
    label: 'Medical / MBBS / Allied Health',
    idLabel: 'Reg. No',
    deptLabel: 'Speciality / Dept',
    termLabel: 'Phase / Prof',
    subjectLabel: 'Discipline / Subject',
    practicalLabel: 'Clinical Posting',
    projectLabel: 'Case Study / Research',
    semesters: ['1st Prof', '2nd Prof', '3rd Prof (Part 1)', '3rd Prof (Part 2)', 'Internship'],
  },
  Law: {
    label: 'Law (LLB / BA LLB)',
    idLabel: 'Enrollment No',
    deptLabel: 'Faculty / Stream',
    termLabel: 'Semester',
    subjectLabel: 'Law Paper',
    practicalLabel: 'Moot Court / Clinic',
    projectLabel: 'Legal Research',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem', '9th Sem', '10th Sem'],
  },
  ArtsScienceCommerce: {
    label: 'Arts, Science & Commerce (BA / BSc / BCom)',
    idLabel: 'Roll No',
    deptLabel: 'Department',
    termLabel: 'Semester',
    subjectLabel: 'Paper / Subject',
    practicalLabel: 'Practical / Seminar',
    projectLabel: 'Dissertation / Project',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem'],
  },
  Management: {
    label: 'Management (BBA / MBA)',
    idLabel: 'Roll No',
    deptLabel: 'Specialization',
    termLabel: 'Term',
    subjectLabel: 'Course',
    practicalLabel: 'Case Workshop',
    projectLabel: 'Capstone / SIP',
    semesters: ['Term 1', 'Term 2', 'Term 3', 'Term 4', 'Term 5', 'Term 6'],
  },
  PharmacyNursing: {
    label: 'Pharmacy / Nursing / Dental',
    idLabel: 'Reg. No',
    deptLabel: 'Department',
    termLabel: 'Semester',
    subjectLabel: 'Subject',
    practicalLabel: 'Lab / Ward Posting',
    projectLabel: 'Clinical Project',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'],
  },
  Custom: {
    label: 'Custom / Multi-Disciplinary',
    idLabel: 'Student ID',
    deptLabel: 'Department',
    termLabel: 'Term',
    subjectLabel: 'Course / Subject',
    practicalLabel: 'Practical',
    projectLabel: 'Project',
    semesters: ['Term 1', 'Term 2', 'Term 3', 'Term 4', 'Term 5', 'Term 6', 'Term 7', 'Term 8'],
  },
};

export const OFFICE_MODULES = [
  { id: 'admissions', label: 'Admissions, Students & Staff Credentials', desc: 'Complete student admission forms, documents, and portal logins' },
  { id: 'finance', label: 'Accountant — Fees, Salaries & Ledger', desc: 'Collect fees, issue receipts, track scholarships, salaries & expenses' },
  { id: 'duties', label: 'Peon / Support Staff — Campus Duties', desc: 'View & complete assigned office/campus tasks and errands' },
  { id: 'library', label: 'Librarian — Books & Issue/Return', desc: 'View available books from Master and manage student issues/returns' },
  { id: 'certificates', label: 'Certificates (Upload / Edit / Delete)', desc: 'Upload official signed Bonafide, TC, NOC & Study certificates' },
  { id: 'academics', label: 'Subjects, Meetings, Calendar & Task Assign', desc: 'Allot subjects, schedule meetings, edit term calendar & assign staff tasks' },
  { id: 'outcomes', label: 'Exam Passed, Backlogs & Year Back', desc: 'Consolidated exam outcomes and analytics' },
  { id: 'research', label: 'Faculty Research & Publications', desc: 'Inspect journals, conferences & patents published by faculty' },
  { id: 'requests', label: 'Portal Update Requests (Other Portals ↔ Master)', desc: 'Review update requests from Teachers, Students & Workers and send/escalate requests to Master Portal' },
];

export const DEFAULT_OFFICE_ROLE_TEMPLATES = [
  { name: 'College Admin', description: 'Full College Office administration access', modules: ['admissions', 'finance', 'duties', 'library', 'certificates', 'academics', 'outcomes', 'research', 'requests'] },
  { name: 'Accountant', description: 'Fee collection, receipts, salaries, scholarships & finance ledger', modules: ['finance'] },
  { name: 'Peon', description: 'Campus support duties, room prep & office errands', modules: ['duties'] },
  { name: 'Clerk', description: 'Student admissions, documents, credentials & certificates', modules: ['admissions', 'certificates'] },
  { name: 'Librarian', description: 'Library catalog & book issue/return management', modules: ['library'] },
];

export const TEACHER_MODULES = [
  { id: 'hod_subjects', label: 'Subject Allotment & Editable Timetable (HOD)', desc: 'Add/edit/delete subjects, allot or replace faculty, and manage timetable grid' },
  { id: 'hod_batches', label: 'Class & Practical/Lab Batch Creation (HOD)', desc: 'Create class sections & lab/clinical/practical batches and assign students' },
  { id: 'hod_exams', label: 'Eligibility, Year Back, Hall Tickets & Exams (HOD)', desc: 'Grant student eligibility/year back, upload hall tickets & allot exam roles' },
  { id: 'hod_ops', label: 'Leave Approvals, Projects, Startups & Syllabus (HOD)', desc: 'Approve faculty/student leaves, allot project groups & startup incubation' },
  { id: 'fac_subjects', label: 'My Allotted Subjects — Syllabus, Attendance & Marks', desc: 'Log calendar syllabus, mark batch-wise class/lab attendance & allot marks' },
  { id: 'fac_qa', label: 'Quizzes & Assignment / Practical Questions', desc: 'Upload/edit/delete quizzes, quiz sessions & assignment/lab questions' },
  { id: 'fac_replace', label: 'Faculty-to-Faculty Class Replacement & Leave', desc: 'Request/accept colleague class replacements and forward leave to HOD' },
  { id: 'fac_projects', label: 'Guided Projects, Incubation & Research', desc: 'Record project meeting attendance/marks, mentor startups & log publications' },
];

export const DEFAULT_TEACHER_ROLE_TEMPLATES = [
  {
    name: 'HOD',
    description: 'Head of Department — full departmental control, batch creation, approvals & teaching',
    modules: ['hod_subjects', 'hod_batches', 'hod_exams', 'hod_ops', 'fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'],
  },
  {
    name: 'Faculty',
    description: 'Standard Faculty — allotted subjects, attendance, marks, quizzes, projects & research',
    modules: ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'],
  },
  {
    name: 'Assistant Professor',
    description: 'Teaching Faculty — allotted subjects, practicals, assessments, projects & research',
    modules: ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'],
  },
  {
    name: 'Lab / Practical Instructor',
    description: 'Lab / Clinical / Practical Tutor — batch attendance, practical marks & assignments',
    modules: ['fac_subjects', 'fac_qa', 'fac_replace'],
  },
  {
    name: 'Class Coordinator',
    description: 'Coordinator / Proctor — class & practical batch management plus faculty teaching',
    modules: ['hod_batches', 'fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'],
  },
  {
    name: 'Exam Coordinator',
    description: 'Examination Coordinator — exam schedules, faculty exam roles, hall tickets & eligibility',
    modules: ['hod_exams', 'fac_subjects', 'fac_replace'],
  },
];



export const COLLEGE_WORKER_MODULES = [
  { id: 'worker_hostel', label: 'Hostel Desk — Residents, Rooms & Outpass', desc: 'Manage hostel-allotted students/staff, room assignments, roll calls, outpasses & hostel rules' },
  { id: 'worker_mess', label: 'Mess Desk — Requirement-Based Meal Ops', desc: 'Live meal headcount from allotted members, opt-outs/special diet requests, daily menu & ration indents' },
  { id: 'worker_bus', label: 'College Bus Desk — Routes, Passengers & Trips', desc: 'View bus-allotted students/staff by route & stop, trip logs, safety checks & driver rules' },
  { id: 'worker_ambulance', label: 'Ambulance Desk — Emergency Dispatch & Readiness', desc: '24x7 ambulance readiness checklist, emergency patient transport logs & ambulance rules' },
  { id: 'worker_tasks', label: 'Campus Duties, Security & Support Tasks', desc: 'View and complete tasks assigned by Master Portal along with general worker rules' },
];

export const DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES = [
  {
    name: 'Hostel Head',
    description: 'Chief Hostel Administrator overseeing all hostel blocks, wardens, residents & hostel-mess coordination',
    modules: ['worker_hostel', 'worker_mess', 'worker_tasks'],
  },
  {
    name: 'Hostel Manager',
    description: 'Manages hostel rooms, maintenance, resident allotments, attendance & visitor/outpass registers',
    modules: ['worker_hostel', 'worker_tasks'],
  },
  {
    name: 'Hostel Warden',
    description: 'Supervises assigned hostel block residents, daily roll calls, discipline & outpasses',
    modules: ['worker_hostel', 'worker_tasks'],
  },
  {
    name: 'Mess Manager',
    description: 'Manages requirement-based meal planning, headcount tracking, menus & ration indents',
    modules: ['worker_mess', 'worker_tasks'],
  },
  {
    name: 'Mess Staff / Cook',
    description: 'Kitchen & dining operations based on daily meal requirements and dietary preferences',
    modules: ['worker_mess'],
  },
  {
    name: 'College Bus Driver',
    description: 'Operates assigned college bus route, verifies student bus passes & logs daily trips',
    modules: ['worker_bus', 'worker_tasks'],
  },
  {
    name: 'Ambulance Driver',
    description: 'Emergency medical transport, vehicle readiness & hospital dispatch logs',
    modules: ['worker_ambulance', 'worker_tasks'],
  },
  {
    name: 'Campus Security / Support Worker',
    description: 'General campus security, maintenance & support duties allotted by Master Portal',
    modules: ['worker_tasks'],
  },
];

export const DEFAULT_FACILITY_OPTIONS = {
  hostelBlocks: ['Boys Hostel — Block A', 'Boys Hostel — Block B', 'Girls Hostel — Block A', 'Girls Hostel — Block B', 'PG / Senior Hostel'],
  hostelRoomTypes: ['Single Room', 'Double Sharing', 'Triple Sharing', 'Four Sharing / Dormitory'],
  messUnits: ['Main Campus Mess', 'Boys Hostel Mess', 'Girls Hostel Mess', 'Staff & Guest Mess'],
  messPlans: ['Full Meal Plan (All Meals)', 'Breakfast & Dinner Only', 'Lunch Only', 'Custom Requirement Plan'],
  mealPreferences: ['Pure Veg', 'Veg + Egg', 'Non-Veg', 'Jain / Sattvic', 'Medical / Special Diet'],
  mealSlots: ['Breakfast (07:30 - 09:00)', 'Lunch (12:30 - 02:00)', 'Evening Snacks (04:30 - 05:30)', 'Dinner (07:30 - 09:00)'],
  busRoutes: ['Route 1 — City Center', 'Route 2 — Railway Station', 'Route 3 — Central Bus Stand', 'Route 4 — Highway Bypass'],
  busVehicles: ['BUS-01', 'BUS-02', 'BUS-03', 'BUS-04'],
  busStops: ['Campus Main Gate', 'Central Circle', 'Railway Junction', 'Market Square', 'Bypass Crossing'],
  ambulanceVehicles: ['AMB-01 (Basic Life Support)', 'AMB-02 (Advanced Life Support)'],
  workerShifts: ['Morning Shift', 'Evening Shift', 'Night Shift', 'Full Day / Rotational', '24x7 On-Call'],
  ruleDomains: ['Hostel Rules', 'Mess Rules', 'College Bus Driver Rules', 'Ambulance Driver Rules', 'General Worker Rules'],
  grievanceCategories: ['Academic / Exam', 'Hostel Maintenance', 'Mess Food & Hygiene', 'College Bus / Transport', 'Ambulance / Medical', 'Fees & Accounts', 'IT / Lab / Wi-Fi', 'Library', 'Campus Security / General'],
  eventCategories: ['Workshop / Seminar', 'Hackathon / Tech Fest', 'Placement Drive', 'Cultural / Sports', 'Faculty Development (FDP)', 'Guest Lecture'],
  vehicleTypes: ['College Bus', 'Ambulance', 'Mini Bus / Shuttle', 'Staff Van / Car', 'Goods / Utility Vehicle', 'Electric Campus Cart'],
  fuelTypes: ['Diesel', 'Petrol', 'Electric (EV)', 'CNG', 'Hybrid'],
  maintenanceTypes: ['Routine Service', 'Oil & Filter Change', 'Tyre Replacement', 'Brake & Clutch Repair', 'Battery & Electrical', 'AC / Cooling Service', 'Insurance / Fitness Renewal', 'Fuel Refill', 'Breakdown Repair'],
  vehicleStatuses: ['Active', 'Under Maintenance', 'Standby / Reserve', 'Out of Service'],
  buildingTypes: ['Academic Block', 'Engineering / Technical Block', 'Laboratory Complex', 'Administrative Block', 'Library & Research Center', 'Auditorium / Seminar Block', 'Medical / Clinical Wing'],
  spaceTypes: ['Classroom', 'Practical / Computer Lab', 'Seminar Hall', 'Auditorium', 'HOD Cabin', 'Faculty Staff Room', 'Research / Incubation Lab', 'Exam Cell / Store'],
  buildingAmenities: ['Wi-Fi', 'Power Backup / Generator', 'CCTV Surveillance', 'RO Drinking Water', 'Lift / Elevator', 'Fire Safety', 'Wheelchair Ramp', 'AC / Ventilation', 'Smartboard / Projector'],
  requestCategories: ['Portal Feature / Option Update', 'Profile / Record Correction', 'Role / Access Permission', 'Hostel / Room / Mess Update', 'Vehicle / Bus Route Update', 'Building / Lab / Maintenance', 'Academic / Timetable Change', 'Fee / Certificate Correction', 'Other Request'],
  holidayLeaveTypes: ['Festival / Holiday Leave', 'Weekend Home Visit', 'Semester / Vacation Break', 'Family Function / Event', 'Medical / Emergency Leave', 'Academic / Competition Travel'],
  certificateTypes: ['Bonafide Certificate', 'Study Certificate', 'Transfer Certificate (TC)', 'Character / Conduct Certificate', 'No Objection Certificate (NOC)', 'Fee Paid / Structure Certificate', 'Internship / Industrial Visit Letter', 'Course Completion Certificate', 'Medium of Instruction Certificate', 'Provisional Degree Certificate'],
  subjectTypes: ['Theory', 'Lab / Practical', 'Theory + Lab', 'Elective', 'Open Elective', 'Audit / Mandatory', 'Seminar / Project'],
  creditOptions: ['1', '2', '3', '4', '5', '6', '0 (Audit)'],
  bookCategories: ['Textbook', 'Reference', 'E-Journal', 'Competitive Exam', 'Research / Thesis', 'Magazine / Periodical'],
  calendarCategories: ['Academic', 'Examination', 'Holiday', 'Cultural / Sports', 'Workshop / Seminar', 'Fee Deadline'],
  financeTypes: ['Fee Receipt', 'Salary', 'Scholarship', 'Expense', 'Hostel Fee', 'Mess Fee', 'Bus Fee', 'Fine / Deposit'],
  paymentModes: ['UPI', 'Bank Transfer / NEFT', 'Cash', 'Cheque / DD', 'Card / Online Portal'],
  examTypes: ['Internal Assessment (IA)', 'Mid-Semester', 'End-Semester / University', 'Practical / Lab Viva', 'Supplementary / Backlog'],
  priorityLevels: ['Normal', 'High', 'Urgent', 'Low'],
  noticeAudiences: ['All Portals', 'Students Only', 'Teachers & HOD Only', 'College Office Only', 'College Workers Only'],
  hostelCategories: ['Boys Hostel', 'Girls Hostel', 'PG / Senior Hostel', 'International Hostel', 'Staff Quarters'],
  maintenanceIssues: ['Electrical / Lighting', 'Plumbing / Water', 'AC / Cooling / Fan', 'Furniture / Carpentry', 'Wi-Fi / Projector / IT', 'Sanitation / Painting', 'Civil / Structural'],
  rulePriorities: ['Mandatory', 'High', 'Standard', 'Advisory'],
  titles: ['MR.', 'MS.', 'MRS.', 'DR.', 'PROF.'],
  genders: ['Male', 'Female', 'Other'],
  bloodGroups: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
};

export const DEFAULT_RULE_TEMPLATES = [
  {
    domain: 'Hostel Rules',
    title: 'Night Roll Call & Entry Curfew',
    applicableRoles: ['Hostel Head', 'Hostel Manager', 'Hostel Warden'],
    priority: 'Mandatory',
    description: 'Wardens must record resident attendance every evening and approve all outpasses before students leave the hostel premises.',
    isActive: true,
  },
  {
    domain: 'Mess Rules',
    title: 'Requirement-Based Meal Preparation',
    applicableRoles: ['Mess Manager', 'Mess Staff / Cook', 'Hostel Head'],
    priority: 'Mandatory',
    description: 'Meal quantities must be prepared strictly according to active allotted headcount minus approved opt-outs plus special dietary requests to eliminate food waste.',
    isActive: true,
  },
  {
    domain: 'College Bus Driver Rules',
    title: 'Route Adherence, Speed Limit & Pass Check',
    applicableRoles: ['College Bus Driver'],
    priority: 'Mandatory',
    description: 'Drivers must follow the Master-allotted route and timings, verify student/staff bus passes, complete pre-trip safety checks, and log every trip.',
    isActive: true,
  },
  {
    domain: 'Ambulance Driver Rules',
    title: '24x7 Emergency Readiness & Dispatch Logging',
    applicableRoles: ['Ambulance Driver'],
    priority: 'Mandatory',
    description: 'Ambulance fuel, oxygen cylinder, stretcher, and first-aid kit must be verified every shift; every emergency call must be dispatched immediately and logged.',
    isActive: true,
  },
  {
    domain: 'General Worker Rules',
    title: 'Duty Shift Handover & ID Compliance',
    applicableRoles: ['Hostel Head', 'Hostel Manager', 'Hostel Warden', 'Mess Manager', 'Mess Staff / Cook', 'College Bus Driver', 'Ambulance Driver', 'Campus Security / Support Worker'],
    priority: 'Standard',
    description: 'All college workers must carry institutional ID, sign shift handovers, and report incidents immediately to Master Administration.',
    isActive: true,
  },
];

export const DEFAULT_SERVICE_OPTIONS = {
  staffCategories: [
    'Teaching Staff',
    'Non-Teaching Staff',
    'Administrative Staff',
    'Support Staff',
    'Technical / Lab Staff',
    'Hostel & Mess Staff',
    'Transport & Driver Staff',
    'Campus Operations / Worker',
    'Clinical Staff',
    'Student / Learner',
  ],
  appointmentTypes: [
    'Permanent',
    'Regular',
    'Contractual',
    'Probation',
    'Visiting',
    'Ad-Hoc',
    'Guest',
    'Regular Admission',
    'Lateral Entry',
    'Transfer',
  ],
  designations: [
    'HOD',
    'Professor',
    'Associate Professor',
    'Assistant Professor',
    'Lecturer',
    'Lab / Practical Instructor',
    'College Admin',
    'Accountant',
    'Clerk',
    'Librarian',
    'Peon',
    'Hostel Head',
    'Hostel Manager',
    'Hostel Warden',
    'Mess Manager',
    'Mess Staff / Cook',
    'College Bus Driver',
    'Ambulance Driver',
    'Campus Security',
    'Student',
    'Research Scholar',
    'Intern',
  ],
  userTypes: [
    'HOD',
    'Faculty',
    'College Admin',
    'Accountant',
    'Peon',
    'Clerk',
    'Librarian',
    'College Worker',
    'Hostel Warden',
    'Mess Manager',
    'Bus Driver',
    'Ambulance Driver',
    'Student',
  ],
};


export const DEFAULT_ADMISSION_OPTIONS = {
  admissionQuotas: ['Govt / CET / NEET', 'Management', 'NRI', 'Scholarship', 'Sports / Defense', 'General Merit'],
  admissionTypes: ['Regular Admission', 'Lateral Entry', 'Transfer Admission', 'Readmission', 'Spot Admission'],
  motherTongues: ['Kannada', 'Marathi', 'Hindi', 'English', 'Telugu', 'Tamil', 'Malayalam', 'Konkani', 'Urdu', 'Gujarati', 'Other'],
  nationalities: ['Indian', 'NRI', 'Foreign National', 'OCI'],
  careerGoals: ['Higher Studies (M.Tech / MD / MS / MBA)', 'Software / Core Industry Placement', 'Clinical Practice / Hospital Residency', 'Civil Services / Govt Sector', 'Entrepreneurship / Startup', 'Research & Academia', 'Other'],
};

export const EMPTY_DB = {
  version: '19.0.0',
  initialized: false,
  masterSettings: {
    institutionName: '',
    institutionCode: '',
    institutionLogoDataUrl: '',
    institutionLogoName: '',
    institutionTagline: '',
    institutionAddress: '',
    city: '',
    state: '',
    streetAddress: '',
    contactPerson: '',
    contactPhone: '',
    contactEmail: '',
    plan: '',
    licenseStatus: 'Active',
    maxStudents: 3000,
    validUpto: '',
    physicalAgreementRef: '',
    founderNotes: '',
    educationField: 'Engineering',
    terminology: {
      idLabel: 'USN',
      deptLabel: 'Department',
      termLabel: 'Semester',
      subjectLabel: 'Subject',
      practicalLabel: 'Lab',
      projectLabel: 'Project',
    },
    academicYear: '2026-2027',
    activeSemester: '1st Sem',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'],
    minAttendancePercent: 75,
    passPercent: 40,
    maxMarks: 100,
    serviceOptions: { ...DEFAULT_SERVICE_OPTIONS },
    admissionOptions: { ...DEFAULT_ADMISSION_OPTIONS },
    facilityOptions: { ...DEFAULT_FACILITY_OPTIONS },
    masterProfile: {
      dob: '',
      gender: '',
      bloodGroup: '',
      address: '',
      documents: [],
    },
  },
  users: [],
  departments: [],
  officeRoles: [],
  teacherRoles: [],
  workerRoles: [],
  officeWorkers: [],
  collegeWorkers: [],
  teachers: [],
  students: [],
  batches: [],
  libraryBooks: [],
  libraryIssues: [],
  subjectCatalog: [],
  subjects: [],
  facultyMeetings: [],
  semesterCalendar: [],
  globalNotices: [],
  studentNotifications: [],
  certificates: [],
  certificateRequests: [],
  hallTickets: [],
  examRoles: [],
  exams: [],
  timetable: {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    slots: ['09:00 - 10:00', '10:00 - 11:00', '11:15 - 12:15', '12:15 - 01:15', '02:00 - 03:00', '03:00 - 04:00'],
    entries: [],
  },
  syllabusLogs: [],
  attendanceLogs: [],
  subjectMarks: [],
  studentSemesterResults: [],
  quizzes: [],
  assignments: [],
  projectGroups: [],
  leaves: [],
  classReplacements: [],
  startups: [],
  researchPapers: [],
  financeRecords: [],
  officeTasks: [],
  facilityRules: [],
  hostelLogs: [],
  messMenuPlans: [],
  messRequirements: [],
  messRationRequests: [],
  busTripLogs: [],
  ambulanceLogs: [],
  workerTasks: [],
  grievances: [],
  campusEvents: [],
  studyMaterials: [],
  visitorLogs: [],
  shiftCheckins: [],
  vehicles: [],
  vehicleMaintenance: [],
  hostelBuildings: [],
  hostelRooms: [],
  messHalls: [],
  collegeBuildings: [],
  buildingRooms: [],
  buildingMaintenance: [],
  portalUpdateRequests: [],
  hostelHolidayLeaves: [],
  messAttendance: [],
  otpLogs: [],
};

export function getTerminology(db) {
  const preset = EDUCATION_FIELDS[db?.masterSettings?.educationField] || EDUCATION_FIELDS.Engineering;
  return {
    idLabel: db?.masterSettings?.terminology?.idLabel || preset.idLabel,
    deptLabel: db?.masterSettings?.terminology?.deptLabel || preset.deptLabel,
    termLabel: db?.masterSettings?.terminology?.termLabel || preset.termLabel,
    subjectLabel: db?.masterSettings?.terminology?.subjectLabel || preset.subjectLabel,
    practicalLabel: db?.masterSettings?.terminology?.practicalLabel || preset.practicalLabel,
    projectLabel: db?.masterSettings?.terminology?.projectLabel || preset.projectLabel,
  };
}

export function semesterToYearLevel(sem, semestersList) {
  const list = Array.isArray(semestersList) && semestersList.length
    ? semestersList
    : ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'];
  const idx = list.indexOf(sem);
  if (idx < 0) return 1;
  if (list.length <= 5 && !sem.toLowerCase().includes('sem')) return idx + 1;
  return Math.floor(idx / 2) + 1;
}

export function yearLevelToSemesters(yearLevel, semestersList) {
  const list = Array.isArray(semestersList) && semestersList.length
    ? semestersList
    : ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'];
  const y = Math.max(1, Number(yearLevel) || 1);
  if (list.length <= 5 && !list[0]?.toLowerCase().includes('sem')) {
    return [list[Math.min(y - 1, list.length - 1)]];
  }
  const start = (y - 1) * 2;
  const slice = list.slice(start, start + 2);
  return slice.length ? slice : [list[list.length - 1]];
}

export function getWorkerEffectiveModules(db, worker) {
  if (!worker) return [];
  const assignedRoles = Array.isArray(worker.roles) && worker.roles.length
    ? worker.roles
    : worker.role
      ? [worker.role]
      : [];

  const moduleSet = new Set(Array.isArray(worker.extraModules) ? worker.extraModules : []);

  assignedRoles.forEach((roleName) => {
    const custom = (db.officeRoles || []).find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (custom && Array.isArray(custom.modules)) {
      custom.modules.forEach((m) => moduleSet.add(m));
      return;
    }
    const fallback = DEFAULT_OFFICE_ROLE_TEMPLATES.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (fallback) {
      fallback.modules.forEach((m) => moduleSet.add(m));
    }
  });

  return Array.from(moduleSet);
}

export function getTeacherRoleNames(db) {
  if (Array.isArray(db?.teacherRoles) && db.teacherRoles.length) {
    return db.teacherRoles.map((r) => r.name);
  }
  return DEFAULT_TEACHER_ROLE_TEMPLATES.map((r) => r.name);
}

export function getTeacherEffectiveModules(db, teacher) {
  if (!teacher) return [];
  const assignedRoles = Array.isArray(teacher.roles) && teacher.roles.length
    ? teacher.roles
    : teacher.designation
      ? [teacher.designation]
      : ['Faculty'];

  const moduleSet = new Set(Array.isArray(teacher.extraModules) ? teacher.extraModules : []);

  assignedRoles.forEach((roleName) => {
    const custom = (db.teacherRoles || []).find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (custom && Array.isArray(custom.modules)) {
      custom.modules.forEach((m) => moduleSet.add(m));
      return;
    }
    const fallback = DEFAULT_TEACHER_ROLE_TEMPLATES.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (fallback) {
      fallback.modules.forEach((m) => moduleSet.add(m));
      return;
    }
    // Any brand-new free-text custom teacher role defaults to Faculty teaching modules until customized in Master
    ['fac_subjects', 'fac_qa', 'fac_replace', 'fac_projects'].forEach((m) => moduleSet.add(m));
  });

  return Array.from(moduleSet);
}

export function getStudentBatches(db, student) {
  if (!student) return { classBatches: [], practicalBatches: [] };
  const all = (db.batches || []).filter(
    (b) => Array.isArray(b.studentUsns) && b.studentUsns.includes(student.usn) && (!b.semester || b.semester === student.semester)
  );
  return {
    classBatches: all.filter((b) => b.batchType === 'Class'),
    practicalBatches: all.filter((b) => b.batchType === 'Practical'),
  };
}

export function isReplacementActive(rep) {
  return Boolean(rep && rep.status === 'Active' && !rep.returnedAt);
}

export function getServiceOptions(db) {
  const saved = db?.masterSettings?.serviceOptions || {};
  return {
    staffCategories: Array.isArray(saved.staffCategories) && saved.staffCategories.length ? saved.staffCategories : DEFAULT_SERVICE_OPTIONS.staffCategories,
    appointmentTypes: Array.isArray(saved.appointmentTypes) && saved.appointmentTypes.length ? saved.appointmentTypes : DEFAULT_SERVICE_OPTIONS.appointmentTypes,
    designations: Array.isArray(saved.designations) && saved.designations.length ? saved.designations : DEFAULT_SERVICE_OPTIONS.designations,
    userTypes: Array.isArray(saved.userTypes) && saved.userTypes.length ? saved.userTypes : DEFAULT_SERVICE_OPTIONS.userTypes,
  };
}

export function buildFullName(record) {
  const parts = [record?.firstName, record?.middleName, record?.lastName].map((x) => (x || '').trim()).filter(Boolean);
  if (parts.length) return parts.join(' ');
  return (record?.name || '').trim();
}

export function generateMemberCredentials(db, entityType, draft = {}) {
  const instCodeRaw = (db?.masterSettings?.institutionCode || db?.masterSettings?.institutionName || 'CAMPUS')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  const instCode = (instCodeRaw.slice(0, 6) || 'CMP');
  const instDomain = (instCodeRaw.toLowerCase().slice(0, 12) || 'campus') + '.edu.in';

  const yearMatch = String(db?.masterSettings?.academicYear || '2026').match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : String(new Date().getFullYear());

  const deptRaw = (draft.dept || (entityType === 'office' ? 'OFF' : entityType === 'worker' ? 'WRK' : 'GEN')).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const deptCode = deptRaw.slice(0, 4) || 'GEN';

  const typePrefix = entityType === 'teacher' ? 'TCH' : entityType === 'office' ? 'OFF' : entityType === 'worker' ? 'CWK' : 'STU';
  const desigRaw = (draft.designation || draft.userType || typePrefix).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const desigShort = desigRaw.slice(0, 3) || typePrefix;

  const list = entityType === 'teacher' ? (db?.teachers || []) : entityType === 'office' ? (db?.officeWorkers || []) : entityType === 'worker' ? (db?.collegeWorkers || []) : (db?.students || []);
  let seqNum = list.length + 1;

  // Ensure unique ID Number
  const existingIds = new Set([
    ...(db?.teachers || []).map((t) => String(t.idNumber || t.id || '').toUpperCase()),
    ...(db?.officeWorkers || []).map((w) => String(w.idNumber || w.id || '').toUpperCase()),
    ...(db?.collegeWorkers || []).map((w) => String(w.idNumber || w.id || '').toUpperCase()),
    ...(db?.students || []).map((s) => String(s.idNumber || s.usn || '').toUpperCase()),
  ]);

  let idNumber = '';
  let memberCode = '';
  for (let i = 0; i < 500; i++) {
    const seq = String(seqNum + i).padStart(3, '0');
    const candId = `${instCode}-${year}-${deptCode}-${typePrefix}-${seq}`;
    if (!existingIds.has(candId)) {
      idNumber = candId;
      memberCode = `${typePrefix}-${deptCode}-${desigShort}-${seq}`;
      break;
    }
  }
  if (!idNumber) {
    const fallbackSeq = String(Date.now()).slice(-4);
    idNumber = `${instCode}-${year}-${deptCode}-${typePrefix}-${fallbackSeq}`;
    memberCode = `${typePrefix}-${deptCode}-${desigShort}-${fallbackSeq}`;
  }

  const firstClean = (draft.firstName || 'user').trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
  const lastClean = (draft.lastName || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseHandle = [firstClean, lastClean, deptCode.toLowerCase()].filter(Boolean).join('.');

  const existingEmails = new Set((db?.users || []).map((u) => (u.email || '').toLowerCase()));
  let collegeEmail = `${baseHandle}@${instDomain}`;
  let suffix = 1;
  while (existingEmails.has(collegeEmail.toLowerCase())) {
    collegeEmail = `${baseHandle}${suffix}@${instDomain}`;
    suffix += 1;
  }

  // Default password derived from First Name + DOB year / last 4 digits of phone / academic year
  const firstCap = firstClean.charAt(0).toUpperCase() + firstClean.slice(1, 8);
  const phoneDigits = String(draft.phone || '').replace(/\D/g, '');
  const dobYear = draft.dob ? String(draft.dob).slice(0, 4) : '';
  const tail = dobYear || (phoneDigits.length >= 4 ? phoneDigits.slice(-4) : year);
  let defaultPassword = `${firstCap}@${tail}`;
  if (defaultPassword.length < 6) {
    defaultPassword = `${firstCap}@${year}`;
  }

  return { idNumber, memberCode, collegeEmail, defaultPassword };
}

export function getAdmissionOptions(db) {
  const saved = db?.masterSettings?.admissionOptions || {};
  return {
    admissionQuotas: Array.isArray(saved.admissionQuotas) && saved.admissionQuotas.length ? saved.admissionQuotas : DEFAULT_ADMISSION_OPTIONS.admissionQuotas,
    admissionTypes: Array.isArray(saved.admissionTypes) && saved.admissionTypes.length ? saved.admissionTypes : DEFAULT_ADMISSION_OPTIONS.admissionTypes,
    motherTongues: Array.isArray(saved.motherTongues) && saved.motherTongues.length ? saved.motherTongues : DEFAULT_ADMISSION_OPTIONS.motherTongues,
    nationalities: Array.isArray(saved.nationalities) && saved.nationalities.length ? saved.nationalities : DEFAULT_ADMISSION_OPTIONS.nationalities,
    careerGoals: Array.isArray(saved.careerGoals) && saved.careerGoals.length ? saved.careerGoals : DEFAULT_ADMISSION_OPTIONS.careerGoals,
  };
}


export function getFacilityOptions(db) {
  const saved = db?.masterSettings?.facilityOptions || {};
  const result = {};
  Object.keys(DEFAULT_FACILITY_OPTIONS).forEach((key) => {
    result[key] = Array.isArray(saved[key]) && saved[key].length ? saved[key] : DEFAULT_FACILITY_OPTIONS[key];
  });
  return result;
}

export function getCollegeWorkerRoleNames(db) {
  if (Array.isArray(db?.workerRoles) && db.workerRoles.length) {
    return db.workerRoles.map((r) => r.name);
  }
  return DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES.map((r) => r.name);
}

export function getCollegeWorkerEffectiveModules(db, worker) {
  if (!worker) return [];
  const assignedRoles = Array.isArray(worker.roles) && worker.roles.length
    ? worker.roles
    : worker.role
      ? [worker.role]
      : [];

  const moduleSet = new Set(Array.isArray(worker.extraModules) ? worker.extraModules : []);

  assignedRoles.forEach((roleName) => {
    const custom = (db?.workerRoles || []).find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (custom && Array.isArray(custom.modules)) {
      custom.modules.forEach((m) => moduleSet.add(m));
      return;
    }
    const fallback = DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (fallback) {
      fallback.modules.forEach((m) => moduleSet.add(m));
      return;
    }
    moduleSet.add('worker_tasks');
  });

  return Array.from(moduleSet);
}


export const COLLEGE_PLAN_TIERS = ['Standard', 'Pro', 'Enterprise', 'Trial / Pilot'];

export const DEFAULT_FOUNDER_OPTIONS = {
  planTiers: ['Standard', 'Pro', 'Enterprise', 'Trial / Pilot'],
  licenseStatuses: ['Active', 'Trial', 'Renewal Due', 'Suspended'],
  founderRequestCategories: [
    'New Feature / Module Request',
    'Portal UI / Customization Change',
    'License / Plan Upgrade',
    'Student / Staff Capacity Increase',
    'Custom Branding / Domain Setup',
    'Bug Fix / Technical Support',
    'Data Import / Export / Backup',
    'Other Platform Update',
  ],
  defaultCertificateTypes: [
    'Bonafide Certificate',
    'Study Certificate',
    'Transfer Certificate (TC)',
    'Character / Conduct Certificate',
    'No Objection Certificate (NOC)',
    'Fee Paid / Structure Certificate',
    'Internship / Industrial Visit Letter',
    'Course Completion Certificate',
    'Medium of Instruction Certificate',
    'Provisional Degree Certificate',
  ],
  supportChannels: ['In-Portal Request Desk', 'Phone / WhatsApp Support', 'Physical Campus Visit', 'Email Support'],
};

export const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'Campus Sync Platform',
  platformTagline: 'Multi-College Unified Academic & Operations Suite',
  platformLogoDataUrl: '',
  platformLogoName: '',
  supportEmail: '',
  supportPhone: '',
  defaultAcademicYear: '2026-2027',
  defaultMaxStudents: 3000,
  handoverFooterNote: 'This official handover letter authorizes the receiving institution to administer all 5 connected campus portals under the agreed license terms.',
};

export const EMPTY_PLATFORM = {
  version: '19.0.0',
  platformName: 'Campus Sync Platform',
  platformSettings: { ...DEFAULT_PLATFORM_SETTINGS },
  founderOptions: { ...DEFAULT_FOUNDER_OPTIONS },
  founder: null,
  colleges: [],
  collegeDbs: {},
  founderUpdateRequests: [],
  platformAuditLogs: [],
  platformNotices: [],
};

export function getFounderOptions(platform) {
  const saved = platform?.founderOptions || {};
  const out = {};
  Object.keys(DEFAULT_FOUNDER_OPTIONS).forEach((k) => {
    out[k] = Array.isArray(saved[k]) && saved[k].length ? saved[k] : DEFAULT_FOUNDER_OPTIONS[k];
  });
  return out;
}

export function getPlatformSettings(platform) {
  return {
    ...DEFAULT_PLATFORM_SETTINGS,
    ...(platform?.platformSettings || {}),
    platformName: platform?.platformSettings?.platformName || platform?.platformName || DEFAULT_PLATFORM_SETTINGS.platformName,
  };
}

export function createEmptyCollegeDb(overrides = {}) {
  return {
    ...EMPTY_DB,
    ...overrides,
    masterSettings: {
      ...EMPTY_DB.masterSettings,
      ...(overrides.masterSettings || {}),
      terminology: {
        ...EMPTY_DB.masterSettings.terminology,
        ...(overrides.masterSettings?.terminology || {}),
      },
      serviceOptions: {
        ...DEFAULT_SERVICE_OPTIONS,
        ...(overrides.masterSettings?.serviceOptions || {}),
      },
      admissionOptions: {
        ...DEFAULT_ADMISSION_OPTIONS,
        ...(overrides.masterSettings?.admissionOptions || {}),
      },
      facilityOptions: {
        ...DEFAULT_FACILITY_OPTIONS,
        ...(overrides.masterSettings?.facilityOptions || {}),
      },
      masterProfile: {
        ...EMPTY_DB.masterSettings.masterProfile,
        ...(overrides.masterSettings?.masterProfile || {}),
      },
    },
    timetable: {
      ...EMPTY_DB.timetable,
      ...(overrides.timetable || {}),
    },
  };
}

/**
 * Seamlessly normalizes either a new v15 multi-college platform object OR a legacy single-college DB
 * so older backups / GitHub Gists never break or lose data.
 */
export function normalizePlatformState(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_PLATFORM, colleges: [], collegeDbs: {}, platformAuditLogs: [], platformNotices: [] };
  }

  // Already a multi-college platform store
  if (Array.isArray(raw.colleges) && raw.collegeDbs && typeof raw.collegeDbs === 'object') {
    const normalizedDbs = {};
    Object.keys(raw.collegeDbs).forEach((cid) => {
      normalizedDbs[cid] = createEmptyCollegeDb(raw.collegeDbs[cid]);
    });
    return {
      ...EMPTY_PLATFORM,
      ...raw,
      platformSettings: { ...DEFAULT_PLATFORM_SETTINGS, ...(raw.platformSettings || {}), platformName: raw.platformSettings?.platformName || raw.platformName || DEFAULT_PLATFORM_SETTINGS.platformName },
      founderOptions: { ...DEFAULT_FOUNDER_OPTIONS, ...(raw.founderOptions || {}) },
      colleges: raw.colleges,
      collegeDbs: normalizedDbs,
      founderUpdateRequests: Array.isArray(raw.founderUpdateRequests) ? raw.founderUpdateRequests : [],
      platformAuditLogs: Array.isArray(raw.platformAuditLogs) ? raw.platformAuditLogs : [],
      platformNotices: Array.isArray(raw.platformNotices) ? raw.platformNotices : [],
    };
  }

  // Legacy single-college DB migration
  const looksLikeLegacy = Boolean(
    raw.initialized ||
    (Array.isArray(raw.users) && raw.users.length > 0) ||
    (raw.masterSettings && raw.masterSettings.institutionName)
  );
  if (looksLikeLegacy) {
    const dbObj = createEmptyCollegeDb(raw);
    const code = (dbObj.masterSettings.institutionCode || dbObj.masterSettings.institutionName || 'COL01')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 10) || 'COL01';
    const collegeId = `COL-${code}`;
    const masterUser = (dbObj.users || []).find((u) => u.portal === 'master');
    const collegeMeta = {
      id: collegeId,
      code,
      name: dbObj.masterSettings.institutionName || 'Primary Institution',
      educationField: dbObj.masterSettings.educationField || 'Engineering',
      city: '',
      state: '',
      address: dbObj.masterSettings.institutionAddress || '',
      contactPerson: masterUser?.name || 'Master Admin',
      contactPhone: masterUser?.phone || '',
      contactEmail: masterUser?.email || '',
      logoDataUrl: dbObj.masterSettings.institutionLogoDataUrl || '',
      plan: 'Enterprise',
      status: 'Active',
      maxStudents: 5000,
      validUpto: '',
      physicalAgreementRef: 'MIGRATED-EXISTING',
      notes: 'Auto-migrated existing campus database',
      masterEmail: masterUser?.email || '',
      masterPassword: masterUser?.password || '',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    return {
      ...EMPTY_PLATFORM,
      colleges: [collegeMeta],
      collegeDbs: { [collegeId]: dbObj },
    };
  }

  return { ...EMPTY_PLATFORM, colleges: [], collegeDbs: {}, platformAuditLogs: [], platformNotices: [] };
}

/**
 * Computes whether an allotted mess member is Coming (true) or Not Coming (false)
 * for a given date + mealSlot, combining:
 *   1. Explicit daily Mess Coming / Not Coming confirmation (`messAttendance`)
 *   2. Active Hostel Holiday Leave with `autoSkipMess` (`hostelHolidayLeaves`)
 *   3. Legacy `messRequirements` Skip / Opt-Out entries
 *   4. Default Coming (allotted member)
 */
export function getStudentMessStatusForSlot(db, memberRefId, date, mealSlot) {
  const attendance = db?.messAttendance || [];
  // 1a. Specific slot mark takes highest priority
  const slotMark = attendance.find(
    (a) => a.memberRefId === memberRefId && a.date === date && a.mealSlot === mealSlot
  );
  if (slotMark) {
    return {
      attending: Boolean(slotMark.attending),
      explicit: true,
      source: slotMark.attending ? 'Confirmed Coming' : 'Confirmed Not Coming',
      notes: slotMark.notes || '',
    };
  }
  // 1b. Full-day mark for that date
  const dayMark = attendance.find(
    (a) => a.memberRefId === memberRefId && a.date === date && a.mealSlot === 'ALL'
  );
  if (dayMark) {
    return {
      attending: Boolean(dayMark.attending),
      explicit: true,
      source: dayMark.attending ? 'Confirmed Coming (Full Day)' : 'Confirmed Not Coming (Full Day)',
      notes: dayMark.notes || '',
    };
  }
  // 2. Active Hostel Holiday Leave covering `date` with autoSkipMess
  const holidayLeave = (db?.hostelHolidayLeaves || []).find(
    (lv) =>
      lv.usn === memberRefId &&
      lv.autoSkipMess !== false &&
      lv.status !== 'Rejected' &&
      lv.fromDate &&
      lv.toDate &&
      lv.fromDate <= date &&
      date <= lv.toDate
  );
  if (holidayLeave) {
    return {
      attending: false,
      explicit: true,
      source: `Hostel Holiday Leave (${holidayLeave.leaveType || 'Holiday'})`,
      notes: `${holidayLeave.fromDate} to ${holidayLeave.toDate}`,
    };
  }
  // 3. Legacy Mess Opt-Out requirement
  const optOut = (db?.messRequirements || []).find(
    (r) => r.memberRefId === memberRefId && r.date === date && r.mealSlot === mealSlot && r.requestType === 'Skip / Opt-Out'
  );
  if (optOut) {
    return {
      attending: false,
      explicit: true,
      source: 'Mess Opt-Out Request',
      notes: optOut.notes || '',
    };
  }
  // 4. Default allotted coming
  return {
    attending: true,
    explicit: false,
    source: 'Default (Allotted)',
    notes: '',
  };
}
