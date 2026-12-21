import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
import { COLORS, TYPOGRAPHY, SPACING } from '../../theme';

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
      await exportReportToPDF(report);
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
          subtitle="Municipal Reports & Exports"
          dark
        />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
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
              icon="file-pdf-box"
              style={styles.exportBtn}
            />
            <AppButton
              title="Export Excel"
              onPress={handleExportExcel}
              loading={exportingExcel}
              variant="secondary"
              icon="microsoft-excel"
              style={styles.exportBtn}
            />
          </View>

          <View style={styles.statsRow}>
            <StatCard
              label="Total"
              value={report.summary.total}
              accentColor={COLORS.primary}
            />
            <StatCard
              label="Pending"
              value={report.summary.pending}
              accentColor={COLORS.status.Pending.border}
            />
            <StatCard
              label="Completed"
              value={report.summary.completed}
              accentColor={COLORS.status.Completed.border}
            />
          </View>

          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Zone & Ward Summary</Text>
            {report.zoneStats.map((z) => (
              <View key={z.zoneName} style={styles.zoneBlock}>
                <View style={styles.tableRowHeader}>
                  <Text style={[styles.colName, styles.bold]}>{z.zoneName}</Text>
                  <Text style={[styles.colNum, styles.bold]}>T:{z.total}</Text>
                  <Text style={[styles.colNum, styles.bold]}>P:{z.pending}</Text>
                  <Text style={[styles.colNum, styles.bold]}>C:{z.completed}</Text>
                </View>
                {z.wards.map((w) => (
                  <View key={w.wardName} style={styles.tableRow}>
                    <Text style={styles.colName}>  {w.wardName}</Text>
                    <Text style={styles.colNum}>{w.total}</Text>
                    <Text style={styles.colNum}>{w.pending}</Text>
                    <Text style={styles.colNum}>{w.completed}</Text>
                  </View>
                ))}
              </View>
            ))}
          </AppCard>

          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>Wireman Performance</Text>
            {report.wiremanStats.length === 0 ? (
              <Text style={styles.emptyText}>No wiremen registered yet.</Text>
            ) : (
              report.wiremanStats.map((w) => (
                <View key={w.name + w.employeeId} style={styles.tableRow}>
                  <View style={styles.colName}>
                    <Text style={styles.boldText}>{w.name}</Text>
                    <Text style={styles.subText}>
                      {w.employeeId} • {w.zone}
                    </Text>
                  </View>
                  <Text style={styles.colNum}>
                    {w.completed}/{w.assignedTotal}
                  </Text>
                  <Text style={[styles.colNum, styles.rateText]}>{w.rate}%</Text>
                </View>
              ))
            )}
          </AppCard>

          <AppCard style={styles.card}>
            <Text style={styles.sectionTitle}>
              7-Day Complaint Resolution Trend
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
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  zoneBlock: {
    marginBottom: SPACING.md,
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
    paddingVertical: SPACING.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  colName: {
    flex: 2,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  colNum: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    textAlign: 'right',
  },
  bold: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  boldText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
  },
  subText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  rateText: {
    fontWeight: '700',
    color: COLORS.secondary,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
});
