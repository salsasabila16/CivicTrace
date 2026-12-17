import test from 'node:test';
import assert from 'node:assert/strict';
import { redactDatabaseUrl } from '../config/env.js';
import {
  isSafePhotoUrl,
  sanitizeInfrastructureForViewer,
  validateCoordinates,
  validatePhotoFields,
  validateStatusAndCondition,
} from '../validators/infrastructureValidators.js';

test('redactDatabaseUrl masks credentials while preserving host and database', () => {
  const masked = redactDatabaseUrl('postgresql://postgres:SuperSecret123@db.internal:5432/civictrace');
  assert.equal(masked.includes('SuperSecret123'), false);
  assert.equal(masked.includes('db.internal:5432/civictrace'), true);
});

test('isSafePhotoUrl accepts safe image URLs and rejects XSS/dangerous schemes', () => {
  assert.equal(isSafePhotoUrl(''), true);
  assert.equal(isSafePhotoUrl('/images/Banjar.jpg'), true);
  assert.equal(isSafePhotoUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafePhotoUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);

  assert.equal(isSafePhotoUrl('javascript:alert(1)'), false);
  assert.equal(isSafePhotoUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafePhotoUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafePhotoUrl('file:///etc/passwd'), false);
});

test('validateCoordinates rejects out-of-range coordinates', () => {
  assert.equal(validateCoordinates(-7.37, 108.535), null);
  assert.notEqual(validateCoordinates(999, 108.535), null);
  assert.notEqual(validateCoordinates(-7.37, -250), null);
});

test('validatePhotoFields and validateStatusAndCondition catch invalid payloads', () => {
  assert.notEqual(validatePhotoFields({ photoUrl: 'javascript:alert(1)' }), null);
  assert.notEqual(validatePhotoFields({ incidents: [{ afterPhotoUrl: 'data:text/html;base64,QQ==' }] }), null);
  assert.equal(validatePhotoFields({ beforePhotoUrl: '/images/road-before.jpg' }), null);

  assert.equal(validateStatusAndCondition({ condition: 'Rusak Berat', resolutionStatus: 'Dilaporkan' }), null);
  assert.notEqual(validateStatusAndCondition({ condition: 'HackedCondition' }), null);
  assert.notEqual(validateStatusAndCondition({ resolutionStatus: 'ArbitraryStatus' }), null);
});

test('sanitizeInfrastructureForViewer hides citizen email PII from public and other users', () => {
  const sample = {
    id: 'infra-1',
    name: 'Jl. Letjen Suwarto',
    incidents: [
      {
        id: 'inc-1',
        title: 'Jalan berlubang',
        reporter: 'Siti Warga',
        reporterId: 'siti@example.com',
        ownerUserId: 'user-1',
      },
    ],
  };

  // Guest viewer cannot see email or user UUID
  const guestView = sanitizeInfrastructureForViewer(sample, null);
  assert.equal(guestView.incidents[0].reporterId, undefined);
  assert.equal(guestView.incidents[0].ownerUserId, undefined);
  assert.equal(guestView.incidents[0].isOwner, undefined);

  // Another citizen cannot see Siti's email or user UUID
  const otherUserView = sanitizeInfrastructureForViewer(sample, {
    id: 'user-2',
    email: 'budi@example.com',
    role: 'user',
  });
  assert.equal(otherUserView.incidents[0].reporterId, undefined);
  assert.equal(otherUserView.incidents[0].ownerUserId, undefined);
  assert.equal(otherUserView.incidents[0].isOwner, undefined);

  // Owner gets isOwner: true without exposing internal UUID
  const ownerView = sanitizeInfrastructureForViewer(sample, {
    id: 'user-1',
    email: 'siti@example.com',
    role: 'user',
  });
  assert.equal(ownerView.incidents[0].isOwner, true);
  assert.equal(ownerView.incidents[0].ownerUserId, undefined);

  // Admin retains full operational visibility
  const adminView = sanitizeInfrastructureForViewer(sample, {
    id: 'admin-1',
    email: 'admin@civictrace.id',
    role: 'admin',
  });
  assert.equal(adminView.incidents[0].reporterId, 'siti@example.com');
});
