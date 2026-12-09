import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, locals, cookies, redirect }) => {
  const formData = await request.formData();
  const password = formData.get('password') as string;
  const action = formData.get('action') as string;

  if (action === 'logout') {
    cookies.delete('smp_admin_session', { path: '/' });
    return redirect('/admin/login');
  }

  const adminPass = locals.runtime.env.ADMIN_PASSWORD || 'Netwocig2026!';

  if (password === adminPass) {
    cookies.set('smp_admin_session', 'authenticated_token_valid', {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 8 // Sesi aktif 8 jam
    });
    return redirect('/admin');
  }

  return redirect('/admin/login?error=1');
};
