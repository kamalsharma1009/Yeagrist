import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  Lightbulb,
  MapPin,
  HardHat,
  User,
  ChevronRight,
} from 'lucide-react-native';
import AppCard from '../common/AppCard';
import StatusBadge from '../common/StatusBadge';
import { formatTimestamp } from '../../utils/dateUtils';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function ComplaintCard({
  complaint,
  onPress,
  onViewHistory,
  showCitizen = false,
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.86}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Complaint ${complaint.complaintId}, ${complaint.issueType}`}
    >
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

        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Lightbulb size={13} color={COLORS.secondary} />
            <Text style={styles.metaText}>{complaint.poleId}</Text>
          </View>
          <View style={styles.metaPill}>
            <MapPin size={13} color={COLORS.secondary} />
            <Text style={styles.metaText}>
              {complaint.zone} • {complaint.ward}
            </Text>
          </View>
        </View>

        {showCitizen && complaint.citizenName ? (
          <View style={styles.citizenRow}>
            <User size={14} color={COLORS.textSecondary} />
            <Text style={styles.citizenText}>{complaint.citizenName}</Text>
          </View>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.wiremanRow}>
            <HardHat size={14} color={COLORS.textSecondary} />
            <Text style={styles.wiremanText} numberOfLines={1}>
              {complaint.assignedWiremanName || 'Awaiting wireman assignment'}
            </Text>
          </View>

          {onViewHistory ? (
            <TouchableOpacity
              onPress={onViewHistory}
              style={styles.historyBtn}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={styles.historyBtnText}>History</Text>
              <ChevronRight size={15} color={COLORS.deepForest} />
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
    padding: SPACING.lg,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  idBlock: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  complaintId: {
    ...TYPOGRAPHY.label,
    fontFamily: FONTS.headingBold,
    color: COLORS.deepForest,
    fontSize: 13,
  },
  dateText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  issueType: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
    marginBottom: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    gap: 5,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.deepForest,
  },
  citizenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.xs,
  },
  citizenText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: SPACING.sm + 2,
    marginTop: SPACING.xs,
  },
  wiremanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.sm,
    gap: 6,
  },
  wiremanText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    flex: 1,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: 'rgba(53, 127, 91, 0.25)',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    gap: 2,
  },
  historyBtnText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
});
