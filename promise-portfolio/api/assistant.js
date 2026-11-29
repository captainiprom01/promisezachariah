'use strict';

const knowledge = require('../server/knowledge');

const clean = (value, max) => String(value == null ? '' : value).replace(/[<>]/g, '').trim().slice(0, max);
const has = (query, ...words) => words.some((word) => query.includes(word));

function knowledgeAnswer(question) {
  const q = question.toLowerCase();
  const p = knowledge.profile;
  const projectLine = (project) => `• ${project.title} — ${project.kicker}. ${project.statusNote || ''}`.trim();
  const featured = knowledge.projects.filter((project) => project.featured).slice(0, 5);

  if (has(q, 'contact', 'email', 'reach', 'collaborat', 'hire', 'work with', 'talk')) {
    return `I can put you straight through to him: email ${p.email}, WhatsApp wa.me/2349067796989, or the enquiry form at /contact. He is ${p.availability.toLowerCase()}`;
  }
  if (has(q, 'whose portfolio', 'who is', 'who are', 'about', 'background', 'introduce')) {
    return `I handle Promise's enquiries, so here is the short version. ${p.name} is a full-stack developer and UI/UX designer based in ${p.location}. He takes a product from the first sketch to the code that runs it: the flows, the interface, the API and the database behind it.\n\nHe also works with AI tools, and he is building up his practice in cybersecurity and networking. The full story is on /about.`;
  }
  if (has(q, 'best project', 'projects', 'work', 'portfolio', 'built', 'case stud')) {
    return `Here is the work he would show you first:\n${featured.map(projectLine).join('\n')}\n\nOpen /projects to filter every project and /playground to try the interactive demos. If you want detail on any of them, tell me which.`;
  }
  if (has(q, 'technolog', 'stack', 'tools', 'use')) {
    const tools = knowledge.skills.find((skill) => skill.id === 'dev');
    return `Promise's core stack is ${tools.tools.slice(0, 9).join(', ')}. Design work is done in Figma and Adobe XD. See /about for the full toolkit and which projects each area appears in.`;
  }
  if (has(q, 'ui/ux', 'design service', 'design work', 'product design')) {
    return 'Yes — UI/UX and product design is a core service: UX flows, wireframes, UI design, prototyping and design systems in Figma. See /services and /projects.';
  }
  if (has(q, 'availab', 'free', 'internship', 'role', 'open to')) {
    return `${p.availability} Full details and the enquiry form are on /contact.`;
  }
  if (has(q, 'service', 'offer', 'freelance')) {
    return `I can arrange any of these with him: ${knowledge.services.map((service) => service.title).join(', ')}. Each service page lists capabilities and related projects — /services.`;
  }
  if (has(q, 'playground', 'demo', 'try', 'simulat')) {
    return 'There are isolated, clearly labelled demos at /playground. They run on simulated data and are not connected to real systems.';
  }
  if (has(q, 'github', 'code', 'repository')) return `GitHub: ${p.github}. Live repository activity is shown in the Command Center on the home page.`;
  if (has(q, 'resume', 'cv')) return `The résumé is available as a PDF at ${p.resume} and is linked in the navigation and contact page.`;
  return `That one is not in Promise's verified portfolio yet, so I won't guess on his behalf. You can browse /projects and /services, or email ${p.email} or use /contact.`;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (error) { body = {}; }
  }
  const message = clean(body && body.message, 600);
  if (!message) return res.status(400).json({ ok: false, error: 'Ask a question first.' });

  return res.status(200).json({ ok: true, mode: 'knowledge', reply: knowledgeAnswer(message) });
};
