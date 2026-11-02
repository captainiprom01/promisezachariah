// Vercel serverless function: GET /api/music?src=trending|lofi
// Returns official 30-second Apple Music/iTunes preview clips (no key needed).
// Cached at Vercel's edge for 1 hour, so the lists refresh hourly.
const FEED_HOSTS = ['rss.marketingtools.apple.com', 'rss.applemarketingtools.com'];
const LOFI_TERMS = ['lofi chill beats', 'lofi hip hop', 'chillhop', 'lofi study beats', 'lofi jazz', 'lofi piano', 'lofi relax', 'chill beats'];

async function getJSON(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (portfolio-music)' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

const toTrack = (t) => ({
  id: String(t.trackId),
  title: t.trackName,
  artist: t.artistName,
  art: String(t.artworkUrl100 || '').replace(/\d+x\d+bb/, '300x300bb'),
  preview: t.previewUrl,
  url: t.trackViewUrl,
});
const usable = (t) => t && t.previewUrl && t.trackName && t.trackId;

function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function shuffle(arr, rnd) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

async function chart(cc) {
  let ids = [];
  for (const host of FEED_HOSTS) {
    try {
      const f = await getJSON('https://' + host + '/api/v2/' + cc + '/music/most-played/25/songs.json');
      ids = ((f.feed && f.feed.results) || []).map((r) => r.id).filter(Boolean);
      if (ids.length) break;
    } catch (e) { /* try the next host */ }
  }
  if (!ids.length) return [];
  const l = await getJSON('https://itunes.apple.com/lookup?id=' + ids.join(',') + '&country=' + cc + '&entity=song');
  const byId = new Map((l.results || []).filter(usable).map((t) => [String(t.trackId), toTrack(t)]));
  return ids.map((id) => byId.get(String(id))).filter(Boolean);
}

async function trending() {
  const lists = await Promise.all(['ng', 'us'].map((cc) => chart(cc).catch(() => [])));
  const out = [], seen = new Set();
  for (let i = 0; out.length < 40 && i < 25; i++) {
    for (const l of lists) { const t = l[i]; if (t && !seen.has(t.id)) { seen.add(t.id); out.push(t); } }
  }
  return out;
}

async function lofi() {
  const hour = Math.floor(Date.now() / 3600000);
  const term = LOFI_TERMS[hour % LOFI_TERMS.length]; // a different search every hour
  const r = await getJSON('https://itunes.apple.com/search?media=music&entity=song&limit=40&term=' + encodeURIComponent(term));
  const seen = new Set();
  const tracks = (r.results || []).filter(usable).map(toTrack).filter((t) => (seen.has(t.id) ? false : seen.add(t.id)));
  return shuffle(tracks, seeded(hour));
}

module.exports = async (req, res) => {
  const src = String((req.query && req.query.src) || 'trending');
  if (src !== 'trending' && src !== 'lofi') return res.status(400).json({ ok: false, error: 'Unknown source' });
  try {
    const tracks = src === 'trending' ? await trending() : await lofi();
    if (!tracks.length) throw new Error('empty');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ ok: true, src, updated: new Date().toISOString(), tracks });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ ok: false, error: 'Music is unavailable right now.' });
  }
};
