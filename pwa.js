import { useState, useEffect } from 'react';

let initialized = false;
let deferredPrompt = null;
let installedState = false;
const listeners = new Set();

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return { isAndroid: false, isIOS: false, isMobile: false, isInAppBrowser: false };
  }
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isInAppBrowser = /WhatsApp|FBAN|FBAV|Instagram|Line\/|Snapchat|LinkedInApp|; wv\)/i.test(ua);
  return {
    isAndroid,
    isIOS,
    isMobile: isAndroid || isIOS,
    isInAppBrowser,
  };
}

function notify() {
  const snapshot = getPwaSnapshot();
  listeners.forEach((fn) => fn(snapshot));
}

export function getPwaSnapshot() {
  return {
    canNativeInstall: Boolean(deferredPrompt),
    isInstalled: installedState || detectStandalone(),
    ...detectPlatform(),
  };
}

export function initPwaSupport(baseUrl = './') {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  installedState = detectStandalone();

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedState = true;
    notify();
  });

  // Register scoped Service Worker for Android WebAPK / PWA installability
  if ('serviceWorker' in navigator) {
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const swUrl = `${normalizedBase}sw.js`;
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register(swUrl, { scope: normalizedBase })
        .catch(() => {
          // Non-fatal in restricted local preview contexts
        });
    });
  }
}

export async function triggerNativeInstall() {
  if (!deferredPrompt) return { supported: false, outcome: 'unavailable' };
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  notify();
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice?.outcome === 'accepted') {
      installedState = true;
    }
    notify();
    return { supported: true, outcome: choice?.outcome || 'dismissed' };
  } catch {
    notify();
    return { supported: false, outcome: 'error' };
  }
}

export function usePwaInstall() {
  const [state, setState] = useState(() => getPwaSnapshot());
  useEffect(() => {
    setState(getPwaSnapshot());
    listeners.add(setState);
    return () => listeners.delete(setState);
  }, []);
  return { ...state, triggerNativeInstall };
}
