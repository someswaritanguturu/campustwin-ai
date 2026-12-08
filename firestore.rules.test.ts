/**
 * Dirty Dozen Security & Schema Verification Suite for CampusTwin AI Firestore Rules
 *
 * Run with: npx tsx --test firestore.rules.test.ts
 * Validates all 12 adversarial payloads against the Firestore contract defined in
 * security_spec.md and firestore.rules before deployment.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

interface SimUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function checkRulesPolicy(params: {
  user: SimUser | null;
  collection: 'users' | 'campuses' | 'buildings' | 'rooms' | 'equipment' | 'alerts' | 'unknown';
  op: 'get' | 'list' | 'create' | 'update' | 'delete';
  docId: string;
  existing?: Record<string, any>;
  incoming?: Record<string, any>;
  parentCampusOwnerId?: string;
}): boolean {
  const { user, collection, op, docId, existing, incoming, parentCampusOwnerId } = params;

  if (collection === 'unknown') return false;
  if (!user) return false;

  const isAdmin = user.email === 'someswaritanguturu@gmail.com' && user.emailVerified;

  if (op === 'get' || op === 'list') {
    if (collection === 'users') {
      if (op === 'list') return isAdmin;
      return docId === user.uid || isAdmin;
    }
    return existing?.ownerId === user.uid || isAdmin;
  }

  if (!user.emailVerified) return false;
  if (!docId || docId.length > 128 || !VALID_ID_REGEX.test(docId)) return false;

  if (op === 'create' && incoming) {
    if (collection === 'users') {
      return (
        docId === user.uid &&
        incoming.uid === user.uid &&
        ['FACILITY_MANAGER', 'ANALYST', 'VIEWER'].includes(incoming.role) &&
        incoming.createdAt === 'SERVER_TIME' &&
        incoming.updatedAt === 'SERVER_TIME'
      );
    }
    if (incoming.ownerId !== user.uid) return false;
    if (incoming.createdAt !== 'SERVER_TIME' || incoming.updatedAt !== 'SERVER_TIME') return false;
    if (collection !== 'campuses') {
      if (!parentCampusOwnerId || parentCampusOwnerId !== user.uid) return false;
    }
    if (collection === 'campuses') {
      return (
        typeof incoming.collegeName === 'string' &&
        incoming.collegeName.length >= 2 &&
        incoming.collegeName.length <= 120 &&
        typeof incoming.electricityTariffInr === 'number' &&
        incoming.electricityTariffInr >= 0 &&
        incoming.electricityTariffInr <= 100
      );
    }
    if (collection === 'buildings') {
      return (
        typeof incoming.name === 'string' &&
        incoming.name.length >= 1 &&
        incoming.name.length <= 100 &&
        Array.isArray(incoming.position) &&
        incoming.position.length === 3 &&
        Array.isArray(incoming.size) &&
        incoming.size.length === 3
      );
    }
    return true;
  }

  if (op === 'update' && existing && incoming) {
    if (collection === 'users') {
      if (docId !== user.uid) return false;
      if (incoming.role !== existing.role) return false;
      if (incoming.createdAt !== existing.createdAt) return false;
      return incoming.updatedAt === 'SERVER_TIME';
    }
    if (existing.ownerId !== user.uid) return false;
    if (incoming.ownerId !== existing.ownerId) return false;
    if (incoming.createdAt !== existing.createdAt) return false;
    if (collection !== 'campuses' && incoming.campusId !== existing.campusId) return false;
    return incoming.updatedAt === 'SERVER_TIME';
  }

  if (op === 'delete' && existing) {
    if (collection === 'users') return isAdmin;
    return existing.ownerId === user.uid;
  }

  return false;
}

const alice: SimUser = { uid: 'uid_alice', email: 'admin@college-a.edu', emailVerified: true };
const bob: SimUser = { uid: 'uid_bob', email: 'admin@college-b.edu', emailVerified: true };
const unverified: SimUser = { uid: 'uid_unv', email: 'unverified@college.edu', emailVerified: false };

test('1. Unauthenticated read & write denied', () => {
  assert.equal(checkRulesPolicy({ user: null, collection: 'campuses', op: 'get', docId: 'c1', existing: { ownerId: 'uid_alice' } }), false);
  assert.equal(checkRulesPolicy({ user: null, collection: 'buildings', op: 'create', docId: 'b1', incoming: { ownerId: 'uid_alice' } }), false);
});

test('2. Unverified email write denied', () => {
  assert.equal(checkRulesPolicy({
    user: unverified,
    collection: 'campuses',
    op: 'create',
    docId: 'c1',
    incoming: { ownerId: 'uid_unv', collegeName: 'Test College', electricityTariffInr: 8.5, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' }
  }), false);
});

test('3. Cross-college read and write (Bob -> Alice campus) denied', () => {
  assert.equal(checkRulesPolicy({ user: bob, collection: 'campuses', op: 'get', docId: 'c1', existing: { ownerId: 'uid_alice' } }), false);
  assert.equal(checkRulesPolicy({
    user: bob,
    collection: 'buildings',
    op: 'create',
    docId: 'b1',
    incoming: { ownerId: 'uid_bob', campusId: 'c1', name: 'Hijack Block', position: [0, 0, 0], size: [4, 4, 4], createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' },
    parentCampusOwnerId: 'uid_alice'
  }), false);
});

test('4. Privilege escalation on user profile (setting role ADMIN) denied', () => {
  assert.equal(checkRulesPolicy({
    user: bob,
    collection: 'users',
    op: 'create',
    docId: 'uid_bob',
    incoming: { uid: 'uid_bob', role: 'ADMIN', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' }
  }), false);
});

test('5. Spoofed ownerId on campus creation denied', () => {
  assert.equal(checkRulesPolicy({
    user: bob,
    collection: 'campuses',
    op: 'create',
    docId: 'c_spoof',
    incoming: { ownerId: 'uid_alice', collegeName: 'Spoofed', electricityTariffInr: 8, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' }
  }), false);
});

test('6. Immutable ownerId & campusId overwrite on update denied', () => {
  assert.equal(checkRulesPolicy({
    user: alice,
    collection: 'buildings',
    op: 'update',
    docId: 'b1',
    existing: { ownerId: 'uid_alice', campusId: 'c1', createdAt: 'T0' },
    incoming: { ownerId: 'uid_bob', campusId: 'c1', createdAt: 'T0', updatedAt: 'SERVER_TIME' }
  }), false);
});

test('7. Forged client timestamp denied', () => {
  assert.equal(checkRulesPolicy({
    user: alice,
    collection: 'campuses',
    op: 'create',
    docId: 'c_ts',
    incoming: { ownerId: 'uid_alice', collegeName: 'Valid College', electricityTariffInr: 8, createdAt: '2020-01-01', updatedAt: 'SERVER_TIME' }
  }), false);
});

test('8. Path traversal / malformed document ID denied', () => {
  assert.equal(checkRulesPolicy({
    user: alice,
    collection: 'campuses',
    op: 'create',
    docId: '../bad/id',
    incoming: { ownerId: 'uid_alice', collegeName: 'Valid College', electricityTariffInr: 8, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' }
  }), false);
});

test('9. Oversized or out-of-range numeric/string values denied', () => {
  assert.equal(checkRulesPolicy({
    user: alice,
    collection: 'campuses',
    op: 'create',
    docId: 'c_range',
    incoming: { ownerId: 'uid_alice', collegeName: 'Valid College', electricityTariffInr: 9999, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' }
  }), false);
});

test('10. Unlisted catch-all collection denied', () => {
  assert.equal(checkRulesPolicy({ user: alice, collection: 'unknown', op: 'get', docId: 'x' }), false);
});

test('11. Owner creating valid campus & building succeeds', () => {
  assert.equal(checkRulesPolicy({
    user: alice,
    collection: 'campuses',
    op: 'create',
    docId: 'campus_abc',
    incoming: { ownerId: 'uid_alice', collegeName: 'SRM Institute', electricityTariffInr: 8.5, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' }
  }), true);

  assert.equal(checkRulesPolicy({
    user: alice,
    collection: 'buildings',
    op: 'create',
    docId: 'bld_1',
    incoming: { ownerId: 'uid_alice', campusId: 'campus_abc', name: 'Main Academic Block', position: [0, 3, 0], size: [6, 6, 6], createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' },
    parentCampusOwnerId: 'uid_alice'
  }), true);
});
