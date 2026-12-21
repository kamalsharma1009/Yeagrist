import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppButton from '../common/AppButton';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

/**
 * Modal for Admin to assign an active wireman to a Pending complaint.
 * Recommends wiremen matching zone & ward with lowest current workload,
 * while allowing manual override.
 */
export default function AssignWiremanModal({
  visible,
  complaint,
  wiremen = [],
  complaints = [],
  loading = false,
  onClose,
  onConfirm,
}) {
  const [selectedId, setSelectedId] = useState(null);

  const rankedWiremen = useMemo(() => {
    if (!complaint) return [];

    const activeWiremen = wiremen.filter((w) => w.isActive !== false);

    return activeWiremen
      .map((w) => {
        const uid = w.uid || w.id;
        const workload = complaints.filter(
          (c) =>
            c.assignedWiremanId === uid &&
            (c.status === 'Assigned' || c.status === 'In Progress')
        ).length;

        const sameZone = w.zone === complaint.zone;
        const sameWard = w.ward === complaint.ward;
        const score =
          (sameZone ? 100 : 0) + (sameWard ? 50 : 0) - workload * 5;

        return {
          ...w,
          uid,
          workload,
          sameZone,
          sameWard,
          score,
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [complaint, wiremen, complaints]);

  const topRecommendedId = rankedWiremen[0]?.uid || null;
  const effectiveSelectedId = selectedId || topRecommendedId;
  const selectedWireman = rankedWiremen.find(
    (w) => w.uid === effectiveSelectedId
  );

  const handleConfirm = () => {
    if (!selectedWireman) return;
    onConfirm(selectedWireman);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheetContainer}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Assign Wireman</Text>
                <Text style={styles.subtitle}>
                  {complaint?.complaintId} • Pole {complaint?.poleId}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose}>
                <MaterialCommunityIcons
                  name="close"
                  size={22}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {complaint ? (
              <View style={styles.complaintSummary}>
                <Text style={styles.summaryText}>
                  {complaint.issueType} — {complaint.zone}, {complaint.ward}
                </Text>
              </View>
            ) : null}

            <FlatList
              data={rankedWiremen}
              keyExtractor={(item) => item.uid}
              style={styles.list}
              renderItem={({ item, index }) => {
                const isSelected = item.uid === effectiveSelectedId;
                const isRecommended = index === 0 && item.sameZone;
                return (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setSelectedId(item.uid)}
                    style={[
                      styles.wiremanRow,
                      isSelected && styles.wiremanRowSelected,
                    ]}
                  >
                    <View style={styles.wiremanInfo}>
                      <View style={styles.nameRow}>
                        <Text style={styles.wiremanName}>{item.name}</Text>
                        {isRecommended ? (
                          <View style={styles.recBadge}>
                            <Text style={styles.recText}>Recommended</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.wiremanMeta}>
                        {item.employeeId ? `ID: ${item.employeeId} • ` : ''}
                        {item.zone} • {item.ward}
                      </Text>
                      <Text style={styles.workloadText}>
                        Active Workload: {item.workload} task(s)
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name={
                        isSelected ? 'radiobox-marked' : 'radiobox-blank'
                      }
                      size={22}
                      color={isSelected ? COLORS.secondary : COLORS.textMuted}
                    />
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  No active wiremen found. Add or activate a wireman in Wireman Management.
                </Text>
              }
            />

            <View style={styles.footer}>
              <AppButton
                title="Cancel"
                onPress={onClose}
                variant="outline"
                style={styles.footerBtn}
              />
              <AppButton
                title="Confirm Assignment"
                onPress={handleConfirm}
                loading={loading}
                disabled={!selectedWireman}
                style={styles.footerBtn}
              />
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    maxHeight: '85%',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    paddingBottom: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  complaintSummary: {
    backgroundColor: COLORS.secondaryLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
  },
  summaryText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.primary,
  },
  list: {
    maxHeight: 340,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  wiremanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  wiremanRowSelected: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryLight,
  },
  wiremanInfo: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.xs + 2,
  },
  wiremanName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
  },
  recBadge: {
    backgroundColor: COLORS.accentLight,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 1,
  },
  recText: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  wiremanMeta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  workloadText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.secondary,
    fontWeight: '600',
    marginTop: 2,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    padding: SPACING.xl,
  },
  footer: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerBtn: {
    flex: 1,
  },
});
