import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bdwqblkmrdhstilyxdzh.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_2wTTSNeyteI4V2ELfOg_qg_9dqKbZW0";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);