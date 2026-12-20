import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COMPLAINT_STATUS } from '../../constants/complaintStatus';
import { ROLE_LABELS } from '../../constants/roles';
import { formatDateTime } from '../../utils/dateUtils';
import { formatBase64DataUri } from '../../services/imageService';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

export default function ComplaintTimeline({
  history = [],
  repairPhotoBase64 = null,
}) {
  if (!history.length) {
    return (
      <Text style={styles.emptyText}>No timeline events recorded yet.</Text>
    );
  }

  return (
    <View style={styles.container}>
      {history.map((entry, index) => {
        const isLast = index === history.length - 1;
        const palette = COLORS.status[entry.status] || {
          text: COLORS.primary,
          bg: COLORS.secondaryLight,
          border: COLORS.secondary,
        };
        const showRepairPhoto =
          entry.status === COMPLAINT_STATUS.COMPLETED && Boolean(repairPhotoBase64);

        return (
          <View key={entry.id || entry.historyId || index} style={styles.row}>
            <View style={styles.railColumn}>
              <View
                style={[
                  styles.node,
                  { backgroundColor: palette.bg, borderColor: palette.border },
                ]}
              >
                <View style={[styles.nodeDot, { backgroundColor: palette.text }]} />
              </View>
              {!isLast ? <View style={styles.line} /> : null}
            </View>

            <View style={[styles.content, !isLast && styles.contentSpacing]}>
              <View style={styles.stageHeader}>
                <Text style={[styles.stageStatus, { color: palette.text }]}>
                  {entry.status}
                </Text>
                <Text style={styles.timestamp}>
                  {formatDateTime(entry.timestamp)}
                </Text>
              </View>

              <Text style={styles.description}>{entry.description}</Text>

              {entry.updatedByName || entry.updatedByRole ? (
                <View style={styles.actorRow}>
                  <MaterialCommunityIcons
                    name="account-check-outline"
                    size={13}
                    color={COLORS.textSecondary}
                  />
                  <Text style={styles.actorText}>
                    {entry.updatedByName || 'System'}
                    {entry.updatedByRole
                      ? ` (${ROLE_LABELS[entry.updatedByRole] || entry.updatedByRole})`
                      : ''}
                  </Text>
                </View>
              ) : null}

              {showRepairPhoto ? (
                <View style={styles.photoBox}>
                  <Text style={styles.photoCaption}>Repair Completion Photo</Text>
                  <Image
                    source={{ uri: formatBase64DataUri(repairPhotoBase64) }}
                    style={styles.repairImage}
                    resizeMode="cover"
                  />
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: SPACING.xs,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  row: {
    flexDirection: 'row',
  },
  railColumn: {
    width: 28,
    alignItems: 'center',
  },
  node: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  nodeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  content: {
    flex: 1,
    paddingLeft: SPACING.sm,
  },
  contentSpacing: {
    paddingBottom: SPACING.lg,
  },
  stageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  stageStatus: {
    ...TYPOGRAPHY.label,
    fontSize: 14,
  },
  timestamp: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    marginTop: 3,
  },
  actorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  actorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  photoBox: {
    marginTop: SPACING.sm,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  photoCaption: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  repairImage: {
    width: '100%',
    height: 160,
  },
});
