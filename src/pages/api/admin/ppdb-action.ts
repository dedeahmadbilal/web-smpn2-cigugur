import type { APIRoute } from 'astro';
import { AwsClient } from 'aws4fetch';

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  if (cookies.get('smp_admin_session')?.value !== 'authenticated_token_valid') {
    return new Response('Unauthorized', { status: 401 });
  }

  const { id, status } = await request.json();
  await locals.runtime.env.DB.prepare('UPDATE pendaftar_ppdb SET status_seleksi = ? WHERE id = ?')
    .bind(status, id)
    .run();

  return new Response(JSON.stringify({ success: true }), { status: 200 });
};

export const GET: APIRoute = async ({ url, locals, cookies }) => {
  if (cookies.get('smp_admin_session')?.value !== 'authenticated_token_valid') {
    return new Response('Unauthorized', { status: 401 });
  }

  const key = url.searchParams.get('key');
  if (!key) return new Response('File tidak ditemukan', { status: 404 });

  const env = locals.runtime.env;
  const s3 = new AwsClient({
    accessKeyId: env.B2_KEY_ID,
    secretAccessKey: env.B2_APP_KEY,
    service: 's3',
    region: 'eu-central-003', // Sesuaikan dengan kode region di endpoint B2 Anda
  });

  const fileUrl = `${env.B2_ENDPOINT}/${env.B2_BUCKET_NAME}/${key}`;
  const b2Res = await s3.fetch(fileUrl, { method: 'GET' });

  if (!b2Res.ok) {
    return new Response('Berkas gagal dimuat dari Backblaze B2', { status: 404 });
  }

  const headers = new Headers();
  headers.set('Content-Type', b2Res.headers.get('Content-Type') || 'application/octet-stream');

  return new Response(b2Res.body, { headers });
};

