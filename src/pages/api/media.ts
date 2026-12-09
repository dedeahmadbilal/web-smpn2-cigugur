import type { APIRoute } from 'astro';
import { AwsClient } from 'aws4fetch';

export const GET: APIRoute = async ({ url, locals }) => {
  const key = url.searchParams.get('key');
  // Keamanan: Hanya izinkan akses publik untuk folder 'berita/' (bukan folder 'kk/')
  if (!key || !key.startsWith('berita/')) {
    return new Response('Akses ditolak', { status: 403 });
  }

  const env = locals.runtime.env;
  const endpointClean = env.B2_ENDPOINT.replace(/\/$/, '');
  const regionMatch = endpointClean.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i);
  const region = regionMatch ? regionMatch[1] : 'eu-central-003';

  const s3 = new AwsClient({
    accessKeyId: env.B2_KEY_ID.trim(),
    secretAccessKey: env.B2_APP_KEY.trim(),
    service: 's3',
    region: region,
  });

  const fileUrl = `${endpointClean}/${env.B2_BUCKET_NAME.trim()}/${key}`;
  const b2Res = await s3.fetch(fileUrl, { method: 'GET' });

  if (!b2Res.ok) {
    return new Response('Gambar tidak ditemukan', { status: 404 });
  }

  const headers = new Headers();
  headers.set('Content-Type', b2Res.headers.get('Content-Type') || 'image/jpeg');
  headers.set('Cache-Control', 'public, max-age=86400'); // Cache 24 jam agar super cepat

  return new Response(b2Res.body, { headers });
};
