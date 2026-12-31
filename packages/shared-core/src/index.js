export {
  EMPTY_DB,
  EMPTY_PLATFORM,
  COLLEGE_PLAN_TIERS,
  DEFAULT_FOUNDER_OPTIONS,
  DEFAULT_PLATFORM_SETTINGS,
  getFounderOptions,
  getPlatformSettings,
  createEmptyCollegeDb,
  normalizePlatformState,
  getStudentMessStatusForSlot,
  EDUCATION_FIELDS,
  OFFICE_MODULES,
  DEFAULT_OFFICE_ROLE_TEMPLATES,
  TEACHER_MODULES,
  DEFAULT_TEACHER_ROLE_TEMPLATES,
  COLLEGE_WORKER_MODULES,
  DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES,
  DEFAULT_FACILITY_OPTIONS,
  DEFAULT_RULE_TEMPLATES,
  DEFAULT_SERVICE_OPTIONS,
  DEFAULT_ADMISSION_OPTIONS,
  getTerminology,
  getServiceOptions,
  getAdmissionOptions,
  getFacilityOptions,
  buildFullName,
  generateMemberCredentials,
  semesterToYearLevel,
  yearLevelToSemesters,
  getWorkerEffectiveModules,
  getTeacherRoleNames,
  getTeacherEffectiveModules,
  getCollegeWorkerRoleNames,
  getCollegeWorkerEffectiveModules,
  getStudentBatches,
  isReplacementActive,
} from './initialData.js';
export { PORTAL_CONFIG, getPortalUrl, getCollegeCodeFromUrl } from './portalUrls.js';
export { StoreProvider, useCampusStore } from './StoreContext.jsx';
export { initPwaSupport, usePwaInstall, triggerNativeInstall } from './pwa.js';
export { AppShell } from './components/AppShell.jsx';
export { LoginScreen } from './components/LoginScreen.jsx';
export { GitHubSyncModal } from './components/GitHubSyncModal.jsx';
export { InstallAppModal, InstallAppButton, MobileInstallBanner } from './components/InstallAppModal.jsx';
export { ProfileSection } from './components/ProfileSection.jsx';
export { PortalUpdateRequestDesk } from './components/PortalUpdateRequestDesk.jsx';
export { EmployeeDetailsForm } from './components/EmployeeDetailsForm.jsx';
export { StudentAdmissionForm } from './components/StudentAdmissionForm.jsx';
export {
  StatCard,
  PageHeader,
  EmptyState,
  BarChart,
  Modal,
  DoubleConfirmResetModal,
  readFileAsDataUrl,
  FileUploadButton,
  DownloadFileButton,
  exportToCSV,
  escapeHtml,
  printDocumentHtml,
} from './components/UI.jsx';
export {
  ENTITY_META,
  CANONICAL_FIELDS,
  parseExcelFile,
  buildImportPreview,
  downloadExcelTemplate,
  exportCredentialsToExcel,
} from './excelImportEngine.js';
export { ExcelImportModal, ExcelActionStrip } from './components/ExcelImportModal.jsx';
export { MasterCustomSelect } from './components/MasterCustomSelect.jsx';
export { UniversalExcelBar } from './components/UniversalExcelBar.jsx';
export {
  getUniversalSchemas,
  downloadUniversalTemplate,
  exportUniversalExcel,
  parseUniversalExcel,
} from './universalExcelEngine.js';
