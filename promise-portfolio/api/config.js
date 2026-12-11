'use strict';

module.exports = async (req, res) => {
  const backend = String(process.env.RENDER_BACKEND_URL || 'https://promisezachariah.onrender.com').replace(/\/$/, '');
  res.setHeader('Cache-Control', 'no-store');

  try {
    const upstream = await fetch(backend + '/api/config', { headers: { Accept: 'application/json' } });
    const text = await upstream.text();
    let payload;
    try { payload = JSON.parse(text); } catch { payload = null; }
    if (payload && typeof payload === 'object') return res.status(upstream.status).json(payload);
  } catch {}

  // Graceful fallback if Render is temporarily waking up.
  return res.status(200).json({
    recaptchaSiteKey: process.env.RECAPTCHA_SITE_KEY || '',
    assistant: Boolean(process.env.OPENAI_API_KEY),
  });
};
