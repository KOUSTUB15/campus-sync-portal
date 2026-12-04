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
];

export const DEFAULT_OFFICE_ROLE_TEMPLATES = [
  { name: 'College Admin', description: 'Full College Office administration access', modules: ['admissions', 'finance', 'duties', 'library', 'certificates', 'academics', 'outcomes', 'research'] },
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

export const DEFAULT_SERVICE_OPTIONS = {
  staffCategories: [
    'Teaching Staff',
    'Non-Teaching Staff',
    'Administrative Staff',
    'Support Staff',
    'Technical / Lab Staff',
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

export const DEFAULT_CUSTOM_SELECT_OPTIONS = {
  teacherTitles: ['Dr.', 'Prof.', 'Assoc. Prof.', 'Asst. Prof.', 'Mr.', 'Ms.', 'Mrs.', 'Er.'],
  studentTitles: ['MR.', 'MS.', 'MRS.', 'DR.'],
  genders: ['Male', 'Female', 'Other'],
  studentGenders: ['MALE', 'FEMALE', 'OTHER'],
  maritalStatuses: ['Single', 'Married', 'Other'],
  bloodGroups: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  occupations: ['Student', 'Intern / Resident', 'Working Professional', 'Research Scholar', 'Other'],
  scholarOptions: ['No', 'Yes'],
  admissionYears: ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'],
  academicYears: ['2024-2025', '2025-2026', '2026-2027', '2027-2028', '2028-2029'],
  documentTypes: [
    '10th / SSLC Marks Card',
    '12th / PUC / Diploma Marks Card',
    'Transfer Certificate (TC)',
    'Migration / Study Certificate',
    'Aadhaar Card Copy',
    'Entrance Rank Card (CET / NEET / COMEDK / CLAT)',
    'Caste / Income Certificate',
    'Other Admission Document',
  ],
  paymentModes: ['UPI', 'Bank Transfer / NEFT', 'RTGS / IMPS', 'DD / Cheque', 'Cash', 'Card', 'Scholarship Adjustment'],
  feeHeads: [
    'Tuition Fee',
    'Admission Fee',
    'Laboratory / Practical Fee',
    'Library Fee',
    'Examination Fee',
    'Development Fee',
    'Hostel Fee',
    'Transport Fee',
    'Sports & Cultural Fee',
    'Miscellaneous Fee',
  ],
  salaryHeads: [
    'Monthly Salary',
    'Festival Bonus',
    'Arrears',
    'Overtime / Extra Classes',
    'Exam Duty Honorarium',
    'Research Incentive',
    'Reimbursement',
  ],
  salaryStatuses: ['Paid', 'Pending', 'Processed', 'On Hold'],
  financeTypes: ['Fee Receipt', 'Salary', 'Scholarship', 'Expense', 'Grant / Other Income', 'Fee Refund', 'Vendor Payment'],
  expenseCategories: [
    'Salaries & Wages',
    'Electricity & Water',
    'Lab & Practical Equipment',
    'Library Books & Journals',
    'Campus Maintenance',
    'IT & Internet',
    'Events & Seminars',
    'Stationery & Printing',
    'Transport & Fuel',
    'Audit, Legal & Affiliation',
    'Scholarships & Aid',
    'Other',
  ],
  libraryCategories: ['Textbook', 'Reference', 'E-Journal', 'Competitive Exam', 'Research Thesis', 'Magazine / Periodical'],
  noticeAudiences: ['All Portals', 'College Only', 'Teachers Only', 'Students Only'],
  noticePriorities: ['High', 'Medium', 'Normal'],
  subjectTypes: ['Theory', 'Lab', 'Practical', 'Theory + Lab', 'Elective', 'Project / Seminar'],
  batchTypes: ['Class', 'Practical'],
  calendarCategories: ['Academic', 'Exam', 'Holiday', 'Meeting', 'Event', 'Admission'],
  certificateTypes: [
    'Bonafide Certificate',
    'Study Certificate',
    'Transfer Certificate (TC)',
    'Conduct Certificate',
    'NOC',
    'Provisional Degree',
    'Fee Clearance Certificate',
  ],
};

export const EMPTY_DB = {
  version: '11.0.0',
  initialized: false,
  masterSettings: {
    institutionName: '',
    institutionCode: '',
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
    customSelectOptions: { ...DEFAULT_CUSTOM_SELECT_OPTIONS },
    admissionCycles: [],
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
  officeWorkers: [],
  teachers: [],
  students: [],
  batches: [],
  libraryBooks: [],
  libraryIssues: [],
  subjects: [],
  facultyMeetings: [],
  semesterCalendar: [],
  globalNotices: [],
  studentNotifications: [],
  certificates: [],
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
  feeStructures: [],
  payrollRecords: [],
  savedReportFilters: [],
  officeTasks: [],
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
    staffCategories: Array.isArray(saved.staffCategories) ? saved.staffCategories : DEFAULT_SERVICE_OPTIONS.staffCategories,
    appointmentTypes: Array.isArray(saved.appointmentTypes) ? saved.appointmentTypes : DEFAULT_SERVICE_OPTIONS.appointmentTypes,
    designations: Array.isArray(saved.designations) ? saved.designations : DEFAULT_SERVICE_OPTIONS.designations,
    userTypes: Array.isArray(saved.userTypes) ? saved.userTypes : DEFAULT_SERVICE_OPTIONS.userTypes,
  };
}

export function getAdmissionOptions(db) {
  const saved = db?.masterSettings?.admissionOptions || {};
  return {
    admissionQuotas: Array.isArray(saved.admissionQuotas) ? saved.admissionQuotas : DEFAULT_ADMISSION_OPTIONS.admissionQuotas,
    admissionTypes: Array.isArray(saved.admissionTypes) ? saved.admissionTypes : DEFAULT_ADMISSION_OPTIONS.admissionTypes,
    motherTongues: Array.isArray(saved.motherTongues) ? saved.motherTongues : DEFAULT_ADMISSION_OPTIONS.motherTongues,
    nationalities: Array.isArray(saved.nationalities) ? saved.nationalities : DEFAULT_ADMISSION_OPTIONS.nationalities,
    careerGoals: Array.isArray(saved.careerGoals) ? saved.careerGoals : DEFAULT_ADMISSION_OPTIONS.careerGoals,
  };
}

export function getCustomSelectOptions(db, key) {
  const saved = db?.masterSettings?.customSelectOptions || {};
  if (Array.isArray(saved[key])) return saved[key];
  if (Array.isArray(DEFAULT_CUSTOM_SELECT_OPTIONS[key])) return DEFAULT_CUSTOM_SELECT_OPTIONS[key];
  return [];
}

export function buildFullName(record) {
  const parts = [record?.firstName, record?.middleName, record?.lastName].map((x) => (x || '').trim()).filter(Boolean);
  if (parts.length) return parts.join(' ');
  return (record?.name || '').trim();
}

export function buildTitledName(record) {
  const full = buildFullName(record);
  const t = (record?.title || '').trim();
  if (!t) return full;
  if (full.toLowerCase().startsWith(t.toLowerCase())) return full;
  return `${t} ${full}`.trim();
}

export function generateMemberCredentials(db, entityType, draft = {}) {
  const instCodeRaw = (db?.masterSettings?.institutionCode || db?.masterSettings?.institutionName || 'CAMPUS')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  const instCode = (instCodeRaw.slice(0, 6) || 'CMP');
  const instDomain = (instCodeRaw.toLowerCase().slice(0, 12) || 'campus') + '.edu.in';

  const yearMatch = String(db?.masterSettings?.academicYear || '2026').match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : String(new Date().getFullYear());

  const deptRaw = (draft.dept || (entityType === 'office' ? 'OFF' : 'GEN')).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const deptCode = deptRaw.slice(0, 4) || 'GEN';

  const typePrefix = entityType === 'teacher' ? 'TCH' : entityType === 'office' ? 'OFF' : 'STU';
  const desigRaw = (draft.designation || draft.userType || typePrefix).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const desigShort = desigRaw.slice(0, 3) || typePrefix;

  const list = entityType === 'teacher' ? (db?.teachers || []) : entityType === 'office' ? (db?.officeWorkers || []) : (db?.students || []);
  let seqNum = list.length + 1;

  const existingIds = new Set([
    ...(db?.teachers || []).map((t) => String(t.idNumber || t.id || '').toUpperCase()),
    ...(db?.officeWorkers || []).map((w) => String(w.idNumber || w.id || '').toUpperCase()),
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
