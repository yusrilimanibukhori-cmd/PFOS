import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://yofjuwkerkbyhhjpslyd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_APUX-uPdnV36g8wSwA5MgQ_azrSNsg_';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Supabase may finish processing the email callback before the reset page mounts.
export const passwordRecoveryUser = typeof window !== 'undefined' && window.location.pathname === '/reset-password'
  ? new Promise<string | null>(resolve => {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY' && session) resolve(session.user.id);
      });
      void supabase.auth.initialize().then(() => {
        // The SDK publishes PASSWORD_RECOVERY on the next task after saving the session.
        window.setTimeout(() => { subscription.unsubscribe(); resolve(null); }, 0);
      });
    })
  : Promise.resolve(null);
