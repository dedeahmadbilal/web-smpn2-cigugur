import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const { message } = await request.json();
    const env = locals.runtime?.env;

    if (!env?.AI) {
      return new Response(
        JSON.stringify({
          reply: 'Binding Workers AI belum terhubung di pengaturan Cloudflare. Silakan hubungi operator SMP Negeri 2 Cigugur di email smpn2_cigugur@yahoo.co.id.'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = `Anda adalah Asisten Virtual resmi SMP Negeri 2 Cigugur (NETWOCIG). Jawab pertanyaan calon orang tua siswa dengan sopan, ramah, singkat, dan akurat dalam bahasa Indonesia.
Data Resmi Sekolah:
- Nama Sekolah: SMP Negeri 2 Cigugur
- NPSN: 20211655
- Status & Akreditasi: Sekolah Negeri, Akreditasi A
- Alamat: Jl. Bunar No. 9, Desa Pagerbumi, Kec. Cigugur, Kab. Pangandaran, Jawa Barat.
- Email: smpn2_cigugur@yahoo.co.id
- Instagram: @smpn2_cigugur
- Pendaftaran SPMB/PPDB: Online di menu SPMB / PPDB website ini dengan menyiapkan NISN dan foto/scan Kartu Keluarga. Jalur tersedia: Domisili/Zonasi, Prestasi, Afirmasi, dan Mutasi.
- Biaya: Sekolah Negeri, gratis biaya SPP bulanan.`;

    const response: any = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: String(message).slice(0, 500) }
      ]
    });

    const replyText =
      response?.response ||
      response?.choices?.[0]?.message?.content ||
      'Terima kasih telah menghubungi SMP Negeri 2 Cigugur. Untuk informasi lengkap, silakan buka menu SPMB/PPDB atau hubungi smpn2_cigugur@yahoo.co.id.';

    return new Response(JSON.stringify({ reply: replyText }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Workers AI Error:', err);
    return new Response(
      JSON.stringify({
        reply: `Maaf, asisten AI sedang sibuk (${err?.message || 'Error AI'}). Sebagai info cepat: SMP Negeri 2 Cigugur berlokasi di Jl. Bunar No. 9, Desa Pagerbumi, Kec. Cigugur, Kab. Pangandaran (Akreditasi A). Pendaftaran dapat dilakukan langsung melalui menu SPMB / PPDB di atas.`
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
