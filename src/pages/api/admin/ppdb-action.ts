import type { APIRoute } from 'astro';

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

  const object = await locals.runtime.env.BUCKET.get(key);
  if (!object) return new Response('Berkas kosong di R2', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);

  return new Response(object.body, { headers });
};
