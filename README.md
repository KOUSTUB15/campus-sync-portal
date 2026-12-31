# Campus Sync Portal v3.0 — Classic Institutional Edition — 4 Interconnected Zero-Demo-Data React Web Apps

All 4 portals start completely clean (**zero demo data**). Every user, department, subject, book, timetable slot, exam, quiz, assignment, certificate, and result is entered by real users and synced live across all 4 apps.

## Portals Included
1. **Master Portal (`apps/master-app`)** — First-time Institution setup, Institution Name, Add/Edit/Delete Teachers (HOD & Faculty), Students, Office Workers, Library Available Books Catalog, Global Circulars & Autofill-Proof GitHub Sync.
2. **College Portal (`apps/college-app`)** — Strict job-scoped portals for **Accountant**, **Peon**, **Librarian**, **Clerk**, and **College Admin**. Complete Student Admission with document uploads & email/password issuance, Faculty Meetings, Whole Semester Calendar, Faculty Subject Allotment, Certificates Upload/Edit/Delete, Passed/Backlogs/Year Back Lists, and Faculty Research view.
3. **Teachers Portal (`apps/teacher-app`)** — Strict split into **HOD Portal** (Exam roles, Subject & Faculty Allotment/Replacement, Semester Eligibility & Year Back control, Hall Ticket Upload, Editable Timetable Rows/Columns, Student & Faculty Leave Approval + Replacement, Project Group Allotment, Startup -> Incubation Faculty Allotment, Calendar Syllabus view) and **Job-Scoped Faculty Portal** (only allotted subjects, calendar-wise syllabus log, Class & Lab attendance, Subject & Lab marks, Quiz upload/edit/delete/sessions, Assignment questions, allotted Project Group meeting attendance & marks, Leave/Replacements, Research publications).
4. **Student Portal (`apps/student-app`)** — Current semester subjects (no batch setting), Year-Back lock (keeps year-back student on same year portal until HOD grants eligibility), Timetable & Faculty Replacements, Active Quizzes with instant marks, Assignment/Lab questions, Student Semester Result entry (displayed to Faculty & HOD), Project Meeting-by-Meeting Attendance, Hall Tickets & Certificates downloads, HOD Leave & Startup requests.

## Quick Run on MacBook
```bash
npm install
npm run dev
```

## New in v3.0
- **Simple & Classic Professional UI/UX:** Default crisp Oxford Navy & White institutional theme (with Classic Dark mode toggle), serif editorial headings, clean 1px hairline tables, and refined spacing across all 4 portals and the root landing page.
- **Master Forgot-Password Factory Reset (Double Confirmation):** Clicking **Reset All 4 Portals** on the Master Login screen asks for confirmation **twice (Step 1 of 2 &rarr; Step 2 of 2)**, then wipes all stored data across Master, College, Teachers (HOD & Faculty), and Student portals — including active browser sessions, local Mac relay, and linked GitHub Gist Cloud.

## New in v5.0 — Android Installable Apps (PWA)
- **4 Separate Android Apps:** Master App, College App, Teacher App, and Student App each ship with their own `manifest.webmanifest`, scoped Service Worker (`sw.js`), and crisp PNG launcher icons (`192x192`, `512x512`, `maskable`, and `apple-touch-icon`).
- **One-Tap Install Button & Mobile Banner:** Built directly into every portal's Login Screen and Top Bar — triggers Android Chrome's native **Install app** prompt, or guides users if opened in WhatsApp/Instagram in-app browsers or iOS Safari.
- **Always Fresh + Real-Time Sync Safe:** Service Workers use Network-First caching and explicitly bypass `api.github.com` and `localhost:5199` so live GitHub Gist sync stays instant.

## New in v6.0 — Persistent Login Across App Closes & Android Recents Clear
- **Stay Logged In Until Explicit Logout:** Switched per-portal authentication storage from `sessionStorage` to persistent `localStorage`, so returning to the Android Home Screen, clearing Recent Apps, or restarting the phone keeps users signed in until they tap the Logout button (or an administrator deletes the account / triggers the Master 2-step Factory Reset).
- **Updated PWA Cache (`v6`):** Bumped service worker cache versions across all 4 portals so installed Android apps fetch the persistent login update automatically.

## New in v7.0 — Universal Multi-Field Edition, Office Role CRUD, Faculty-to-Faculty Replacement & Profiles
- **Flexible for ALL Education Fields:** Switch between Engineering, Medical / MBBS / Allied Health, Law (LLB), Arts / Science / Commerce, Management (BBA/MBA), Pharmacy / Nursing, or Custom fields. Terminology (`USN`/`Reg. No`/`Roll No`, `Semester`/`Phase`/`Term`, `Lab`/`Clinical Posting`/`Moot Court`, `Project`/`Case Study`) adapts across all 4 portals.
- **Master Portal Full Control + Office Role CRUD & Multi-Role Allotment:** Create, edit, and delete custom Office Roles and allot multiple roles or individual work modules to any office worker (e.g., assign Peon duties to an Accountant). Adding any Teacher, Student, or Office Worker captures complete personal details and uploaded documents. Master also has an **All-Portal Operations** tab to manage subjects, timetables, exams, eligibility, leaves, replacements, projects, calendar, certificates, and finance.
- **College Portal Dynamic Role Engine:** Each office worker sees ONLY the work tabs for the role(s) and extra modules allotted to them by Master.
- **Two-Stage Faculty-to-Faculty Class Replacement -> HOD Leave Approval:** Faculty/HOD sends a replacement request to a colleague -> colleague accepts -> requester forwards leave + accepted replacement to HOD -> HOD approves -> replacement classes unlock on the covering faculty's portal AND students get live replacement notifications until the actual faculty clicks **Mark Returned to Duty**.
- **My Profile Section on Every Login:** Every Master, College staff, HOD, Faculty, and Student login has a dedicated **My Profile** view with full institutional/personal details, uploaded documents, and password update.
- **Security Hardening:** Strict PDF/Image upload validation, HTML escaping in print utility, CSV formula sanitization, single-attempt quiz lock, duplicate email/ID validation, and localhost-only CORS + 5MB payload cap on the local sync relay.

## New in v8.0 — Customizable Teacher Roles & HOD Class/Practical Batch Creation (All Education Fields)
- **Customizable Teacher Roles (CRUD & Multi-Role Allotment):** Create, edit, or delete custom Teacher Roles across every education field (Engineering, Medical, Law, Arts/Science/Commerce, Management, Pharmacy/Nursing, or Custom) in **Master Portal -> Office & Teacher Roles** or inline while adding teachers in Master and College portals. Assign exact Teachers Portal modules to each custom role (e.g., HOD, Assistant Professor, Lab / Practical Instructor, Clinical Tutor, Class Coordinator, Exam Coordinator).
- **HOD Class & Practical/Lab Batch Creation (`HodBatches.jsx`):** HODs (and Master) can create, edit, delete, or **1-click Auto-Split** students into **Class Batches** (Sections / Theory Groups) and **Lab / Clinical Posting / Moot Court / Practical Batches** (automatically adapting labels to the active Education Field), assign an in-charge instructor and room, schedule batches in the **Timetable**, filter **Faculty Class/Practical Attendance & Marks** by batch, and display assigned batches read-only on the **Student Portal** and **My Profile**.
- **Updated Android PWA Cache (`v8`):** Bumped service worker caches across all 4 apps so installed Android apps auto-refresh cleanly while keeping persistent login intact.

## New in v9.0 — 4-Section Employee & Student Details + Auto-Issued ID, Code & College Login
- **Unified 4-Section Employee Form (`EmployeeDetailsForm.jsx`)** for **Teachers**, **Office Workers**, and **Students** across Master & College portals:
  1. **Personal Details:** First Name, Middle Name, Last Name, Address, Phone Number, Personal Email, Blood Group, Date of Birth, Gender, Qualification, Experience, Specification, RFID / Biometric Number, Aadhaar Number, and Document Uploads.
  2. **Service Details (All Customizable):** Staff Category, Appointment Type, Department, Designation, and User Type — every dropdown supports inline `+ Custom` addition and central editing in Master Settings.
  3. **Bank Details:** Bank Name, Account Name, Account Number, PF No, PAN No, IFSC No, and ESIC / ESCI No.
  4. **Pay Scale Details:** Basic Pay, Actual Pay, and an **Activate / Deactivate Control Bar** that immediately enables or blocks portal login across all 4 apps.
- **Auto-Generated Institutional Identifiers & Credentials:** Automatically creates an **ID Number**, **Employee / Member Code**, **College Login Email**, and **Default Password** derived from the member's details, with 1-click Copy Credentials.
- **Complete 4-Section Profile View (`ProfileSection.jsx`):** Every logged-in user sees their Personal, Service, Bank, and Pay Scale details alongside their ID Number, Code, RFID, Aadhaar, and Active status.

## New in v10.0 — Dedicated 10-Tab Student Admission Module (Removed Service Details & Pay Scale for Students)
- **Dedicated `StudentAdmissionForm.jsx` (Master & College Portals):** Completely removes **Service Details** and **Pay Scale Details** for Students, replacing them with a 10-section classic ERP student admission layout:
  1. **Personal Details** (30 fields: Title, Last/First/Middle Name, Local Language Name, Name As On Aadhaar, Gender, Mobile, Phone, Email, Parent Email, Official Email, DOB, Place of Birth, Marital Status, Mother Tongue, Blood Group, Identification Marks 1 & 2, Occupation, Nationality, Aadhaar No., PAN Card No., State of Domicile, Career Goal, Height, Weight, Distance From College, PEN Number (11-12 alphanumeric), Is Scholar).
  2. **Admission Details** (replaces Service Details — Admission Date, Academic Year, customizable Department/Quota/Admission Type, Admitted Term, Previous School/College, Parent details, RFID/Biometric Card, Activate/Deactivate Portal Status).
  3. **Address Details** (Present & Permanent Address with Same-as-Present toggle).
  4. **Photo & Signature Details** (Passport photo & signature upload with live preview).
  5. **Documents Details** (Categorized admission document uploads).
  6. **Examination Details** (Prior qualifying exams table with auto-percentage).
  7. **Subject Details** (Auto-listed allotted subjects for the student's dept & term + electives).
  8. **Fees Details** (Tuition Fee, Paid, Auto-calculated Balance, Scholarship, Receipt, Mode).
  9. **Insurance Scheme** (Policy No., Provider, Valid Upto, Nominee, Relationship).
  10. **Experience & Skill Set** (Skills, Languages, Certifications, Internships, Achievements).
- **Teachers & Office Workers Unchanged:** Retain their full 4-section Employee Details (Personal, Service, Bank, Pay Scale).
- **Student My Profile Updated:** Students now view their Student Personal Information (with Photo & Signature), Admission Details, Fees & Insurance, Address, Skills, Prior Exams, and Documents — with no Service Details or Pay Scale sections.
