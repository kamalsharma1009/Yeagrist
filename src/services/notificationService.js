import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const NOTIFICATIONS_COLLECTION = 'notifications';
const USERS_COLLECTION = 'users';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Registers the Android device for push notifications and stores the push token
 * on the user's Firestore profile for FCM/Expo push delivery.
 */
export async function registerForPushNotificationsAsync(uid) {
  if (!uid || !db) return null;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('municipal-alerts', {
        name: 'Municipal Street Light Alerts',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#142B4A',
      });
    }

    if (!Device.isDevice || Constants.appOwnership === 'expo') {
      return null;
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ||
      Constants?.easConfig?.projectId;

    if (!projectId) {
      return null;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const pushToken = tokenData?.data;

    if (pushToken) {
      await updateDoc(doc(db, USERS_COLLECTION, uid), {
        pushToken,
        pushPlatform: Platform.OS,
        updatedAt: serverTimestamp(),
      });
    }

    return pushToken || null;
  } catch (error) {
    // Gracefully skip in environments without FCM / projectId (e.g. Expo Go)
    return null;
  }
}

export function subscribeToUserNotifications(uid, onData, onError, isAdmin = false) {
  if (!db || !uid) {
    onData([]);
    return () => {};
  }

  const q = isAdmin
    ? query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('recipientId', 'in', [uid, 'ALL_ADMINS']),
        orderBy('createdAt', 'desc')
      )
    : query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('recipientId', '==', uid),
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

export async function markNotificationAsRead(notificationId) {
  if (!db || !notificationId) return;
  await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, notificationId), {
    isRead: true,
  });
}

export async function markAllNotificationsAsRead(uid) {
  if (!db || !uid) return;

  const q = query(
    collection(db, NOTIFICATIONS_COLLECTION),
    where('recipientId', '==', uid),
    where('isRead', '==', false)
  );
  const snap = await getDocs(q);
  if (snap.empty) return;

  const batch = writeBatch(db);
  snap.docs.forEach((d) => {
    batch.update(d.ref, { isRead: true });
  });
  await batch.commit();
}
