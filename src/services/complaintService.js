import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  addDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { COMPLAINT_STATUS } from '../constants/complaintStatus';
import { ROLES } from '../constants/roles';
import { DEFAULT_ZONES } from '../constants/zones';

const COMPLAINTS_COLLECTION = 'complaints';
const HISTORY_COLLECTION = 'complaintHistory';
const FEEDBACK_COLLECTION = 'feedback';
const NOTIFICATIONS_COLLECTION = 'notifications';
const ZONES_COLLECTION = 'zones';

export function generateComplaintId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `IMC-${y}${m}${d}-${rand}`;
}

export async function getActiveZones() {
  if (!db) return DEFAULT_ZONES;

  try {
    const q = query(
      collection(db, ZONES_COLLECTION),
      where('isActive', '==', true)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_ZONES;
    }
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    return DEFAULT_ZONES;
  }
}

/**
 * Atomically creates a complaint, its initial Pending history entry, and a
 * confirmation notification for the citizen.
 */
export async function createComplaint({
  citizenId,
  citizenName,
  poleId,
  zone,
  ward,
  issueType,
  description,
  latitude,
  longitude,
  complaintPhotoBase64,
}) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const complaintId = generateComplaintId();
  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const notificationRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  const batch = writeBatch(db);

  batch.set(complaintRef, {
    complaintId,
    citizenId,
    citizenName: citizenName || 'Citizen',
    poleId: poleId.trim().toUpperCase(),
    zone,
    ward,
    issueType,
    description: description.trim(),
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    complaintPhotoBase64: complaintPhotoBase64 || null,
    assignedWiremanId: null,
    assignedWiremanName: null,
    status: COMPLAINT_STATUS.PENDING,
    repairDescription: null,
    repairPhotoBase64: null,
    rejectionReason: null,
    createdAt: serverTimestamp(),
    assignedAt: null,
    startedAt: null,
    completedAt: null,
    verifiedAt: null,
    updatedAt: serverTimestamp(),
  });

  batch.set(historyRef, {
    historyId: historyRef.id,
    complaintId,
    status: COMPLAINT_STATUS.PENDING,
    description: `Complaint registered for Pole ${poleId.trim().toUpperCase()} (${issueType}).`,
    updatedBy: citizenId,
    updatedByName: citizenName || 'Citizen',
    updatedByRole: ROLES.CITIZEN,
    timestamp: serverTimestamp(),
  });

  batch.set(notificationRef, {
    notificationId: notificationRef.id,
    recipientId: citizenId,
    title: 'Complaint Registered',
    message: `Your complaint ${complaintId} for Pole ${poleId.trim().toUpperCase()} has been registered.`,
    complaintId,
    isRead: false,
    createdAt: serverTimestamp(),
  });

  await batch.commit();
  return complaintId;
}

export function subscribeToCitizenComplaints(citizenId, onData, onError) {
  if (!db || !citizenId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('citizenId', '==', citizenId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function subscribeToComplaintById(complaintId, onData, onError) {
  if (!db || !complaintId) {
    onData(null);
    return () => {};
  }

  const docRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  return onSnapshot(
    docRef,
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

export function subscribeToComplaintHistory(complaintId, onData, onError) {
  if (!db || !complaintId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, HISTORY_COLLECTION),
    where('complaintId', '==', complaintId),
    orderBy('timestamp', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(entries);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function getComplaintFeedback(complaintId, citizenId) {
  if (!db || !complaintId || !citizenId) return null;

  const q = query(
    collection(db, FEEDBACK_COLLECTION),
    where('complaintId', '==', complaintId),
    where('citizenId', '==', citizenId)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
}

export async function submitComplaintFeedback({
  complaintId,
  citizenId,
  rating,
  description,
}) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const existing = await getComplaintFeedback(complaintId, citizenId);
  if (existing) {
    throw new Error('Feedback has already been submitted for this complaint.');
  }

  const docRef = await addDoc(collection(db, FEEDBACK_COLLECTION), {
    complaintId,
    citizenId,
    rating,
    description: description.trim(),
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}
