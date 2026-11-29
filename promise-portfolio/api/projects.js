'use strict';
const knowledge = require('../server/knowledge');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
  res.status(200).json({ ok: true, projects: knowledge.projects || [] });
};
