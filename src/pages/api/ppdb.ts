import type { APIRoute } from 'astro';
import { AwsClient } from 'aws4fetch';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const env = locals.runtime?.env;

    // 1. Cek kelengkapan binding & variabel
    if (!env?.DB) {
      return new Response(JSON.stringify({ success: false, error: 'Database D1 (DB) belum terhubung di pengaturan Cloudflare.' }), { status: 500 });
    }
    if (!env?.B2_KEY_ID || !env?.B2_APP_KEY || !env?.B2_BUCKET_NAME || !env?.B2_ENDPOINT) {
      return new Response(JSON.stringify({ success: false, error: 'Variabel Backblaze B2 belum lengkap di Settings > Variables and Secrets Cloudflare.' }), { status: 500 });
    }

    const formData = await request.formData();
    const nama = formData.get('nama_lengkap') as string;
    const nisn = (formData.get('nisn') as string)?.trim();
    const asal = formData.get('asal_sekolah') as string;
    const wa = formData.get('no_whatsapp') as string;
    const jalur = formData.get('jalur_pendaftaran') as string;
    const fileKk = formData.get('file_kk') as File;

    // 2. Cek apakah NISN sudah ada di database
    const existing = await env.DB.prepare('SELECT id FROM pendaftar_ppdb WHERE nisn = ?').bind(nisn).first();
    if (existing) {
      return new Response(JSON.stringify({ success: false, error: `NISN ${nisn} sudah terdaftar sebelumnya.` }), { status: 400 });
    }

    const kodePendaftaran = `N2C-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    let fileKey = '';

    // 3. Unggah ke Backblaze B2 (dengan auto-detect region dari endpoint)
    if (fileKk && fileKk.size > 0) {
      const endpointClean = env.B2_ENDPOINT.replace(/\/$/, ''); // Hapus garis miring di akhir jika ada
      const regionMatch = endpointClean.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i);
      const region = regionMatch ? regionMatch[1] : 'eu-central-003';

      const s3 = new AwsClient({
        accessKeyId: env.B2_KEY_ID.trim(),
        secretAccessKey: env.B2_APP_KEY.trim(),
        service: 's3',
        region: region,
      });

      const cleanFileName = fileKk.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      fileKey = `kk/${nisn}-${Date.now()}-${cleanFileName}`;
      const uploadUrl = `${endpointClean}/${env.B2_BUCKET_NAME.trim()}/${fileKey}`;

      const uploadRes = await s3.fetch(uploadUrl, {
        method: 'PUT',
        body: await fileKk.arrayBuffer(),
        headers: {
          'Content-Type': fileKk.type || 'application/octet-stream',
        },
      });

      if (!uploadRes.ok) {
        const b2ErrorText = await uploadRes.text();
        return new Response(
          JSON.stringify({
            success: false,
            error: `Gagal upload ke Backblaze B2 (Status ${uploadRes.status}): ${b2ErrorText.slice(0, 150)}`
          }),
          { status: 400 }
        );
      }
    }

    // 4. Simpan data ke Cloudflare D1
    await env.DB.prepare(
      `INSERT INTO pendaftar_ppdb (kode_pendaftaran, nama_lengkap, nisn, asal_sekolah, no_whatsapp, jalur_pendaftaran, file_kk_key)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(kodePendaftaran, nama, nisn, asal, wa, jalur, fileKey).run();

    return new Response(JSON.stringify({ success: true, kode: kodePendaftaran }), { status: 200 });
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: `Error Sistem: ${err?.message || 'Tidak diketahui'}`
      }),
      { status: 500 }
    );
  }
};

export const GET: APIRoute = async ({ url, locals }) => {
  const nisn = url.searchParams.get('nisn')?.trim();
  if (!nisn) return new Response(JSON.stringify({ found: false }), { status: 400 });

  const env = locals.runtime?.env;
  const data = await env.DB.prepare(
    'SELECT kode_pendaftaran, nama_lengkap, status_seleksi FROM pendaftar_ppdb WHERE nisn = ?'
  ).bind(nisn).first();

  if (!data) return new Response(JSON.stringify({ found: false }), { status: 200 });

  return new Response(JSON.stringify({
    found: true,
    kode: data.kode_pendaftaran,
    nama: data.nama_lengkap,
    status: data.status_seleksi
  }), { status: 200 });
};
