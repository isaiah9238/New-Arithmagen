import * as admin from 'firebase-admin';
import type { Firestore } from 'firebase-admin/firestore';

const globalForFirebase = globalThis as typeof globalThis & {
  __alchemistFirestore?: Firestore;
  __alchemistFirestoreConfigured?: boolean;
};

if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (projectId && clientEmail && privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    admin.initializeApp({
      credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)),
    });
  } else {
    admin.initializeApp(projectId ? { projectId } : {});
  }
}

const firestore = globalForFirebase.__alchemistFirestore ?? admin.firestore();

if (!globalForFirebase.__alchemistFirestoreConfigured) {
  try {
    firestore.settings({
      ignoreUndefinedProperties: true,
    });
  } catch {
    // Firestore was already initialized elsewhere in the process
  }
  globalForFirebase.__alchemistFirestoreConfigured = true;
}

globalForFirebase.__alchemistFirestore = firestore;

export const db = firestore;
export const auth = admin.auth();
export const storage = admin.storage();
