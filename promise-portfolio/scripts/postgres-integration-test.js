#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');

const baseUrl = (process.env.BASE_URL || 'http://127.0.0.1:3045').replace(/\/$/, '');
const password = process.env.TEST_ADMIN_PASSWORD || 'portfolio-admin-test-password';
const origin = baseUrl;
const testProjectId = 'postgres-integration-test';

let cookie = '';
let createdEnquiryId = null;

async function request(path, options = {}) {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
  if (cookie) headers.Cookie = cookie;
  if (options.mutating) headers.Origin = origin;
  const response = await fetch(baseUrl + path, { ...options, headers });
  const text = await response.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = text; }
  return { response, body };
}

function expectStatus(result, status, label) {
  assert.equal(result.response.status, status, `${label}: expected ${status}, got ${result.response.status}: ${JSON.stringify(result.body)}`);
}

async function main() {
  let result = await request('/api/health');
  expectStatus(result, 200, 'database health');
  assert.equal(result.body.db, true, 'database health must report db=true');
  assert.equal(result.body.mode, 'postgres', 'database health must report postgres mode');
  console.log('PASS database health: PostgreSQL-backed mode');

  result = await request('/api/projects');
  expectStatus(result, 200, 'seeded projects');
  assert.ok(result.body.projects.length >= 13, 'seeded project count should include the current portfolio');
  assert.ok(result.body.projects.some((p) => p.id === 'mentrix'), 'seeded Mentrix project should be present');
  console.log(`PASS seed migration: ${result.body.projects.length} projects available`);

  result = await request('/api/admin/login', {
    method: 'POST',
    mutating: true,
    body: JSON.stringify({ password }),
  });
  expectStatus(result, 200, 'admin login');
  cookie = result.response.headers.get('set-cookie')?.split(';')[0] || '';
  assert.match(cookie, /^pz_admin=[a-f0-9]{64}$/, 'admin login must issue a session cookie');
  console.log('PASS admin login: session cookie issued');

  result = await request('/api/admin/session');
  expectStatus(result, 200, 'admin session');
  assert.equal(result.body.authenticated, true, 'admin session should be authenticated');
  console.log('PASS admin session: authenticated');

  const project = {
    id: testProjectId,
    title: 'PostgreSQL Integration Test Project',
    kicker: 'Automated persistence check',
    description: 'Temporary project used to verify PostgreSQL-backed admin CRUD.',
    problem: 'The persistence layer needs a real database check.',
    solution: 'Create, update, read and delete through the protected API.',
    role: 'Integration test',
    tech: ['Node.js', 'PostgreSQL'],
    categories: ['Testing'],
    status: 'in-development',
    statusNote: 'Temporary test record',
    links: [['Open test record', 'https://example.com/postgres-test']],
    featured: false,
    year: '2026',
  };

  result = await request('/api/admin/projects', {
    method: 'POST',
    mutating: true,
    body: JSON.stringify(project),
  });
  expectStatus(result, 201, 'project create');
  assert.equal(result.body.project.id, testProjectId);
  console.log('PASS admin project create: persisted');

  result = await request(`/api/projects/${testProjectId}`);
  expectStatus(result, 200, 'project read');
  assert.equal(result.body.project.title, project.title);
  console.log('PASS public project read: persisted record returned');

  result = await request(`/api/admin/projects/${testProjectId}`, {
    method: 'PUT',
    mutating: true,
    body: JSON.stringify({ ...project, title: 'Updated PostgreSQL Integration Test Project', status: 'completed' }),
  });
  expectStatus(result, 200, 'project update');
  assert.equal(result.body.project.status, 'completed');
  console.log('PASS admin project update: persisted');

  result = await request('/api/analytics/event', {
    method: 'POST',
    mutating: true,
    body: JSON.stringify({ event: 'project_view', path: '/project', projectId: testProjectId, section: 'integration-test' }),
  });
  expectStatus(result, 200, 'analytics write');
  assert.equal(result.body.ok, true);
  console.log('PASS analytics write: persisted');

  result = await request('/api/admin/analytics');
  expectStatus(result, 200, 'admin analytics');
  assert.ok(result.body.total >= 1, 'admin analytics should include the test event');
  console.log('PASS admin analytics: persisted event readable');

  result = await request('/api/enquiries', {
    method: 'POST',
    mutating: true,
    body: JSON.stringify({
      name: 'PostgreSQL Integration Test',
      email: 'postgres-integration@example.com',
      company: 'Automated Test',
      category: 'Web application',
      budget: 'Test',
      timeline: 'Test',
      contactMethod: 'Email',
      message: 'This enquiry verifies that real PostgreSQL persistence works end to end.',
    }),
  });
  expectStatus(result, 201, 'enquiry create');
  createdEnquiryId = result.body.id;
  assert.ok(createdEnquiryId, 'enquiry create should return an id');
  console.log('PASS enquiry create: persisted');

  result = await request('/api/admin/enquiries');
  expectStatus(result, 200, 'admin enquiries');
  assert.ok(result.body.enquiries.some((e) => e.id === createdEnquiryId), 'created enquiry should be listed');
  console.log('PASS admin enquiries: persisted record readable');

  result = await request(`/api/admin/enquiries/${createdEnquiryId}`, {
    method: 'PATCH',
    mutating: true,
    body: JSON.stringify({ status: 'read' }),
  });
  expectStatus(result, 200, 'enquiry status update');
  assert.equal(result.body.enquiry.status, 'read');
  console.log('PASS enquiry status update: persisted');

  result = await request(`/api/admin/enquiries/${createdEnquiryId}`, { method: 'DELETE', mutating: true });
  expectStatus(result, 200, 'enquiry delete');
  console.log('PASS enquiry delete: persisted deletion');

  result = await request(`/api/admin/projects/${testProjectId}`, { method: 'DELETE', mutating: true });
  expectStatus(result, 200, 'project delete');
  console.log('PASS admin project delete: persisted deletion');

  result = await request('/api/admin/logout', { method: 'POST', mutating: true });
  expectStatus(result, 200, 'admin logout');
  cookie = '';
  result = await request('/api/admin/session');
  expectStatus(result, 200, 'logged-out session');
  assert.equal(result.body.authenticated, false);
  console.log('PASS admin logout: session invalidated');

  console.log('PostgreSQL integration test completed successfully.');
}

main().catch(async (error) => {
  console.error(`FAIL ${error.message}`);
  process.exitCode = 1;
});
