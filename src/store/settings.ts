import { createPersistentStore } from './create-store';

export type Appearance = 'auto' | 'light' | 'dark';

export type Settings = {
  /** ISO 4217 code, e.g. BRL */
  currency: string;
  /**
   * Where each balance range starts, in cents, from the top range down: at or above
   * `limits[0]` is dark green, then light green, yellow, light red, and below `limits[3]` dark red.
   */
  limits: [number, number, number, number];
  appearance: Appearance;
  /** Savings goal in cents, by year */
  savingsGoals: Record<string, number>;
  updatedAt: number;
};

export const DEFAULT_LIMITS: Settings['limits'] = [200_000, 100_000, 0, -50_000];

const DEFAULTS: Settings = {
  currency: 'BRL',
  limits: DEFAULT_LIMITS,
  appearance: 'auto',
  savingsGoals: {},
  updatedAt: 0,
};

const store = createPersistentStore<Settings>('settings', DEFAULTS, (raw) => ({
  ...DEFAULTS,
  ...(raw as Partial<Settings>),
}));

export const getSettings = store.get;
export const subscribeSettings = store.subscribe;
/** For sync: replaces the settings at once */
export const replaceSettings = store.set;
export const DEFAULT_SETTINGS = DEFAULTS;

export function useSettings() {
  return store.useValue();
}

export function updateSettings(patch: Partial<Omit<Settings, 'updatedAt'>>) {
  store.set({ ...store.get(), ...patch, updatedAt: Date.now() });
}

export function setSavingsGoal(year: number, cents: number) {
  updateSettings({ savingsGoals: { ...store.get().savingsGoals, [year]: cents } });
}
