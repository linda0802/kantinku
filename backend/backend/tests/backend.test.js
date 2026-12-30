'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dateTime = require('../src/utils/dateTime');
const mappers = require('../src/utils/mappers');
const AppError = require('../src/utils/AppError');
const { requireRole, requirePermission } = require('../src/middleware/permissionMiddleware');

// ---------------------------------------------------------------------------
// 1. Date & Time helpers (Asia/Jakarta)
// ---------------------------------------------------------------------------
test('dateTime helpers validate dates, times, and periods accurately', () => {
  assert.equal(dateTime.isValidDateString('2026-12-25'), true);
  assert.equal(dateTime.isValidDateString('2026-02-30'), false);
  assert.equal(dateTime.isValidDateString('25-12-2026'), false);

  assert.equal(dateTime.isValidTimeString('07:30'), true);
  assert.equal(dateTime.isValidTimeString('23:59'), true);
  assert.equal(dateTime.isValidTimeString('24:00'), false);
  assert.equal(dateTime.isValidTimeString('7:30'), false);

  assert.equal(dateTime.timeToMinutes('07:00') < dateTime.timeToMinutes('12:30'), true);

  const range7 = dateTime.getLastNDaysRange('2026-12-25', 7);
  assert.equal(range7.dates.length, 7);
  assert.equal(range7.startDate, '2026-12-19');
  assert.equal(range7.endDate, '2026-12-25');

  const mingguan = dateTime.getPeriodRange('mingguan', '2026-12-25'); // Jumat
  assert.equal(mingguan.startDate, '2026-12-21'); // Senin
  assert.equal(mingguan.endDate, '2026-12-27'); // Minggu

  const bulanan = dateTime.getPeriodRange('bulanan', '2024-02-10'); // Kabisat
  assert.equal(bulanan.startDate, '2024-02-01');
  assert.equal(bulanan.endDate, '2024-02-29');

  const tahunan = dateTime.getPeriodRange('tahunan', '2026-06-15');
  assert.equal(tahunan.startDate, '2026-01-01');
  assert.equal(tahunan.endDate, '2026-12-31');

  assert.equal(dateTime.formatCompactDate('2026-12-25'), '20261225');
});

// ---------------------------------------------------------------------------
// 2. Mappers never leak password_hash
// ---------------------------------------------------------------------------
test('mapUser converts snake_case to camelCase and strips password_hash', () => {
  const mapped = mappers.mapUser({
    id: 'usr-pj-001',
    username: 'siti.pj',
    nama: 'Siti Rahmawati, S.Pd',
    nip: '198405122010012015',
    role: 'GURU_PJ',
    password_hash: '$2a$10$secretshouldneverleak',
    permissions: '["dashboard","kasir"]',
    is_active: 1,
    created_at: '2026-12-25 07:00:00',
    updated_at: '2026-12-25 07:00:00',
  });

  assert.equal(mapped.id, 'usr-pj-001');
  assert.equal(mapped.isActive, true);
  assert.deepEqual(mapped.permissions, ['dashboard', 'kasir']);
  assert.equal('password_hash' in mapped, false);
  assert.equal('passwordHash' in mapped, false);
});

// ---------------------------------------------------------------------------
// 3. RBAC Permission & Role Middleware
// ---------------------------------------------------------------------------
test('requireRole and requirePermission enforce access control accurately', () => {
  const callMw = (mw, user) => new Promise((resolve) => {
    mw({ user }, {}, (err) => resolve(err || null));
  });

  const siti = { id: 'usr-pj-001', role: 'GURU_PJ', permissions: ['dashboard'] };
  const budi = { id: 'usr-piket-001', role: 'GURU_PIKET', permissions: ['dashboard', 'kasir'] };
  const aminah = { id: 'usr-piket-002', role: 'GURU_PIKET', permissions: ['stok', 'kasir'] };

  return Promise.all([
    callMw(requirePermission('dashboard'), siti).then((err) => assert.equal(err, null)),
    callMw(requirePermission('settings'), siti).then((err) => assert.equal(err, null)),
    callMw(requirePermission('dashboard'), budi).then((err) => assert.equal(err, null)),
    callMw(requirePermission('dashboard'), aminah).then((err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.statusCode, 403);
      assert.equal(err.errorCode, 'FORBIDDEN_PERMISSION');
    }),
    callMw(requireRole('GURU_PJ'), siti).then((err) => assert.equal(err, null)),
    callMw(requireRole('GURU_PJ'), budi).then((err) => {
      assert.ok(err instanceof AppError);
      assert.equal(err.statusCode, 403);
      assert.equal(err.errorCode, 'FORBIDDEN_ROLE');
    }),
  ]);
});

// ---------------------------------------------------------------------------
// 4. Static Security Check — Repositories use parameterized queries only
// ---------------------------------------------------------------------------
test('all repository files exist and do not interpolate raw request fields into SQL', () => {
  const repoDir = path.join(__dirname, '..', 'src', 'repositories');
  const files = fs.readdirSync(repoDir).filter((f) => f.endsWith('.js'));
  assert.equal(files.length, 8);

  for (const file of files) {
    const content = fs.readFileSync(path.join(repoDir, file), 'utf8');
    // Pastikan tidak ada konkatenasi string request/req ke SQL
    assert.equal(/\breq\./.test(content), false, `${file} tidak boleh mengakses req`);
    assert.equal(/password_hash/.test(content) && /SELECT\s+\*/.test(content), false);
  }
});

// ---------------------------------------------------------------------------
// 5. Phase 0 SOT files & modular architecture files exist
// ---------------------------------------------------------------------------
test('all target architecture files exist', () => {
  const root = path.join(__dirname, '..');
  const expectedFiles = [
    'sot_backend/agent.md',
    'sot_backend/database/demoData.sql',
    'sot_backend/docs/prd.md',
    'sot_backend/docs/implementation_plan.md',
    'sot_backend/docs/API_SPECH.md',
    'scripts/seed-passwords.js',
    'src/app.js',
    'src/server.js',
    'src/config/env.js',
    'src/config/db.js',
    '.env.example',
    '.gitignore',
  ];

  for (const rel of expectedFiles) {
    assert.equal(fs.existsSync(path.join(root, rel)), true, `Missing file: ${rel}`);
  }
});
