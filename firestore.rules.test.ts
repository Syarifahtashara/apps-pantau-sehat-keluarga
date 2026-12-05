/**
 * Security Rules Verification Spec for Pantau Sehat Keluarga
 * Documents Dirty Dozen adversarial test cases against firestore.rules.
 */
export const dirtyDozenSecurityCases = [
  { name: 'Cross-user read on /users/{userA}/members', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user write on /users/{userA}/checkups/{id}', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email write', expected: 'PERMISSION_DENIED' },
  { name: 'Owner UID spoofing on create', expected: 'PERMISSION_DENIED' },
  { name: 'Orphaned checkup referencing missing memberId', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow update with ghost field isAdmin', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid path ID poisoning', expected: 'PERMISSION_DENIED' },
  { name: 'Mutation of immutable createdAt/ownerId', expected: 'PERMISSION_DENIED' },
  { name: 'Backdated client timestamp forgery', expected: 'PERMISSION_DENIED' },
  { name: 'Unbounded medicalHistory array (> 15 items)', expected: 'PERMISSION_DENIED' },
  { name: 'Out-of-bounds clinical numbers', expected: 'PERMISSION_DENIED' },
  { name: 'Blanket list query without owner scope', expected: 'PERMISSION_DENIED' },
] as const;
