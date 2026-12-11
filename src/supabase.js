import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabaseReady = Boolean(url && anon && !url.includes('YOUR_PROJECT') && !anon.includes('YOUR_'));
export const supabase = supabaseReady ? createClient(url, anon) : null;
