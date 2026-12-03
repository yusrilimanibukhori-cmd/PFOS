import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://yofjuwkerkbyhhjpslyd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_APUX-uPdnV36g8wSwA5MgQ_azrSNsg_';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
