// Isi dari Supabase: Project Settings > API.
// Pakai anon / publishable key. JANGAN PERNAH menaruh service_role / secret key di sini.
const SUPABASE_URL = "https://fcoeexmldkzoyvfnynpi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ugo7w3BmTLtjDaFWvZz5Bw_-w9xboqv";
const db = SUPABASE_URL && window.supabase ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
