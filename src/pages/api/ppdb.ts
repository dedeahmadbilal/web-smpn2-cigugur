import type { APIRoute } from 'astro';
import { AwsClient } from 'aws4fetch';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const env = locals.runtime.env;
    const formData = await request.formData();

    const nama = formData.get('nama_lengkap') as string;
    const nisn = formData.get('nisn') as string;
    const asal = formData.get('asal_sekolah') as string;
    const wa = formData.get('no_whatsapp') as string;
    const jalur = formData.get('jalur_pendaftaran') as string;
    const fileKk = formData.get('file_kk') as File;

    const kodePendaftaran = `N2C-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    let fileKey = '';

    if (fileKk && fileKk.size > 0) {
      const s3 = new AwsClient({
        accessKeyId: env.B2_KEY_ID,
        secretAccessKey: env.B2_APP_KEY,
        service: 's3',
        region: 'us-west-004', // Sesuaikan dengan kode region di endpoint B2 Anda
      });

      const cleanFileName = fileKk.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      fileKey = `kk/${nisn}-${Date.now()}-${cleanFileName}`;
      const uploadUrl = `${env.B2_ENDPOINT}/${env.B2_BUCKET_NAME}/${fileKey}`;

      const uploadRes = await s3.fetch(uploadUrl, {
        method: 'PUT',
        body: await fileKk.arrayBuffer(),
        headers: {
          'Content-Type': fileKk.type || 'application/octet-stream',
        },
      });

      if (!uploadRes.ok) {
        throw new Error('Gagal mengunggah berkas ke Backblaze B2');
      }
    }

    await env.DB.prepare(
      `INSERT INTO pendaftar_ppdb (kode_pendaftaran, nama_lengkap, nisn, asal_sekolah, no_whatsapp, jalur_pendaftaran, file_kk_key)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(kodePendaftaran, nama, nisn, asal, wa, jalur, fileKey).run();

    return new Response(JSON.stringify({ success: true, kode: kodePendaftaran }), { status: 200 });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: 'NISN sudah terdaftar atau gagal mengunggah berkas.' }), { status: 400 });
  }
};

export const GET: APIRoute = async ({ url, locals }) => {
  const nisn = url.searchParams.get('nisn');
  if (!nisn) return new Response(JSON.stringify({ found: false }), { status: 400 });

  const env = locals.runtime.env;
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

