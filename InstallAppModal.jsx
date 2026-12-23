import React, { useState } from 'react';
import { Smartphone, Download, CheckCircle2, X, ExternalLink } from 'lucide-react';
import { usePwaInstall } from '../pwa.js';
import { PORTAL_CONFIG } from '../portalUrls.js';
import { useCampusStore } from '../StoreContext.jsx';
import { Modal } from './UI.jsx';

export function InstallAppModal({ open, onClose, portalId }) {
  const pwa = usePwaInstall();
  const { showToast } = useCampusStore();
  const cfg = PORTAL_CONFIG[portalId] || { title: 'Campus Portal' };

  const handleNativeInstall = async () => {
    const res = await pwa.triggerNativeInstall();
    if (res.outcome === 'accepted') {
      showToast(`${cfg.title} is installing on your phone!`);
      onClose();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Install ${cfg.title} on Mobile`}>
      <div className="stack" style={{ gap: 14 }}>
        {pwa.isInstalled ? (
          <div className="alert-panel alert-success">
            <div className="row">
              <CheckCircle2 size={18} />
              <strong>{cfg.title} is already installed on this device.</strong>
            </div>
          </div>
        ) : pwa.canNativeInstall ? (
          <div className="stack" style={{ gap: 12 }}>
            <div className="alert-panel alert-info">
              This portal is ready to install directly on your Android phone as a standalone app with its own home-screen icon.
            </div>
            <button type="button" className="btn btn-primary" style={{ width: '100%', padding: 10 }} onClick={handleNativeInstall}>
              <Download size={15} /> Install {cfg.title} Now
            </button>
          </div>
        ) : pwa.isInAppBrowser ? (
          <div className="stack" style={{ gap: 10 }}>
            <div className="alert-panel alert-warning">
              <strong>Opened inside an in-app browser (WhatsApp / Instagram / etc.)</strong><br />
              Android only shows the native Install App option inside <strong>Google Chrome</strong>.
            </div>
            <ol className="install-steps">
              <li>Tap the <strong>three dots (&vellip;)</strong> in the top-right corner of this screen.</li>
              <li>Select <strong>Open in Chrome</strong> (or <strong>Open in browser</strong>).</li>
              <li>Once opened in Chrome, tap <strong>Install App</strong> to place <strong>{cfg.title}</strong> on your Android home screen.</li>
            </ol>
          </div>
        ) : pwa.isIOS ? (
          <div className="stack" style={{ gap: 10 }}>
            <div className="alert-panel alert-info">
              Install <strong>{cfg.title}</strong> on your iPhone using Safari:
            </div>
            <ol className="install-steps">
              <li>Open this link in <strong>Safari</strong>.</li>
              <li>Tap the <strong>Share</strong> button at the bottom of Safari.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
            </ol>
          </div>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            <div className="alert-panel alert-info">
              Install <strong>{cfg.title}</strong> directly on Android Chrome, Edge, or Samsung Internet:
            </div>
            <ol className="install-steps">
              <li>Open this page in <strong>Google Chrome</strong> on your Android phone.</li>
              <li>Tap the <strong>menu button (&vellip;)</strong> in the top-right corner of Chrome.</li>
              <li>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and confirm <strong>Install</strong>.</li>
              <li>Each portal (Master, College, Teacher, Student, College Worker) installs as its own separate Android app icon.</li>
            </ol>
          </div>
        )}

        <div className="card-sub" style={{ paddingTop: 8, borderTop: '1px solid var(--border)' }}>
          All 5 portals can be installed side-by-side on Android and stay synced live via GitHub Cloud Sync.
        </div>
      </div>
    </Modal>
  );
}

export function InstallAppButton({ portalId, compact = false }) {
  const pwa = usePwaInstall();
  const { showToast } = useCampusStore();
  const [modalOpen, setModalOpen] = useState(false);
  const cfg = PORTAL_CONFIG[portalId] || { title: 'Portal App' };

  if (pwa.isInstalled) return null;

  const handleClick = async () => {
    if (pwa.canNativeInstall) {
      const res = await pwa.triggerNativeInstall();
      if (res.outcome === 'accepted') {
        showToast(`${cfg.title} installed on your device!`);
        return;
      }
      if (res.outcome === 'dismissed') return;
    }
    setModalOpen(true);
  };

  return (
    <>
      <button
        type="button"
        className={`btn btn-sm ${pwa.canNativeInstall ? 'btn-primary' : ''}`}
        onClick={handleClick}
        title={`Install ${cfg.title} on Android / Mobile`}
      >
        <Smartphone size={14} />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
      <InstallAppModal open={modalOpen} onClose={() => setModalOpen(false)} portalId={portalId} />
    </>
  );
}

export function MobileInstallBanner({ portalId }) {
  const pwa = usePwaInstall();
  const { showToast } = useCampusStore();
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(`pwa_banner_dismissed_${portalId}`) === '1');
  const [modalOpen, setModalOpen] = useState(false);
  const cfg = PORTAL_CONFIG[portalId] || { title: 'Campus Portal' };

  if (pwa.isInstalled || dismissed) return null;
  // Show automatically on Android / Mobile, or on desktop when Chrome fires beforeinstallprompt
  if (!pwa.isMobile && !pwa.canNativeInstall) return null;

  const handleInstall = async () => {
    if (pwa.canNativeInstall) {
      const res = await pwa.triggerNativeInstall();
      if (res.outcome === 'accepted') {
        showToast(`${cfg.title} installed on your phone!`);
      }
      return;
    }
    setModalOpen(true);
  };

  const dismiss = () => {
    sessionStorage.setItem(`pwa_banner_dismissed_${portalId}`, '1');
    setDismissed(true);
  };

  return (
    <>
      <div className="install-banner">
        <div className="row" style={{ gap: 10, flex: 1, minWidth: 0 }}>
          <div className="install-banner-icon"><Smartphone size={16} /></div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>Install {cfg.title} on your phone</div>
            <div className="card-sub" style={{ fontSize: 11.5 }}>
              {pwa.canNativeInstall
                ? 'One-tap Android app install — opens full-screen from your home screen.'
                : pwa.isInAppBrowser
                  ? 'Tap menu -> Open in Chrome to install as an Android app.'
                  : 'Add to your home screen for quick full-screen app access.'}
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 6, flexShrink: 0 }}>
          <button type="button" className="btn btn-sm btn-primary" onClick={handleInstall}>
            <Download size={13} /> Install
          </button>
          <button type="button" className="btn btn-sm" onClick={dismiss} aria-label="Dismiss install banner">
            <X size={13} />
          </button>
        </div>
      </div>
      <InstallAppModal open={modalOpen} onClose={() => setModalOpen(false)} portalId={portalId} />
    </>
  );
}
