import { useCallback, useEffect, useState } from 'react';
import { BRAND } from '../config';
import type { FoundAccount, Season } from '../types';

export type StoredAccount = Omit<FoundAccount, 'samples'>;

export interface AppState {
  schoolId: string | null;
  season: Season;
  year: number;
  exactDate: string;
  scan: { messages: number; files: number; at: number; accounts: StoredAccount[]; unknown: StoredAccount[] } | null;
  manual: string[];
  done: Record<string, boolean>;
  hidden: Record<string, boolean>;
  discountsHave: Record<string, boolean>;
}

function defaultState(): AppState {
  const now = new Date();
  const m = now.getMonth();
  // next likely graduation term
  const season: Season = m < 4 ? 'spring' : m < 7 ? 'summer' : 'fall';
  return {
    schoolId: null,
    season,
    year: now.getFullYear(),
    exactDate: '',
    scan: null,
    manual: [],
    done: {},
    hidden: {},
    discountsHave: {},
  };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(BRAND.storageKey);
    if (!raw) return defaultState();
    return { ...defaultState(), ...(JSON.parse(raw) as Partial<AppState>) };
  } catch {
    return defaultState();
  }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(load);
  useEffect(() => {
    try {
      localStorage.setItem(BRAND.storageKey, JSON.stringify(state));
    } catch {
      /* storage full or disabled: progress just won't persist */
    }
  }, [state]);
  const update = useCallback((patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => {
    setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));
  }, []);
  const clearAll = useCallback(() => {
    localStorage.removeItem(BRAND.storageKey);
    setState(defaultState());
  }, []);
  return { state, update, clearAll };
}

export function useHashRoute(): [string, (r: string) => void] {
  const get = () => window.location.hash.replace(/^#\/?/, '').split('?')[0] || '';
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => {
      setRoute(get());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r: string) => {
    window.location.hash = '/' + r;
  }, []);
  return [route, go];
}

export type Update = (patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => void;
