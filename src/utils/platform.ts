export interface PlatformEnv {
  isIOS: boolean;
  isStandalone: boolean;
  isIOSSafariBrowser: boolean;
}

/**
 * Detect whether the app runs inside iOS Safari browser vs. an installed Home Screen Web App.
 */
export function detectPlatformEnv(): PlatformEnv {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isIOS: false, isStandalone: false, isIOSSafariBrowser: false };
  }
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const navWithStandalone = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    Boolean(navWithStandalone.standalone) ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches);
  const isIOSSafariBrowser =
    isIOS && !isStandalone && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return { isIOS, isStandalone, isIOSSafariBrowser };
}
