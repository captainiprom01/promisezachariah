'use strict';

// Vercel compatibility proxy: POST /api/contact and /api/enquiries -> Render.
// The Render service remains the single source of truth for captcha, PostgreSQL,
// rate limiting, enquiry storage, and optional Resend notifications.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const backend = String(process.env.RENDER_BACKEND_URL || 'https://promisezachariah.onrender.com').replace(/\/$/, '');
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  try {
    const upstream = await fetch(backend + '/api/enquiries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: req.headers.origin || 'https://promisezachariah.vercel.app',
      },
      body: JSON.stringify(body || {}),
    });
    const text = await upstream.text();
    let payload;
    try { payload = JSON.parse(text); } catch { payload = { ok: false, errors: { form: 'The backend returned an invalid response.' } }; }
    return res.status(upstream.status).json(payload);
  } catch {
    return res.status(502).json({ ok: false, errors: { form: 'Could not reach the enquiry service. Please try again.' } });
  }
};
