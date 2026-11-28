'use strict';
const data = require('../data/portfolio.json');
const knowledge = { ...data };
knowledge.compact = () => ({ profile: knowledge.profile, stats: knowledge.stats, skills: knowledge.skills, services: knowledge.services, projects: knowledge.projects, commandCenter: knowledge.commandCenter, timeline: knowledge.timeline, caseStudies: knowledge.caseStudies, assistant: knowledge.assistant });
knowledge.process = knowledge.process || [];
module.exports = knowledge;
