import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FileText, FileSpreadsheet, ClipboardList, Clock, CheckCircle2 } from 'lucide-react-native';

import {
  getActiveZones,
  subscribeToAllComplaints,
} from '../../services/complaintService';
import { subscribeToUsersByRole } from '../../services/userService';
import {
  buildReportSummary,
  exportReportToExcel,
  exportReportToPDF,
} from '../../services/reportService';
import { ROLES } from '../../constants/roles';
import { DEFAULT_ZONES } from '../../constants/zones';
import MunicipalBranding from '../../components/common/MunicipalBranding';
import AppCard from '../../components/common/AppCard';
import StatCard from '../../components/cards/StatCard';
import AppButton from '../../components/common/AppButton';
import { AnimatedProgressBar } from '../../components/common/ProgressIndicators';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import { COLORS, FONTS, TYPOGRAPHY, SPACING } from '../../theme';

export default function ReportsScreen() {
  const [complaints, setComplaints] = useState([]);
  const [wiremen, setWiremen] = useState([]);
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  useEffect(() => {
    let mounted = true;
    getActiveZones().then((list) => {
      if (mounted && list.length) setZones(list);
    });

    const unsubComplaints = subscribeToAllComplaints(
      (list) => {
        setComplaints(list);
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubWiremen = subscribeToUsersByRole(
      ROLES.WIREMAN,
      (list) => setWiremen(list),
      () => {}
    );

    return () => {
      mounted = false;
      unsubComplaints();
      unsubWiremen();
    };
  }, []);

  const report = useMemo(
    () => buildReportSummary(complaints, wiremen, zones),
    [complaints, wiremen, zones]
  );

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await exportReportToPDF(report, complaints);
    } catch (err) {
      Alert.alert('PDF Export Failed', err.message);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportReportToExcel(report, complaints);
    } catch (err) {
      Alert.alert('Excel Export Failed', err.message);
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <MunicipalBranding
          variant="compact"
          subtitle="Analytics & Reports"
          dark
        />
      </View>

      <View style={styles.contentWrap}>
        {loading ? (
          <View style={styles.pad}>
            <LoadingSkeleton count={3} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.exportRow}>
              <AppButton
                title="Export PDF"
                onPress={handleExportPdf}
                loading={exportingPdf}
                variant="lime"
                icon={FileText}
                style={styles.exportBtn}
              />
              <AppButton
                title="Export Excel"
                onPress={handleExportExcel}
                loading={exportingExcel}
                variant="primary"
                icon={FileSpreadsheet}
                style={styles.exportBtn}
              />
            </View>

            <View style={styles.statsRow}>
              <StatCard
                label="Total"
                value={report.summary.total}
                icon={ClipboardList}
                accentColor={COLORS.deepForest}
              />
              <StatCard
                label="Pending"
                value={report.summary.pending}
                icon={Clock}
                accentColor={COLORS.status.Pending.solid}
              />
              <StatCard
                label="Completed"
                value={report.summary.completed}
                icon={CheckCircle2}
                accentColor={COLORS.status.Completed.solid}
              />
            </View>

            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>Zone Performance</Text>
              {report.zoneStats.map((z) => {
                const ratio = z.total > 0 ? z.completed / z.total : 0;
                return (
                  <View key={z.zoneName} style={styles.zoneBlock}>
                    <View style={styles.zoneHeader}>
                      <Text style={styles.bold}>{z.zoneName}</Text>
                      <Text style={styles.subText}>
                        {z.completed}/{z.total} resolved • {z.pending} pending
                      </Text>
                    </View>
                    <AnimatedProgressBar
                      progress={ratio}
                      color={COLORS.secondary}
                      height={7}
                    />
                  </View>
                );
              })}
            </AppCard>

            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>Wireman Performance</Text>
              {report.wiremanStats.length === 0 ? (
                <Text style={styles.emptyText}>No wiremen registered yet.</Text>
              ) : (
                report.wiremanStats.map((w) => (
                  <View key={w.name + w.employeeId} style={styles.wiremanRow}>
                    <View style={styles.wiremanTop}>
                      <View style={styles.flex}>
                        <Text style={styles.boldText}>{w.name}</Text>
                        <Text style={styles.subText}>
                          {w.employeeId} • {w.zone}
                        </Text>
                      </View>
                      <Text style={styles.rateText}>
                        {w.completed}/{w.assignedTotal} ({w.rate}%)
                      </Text>
                    </View>
                    <AnimatedProgressBar
                      progress={w.rate / 100}
                      color={COLORS.electricLime}
                      trackColor={COLORS.surfaceAlt}
                      height={6}
                    />
                  </View>
                ))
              )}
            </AppCard>

            <AppCard style={styles.card}>
              <Text style={styles.sectionTitle}>
                7-Day Resolution Trend
              </Text>
              <View style={styles.tableRowHeader}>
                <Text style={[styles.colName, styles.bold]}>Date</Text>
                <Text style={[styles.colNum, styles.bold]}>Registered</Text>
                <Text style={[styles.colNum, styles.bold]}>Resolved</Text>
              </View>
              {report.trends.map((t) => (
                <View key={t.label} style={styles.tableRow}>
                  <Text style={styles.colName}>{t.label}</Text>
                  <Text style={styles.colNum}>{t.registered}</Text>
                  <Text style={styles.colNum}>{t.resolved}</Text>
                </View>
              ))}
            </AppCard>
          </ScrollView>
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
  flex: {
    flex: 1,
  },
  topBar: {
    backgroundColor: COLORS.deepForest,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  contentWrap: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pad: {
    padding: SPACING.lg,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  exportRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  exportBtn: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
    marginBottom: SPACING.lg,
  },
  card: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.deepForest,
    marginBottom: SPACING.md,
  },
  zoneBlock: {
    marginBottom: SPACING.md,
    gap: 6,
  },
  zoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wiremanRow: {
    marginBottom: SPACING.md,
    gap: 6,
  },
  wiremanTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableRowHeader: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  colName: {
    flex: 2,
    ...TYPOGRAPHY.body,
    color: COLORS.deepForest,
  },
  colNum: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.deepForest,
    textAlign: 'right',
  },
  bold: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.deepForest,
  },
  boldText: {
    ...TYPOGRAPHY.label,
    color: COLORS.deepForest,
  },
  subText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  rateText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.secondary,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
});
