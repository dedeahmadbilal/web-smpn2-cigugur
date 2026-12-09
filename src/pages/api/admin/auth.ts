import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  try {
    const contentType = request.headers.get('content-type') || '';
    let password = '';
    let action = '';

    if (contentType.includes('application/json')) {
      const body = await request.json();
      password = (body.password || '').trim();
      action = body.action || '';
    } else {
      const formData = await request.formData();
      password = ((formData.get('password') as string) || '').trim();
      action = (formData.get('action') as string) || '';
    }

    if (action === 'logout') {
      cookies.delete('smp_admin_session', { path: '/' });
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const adminPass = (locals.runtime?.env?.ADMIN_PASSWORD || 'Netwocig2026!').trim();

    if (password === adminPass) {
      cookies.set('smp_admin_session', 'authenticated_token_valid', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        maxAge: 60 * 60 * 8 // 8 jam
      });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(
      JSON.stringify({ success: false, error: 'Kata sandi salah. Periksa kembali ADMIN_PASSWORD di Cloudflare.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: `Error Server: ${err?.message || 'Unknown'}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
