import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppCard from '../common/AppCard';
import StatusBadge from '../common/StatusBadge';
import { formatTimestamp } from '../../utils/dateUtils';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function ComplaintCard({
  complaint,
  onPress,
  onViewHistory,
  showCitizen = false,
}) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
      <AppCard style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.idBlock}>
            <Text style={styles.complaintId}>{complaint.complaintId}</Text>
            <Text style={styles.dateText}>
              {formatTimestamp(complaint.createdAt)}
            </Text>
          </View>
          <StatusBadge status={complaint.status} />
        </View>

        <Text style={styles.issueType}>{complaint.issueType}</Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <MaterialCommunityIcons
              name="lightbulb-outline"
              size={15}
              color={COLORS.secondary}
            />
            <Text style={styles.metaText}>Pole: {complaint.poleId}</Text>
          </View>
          <View style={styles.metaItem}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={15}
              color={COLORS.secondary}
            />
            <Text style={styles.metaText}>
              {complaint.zone} • {complaint.ward}
            </Text>
          </View>
        </View>

        {showCitizen && complaint.citizenName ? (
          <View style={styles.wiremanRow}>
            <MaterialCommunityIcons
              name="account-outline"
              size={15}
              color={COLORS.textSecondary}
            />
            <Text style={styles.wiremanText}>
              Citizen: {complaint.citizenName}
            </Text>
          </View>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.wiremanRow}>
            <MaterialCommunityIcons
              name="account-hard-hat-outline"
              size={15}
              color={COLORS.textSecondary}
            />
            <Text style={styles.wiremanText} numberOfLines={1}>
              {complaint.assignedWiremanName
                ? `Wireman: ${complaint.assignedWiremanName}`
                : 'Wireman: Pending assignment'}
            </Text>
          </View>

          {onViewHistory ? (
            <TouchableOpacity
              onPress={onViewHistory}
              style={styles.historyBtn}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={styles.historyBtnText}>View History</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={16}
                color={COLORS.secondary}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </AppCard>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: SPACING.md,
    padding: SPACING.md + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs + 2,
  },
  idBlock: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  complaintId: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    fontSize: 14,
  },
  dateText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  issueType: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginBottom: SPACING.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '500',
    marginLeft: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: SPACING.sm,
    marginTop: SPACING.xs,
  },
  wiremanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.sm,
  },
  wiremanText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginLeft: 5,
    flex: 1,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryLight,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 1,
    borderRadius: RADIUS.sm,
  },
  historyBtnText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.secondary,
  },
});
