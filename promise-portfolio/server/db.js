'use strict';

const { Pool } = require('pg');
const portfolio = require('../data/portfolio.json');

const hasDatabase = Boolean(process.env.DATABASE_URL);
const pool = hasDatabase
  ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }, max: 5 })
  : { query: async () => ({ rows: [] }) };

const state = {
  projects: portfolio.projects.map((project, index) => ({ ...project, origin: 'seed', sort: index })),
  enquiries: [],
  sessions: new Map(),
  analytics: [],
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const now = () => new Date().toISOString();

async function init() {
  if (!hasDatabase) {
    console.warn('DATABASE_URL is not set; using an in-memory development store. Enquiries and admin changes will not persist.');
    return;
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS projects (
      id text PRIMARY KEY, title text NOT NULL, kicker text DEFAULT '', description text DEFAULT '', problem text DEFAULT '', solution text DEFAULT '', role text DEFAULT '', tech text[] DEFAULT '{}', categories text[] DEFAULT '{}', status text DEFAULT 'completed', status_note text DEFAULT '', image text, video text, video_poster text, gallery jsonb, testimonial jsonb, links jsonb DEFAULT '[]', playground text, featured boolean DEFAULT false, year text DEFAULT '', origin text DEFAULT 'custom', sort integer DEFAULT 0, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS enquiries (
      id bigserial PRIMARY KEY, name text NOT NULL, email text NOT NULL, company text DEFAULT '', category text NOT NULL, budget text DEFAULT '', timeline text DEFAULT '', contact_method text DEFAULT '', message text NOT NULL, status text DEFAULT 'new', created_at timestamptz DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS analytics_events (event text NOT NULL, path text DEFAULT '', section text DEFAULT '', project_id text DEFAULT '', referrer text DEFAULT '', created_at timestamptz DEFAULT now());
    CREATE TABLE IF NOT EXISTS admin_sessions (token_hash text PRIMARY KEY, expires_at timestamptz NOT NULL, created_at timestamptz DEFAULT now());
  `);
  await pool.query('ALTER TABLE projects ADD COLUMN IF NOT EXISTS video text, ADD COLUMN IF NOT EXISTS video_poster text, ADD COLUMN IF NOT EXISTS testimonial jsonb');
  for (const [sort, project] of portfolio.projects.entries()) {
    await upsertProject({ ...project, id: project.id, sort }, 'seed');
  }
}

async function projects() {
  if (!hasDatabase) return clone(state.projects.filter((p) => !p.deleted).sort((a, b) => a.sort - b.sort));
  const { rows } = await pool.query('SELECT id,title,kicker,description,problem,solution,role,tech,categories,status,status_note AS "statusNote",image,video,video_poster AS "videoPoster",gallery,testimonial,links,playground,featured,year FROM projects ORDER BY sort,id');
  return rows;
}
async function project(id) { return (await projects()).find((p) => p.id === id) || null; }

async function upsertProject(input, origin = 'custom') {
  const p = { ...input, origin: input.origin || origin, sort: Number.isFinite(input.sort) ? input.sort : 999 };
  const galleryJson = p.gallery == null ? null : JSON.stringify(p.gallery);
  const testimonialJson = p.testimonial == null ? null : JSON.stringify(p.testimonial);
  const linksJson = JSON.stringify(p.links ?? []);
  if (!hasDatabase) {
    const i = state.projects.findIndex((x) => x.id === p.id);
    if (i >= 0) state.projects[i] = { ...state.projects[i], ...clone(p) };
    else state.projects.push(clone(p));
    return clone(state.projects.find((x) => x.id === p.id));
  }
  const q = `INSERT INTO projects (id,title,kicker,description,problem,solution,role,tech,categories,status,status_note,image,video,video_poster,gallery,testimonial,links,playground,featured,year,origin,sort,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,now()) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,kicker=EXCLUDED.kicker,description=EXCLUDED.description,problem=EXCLUDED.problem,solution=EXCLUDED.solution,role=EXCLUDED.role,tech=EXCLUDED.tech,categories=EXCLUDED.categories,status=EXCLUDED.status,status_note=EXCLUDED.status_note,image=EXCLUDED.image,video=EXCLUDED.video,video_poster=EXCLUDED.video_poster,gallery=EXCLUDED.gallery,testimonial=EXCLUDED.testimonial,links=EXCLUDED.links,playground=EXCLUDED.playground,featured=EXCLUDED.featured,year=EXCLUDED.year,origin=EXCLUDED.origin,sort=EXCLUDED.sort,updated_at=now() RETURNING id,title,kicker,description,problem,solution,role,tech,categories,status,status_note AS "statusNote",image,video,video_poster AS "videoPoster",gallery,testimonial,links,playground,featured,year,origin,sort,created_at,updated_at`;
  const { rows } = await pool.query(q, [p.id,p.title,p.kicker,p.description,p.problem,p.solution,p.role,p.tech,p.categories,p.status,p.statusNote,p.image,p.video,p.videoPoster,galleryJson,testimonialJson,linksJson,p.playground,p.featured,p.year,p.origin,p.sort]);
  return rows[0];
}
async function deleteProject(id) {
  if (!hasDatabase) { const i = state.projects.findIndex((p) => p.id === id); if (i < 0) return false; state.projects.splice(i, 1); return true; }
  const r = await pool.query('DELETE FROM projects WHERE id=$1 RETURNING id', [id]); return r.rowCount > 0;
}
async function createEnquiry(d) {
  if (!hasDatabase) { const row = { id: state.enquiries.length + 1, ...clone(d), status: 'new', created_at: now() }; state.enquiries.unshift(row); return row; }
  const q = 'INSERT INTO enquiries (name,email,company,category,budget,timeline,contact_method,message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id';
  const { rows } = await pool.query(q, [d.name,d.email,d.company,d.category,d.budget,d.timeline,d.contactMethod,d.message]); return rows[0];
}
async function listEnquiries(status) { if (!hasDatabase) return clone(state.enquiries.filter((e) => !status || status === 'all' || e.status === status)); const q = status && status !== 'all' ? 'SELECT * FROM enquiries WHERE status=$1 ORDER BY created_at DESC' : 'SELECT * FROM enquiries ORDER BY created_at DESC'; const { rows } = await pool.query(q, status && status !== 'all' ? [status] : []); return rows; }
async function setEnquiryStatus(id, status) { if (!hasDatabase) { const e = state.enquiries.find((x) => x.id === id); if (!e) return null; e.status = status; return clone(e); } const { rows } = await pool.query('UPDATE enquiries SET status=$2 WHERE id=$1 RETURNING *', [id,status]); return rows[0] || null; }
async function deleteEnquiry(id) { if (!hasDatabase) { const i = state.enquiries.findIndex((e) => e.id === id); if (i < 0) return false; state.enquiries.splice(i,1); return true; } const r = await pool.query('DELETE FROM enquiries WHERE id=$1', [id]); return r.rowCount > 0; }
async function track(e) { if (!hasDatabase) { state.analytics.push({ ...e, created_at: now() }); return; } await pool.query('INSERT INTO analytics_events (event,path,section,project_id,referrer) VALUES ($1,$2,$3,$4,$5)', [e.event,e.path,e.section,e.projectId,e.referrer]); }
async function analyticsSummary() { if (!hasDatabase) return summary(state.analytics); const { rows } = await pool.query('SELECT event,path,section,project_id AS "projectId",referrer,created_at FROM analytics_events WHERE created_at > now() - interval \'30 days\''); return summary(rows); }
function summary(rows) { const count = (key) => Object.entries(rows.reduce((a,r) => { const v = r[key] || '(direct)'; a[v] = (a[v] || 0) + 1; return a; }, {})).sort((a,b) => b[1]-a[1]).slice(0,8).map(([label,value]) => ({ label, value })); return { total: rows.length, topPaths: count('path'), topSections: count('section'), topProjects: count('projectId'), topReferrers: count('referrer'), daily: [] }; }
async function createSession(hash, expires) { if (!hasDatabase) { state.sessions.set(hash, expires.getTime()); return; } await pool.query('INSERT INTO admin_sessions (token_hash,expires_at) VALUES ($1,$2) ON CONFLICT (token_hash) DO UPDATE SET expires_at=$2', [hash,expires]); }
async function sessionValid(hash) { if (!hasDatabase) return state.sessions.get(hash) > Date.now(); const { rows } = await pool.query('SELECT 1 FROM admin_sessions WHERE token_hash=$1 AND expires_at>now()', [hash]); return rows.length > 0; }
async function destroySession(hash) { if (!hasDatabase) { state.sessions.delete(hash); return; } await pool.query('DELETE FROM admin_sessions WHERE token_hash=$1', [hash]); }
module.exports = { pool, persistent: hasDatabase, init, projects, project, upsertProject, deleteProject, createEnquiry, listEnquiries, setEnquiryStatus, deleteEnquiry, track, analyticsSummary, createSession, sessionValid, destroySession };
