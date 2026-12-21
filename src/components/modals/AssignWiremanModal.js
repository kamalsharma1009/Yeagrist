import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, CheckCircle2, Circle } from 'lucide-react-native';
import AppButton from '../common/AppButton';
import { AnimatedProgressBar } from '../common/ProgressIndicators';
import { COLORS, FONTS, TYPOGRAPHY, SPACING, RADIUS } from '../../theme';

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

  useEffect(() => {
    setSelectedId(null);
  }, [complaint?.complaintId, visible]);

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
              <TouchableOpacity
                onPress={onClose}
                accessibilityLabel="Close assignment modal"
              >
                <X size={22} color={COLORS.textSecondary} />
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
                const initials = (item.name || 'W')
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setSelectedId(item.uid)}
                    style={[
                      styles.wiremanRow,
                      isSelected && styles.wiremanRowSelected,
                    ]}
                  >
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{initials}</Text>
                    </View>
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
                        {item.employeeId ? `${item.employeeId} • ` : ''}
                        {item.zone} • {item.ward}
                      </Text>
                      <View style={styles.workloadWrap}>
                        <Text style={styles.workloadText}>
                          Active Workload: {item.workload} task(s)
                        </Text>
                        <AnimatedProgressBar
                          progress={Math.min(1, item.workload / 6)}
                          color={
                            item.workload > 4
                              ? COLORS.warning
                              : COLORS.secondary
                          }
                          height={5}
                        />
                      </View>
                    </View>
                    {isSelected ? (
                      <CheckCircle2 size={22} color={COLORS.deepForest} />
                    ) : (
                      <Circle size={22} color={COLORS.border} />
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  No active wiremen found. Add or activate a wireman in Workforce.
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
                variant="lime"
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
    backgroundColor: 'rgba(17, 27, 25, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    maxHeight: '86%',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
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
    color: COLORS.deepForest,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  complaintSummary: {
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  summaryText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  list: {
    maxHeight: 360,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  wiremanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm + 2,
    gap: SPACING.md,
  },
  wiremanRowSelected: {
    borderColor: COLORS.deepForest,
    backgroundColor: COLORS.accentLight,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.deepForest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.electricLime,
  },
  wiremanInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  wiremanName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
  },
  recBadge: {
    backgroundColor: COLORS.electricLime,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  recText: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontFamily: FONTS.bodyBold,
    color: COLORS.deepForest,
  },
  wiremanMeta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  workloadWrap: {
    marginTop: 6,
    gap: 4,
  },
  workloadText: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.deepForest,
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
