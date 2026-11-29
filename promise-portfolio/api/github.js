'use strict';

module.exports = async (req, res) => {
  const user = process.env.GITHUB_USERNAME || 'captainiprom01';
  try {
    const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'promise-portfolio' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=12`, { headers });
    if (!response.ok) throw new Error('github ' + response.status);
    const data = await response.json();
    const repos = data.filter((repo) => !repo.fork).slice(0, 6).map((repo) => ({
      name: repo.name,
      description: repo.description,
      language: repo.language,
      url: repo.html_url,
      pushedAt: repo.pushed_at,
      stars: repo.stargazers_count,
    }));
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400');
    return res.status(200).json({ ok: true, cached: false, repos });
  } catch (error) {
    return res.status(502).json({ ok: false, error: 'GitHub data is unavailable right now.' });
  }
};
