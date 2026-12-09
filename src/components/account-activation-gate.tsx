'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/integrations/supabase/client';

type AccountStatus = 'checking' | 'signed-out' | 'active' | 'inactive' | 'error';
const AccountActivation = createContext<{ status: AccountStatus; refresh: () => Promise<void> } | null>(null);

export function useAccountActivation() {
  const context = useContext(AccountActivation);
  if (!context) throw new Error('AccountActivationGate is required.');
  return context;
}

export function AccountAccessNotice() {
  const { status, refresh } = useAccountActivation();
  if (status === 'checking' || status === 'signed-out') return <div className="company-state" role="status">Checking workspace access…</div>;
  return <div className="review-access-denied" role="alert">
    <h2>{status === 'inactive' ? 'Account deactivated' : 'Workspace access unavailable'}</h2>
    <p>{status === 'inactive' ? 'Your account has been deactivated. Please contact the PFOS administrator.' : 'We could not check your account status. Please try again.'}</p>
    {status === 'inactive'
      ? <button type="button" className="button button-navy" onClick={() => void supabase.auth.signOut()}>Sign out</button>
      : <button type="button" className="button button-navy" onClick={() => void refresh()}>Try again</button>}
  </div>;
}

export function AccountActivationGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<AccountStatus>('checking');
  const request = useRef(0);

  const refresh = useCallback(async () => {
    const generation = ++request.current;
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    const result = session ? await supabase.rpc('account_is_active') : null;
    if (generation !== request.current) return;
    setStatus(sessionError || result?.error ? 'error' : !result ? 'signed-out' : result.data === true ? 'active' : 'inactive');
  }, []);

  useEffect(() => { void refresh(); }, [pathname, refresh]);

  useEffect(() => {
    let timer: number | undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') {
        ++request.current;
        setStatus('signed-out');
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void refresh(), 0);
      }
    });
    const check = () => { if (document.visibilityState === 'visible') void refresh(); };
    const interval = window.setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      ++request.current;
      window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
      subscription.unsubscribe();
    };
  }, [refresh]);

  const publicPage = pathname === '/' || pathname === '/forgot-password' || pathname === '/reset-password';
  const blocked = !publicPage && status !== 'signed-out' && status !== 'active';
  return <AccountActivation.Provider value={{ status, refresh }}>
    {blocked ? <main className="company-page"><div className="wrap company-page-wrap"><AccountAccessNotice/></div></main> : children}
  </AccountActivation.Provider>;
}
