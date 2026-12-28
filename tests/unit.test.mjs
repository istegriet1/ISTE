import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ADMIN_ROLES,
  PERMISSIONS,
  roleHasPermission,
  getRoleLabel,
} from '../src/lib/permissions.js';

import {
  STORAGE_BUCKETS,
  buildEventPosterPath,
  buildGalleryImagePath,
  buildTeamProfilePath,
  buildAchievementImagePath,
  buildCertificatePath,
  buildPrivateDocumentPath,
} from '../src/lib/storagePaths.js';

import {
  generateCertificateCode,
  buildCertificatePdfBlob,
} from '../src/lib/certificatePdf.js';

import {
  slugify,
  validateFile,
  escapeCsvCell,
  toDatetimeLocalValue,
  fromDatetimeLocalValue,
} from '../src/lib/cmsHelpers.js';

// ---------------------------------------------------------------------------
// 1. RBAC Permissions Matrix Tests
// ---------------------------------------------------------------------------
test('Super Admin has all permissions', () => {
  for (const perm of Object.values(PERMISSIONS)) {
    assert.equal(roleHasPermission(ADMIN_ROLES.SUPER_ADMIN, perm), true);
  }
});

test('Content Admin is restricted to content modules only', () => {
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.EVENTS), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.TEAM), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.GALLERY), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.ANNOUNCEMENTS), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.ACHIEVEMENTS), true);

  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.REGISTRATIONS), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.MEMBERSHIPS), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.MESSAGES), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.CERTIFICATES), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.ADMINS), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.AUDIT_LOGS), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.CONTENT_ADMIN, PERMISSIONS.SETTINGS), false);
});

test('Event Manager is restricted to events, registrations, attendance, certificates', () => {
  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.EVENTS), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.REGISTRATIONS), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.ATTENDANCE), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.CERTIFICATES), true);

  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.TEAM), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.GALLERY), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.MEMBERSHIPS), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.EVENT_MANAGER, PERMISSIONS.ADMINS), false);
});

test('Application Manager is restricted to contact messages and memberships', () => {
  assert.equal(roleHasPermission(ADMIN_ROLES.APPLICATION_MANAGER, PERMISSIONS.MESSAGES), true);
  assert.equal(roleHasPermission(ADMIN_ROLES.APPLICATION_MANAGER, PERMISSIONS.MEMBERSHIPS), true);

  assert.equal(roleHasPermission(ADMIN_ROLES.APPLICATION_MANAGER, PERMISSIONS.EVENTS), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.APPLICATION_MANAGER, PERMISSIONS.REGISTRATIONS), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.APPLICATION_MANAGER, PERMISSIONS.CERTIFICATES), false);
  assert.equal(roleHasPermission(ADMIN_ROLES.APPLICATION_MANAGER, PERMISSIONS.SETTINGS), false);
});

test('Unknown or missing role receives zero permissions', () => {
  assert.equal(roleHasPermission(null, PERMISSIONS.EVENTS), false);
  assert.equal(roleHasPermission('random_role', PERMISSIONS.DASHBOARD), false);
  assert.equal(getRoleLabel(ADMIN_ROLES.SUPER_ADMIN), 'Super Admin');
});

// ---------------------------------------------------------------------------
// 2. Storage Path Conventions & Sanitization
// ---------------------------------------------------------------------------
test('Storage bucket constants match migration names', () => {
  assert.equal(STORAGE_BUCKETS.EVENT_POSTERS, 'event-posters');
  assert.equal(STORAGE_BUCKETS.GALLERY, 'gallery');
  assert.equal(STORAGE_BUCKETS.TEAM_PROFILES, 'team-profiles');
  assert.equal(STORAGE_BUCKETS.ACHIEVEMENTS, 'achievements');
  assert.equal(STORAGE_BUCKETS.CERTIFICATES, 'certificates');
  assert.equal(STORAGE_BUCKETS.PRIVATE_DOCUMENTS, 'private-documents');
});

test('Storage path builders sanitize unsafe characters and follow conventions', () => {
  const poster = buildEventPosterPath({ year: 2026, eventSlug: 'AI Workshop!!', fileName: 'my poster.png' });
  assert.match(poster, /^2026\/ai-workshop\/poster-\d+\.png$/);

  const gallery = buildGalleryImagePath({ albumSlug: 'Hack 2026', fileName: '../../secret image.jpeg' });
  assert.match(gallery, /^hack-2026\/\d+-.*secret-image\.jpeg$/);
  assert.equal(gallery.includes('..'), false);

  const team = buildTeamProfilePath({ academicYear: '2025-26', memberSlug: 'Jane Doe', fileName: 'pic.webp' });
  assert.match(team, /^2025-26\/jane-doe-\d+\.webp$/);

  const ach = buildAchievementImagePath({ year: 2026, slug: 'Award 1', fileName: 'proof.png' });
  assert.match(ach, /^2026\/award-1-\d+\.png$/);

  const cert = buildCertificatePath({ year: 2026, eventSlug: 'Cloud Day', certificateCode: 'ISTE-2026-CLD-1234', fileName: 'cert.pdf' });
  assert.equal(cert, '2026/cloud-day/iste-2026-cld-1234.pdf');

  const priv = buildPrivateDocumentPath({ category: 'Exports', year: 2026, fileName: 'list.csv' });
  assert.match(priv, /^exports\/2026\/\d+-list\.csv$/);
});

// ---------------------------------------------------------------------------
// 3. Certificate PDF Generator Tests
// ---------------------------------------------------------------------------
test('generateCertificateCode returns uppercase formatted code', () => {
  const code = generateCertificateCode('Cloud Workshop 2026');
  assert.match(code, /^ISTE-\d{4}-CLOUDW-[A-Z0-9]{6}$/);
});

test('buildCertificatePdfBlob creates valid PDF 1.4 with escaped metadata', async () => {
  const blob = buildCertificatePdfBlob({
    recipientName: 'Test Student (A&B)',
    eventName: 'Sample Workshop',
    certificateCode: 'ISTE-2026-TEST-000001',
    certificateType: 'winner',
    issueDate: '2026-12-25',
    signatoryName: 'Faculty Advisor',
  });

  assert.equal(blob.type, 'application/pdf');
  const text = await blob.text();
  assert.equal(text.startsWith('%PDF-1.4'), true);
  assert.equal(text.trimEnd().endsWith('%%EOF'), true);
  assert.equal(text.includes('ISTE-2026-TEST-000001'), true);
  assert.equal(text.includes('CERTIFICATE OF EXCELLENCE'), true);
  // Parentheses inside recipient name must be escaped
  assert.equal(text.includes('\\(A&B\\)'), true);
});

// ---------------------------------------------------------------------------
// 4. CMS Helpers & Security Validation Tests
// ---------------------------------------------------------------------------
test('slugify normalizes titles cleanly', () => {
  assert.equal(slugify('Hello, World! 2026  '), 'hello-world-2026');
  assert.equal(slugify('AI / ML — Workshop'), 'ai-ml-workshop');
});

test('validateFile rejects invalid MIME types and oversized files', () => {
  assert.equal(validateFile({ type: 'image/png', size: 1024 }, { maxMb: 5 }), null);
  assert.match(validateFile({ type: 'application/x-msdownload', size: 1024 }, { maxMb: 5 }), /Invalid file type/);
  assert.match(validateFile({ type: 'image/png', size: 10 * 1024 * 1024 }, { maxMb: 5 }), /too large/);
});

test('escapeCsvCell neutralizes formula injection and escapes quotes', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('+1234'), `"'+1234"`);
  assert.equal(escapeCsvCell('@cmd'), `"'@cmd"`);
  assert.equal(escapeCsvCell('Jane "J" Doe'), `"Jane ""J"" Doe"`);
  assert.equal(escapeCsvCell('Normal text'), `"Normal text"`);
});

test('datetime local conversion handles valid and empty inputs', () => {
  assert.equal(toDatetimeLocalValue(''), '');
  assert.equal(fromDatetimeLocalValue(''), null);
  const iso = '2026-12-25T10:30:00.000Z';
  const local = toDatetimeLocalValue(iso);
  assert.match(local, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.ok(fromDatetimeLocalValue(local));
});
