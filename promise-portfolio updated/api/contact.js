// Vercel serverless function: POST /api/contact  ->  emails you via Resend
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};

  if (b.website) return res.status(200).json({ ok: true }); // honeypot: bots fill this, pretend success

  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim();
  const message = String(b.message || '').trim();
  if (!name || !email || !message) return res.status(400).json({ ok: false, error: 'Please fill in every field.' });
  if (name.length > 100 || email.length > 200 || message.length > 4000) return res.status(400).json({ ok: false, error: 'One of the fields is too long.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });

  if (process.env.RECAPTCHA_SECRET) {
    try {
      const v = await fetch('https://www.google.com/recaptcha/api/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret: process.env.RECAPTCHA_SECRET, response: String(b.token || '') }),
      }).then((r) => r.json());
      if (!v.success) return res.status(400).json({ ok: false, error: 'Please tick the "I\'m not a robot" box.' });
    } catch (e) {
      return res.status(502).json({ ok: false, error: 'Could not verify the captcha. Try again.' });
    }
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(500).json({ ok: false, error: 'Email service is not configured yet.' });

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>',
        to: [process.env.CONTACT_TO || 'promisecaptainzachariah@gmail.com'],
        reply_to: email,
        subject: 'Portfolio message from ' + name.replace(/[\r\n]+/g, ' '),
        text: 'Name: ' + name + '\nEmail: ' + email + '\n\n' + message,
        html: '<p><b>Name:</b> ' + esc(name) + '<br><b>Email:</b> ' + esc(email) + '</p><p>' + esc(message).replace(/\n/g, '<br>') + '</p>',
      }),
    });
    if (!r.ok) return res.status(502).json({ ok: false, error: 'The email service rejected the message.' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'Could not send right now. Please email me directly.' });
  }
};
