'use strict';
const knowledge = require('../../server/knowledge');

module.exports = (req, res) => {
  const id = String((req.query && req.query.id) || '').slice(0, 80);
  const project = (knowledge.projects || []).find((item) => item.id === id);
  if (!project) return res.status(404).json({ ok: false, error: 'Project not found.' });
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  return res.status(200).json({ ok: true, project });
};
