import type { APIRoute } from 'astro';
import { AwsClient } from 'aws4fetch';

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  if (cookies.get('smp_admin_session')?.value !== 'authenticated_token_valid') {
    return new Response('Unauthorized', { status: 401 });
  }

  const env = locals.runtime.env;
  const contentType = request.headers.get('content-type') || '';

  // Aksi Hapus Berita
  if (contentType.includes('application/json')) {
    const body = await request.json();
    if (body.action === 'delete') {
      await env.DB.prepare('DELETE FROM berita WHERE id = ?').bind(body.id).run();
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
  }

  // Aksi Tambah Berita Baru (dengan atau tanpa foto)
  const formData = await request.formData();
  const judul = formData.get('judul') as string;
  const kategori = formData.get('kategori') as string;
  const ringkasan = formData.get('ringkasan') as string;
  const isi = formData.get('isi') as string;
  const gambar = formData.get('gambar') as File;

  let gambarKey = '';
  if (gambar && gambar.size > 0) {
    const endpointClean = env.B2_ENDPOINT.replace(/\/$/, '');
    const regionMatch = endpointClean.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i);
    const region = regionMatch ? regionMatch[1] : 'eu-central-003';

    const s3 = new AwsClient({
      accessKeyId: env.B2_KEY_ID.trim(),
      secretAccessKey: env.B2_APP_KEY.trim(),
      service: 's3',
      region: region,
    });

    const cleanName = gambar.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    gambarKey = `berita/${Date.now()}-${cleanName}`;
    const uploadUrl = `${endpointClean}/${env.B2_BUCKET_NAME.trim()}/${gambarKey}`;

    const uploadRes = await s3.fetch(uploadUrl, {
      method: 'PUT',
      body: await gambar.arrayBuffer(),
      headers: { 'Content-Type': gambar.type || 'image/jpeg' },
    });

    if (!uploadRes.ok) {
      return new Response(JSON.stringify({ success: false, error: 'Gagal upload foto berita ke B2' }), { status: 400 });
    }
  }

  await env.DB.prepare(
    'INSERT INTO berita (judul, kategori, ringkasan, isi, gambar_key) VALUES (?, ?, ?, ?, ?)'
  ).bind(judul, kategori, ringkasan, isi, gambarKey).run();

  return new Response(JSON.stringify({ success: true }), { status: 200 });
};
