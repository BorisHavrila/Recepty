import { createClient } from '@supabase/supabase-js';

// Predvolené hodnoty projektu pre prípad, že prehliadač nenačíta premenné z .env
const FALLBACK_SUPABASE_URL = 'https://fhbommdxvouikokceprq.supabase.co';
const FALLBACK_SUPABASE_ANON_KEY = 'sb_publishable_bJ5c1jl48at7c0-IoM_NeQ_wnUp0Jug';

// Načítanie premenných prostredia pre Supabase (s podporou nového publishable aj anon kľúča)
const supabaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_SUPABASE_URL) ||
  FALLBACK_SUPABASE_URL;

const supabasePublicKey =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY)) ||
  FALLBACK_SUPABASE_ANON_KEY;

// Indikátor, či máme platnú konfiguráciu pre cloudovú databázu
export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublicKey);

// Vytvorenie Supabase klienta pre reálnu cloudovú databázu
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublicKey)
  : null;