import { browser } from '$app/environment';

const STORAGE_KEY = 'ui-prefs';

type StoredPrefs = {
  glass?: boolean;
  motion?: boolean;
};

function readStored(): StoredPrefs {
  if (!browser) return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredPrefs;
  } catch {
    return {};
  }
}

function defaultMotion(): boolean {
  if (!browser) return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

class UiPrefs {
  glass = $state(true);
  motion = $state(true);

  constructor() {
    const stored = readStored();
    this.glass = stored.glass ?? true;
    this.motion = stored.motion ?? defaultMotion();
    this.syncDom();
  }

  setGlass(value: boolean) {
    this.glass = value;
    this.persist();
    this.syncDom();
  }

  setMotion(value: boolean) {
    this.motion = value;
    this.persist();
    this.syncDom();
  }

  private persist() {
    if (!browser) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ glass: this.glass, motion: this.motion }));
  }

  private syncDom() {
    if (!browser) return;
    document.documentElement.dataset.uiGlass = this.glass ? 'on' : 'off';
    document.documentElement.dataset.uiMotion = this.motion ? 'on' : 'off';
  }
}

export const uiPrefs = new UiPrefs();
