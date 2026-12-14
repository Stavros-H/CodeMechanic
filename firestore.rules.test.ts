/**
 * Payload-First Security Test Cases for CodeMechanic Firestore Rules.
 * Verifies that all "Dirty Dozen" adversarial payloads violate rule invariants.
 */

export interface DirtyDozenCase {
  name: string;
  collection: 'profiles' | 'projects';
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  authUid: string | null;
  emailVerified: boolean;
  docId: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    name: '1. Unauthenticated project create',
    collection: 'projects',
    operation: 'create',
    authUid: null,
    emailVerified: false,
    docId: '11111111-1111-4111-8111-111111111111',
    payload: { title: 'Anon Game', author_id: 'anon' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email project create',
    collection: 'projects',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: false,
    docId: '11111111-1111-4111-8111-111111111112',
    payload: { title: 'Unverified Game', author_id: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Identity spoofing on create',
    collection: 'projects',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    docId: '11111111-1111-4111-8111-111111111113',
    payload: { title: 'Spoofed', author_id: 'user_b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow / ghost field injection',
    collection: 'projects',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    docId: '11111111-1111-4111-8111-111111111114',
    payload: { title: 'Ghost Field', author_id: 'user_a', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Official template forgery',
    collection: 'projects',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    docId: '11111111-1111-4111-8111-111111111115',
    payload: { title: 'Fake Template', author_id: 'user_a', is_template: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Client timestamp forgery',
    collection: 'projects',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    docId: '11111111-1111-4111-8111-111111111116',
    payload: {
      title: 'Backdated',
      author_id: 'user_a',
      created_at: '1999-01-01T00:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Path ID poisoning',
    collection: 'projects',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    docId: 'invalid.id$poison',
    payload: { title: 'Bad ID', author_id: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Cross-user project update',
    collection: 'projects',
    operation: 'update',
    authUid: 'user_b',
    emailVerified: true,
    docId: '11111111-1111-4111-8111-111111111111',
    payload: { title: 'Hijacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Immutable play_count tampering',
    collection: 'projects',
    operation: 'update',
    authUid: 'user_a',
    emailVerified: true,
    docId: '11111111-1111-4111-8111-111111111111',
    payload: { play_count: 99999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Value poisoning on title',
    collection: 'projects',
    operation: 'update',
    authUid: 'user_a',
    emailVerified: true,
    docId: '11111111-1111-4111-8111-111111111111',
    payload: { title: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Unauthorized private project read',
    collection: 'projects',
    operation: 'get',
    authUid: 'user_b',
    emailVerified: true,
    docId: 'private-project-of-user-a',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Profile collection scraping',
    collection: 'profiles',
    operation: 'list',
    authUid: 'user_b',
    emailVerified: true,
    docId: '',
    expected: 'PERMISSION_DENIED',
  },
];
