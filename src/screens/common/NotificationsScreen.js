import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, BellRing, CheckCheck } from 'lucide-react-native';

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
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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
      () => setLoading(false),
      role === ROLES.ADMIN
    );

    return () => unsubscribe();
  }, [user?.uid, role]);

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
            <CheckCheck size={15} color={COLORS.deepForest} />
            <Text style={styles.markAllText}>Mark All Read</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={3} />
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
                      {item.isRead ? (
                        <Bell size={18} color={COLORS.textSecondary} />
                      ) : (
                        <BellRing size={18} color={COLORS.deepForest} />
                      )}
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
              <EmptyState
                type="no-notifications"
                title="No Notifications"
                subtitle="Complaint updates, assignments, and repair alerts will appear here."
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.deepForest,
  },
  topBar: {
    backgroundColor: COLORS.deepForest,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.electricLime,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  markAllText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyBold,
    color: COLORS.deepForest,
  },
  contentWrap: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pad: {
    padding: SPACING.lg,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  card: {
    marginBottom: SPACING.md,
    padding: SPACING.md + 2,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.electricLime,
    backgroundColor: COLORS.surface,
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
    backgroundColor: COLORS.electricLime,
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
    fontFamily: FONTS.headingBold,
    color: COLORS.deepForest,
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
});
