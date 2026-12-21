import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../constants/roles';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeToUserNotifications,
} from '../../services/notificationService';
import { formatDateTime } from '../../utils/dateUtils';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function NotificationsScreen({ navigation }) {
  const { user, role } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = subscribeToUserNotifications(
      user.uid,
      (items) => {
        setNotifications(items);
        setLoading(false);
      },
      () => setLoading(false)
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const handleNotificationPress = async (item) => {
    if (!item.isRead) {
      markNotificationAsRead(item.id).catch(() => {});
    }

    if (!item.complaintId) return;

    if (role === ROLES.CITIZEN) {
      navigation.navigate('ComplaintDetail', {
        complaintId: item.complaintId,
      });
    } else if (role === ROLES.WIREMAN) {
      navigation.navigate('WiremanTaskDetail', {
        complaintId: item.complaintId,
      });
    } else if (role === ROLES.ADMIN) {
      navigation.navigate('AdminComplaintDetail', {
        complaintId: item.complaintId,
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding
          variant="compact"
          subtitle="Notifications"
          dark
        />
        {unreadCount > 0 ? (
          <TouchableOpacity
            onPress={() => markAllNotificationsAsRead(user?.uid)}
            style={styles.markAllBtn}
          >
            <Text style={styles.markAllText}>Mark All Read</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleNotificationPress(item)}
            >
              <AppCard
                style={[
                  styles.card,
                  !item.isRead && styles.unreadCard,
                ]}
              >
                <View style={styles.row}>
                  <View
                    style={[
                      styles.iconWrap,
                      !item.isRead && styles.iconWrapUnread,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={item.isRead ? 'bell-outline' : 'bell-ring-outline'}
                      size={20}
                      color={
                        item.isRead ? COLORS.textSecondary : COLORS.secondary
                      }
                    />
                  </View>
                  <View style={styles.content}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title}>{item.title}</Text>
                      {!item.isRead ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={styles.message}>{item.message}</Text>
                    <Text style={styles.timestamp}>
                      {formatDateTime(item.createdAt)}
                    </Text>
                  </View>
                </View>
              </AppCard>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <AppCard style={styles.emptyCard}>
              <MaterialCommunityIcons
                name="bell-sleep-outline"
                size={36}
                color={COLORS.textSecondary}
              />
              <Text style={styles.emptyTitle}>No Notifications</Text>
              <Text style={styles.emptySubtitle}>
                Complaint updates and assignment alerts will appear here.
              </Text>
            </AppCard>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  markAllBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
  },
  markAllText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '600',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.md,
    padding: SPACING.md,
  },
  unreadCard: {
    borderLeftWidth: 3.5,
    borderLeftColor: COLORS.secondary,
    backgroundColor: '#FAFBFD',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  iconWrapUnread: {
    backgroundColor: COLORS.secondaryLight,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    fontSize: 14,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.secondary,
  },
  message: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    marginTop: 3,
    lineHeight: 19,
  },
  timestamp: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
});
