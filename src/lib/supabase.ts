import { createClient } from '@supabase/supabase-js';

// La URL y la publishable key son datos públicos del cliente Supabase.
// La secret key NUNCA debe colocarse en este archivo ni en el navegador.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://olayccmaabrcfyaupnga.supabase.co';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_1g-S2I9mqkCqGCm3zc9_ww_VK0l1kAS';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
