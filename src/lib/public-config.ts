/**
 * Public Supabase project for the MVP (anon key only).
 * A build can override these with NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, including GitHub Actions secrets.
 * This is not a service-role key and cannot bypass row level security.
 */
export const PUBLIC_SUPABASE_URL = "https://mfulqwlmodtgbbddbjzv.supabase.co";

export const PUBLIC_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mdWxxd2xtb2R0Z2JiZGRianp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMDM3OTEsImV4cCI6MjExMjU3OTc5MX0.kNGdpMURzGd6gyg2IVPVfHSKrV_uBIIYaimHocVuAB4";

export const HEARTBEAT_URL =
  "https://mfulqwlmodtgbbddbjzv.supabase.co/rest/v1/heartbeat?select=id,ok";
