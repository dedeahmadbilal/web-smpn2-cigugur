import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  if (cookies.get('smp_admin_session')?.value !== 'authenticated_token_valid') {
    return new Response('Unauthorized', { status: 401 });
  }

  const body = await request.json();
  const db = locals.runtime.env.DB;

  if (body.action === 'delete') {
    await db.prepare('DELETE FROM karya_siswa WHERE id = ?').bind(body.id).run();
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  }

  await db.prepare(
    'INSERT INTO karya_siswa (judul, kategori, nama_siswa, kelas, deskripsi) VALUES (?, ?, ?, ?, ?)'
  ).bind(body.judul, body.kategori, body.nama_siswa, body.kelas, body.deskripsi).run();

  return new Response(JSON.stringify({ success: true }), { status: 200 });
};
