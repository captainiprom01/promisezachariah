'use strict';
const knowledge = require('../server/knowledge');

module.exports = (req, res) => {
  const p = knowledge.profile;
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Zachariah;Promise;Captain;;',
    'FN:Promise Captain Zachariah',
    'ORG:Independent',
    'TITLE:Full-Stack Developer & UI/UX Designer',
    `EMAIL;TYPE=INTERNET:${p.email}`,
    `URL:${p.portfolioUrl}`,
    `URL:${p.github}`,
    `URL:${p.linkedin}`,
    'ADR;TYPE=WORK:;;;Abuja;;;Nigeria',
    'NOTE:Full-stack developer, UI/UX designer and creative technologist in Abuja, Nigeria.',
    'END:VCARD',
  ];
  res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="Promise-Captain-Zachariah.vcf"');
  res.status(200).send(lines.join('\r\n'));
};
