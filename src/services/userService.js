import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ROLES } from '../constants/roles';

const USERS_COLLECTION = 'users';

/**
 * Creates a citizen profile document in Firestore `users/{uid}`.
 * Role is strictly enforced as 'citizen' on public registration.
 */
export async function createCitizenProfile(uid, { name, email, phone, zone, ward }) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const userRef = doc(db, USERS_COLLECTION, uid);
  const profileData = {
    uid,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    role: ROLES.CITIZEN,
    zone,
    ward,
    employeeId: null,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(userRef, profileData);
  return profileData;
}

/**
 * Fetches a single user's profile from Firestore `users/{uid}`.
 */
export async function getUserProfile(uid) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const userRef = doc(db, USERS_COLLECTION, uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  return { id: snapshot.id, ...snapshot.data() };
}

/**
 * Subscribes to real-time updates for `users/{uid}`.
 * Returns an unsubscribe function to be cleaned up on unmount.
 */
export function subscribeToUserProfile(uid, onData, onError) {
  if (!db) {
    onError?.(new Error('Firestore is not initialized.'));
    return () => {};
  }

  const userRef = doc(db, USERS_COLLECTION, uid);
  return onSnapshot(
    userRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData({ id: snapshot.id, ...snapshot.data() });
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Updates editable profile fields (name, phone, zone, ward) for the signed-in user.
 */
export async function updateOwnProfile(uid, { name, phone, zone, ward }) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const userRef = doc(db, USERS_COLLECTION, uid);
  await updateDoc(userRef, {
    ...(name !== undefined ? { name: name.trim() } : {}),
    ...(phone !== undefined ? { phone: phone.trim() } : {}),
    ...(zone !== undefined ? { zone } : {}),
    ...(ward !== undefined ? { ward } : {}),
    updatedAt: serverTimestamp(),
  });
}
