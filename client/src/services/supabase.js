import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabase;

try {
  if (!supabaseUrl || !supabaseKey) {
    console.error("❌ SUPABASE ERROR: Credentials missing in .env.");
    supabase = createClient("https://placeholder.supabase.co", "placeholder");
  } else {
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        flowType: "pkce",
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    });
  }
} catch (err) {
  console.error("❌ SUPABASE INIT FAILED:", err);
  supabase = createClient("https://placeholder.supabase.co", "placeholder");
}

export { supabase };
export default supabase;
