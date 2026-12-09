CREATE TABLE IF NOT EXISTS pendaftar_ppdb (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_pendaftaran TEXT UNIQUE NOT NULL,
  nama_lengkap TEXT NOT NULL,
  nisn TEXT UNIQUE NOT NULL,
  asal_sekolah TEXT NOT NULL,
  no_whatsapp TEXT NOT NULL,
  jalur_pendaftaran TEXT NOT NULL, -- 'Domisili', 'Prestasi', 'Afirmasi', 'Mutasi'
  file_kk_key TEXT,
  status_seleksi TEXT DEFAULT 'Menunggu Verifikasi',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS karya_siswa (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL,
  kategori TEXT NOT NULL, -- 'Digital & Coding', 'Karya Ilmiah', 'Seni & Budaya', 'Lingkungan'
  nama_siswa TEXT NOT NULL,
  kelas TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS berita (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  judul TEXT NOT NULL,
  kategori TEXT NOT NULL, -- 'Berita Kegiatan', 'Pengumuman Resmi', 'Prestasi'
  ringkasan TEXT NOT NULL,
  isi TEXT NOT NULL,
  gambar_key TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

