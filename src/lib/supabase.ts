import { createClient } from "@supabase/supabase-js";

// Hai biến này đặt trong Cloudflare -> Settings -> Build -> Variables (Vite chỉ đọc lúc build).
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// Khóa "publishable" (anon) được thiết kế để công khai; quyền thật do RLS ở database quyết định.
const anonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  "sb_publishable_gd0nNLRnNq4ppRWbMk6KEw_F8n13jQf";

export const SUPABASE_CONFIGURED = Boolean(url);

export const supabase = createClient(url || "https://missing-env.supabase.co", anonKey);
