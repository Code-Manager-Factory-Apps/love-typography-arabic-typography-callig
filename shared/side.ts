import { useSyncExternalStore } from 'react';
import type { Design } from './storage';

export type Side = 'en' | 'ar';
export type DirectionMode = 'straight' | 'vertical' | 'radial' | 'diagonal' | 'free' | 'mirror';
export type StudioLaunchPreset = Partial<Design> & { side?: Side; label?: string };

const listeners = new Set<() => void>();
let pendingStudioPreset: StudioLaunchPreset | null = null;

function readSideFromLocation(): Side {
  if (typeof window === 'undefined') return 'en';
  const param = new URLSearchParams(window.location.search).get('side');
  return param === 'ar' ? 'ar' : 'en';
}

let currentSide: Side = readSideFromLocation();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const next = readSideFromLocation();
    if (next !== currentSide) {
      currentSide = next;
      syncDocumentSide(next);
      notify();
    }
  });
}

export function getSide(): Side {
  if (typeof window === 'undefined') return currentSide;
  return readSideFromLocation();
}

export function syncDocumentSide(side?: Side): void {
  const resolved: Side = side === 'ar' ? 'ar' : side === 'en' ? 'en' : getSide();
  if (typeof document === 'undefined' || !document.documentElement) return;
  const html = document.documentElement;
  html.lang = resolved;
  html.dir = resolved === 'ar' ? 'rtl' : 'ltr';
  html.dataset.side = resolved;
}

export function setSide(side: Side): void {
  const next: Side = side === 'ar' ? 'ar' : 'en';
  currentSide = next;

  if (typeof window !== 'undefined') {
    const url = new URL(window.location.href);
    url.searchParams.set('side', next);
    const nextUrl = `${url.pathname}${url.search}${window.location.hash}`;
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }

  syncDocumentSide(next);
  notify();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): Side => {
  if (typeof window !== 'undefined') {
    const urlSide = readSideFromLocation();
    if (urlSide !== currentSide) {
      currentSide = urlSide;
    }
  }
  return currentSide;
};

const getServerSnapshot = (): Side => 'en';

export function useSide(): Side {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function launchStudio(preset: StudioLaunchPreset): void {
  pendingStudioPreset = {
    ...preset,
    ...(preset.offsets ? { offsets: { ...preset.offsets } } : {}),
  };

  if (preset.side === 'ar' || preset.side === 'en') {
    setSide(preset.side);
  }

  if (typeof window !== 'undefined') {
    window.location.hash = '#studio';
  }
}

export function consumeStudioLaunch(): StudioLaunchPreset | null {
  const preset = pendingStudioPreset;
  pendingStudioPreset = null;
  return preset;
}
