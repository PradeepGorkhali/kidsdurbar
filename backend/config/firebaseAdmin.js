import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

let firebaseApp = null;

export function initFirebaseAdmin() {
  if (firebaseApp) return firebaseApp;

  const existingApps = getApps();
  if (existingApps.length > 0) {
    firebaseApp = existingApps[0];
    return firebaseApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (!projectId || !clientEmail || !privateKey) {
    console.warn('Firebase Admin credentials are not configured. Token verification requires valid credentials.');
    return null;
  }

  if (privateKey.startsWith('{')) {
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(privateKey);
    } catch {
      throw new Error(
        'FIREBASE_PRIVATE_KEY must contain a PEM private key, not a multiline service-account JSON object. Set it to the service account JSON "private_key" value with newlines escaped as \\n.'
      );
    }

    if (typeof serviceAccount.private_key !== 'string') {
      throw new Error('FIREBASE_PRIVATE_KEY JSON must include a string "private_key" field.');
    }
    privateKey = serviceAccount.private_key;
  }

  privateKey = privateKey.replace(/\\n/g, '\n').trim();
  if (!privateKey.startsWith('-----BEGIN PRIVATE KEY-----') || !privateKey.includes('-----END PRIVATE KEY-----')) {
    throw new Error(
      'FIREBASE_PRIVATE_KEY is not a valid PEM private key. Use the "private_key" value from a Firebase service-account JSON file; do not paste the whole JSON object.'
    );
  }

  firebaseApp = initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });

  console.log('Firebase Admin SDK initialized');
  return firebaseApp;
}

export function getFirebaseAuth() {
  const app = firebaseApp || initFirebaseAdmin();
  return app ? getAuth(app) : null;
}
