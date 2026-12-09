import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, locals }) => {
  const { message } = await request.json();
  const env = locals.runtime.env;

  const systemPrompt = `Anda adalah Asisten Virtual resmi SMP Negeri 2 Cigugur (sering disebut NETWOCIG). Jawab pertanyaan masyarakat dan calon orang tua siswa dengan sopan, ramah, ringkas, dan akurat dalam bahasa Indonesia.
  Data Resmi Sekolah:
  - Nama Sekolah: SMP Negeri 2 Cigugur
  - NPSN: 20211655
  - Status & Akreditasi: Sekolah Negeri, Akreditasi A
  - Alamat: Jl. Bunar No. 9, Desa Pagerbumi, Kecamatan Cigugur, Kabupaten Pangandaran, Provinsi Jawa Barat.
  - Email: smpn2_cigugur@yahoo.co.id
  - Instagram: @smpn2_cigugur
  - Pendaftaran PPDB/SPMB: Bisa dilakukan secara online langsung di menu SPMB/PPDB website ini dengan menyiapkan NISN dan foto/scan Kartu Keluarga. Jalur tersedia: Domisili/Zonasi, Prestasi, Afirmasi, dan Mutasi.
  - Biaya Pendidikan: Sekolah Negeri, gratis biaya SPP bulanan sesuai program pemerintah.
  - Kegiatan Unggulan: Digitalisasi pembelajaran, pembiasaan keagamaan, ekstrakurikuler pramuka/olahraga/seni, dan kegiatan demokrasi siswa (OSIS).`;

  const response = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message }
    ]
  });

  return new Response(JSON.stringify({ reply: response.response }), {
    headers: { 'Content-Type': 'application/json' }
  });
};
