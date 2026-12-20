/* Konfigurasi Lamarin. Isi dua nilai ini dari Supabase -> Project Settings -> API.
   - supabaseUrl      : "Project URL"
   - supabaseAnonKey  : "anon / public" key (AMAN ditaruh di frontend; keamanan data dijaga oleh RLS)
   JANGAN PERNAH menaruh service_role key atau password database di file ini.
   Dibiarkan kosong = mode lokal (tanpa akun, data hanya di browser, seperti versi lama). */
window.LAMARIN_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: ''
};
