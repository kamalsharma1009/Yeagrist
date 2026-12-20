import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebase';
import { createCitizenProfile, getUserProfile } from './userService';

function assertFirebaseReady() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      'Firebase is not configured. Copy .env.example to .env and add your Firebase project credentials.'
    );
  }
}

export function mapAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'The email address format is invalid.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact Ichalkaranji Municipal Corporation.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

export async function signInWithCredentials(identifier, password) {
  assertFirebaseReady();

  const trimmed = identifier.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);

  if (!isEmail) {
    throw new Error(
      'Please sign in with your registered email address. Phone number login requires OTP authentication.'
    );
  }

  const credential = await signInWithEmailAndPassword(auth, trimmed.toLowerCase(), password);
  const profile = await getUserProfile(credential.user.uid);

  if (!profile) {
    await signOut(auth);
    throw new Error(
      'User profile not found in municipal records. Please contact the administrator.'
    );
  }

  if (profile.isActive === false) {
    await signOut(auth);
    throw new Error(
      'Your account is currently deactivated. Please contact Ichalkaranji Municipal Corporation.'
    );
  }

  return { user: credential.user, profile };
}

export async function registerCitizenAccount({
  name,
  email,
  phone,
  zone,
  ward,
  password,
}) {
  assertFirebaseReady();

  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );

  await updateProfile(credential.user, {
    displayName: name.trim(),
  });

  const profile = await createCitizenProfile(credential.user.uid, {
    name,
    email,
    phone,
    zone,
    ward,
  });

  return { user: credential.user, profile };
}

export async function requestPasswordReset(email) {
  assertFirebaseReady();
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function signOutUser() {
  if (!auth) return;
  await signOut(auth);
}
