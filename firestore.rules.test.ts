/**
 * Security Rules Specification Verification Suite ("Dirty Dozen")
 * Verifies that all 12 adversarial payloads against answerKeys and admins
 * fail the Firestore Security Rules invariants.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'answerKeys' | 'admins';
  operation: 'create' | 'update' | 'get' | 'list';
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  docId: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Create AnswerKey',
    collection: 'answerKeys',
    operation: 'create',
    auth: null,
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
      isOpen: true,
      note: '',
      updatedByUid: 'anon',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-Admin Authenticated Create',
    collection: 'answerKeys',
    operation: 'create',
    auth: { uid: 'student-1', email: 'siswa@gmail.com', email_verified: true },
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
      isOpen: true,
      note: '',
      updatedByUid: 'student-1',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof',
    collection: 'answerKeys',
    operation: 'create',
    auth: {
      uid: 'spoof-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: false,
    },
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
      isOpen: true,
      note: '',
      updatedByUid: 'spoof-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    collection: 'answerKeys',
    operation: 'create',
    auth: {
      uid: 'admin-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: true,
    },
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
      isOpen: true,
      note: '',
      updatedByUid: 'admin-uid',
      isVerified: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Invalid URL / XSS Injection',
    collection: 'answerKeys',
    operation: 'create',
    auth: {
      uid: 'admin-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: true,
    },
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: 'javascript:alert(1)',
      isOpen: true,
      note: '',
      updatedByUid: 'admin-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Open Without Drive URL',
    collection: 'answerKeys',
    operation: 'create',
    auth: {
      uid: 'admin-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: true,
    },
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: '',
      isOpen: true,
      note: '',
      updatedByUid: 'admin-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid Grade Manipulation',
    collection: 'answerKeys',
    operation: 'create',
    auth: {
      uid: 'admin-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: true,
    },
    docId: '12-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '12',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
      isOpen: true,
      note: '',
      updatedByUid: 'admin-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized String / Resource Exhaustion',
    collection: 'answerKeys',
    operation: 'create',
    auth: {
      uid: 'admin-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: true,
    },
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
      isOpen: true,
      note: 'A'.repeat(250),
      updatedByUid: 'admin-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Spoofed Timestamp',
    collection: 'answerKeys',
    operation: 'create',
    auth: {
      uid: 'admin-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: true,
    },
    docId: '7-ipa',
    payload: {
      subjectId: 'ipa',
      subjectName: 'IPA',
      grade: '7',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
      isOpen: true,
      note: '',
      updatedByUid: 'admin-uid',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Field Mutation',
    collection: 'answerKeys',
    operation: 'update',
    auth: {
      uid: 'admin-uid',
      email: 'nurbasit.46@guru.smp.belajar.id',
      email_verified: true,
    },
    docId: '7-ipa',
    payload: {
      createdAt: '2025-01-01T00:00:00Z',
      driveUrl: 'https://drive.google.com/file/d/abc/view',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Self-Assigned Admin Escalation',
    collection: 'admins',
    operation: 'create',
    auth: { uid: 'attacker-uid', email: 'attacker@gmail.com', email_verified: true },
    docId: 'attacker-uid',
    payload: {
      uid: 'attacker-uid',
      email: 'attacker@gmail.com',
      displayName: 'Attacker',
      role: 'admin',
      addedByUid: 'attacker-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'PII Leak via Blanket Read on Admins',
    collection: 'admins',
    operation: 'list',
    auth: { uid: 'student-1', email: 'siswa@gmail.com', email_verified: true },
    docId: '',
    expectedResult: 'PERMISSION_DENIED',
  },
];
