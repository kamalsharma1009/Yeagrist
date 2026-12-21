import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  collection,
  query,
  where,
} from 'firebase/firestore';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { app, db } from '../config/firebase';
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

/**
 * Real-time listener for users filtered by role (Admin only).
 */
export function subscribeToUsersByRole(role, onData, onError) {
  if (!db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, USERS_COLLECTION),
    where('role', '==', role)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const users = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(users);
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Provisions a new Wireman account using a secondary Firebase Auth app instance
 * so the Admin remains signed in, and saves the profile in Firestore.
 */
export async function createWiremanAccount({
  name,
  employeeId,
  email,
  phone,
  zone,
  ward,
  password,
}) {
  if (!app || !db) {
    throw new Error('Firebase is not initialized.');
  }

  const secondaryAppName = `WiremanProvision-${Date.now()}`;
  const secondaryApp = initializeApp(app.options, secondaryAppName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim().toLowerCase(),
      password
    );

    await updateProfile(credential.user, {
      displayName: name.trim(),
    });

    const uid = credential.user.uid;
    const userRef = doc(db, USERS_COLLECTION, uid);
    await setDoc(userRef, {
      uid,
      name: name.trim(),
      employeeId: employeeId.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role: ROLES.WIREMAN,
      zone,
      ward,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await signOut(secondaryAuth);
    return uid;
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }
}

export async function updateWiremanDetails(
  uid,
  { name, employeeId, phone, zone, ward, isActive }
) {
  if (!db) throw new Error('Firestore is not initialized.');

  const userRef = doc(db, USERS_COLLECTION, uid);
  await updateDoc(userRef, {
    name: name.trim(),
    employeeId: employeeId.trim().toUpperCase(),
    phone: phone.trim(),
    zone,
    ward,
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function setUserActiveStatus(uid, isActive) {
  if (!db) throw new Error('Firestore is not initialized.');
  const userRef = doc(db, USERS_COLLECTION, uid);
  await updateDoc(userRef, {
    isActive,
    updatedAt: serverTimestamp(),
  });
}
