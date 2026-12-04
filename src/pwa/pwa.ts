import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

/** Chrome's install prompt event (not in the standard DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaState {
  /** The browser offered an install prompt (Android and desktop Chrome/Edge). */
  canInstall: boolean;
  /** iPhone or iPad in the browser: installing means Share, then "Add to Home Screen". */
  iosInstallHint: boolean;
  /** Running from the home screen. */
  standalone: boolean;
  /** A new version has been downloaded and is waiting. */
  updateReady: boolean;
  /** Everything is cached: the game works without a connection. */
  offlineReady: boolean;
}

const hasWindow = typeof window !== 'undefined';

function isStandalone(): boolean {
  if (!hasWindow) return false;
  const media = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
  return media || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isIos(): boolean {
  if (!hasWindow) return false;
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, but Macs have no touch screen.
  return /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

let state: PwaState = {
  canInstall: false,
  iosInstallHint: isIos() && !isStandalone(),
  standalone: isStandalone(),
  updateReady: false,
  offlineReady: false,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let installEvent: BeforeInstallPromptEvent | null = null;
let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null;

if (hasWindow) {
  // The prompt event can fire before React has mounted, so listen from module load.
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e as BeforeInstallPromptEvent;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    set({ canInstall: false, iosInstallHint: false });
  });

  applyUpdate = registerSW({
    immediate: true,
    onNeedRefresh: () => set({ updateReady: true }),
    onOfflineReady: () => set({ offlineReady: true }),
  });
}

/** Shows the browser's install dialog. Resolves to true when the player accepted. */
export async function promptInstall(): Promise<boolean> {
  if (!installEvent) return false;
  const event = installEvent;
  installEvent = null;
  set({ canInstall: false });
  await event.prompt();
  return (await event.userChoice).outcome === 'accepted';
}

/** Switches to the downloaded version and reloads. */
export function updateNow(): void {
  void applyUpdate?.(true);
}

export function usePwa(): PwaState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}
