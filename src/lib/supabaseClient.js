import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
let urlValida = false;

if (supabaseUrl) {
  try {
    const url = new URL(supabaseUrl);
    urlValida =
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname));
  } catch {
    urlValida = false;
  }
}

export const supabaseConfigError = !supabaseUrl || !supabaseAnonKey
  ? "Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para habilitar a autenticação."
  : !urlValida
    ? "VITE_SUPABASE_URL deve ser uma URL HTTPS válida (HTTP só é permitido para localhost)."
    : "";

export const supabase = supabaseConfigError
  ? null
  : createClient(supabaseUrl, supabaseAnonKey);
