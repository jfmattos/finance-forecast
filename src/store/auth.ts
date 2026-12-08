import { supabase } from '@/lib/supabase';

import { createStore } from './create-store';

export type AuthState = {
  /** 'loading' until the saved session has been read from the device */
  status: 'loading' | 'signed-out' | 'signed-in';
  userId: string | null;
  email: string | null;
};

const store = createStore<AuthState>({ status: 'loading', userId: null, email: null });

export const getAuth = store.get;
export const subscribeAuth = store.subscribe;

export function useAuth() {
  return store.useValue();
}

// The session lives in localStorage, so this fires INITIAL_SESSION right away, even offline.
// supabase-js waits for this callback to return, so it must stay synchronous: calling other
// supabase.auth methods from inside it can deadlock.
supabase.auth.onAuthStateChange((_event, session) => {
  store.set({
    status: session ? 'signed-in' : 'signed-out',
    userId: session?.user.id ?? null,
    email: session?.user.email ?? null,
  });
});
