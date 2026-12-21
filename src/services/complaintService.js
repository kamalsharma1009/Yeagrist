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
  runTransaction,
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

  const normalizedPoleId = poleId.trim().toUpperCase();

  // Prevent duplicate active complaints by the same citizen for the same pole
  const existingSnap = await getDocs(
    query(
      collection(db, COMPLAINTS_COLLECTION),
      where('citizenId', '==', citizenId),
      where('poleId', '==', normalizedPoleId)
    )
  );

  const activeDuplicate = existingSnap.docs
    .map((d) => d.data())
    .find((c) =>
      [
        COMPLAINT_STATUS.PENDING,
        COMPLAINT_STATUS.ASSIGNED,
        COMPLAINT_STATUS.IN_PROGRESS,
      ].includes(c.status)
    );

  if (activeDuplicate) {
    throw new Error(
      `An active complaint (${activeDuplicate.complaintId}, status: ${activeDuplicate.status}) is already open for Pole ${normalizedPoleId}.`
    );
  }

  const complaintId = generateComplaintId();
  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const notificationRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
  const adminNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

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

  batch.set(adminNotifRef, {
    notificationId: adminNotifRef.id,
    recipientId: 'ALL_ADMINS',
    title: 'New Complaint Registered',
    message: `New complaint ${complaintId} for Pole ${poleId.trim().toUpperCase()} (${zone} • ${ward}) submitted by ${citizenName || 'Citizen'}.`,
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

export async function getFeedbackByComplaintId(complaintId) {
  if (!db || !complaintId) return null;

  const q = query(
    collection(db, FEEDBACK_COLLECTION),
    where('complaintId', '==', complaintId)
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

export function subscribeToWiremanTasks(wiremanId, onData, onError) {
  if (!db || !wiremanId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('assignedWiremanId', '==', wiremanId),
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

/**
 * Transitions an Assigned complaint to In Progress inside a Firestore transaction.
 */
export async function startComplaintRepair({
  complaintId,
  wiremanId,
  wiremanName,
}) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const citizenNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
  const adminNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(complaintRef);
    if (!snap.exists()) {
      throw new Error('Complaint record not found.');
    }

    const data = snap.data();
    if (data.assignedWiremanId !== wiremanId) {
      throw new Error('You are not assigned to this complaint.');
    }
    if (data.status !== COMPLAINT_STATUS.ASSIGNED) {
      throw new Error(
        `Cannot start repair from status "${data.status}". Expected "Assigned".`
      );
    }

    transaction.update(complaintRef, {
      status: COMPLAINT_STATUS.IN_PROGRESS,
      startedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    transaction.set(historyRef, {
      historyId: historyRef.id,
      complaintId,
      status: COMPLAINT_STATUS.IN_PROGRESS,
      description: `Repair started by wireman ${wiremanName || 'Staff'}.`,
      updatedBy: wiremanId,
      updatedByName: wiremanName || 'Wireman',
      updatedByRole: ROLES.WIREMAN,
      timestamp: serverTimestamp(),
    });

    if (data.citizenId) {
      transaction.set(citizenNotifRef, {
        notificationId: citizenNotifRef.id,
        recipientId: data.citizenId,
        title: 'Repair Started',
        message: `Work has begun on your complaint ${complaintId} (Pole ${data.poleId}).`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Transitions an In Progress complaint to Completed with mandatory repair photo.
 */
export async function completeComplaintRepair({
  complaintId,
  wiremanId,
  wiremanName,
  repairDescription,
  repairPhotoBase64,
}) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  if (!repairPhotoBase64) {
    throw new Error('A completion photograph is mandatory to submit a repair.');
  }

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const citizenNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
  const adminNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(complaintRef);
    if (!snap.exists()) {
      throw new Error('Complaint record not found.');
    }

    const data = snap.data();
    if (data.assignedWiremanId !== wiremanId) {
      throw new Error('You are not assigned to this complaint.');
    }
    if (data.status !== COMPLAINT_STATUS.IN_PROGRESS) {
      throw new Error(
        `Cannot complete repair from status "${data.status}". Expected "In Progress".`
      );
    }

    transaction.update(complaintRef, {
      status: COMPLAINT_STATUS.COMPLETED,
      repairDescription: repairDescription.trim(),
      repairPhotoBase64,
      completedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    transaction.set(historyRef, {
      historyId: historyRef.id,
      complaintId,
      status: COMPLAINT_STATUS.COMPLETED,
      description: `Repair completed: ${repairDescription.trim()}`,
      updatedBy: wiremanId,
      updatedByName: wiremanName || 'Wireman',
      updatedByRole: ROLES.WIREMAN,
      timestamp: serverTimestamp(),
    });

    if (data.citizenId) {
      transaction.set(citizenNotifRef, {
        notificationId: citizenNotifRef.id,
        recipientId: data.citizenId,
        title: 'Repair Completed',
        message: `Repair for complaint ${complaintId} (Pole ${data.poleId}) has been completed and is awaiting municipal verification.`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }

    transaction.set(adminNotifRef, {
      notificationId: adminNotifRef.id,
      recipientId: 'ALL_ADMINS',
      title: 'Repair Ready for Verification',
      message: `Wireman ${wiremanName || 'Staff'} completed repair for ${complaintId} (Pole ${data.poleId}).`,
      complaintId,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  });
}

/**
 * Real-time listener for all complaints (Admin only).
 */
export function subscribeToAllComplaints(onData, onError) {
  if (!db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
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

/**
 * Assigns a wireman to a Pending complaint inside a Firestore transaction.
 */
export async function assignWiremanToComplaint({
  complaintId,
  wiremanId,
  wiremanName,
  adminId,
  adminName,
}) {
  if (!db) throw new Error('Firestore is not initialized.');

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const wiremanNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
  const citizenNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(complaintRef);
    if (!snap.exists()) throw new Error('Complaint not found.');

    const data = snap.data();
    if (data.status !== COMPLAINT_STATUS.PENDING) {
      throw new Error(
        `Cannot assign wireman when status is "${data.status}". Only Pending complaints can be assigned.`
      );
    }

    transaction.update(complaintRef, {
      assignedWiremanId: wiremanId,
      assignedWiremanName: wiremanName,
      status: COMPLAINT_STATUS.ASSIGNED,
      assignedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    transaction.set(historyRef, {
      historyId: historyRef.id,
      complaintId,
      status: COMPLAINT_STATUS.ASSIGNED,
      description: `Assigned to wireman ${wiremanName}.`,
      updatedBy: adminId,
      updatedByName: adminName || 'Administrator',
      updatedByRole: ROLES.ADMIN,
      timestamp: serverTimestamp(),
    });

    transaction.set(wiremanNotifRef, {
      notificationId: wiremanNotifRef.id,
      recipientId: wiremanId,
      title: 'New Task Assigned',
      message: `Complaint ${complaintId} (Pole ${data.poleId}, ${data.zone} • ${data.ward}) has been assigned to you.`,
      complaintId,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    if (data.citizenId) {
      transaction.set(citizenNotifRef, {
        notificationId: citizenNotifRef.id,
        recipientId: data.citizenId,
        title: 'Wireman Assigned',
        message: `Wireman ${wiremanName} has been assigned to your complaint ${complaintId}.`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Rejects a Pending complaint with a mandatory reason.
 */
export async function rejectComplaint({
  complaintId,
  reason,
  adminId,
  adminName,
}) {
  if (!db) throw new Error('Firestore is not initialized.');
  if (!reason?.trim()) throw new Error('Rejection reason is required.');

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const citizenNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
  const adminNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(complaintRef);
    if (!snap.exists()) throw new Error('Complaint not found.');

    const data = snap.data();
    if (data.status !== COMPLAINT_STATUS.PENDING) {
      throw new Error(
        `Cannot reject complaint from status "${data.status}".`
      );
    }

    transaction.update(complaintRef, {
      status: COMPLAINT_STATUS.REJECTED,
      rejectionReason: reason.trim(),
      updatedAt: serverTimestamp(),
    });

    transaction.set(historyRef, {
      historyId: historyRef.id,
      complaintId,
      status: COMPLAINT_STATUS.REJECTED,
      description: `Complaint rejected: ${reason.trim()}`,
      updatedBy: adminId,
      updatedByName: adminName || 'Administrator',
      updatedByRole: ROLES.ADMIN,
      timestamp: serverTimestamp(),
    });

    if (data.citizenId) {
      transaction.set(citizenNotifRef, {
        notificationId: citizenNotifRef.id,
        recipientId: data.citizenId,
        title: 'Complaint Rejected',
        message: `Complaint ${complaintId} was rejected: ${reason.trim()}`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Verifies and closes a Completed complaint.
 */
export async function verifyAndCloseComplaint({
  complaintId,
  adminId,
  adminName,
}) {
  if (!db) throw new Error('Firestore is not initialized.');

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const citizenNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
  const adminNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(complaintRef);
    if (!snap.exists()) throw new Error('Complaint not found.');

    const data = snap.data();
    if (data.status !== COMPLAINT_STATUS.COMPLETED) {
      throw new Error(
        `Only Completed complaints can be verified. Current status: "${data.status}".`
      );
    }

    transaction.update(complaintRef, {
      status: COMPLAINT_STATUS.VERIFIED,
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    transaction.set(historyRef, {
      historyId: historyRef.id,
      complaintId,
      status: COMPLAINT_STATUS.VERIFIED,
      description: 'Repair verified and closed by Municipal Administrator.',
      updatedBy: adminId,
      updatedByName: adminName || 'Administrator',
      updatedByRole: ROLES.ADMIN,
      timestamp: serverTimestamp(),
    });

    if (data.citizenId) {
      transaction.set(citizenNotifRef, {
        notificationId: citizenNotifRef.id,
        recipientId: data.citizenId,
        title: 'Complaint Verified & Closed',
        message: `Your complaint ${complaintId} has been verified and closed. You may now submit feedback.`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Reopens a Completed complaint back to In Progress with a mandatory reason.
 */
export async function reopenComplaint({
  complaintId,
  reason,
  adminId,
  adminName,
}) {
  if (!db) throw new Error('Firestore is not initialized.');
  if (!reason?.trim()) throw new Error('A reason is required to reopen a complaint.');

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const wiremanNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
  const citizenNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(complaintRef);
    if (!snap.exists()) throw new Error('Complaint not found.');

    const data = snap.data();
    if (data.status !== COMPLAINT_STATUS.COMPLETED) {
      throw new Error(
        `Only Completed complaints can be reopened. Current status: "${data.status}".`
      );
    }

    transaction.update(complaintRef, {
      status: COMPLAINT_STATUS.IN_PROGRESS,
      updatedAt: serverTimestamp(),
    });

    transaction.set(historyRef, {
      historyId: historyRef.id,
      complaintId,
      status: COMPLAINT_STATUS.IN_PROGRESS,
      description: `Complaint reopened by Administrator: ${reason.trim()}`,
      updatedBy: adminId,
      updatedByName: adminName || 'Administrator',
      updatedByRole: ROLES.ADMIN,
      timestamp: serverTimestamp(),
    });

    if (data.assignedWiremanId) {
      transaction.set(wiremanNotifRef, {
        notificationId: wiremanNotifRef.id,
        recipientId: data.assignedWiremanId,
        title: 'Complaint Reopened',
        message: `Complaint ${complaintId} (Pole ${data.poleId}) was reopened: ${reason.trim()}`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }

    if (data.citizenId) {
      transaction.set(citizenNotifRef, {
        notificationId: citizenNotifRef.id,
        recipientId: data.citizenId,
        title: 'Complaint Reopened',
        message: `Your complaint ${complaintId} has been reopened for further repair.`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}

/**
 * Cancels a wireman assignment and returns an Assigned complaint to Pending.
 */
export async function cancelComplaintAssignment({
  complaintId,
  reason,
  adminId,
  adminName,
}) {
  if (!db) throw new Error('Firestore is not initialized.');

  const complaintRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
  const historyRef = doc(collection(db, HISTORY_COLLECTION));
  const wiremanNotifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(complaintRef);
    if (!snap.exists()) throw new Error('Complaint not found.');

    const data = snap.data();
    if (data.status !== COMPLAINT_STATUS.ASSIGNED) {
      throw new Error(
        `Only Assigned complaints can have their assignment cancelled. Current status: "${data.status}".`
      );
    }

    const previousWiremanId = data.assignedWiremanId;
    const previousWiremanName = data.assignedWiremanName || 'Wireman';

    transaction.update(complaintRef, {
      assignedWiremanId: null,
      assignedWiremanName: null,
      assignedAt: null,
      status: COMPLAINT_STATUS.PENDING,
      updatedAt: serverTimestamp(),
    });

    transaction.set(historyRef, {
      historyId: historyRef.id,
      complaintId,
      status: COMPLAINT_STATUS.PENDING,
      description: reason?.trim()
        ? `Assignment to ${previousWiremanName} cancelled: ${reason.trim()}`
        : `Assignment to ${previousWiremanName} cancelled by Administrator.`,
      updatedBy: adminId,
      updatedByName: adminName || 'Administrator',
      updatedByRole: ROLES.ADMIN,
      timestamp: serverTimestamp(),
    });

    if (previousWiremanId) {
      transaction.set(wiremanNotifRef, {
        notificationId: wiremanNotifRef.id,
        recipientId: previousWiremanId,
        title: 'Assignment Cancelled',
        message: `Your assignment for complaint ${complaintId} (Pole ${data.poleId}) has been cancelled.`,
        complaintId,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    }
  });
}
