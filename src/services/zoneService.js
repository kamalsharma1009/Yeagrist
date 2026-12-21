import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { DEFAULT_ZONES } from '../constants/zones';

const ZONES_COLLECTION = 'zones';

function toZoneId(zoneName) {
  return zoneName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function subscribeToZones(onData, onError) {
  if (!db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, ZONES_COLLECTION),
    orderBy('zoneName', 'asc')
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

export async function createZone({ zoneName, wards = [] }) {
  if (!db) throw new Error('Firestore is not initialized.');

  const trimmedName = zoneName.trim();
  if (!trimmedName) {
    throw new Error('Zone name is required.');
  }

  const cleanedWards = Array.from(
    new Set(wards.map((w) => w.trim()).filter(Boolean))
  );
  if (cleanedWards.length === 0) {
    throw new Error('Please add at least one ward to this zone.');
  }

  const zoneId = toZoneId(trimmedName) || `zone_${Date.now()}`;
  const existingSnap = await getDocs(collection(db, ZONES_COLLECTION));
  const duplicate = existingSnap.docs.find(
    (d) =>
      d.id === zoneId ||
      d.data().zoneName?.toLowerCase() === trimmedName.toLowerCase()
  );

  if (duplicate) {
    throw new Error(`Zone "${trimmedName}" already exists.`);
  }

  const zoneRef = doc(db, ZONES_COLLECTION, zoneId);
  await setDoc(zoneRef, {
    zoneId,
    zoneName: trimmedName,
    wards: cleanedWards,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return zoneId;
}

export async function updateZone(zoneId, { zoneName, wards = [], isActive = true }) {
  if (!db) throw new Error('Firestore is not initialized.');
  if (!zoneId) throw new Error('Zone ID is required.');

  const trimmedName = zoneName.trim();
  if (!trimmedName) {
    throw new Error('Zone name is required.');
  }

  const cleanedWards = Array.from(
    new Set(wards.map((w) => w.trim()).filter(Boolean))
  );
  if (cleanedWards.length === 0) {
    throw new Error('Please keep at least one ward in this zone.');
  }

  const zoneRef = doc(db, ZONES_COLLECTION, zoneId);
  await updateDoc(zoneRef, {
    zoneName: trimmedName,
    wards: cleanedWards,
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function setZoneActiveStatus(zoneId, isActive) {
  if (!db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, ZONES_COLLECTION, zoneId), {
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function seedDefaultZones() {
  if (!db) throw new Error('Firestore is not initialized.');

  const batch = writeBatch(db);
  DEFAULT_ZONES.forEach((zone) => {
    const ref = doc(db, ZONES_COLLECTION, zone.zoneId);
    batch.set(
      ref,
      {
        zoneId: zone.zoneId,
        zoneName: zone.zoneName,
        wards: zone.wards,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  });

  await batch.commit();
}
