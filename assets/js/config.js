/* Konfigurasi Lamarin. Isi dua nilai ini dari Supabase -> Project Settings -> API.
   - supabaseUrl      : "Project URL"
   - supabaseAnonKey  : "anon / public" key (AMAN ditaruh di frontend; keamanan data dijaga oleh RLS)
   JANGAN PERNAH menaruh service_role key atau password database di file ini.
   Dibiarkan kosong = mode lokal (tanpa akun, data hanya di browser, seperti versi lama). */
window.LAMARIN_CONFIG = {
  supabaseUrl: 'https://gtnobkntckvbytbbtzdh.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd0bm9ia250Y2t2Ynl0YmJ0emRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NDUxNTUsImV4cCI6MjExMzIyMTE1NX0.xjc_nzAJUXD861VUVJxfXkfUR1zH87JT1Sgok0srdVA'
};
