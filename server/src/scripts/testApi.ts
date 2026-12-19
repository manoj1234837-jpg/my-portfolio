import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createDbClient, setDbForTesting } from '../db/adapter.js';
import { runMigrations, seedInitialData } from '../db/init.js';
import { ensureStorageDirs } from '../services/storage.js';
import { createApp } from '../app.js';

const SAMPLE_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n');
const SAMPLE_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const SPOOFED_EXE = Buffer.from('MZ\x90\x00This is not a PDF');

async function runTests() {
  const testDbPath = path.resolve(process.cwd(), 'data', 'test_neural_nexus.db');
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

  const db = createDbClient(`file:${testDbPath}`);
  setDbForTesting(db);

  await ensureStorageDirs();
  await runMigrations(db);
  await seedInitialData(db);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const addr = server.address();
  assert(addr && typeof addr !== 'string');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  let cookieHeader = '';

  async function req(urlPath: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (cookieHeader) headers.set('Cookie', cookieHeader);
    const res = await fetch(`${baseUrl}${urlPath}`, { ...init, headers });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      cookieHeader = setCookie.split(';')[0];
    }
    return res;
  }

  try {
    console.log('1. Testing public portfolio seed data...');
    const pubRes = await req('/api/public/portfolio');
    assert.equal(pubRes.status, 200);
    const pubData = (await pubRes.json()) as any;
    assert.equal(pubData.profile.name, 'MANOJKUMAR G M');
    assert.equal(pubData.projects.length, 5, 'Should seed 5 distinct projects');
    const titles = pubData.projects.map((p: any) => p.title);
    assert(titles.some((t: string) => t.includes('PyMentor')));
    assert(titles.some((t: string) => t.includes('Fake News Classification')));
    assert(pubData.skills.every((s: any) => s.proficiencyLevel === null), 'No invented skill %');
    assert(pubData.latestResume !== null, 'Initial resume PDF should be seeded');

    console.log('2. Testing resume download endpoint...');
    const resumeDl = await req('/api/files/resume/latest/download');
    assert.equal(resumeDl.status, 200);
    assert.equal(resumeDl.headers.get('content-type'), 'application/pdf');

    console.log('3. Testing unauthorized admin route protection...');
    const unauthAdmin = await req('/api/admin/overview');
    assert.equal(unauthAdmin.status, 401);
    const unauthMessages = await req('/api/admin/messages');
    assert.equal(unauthMessages.status, 401);

    console.log('4. Testing first-time admin setup & login...');
    const setupRes = await req('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'test_admin',
        email: 'test@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(setupRes.status, 201);

    // Second setup attempt must fail
    const duplicateSetup = await req('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'hacker',
        email: 'hacker@example.com',
        password: 'StrongPassword123!',
      }),
    });
    assert.equal(duplicateSetup.status, 409);

    console.log('5. Testing contact form validation & persistence...');
    const badContact = await req('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender_name: 'A',
        sender_email: 'not-an-email',
        subject: 'Hi',
        message: 'short',
      }),
    });
    assert.equal(badContact.status, 400);

    const goodContact = await req('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender_name: 'Recruiter One',
        sender_email: 'recruiter@company.com',
        subject: 'ML Internship Opportunity',
        message: 'We would love to discuss an ML internship role with Manojkumar.',
      }),
    });
    assert.equal(goodContact.status, 201);

    const adminMsgsRes = await req('/api/admin/messages');
    assert.equal(adminMsgsRes.status, 200);
    const adminMsgs = (await adminMsgsRes.json()) as any;
    assert.equal(adminMsgs.total, 1);

    console.log('6. Testing certificate upload, magic-byte check, privacy, replace & delete...');
    const badFd = new FormData();
    badFd.append('file', new Blob([SPOOFED_EXE], { type: 'application/pdf' }), 'evil.pdf');
    badFd.append('title', 'Malicious File');
    badFd.append('organization', 'BadOrg');
    const badCertRes = await req('/api/admin/certificates', { method: 'POST', body: badFd });
    assert.equal(badCertRes.status, 400, 'Spoofed file signature must be rejected');

    const certFd = new FormData();
    certFd.append('file', new Blob([SAMPLE_PDF], { type: 'application/pdf' }), 'ml-cert.pdf');
    certFd.append('title', 'Machine Learning Foundations');
    certFd.append('organization', 'Test Academy');
    certFd.append('published', 'false');
    const certCreate = await req('/api/admin/certificates', { method: 'POST', body: certFd });
    assert.equal(certCreate.status, 201);
    const { id: certId } = (await certCreate.json()) as { id: number };

    // Logout temporarily and verify unpublished cert cannot be downloaded publicly
    const savedCookie = cookieHeader;
    cookieHeader = '';
    const pubCertsUnpub = await req('/api/public/certificates');
    const pubCertsData = (await pubCertsUnpub.json()) as any;
    assert.equal(pubCertsData.certificates.length, 0, 'Unpublished cert must stay hidden');
    const unpubPreview = await req(`/api/files/certificates/${certId}/preview`);
    assert.equal(unpubPreview.status, 404, 'Unpublished cert preview must return 404 publicly');

    // Restore admin session, publish & replace with PNG
    cookieHeader = savedCookie;
    const pubUpdate = await req(`/api/admin/certificates/${certId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Machine Learning Foundations',
        organization: 'Test Academy',
        category: 'Machine Learning',
        published: true,
      }),
    });
    assert.equal(pubUpdate.status, 200);

    const replaceFd = new FormData();
    replaceFd.append('file', new Blob([SAMPLE_PNG], { type: 'image/png' }), 'ml-cert.png');
    const replaceRes = await req(`/api/admin/certificates/${certId}/file`, {
      method: 'POST',
      body: replaceFd,
    });
    assert.equal(replaceRes.status, 200);

    // Public download now succeeds
    cookieHeader = '';
    const dlRes = await req(`/api/files/certificates/${certId}/download`);
    assert.equal(dlRes.status, 200);
    assert.equal(dlRes.headers.get('content-type'), 'image/png');

    // Cleanup cert as admin
    cookieHeader = savedCookie;
    const delCert = await req(`/api/admin/certificates/${certId}`, { method: 'DELETE' });
    assert.equal(delCert.status, 200);

    console.log('7. Testing project CRUD & persistence...');
    const createProj = await req('/api/admin/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Neural Telemetry Analyzer',
        description: 'Automated real-time anomaly detector for neural telemetry.',
        category: 'Machine Learning',
        technologies: ['Python', 'Scikit-Learn'],
        features: ['Fast inference', 'Stream processing'],
        published: true,
      }),
    });
    assert.equal(createProj.status, 201);
    const { id: projId } = (await createProj.json()) as { id: number };
    const delProj = await req(`/api/admin/projects/${projId}`, { method: 'DELETE' });
    assert.equal(delProj.status, 200);

    console.log('8. Testing logout...');
    const logoutRes = await req('/api/auth/logout', { method: 'POST' });
    assert.equal(logoutRes.status, 200);

    console.log('\nALL BACKEND API & SECURITY INTEGRATION TESTS PASSED!\n');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.close();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
  }
}

runTests().catch((err) => {
  console.error('Integration tests failed:', err);
  process.exit(1);
});
