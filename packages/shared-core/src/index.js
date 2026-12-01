export {
  EMPTY_DB,
  EDUCATION_FIELDS,
  OFFICE_MODULES,
  DEFAULT_OFFICE_ROLE_TEMPLATES,
  getTerminology,
  semesterToYearLevel,
  yearLevelToSemesters,
  getWorkerEffectiveModules,
  isReplacementActive,
} from './initialData.js';
export { PORTAL_CONFIG, getPortalUrl } from './portalUrls.js';
export { StoreProvider, useCampusStore } from './StoreContext.jsx';
export { initPwaSupport, usePwaInstall, triggerNativeInstall } from './pwa.js';
export { AppShell } from './components/AppShell.jsx';
export { LoginScreen } from './components/LoginScreen.jsx';
export { GitHubSyncModal } from './components/GitHubSyncModal.jsx';
export { InstallAppModal, InstallAppButton, MobileInstallBanner } from './components/InstallAppModal.jsx';
export { ProfileSection } from './components/ProfileSection.jsx';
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
