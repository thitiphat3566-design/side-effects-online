/**
 * ตัวจัดการสถานะ PWA Install Prompt ระดับโกลบอล
 * ดักจับ event "beforeinstallprompt" ทันทีตั้งแต่โหลดสคริปต์ เพื่อไม่ให้พลาดแม้แสดงหน้าจอปลุกเซิร์ฟเวอร์อยู่
 */

let deferredInstallPrompt = null;
const listeners = new Set();

function notifyListeners() {
  for (const fn of listeners) {
    fn(deferredInstallPrompt);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    notifyListeners();
  });
}

export function getDeferredInstallPrompt() {
  return deferredInstallPrompt;
}

export function subscribeInstallPrompt(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export async function triggerNativeInstallPrompt() {
  if (!deferredInstallPrompt) return { outcome: 'unavailable' };
  const promptEvent = deferredInstallPrompt;
  promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  if (choice?.outcome === 'accepted') {
    deferredInstallPrompt = null;
    notifyListeners();
  }
  return choice;
}

export function isRunningStandalonePwa() {
  if (typeof window === 'undefined') return false;
  const isStandaloneDisplay =
    window.matchMedia?.('(display-mode: fullscreen)')?.matches ||
    window.matchMedia?.('(display-mode: standalone)')?.matches;
  const isIosStandalone = window.navigator?.standalone === true;
  return Boolean(isStandaloneDisplay || isIosStandalone);
}

export function isIosSafariDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/i.test(ua);
  const isIPadOS =
    navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints) > 1;
  return isIOS || isIPadOS;
}
