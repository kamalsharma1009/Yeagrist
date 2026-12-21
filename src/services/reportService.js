import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import * as XLSX from 'xlsx';
import { COMPLAINT_STATUS } from '../constants/complaintStatus';
import { formatTimestamp } from '../utils/dateUtils';

export function buildReportSummary(complaints = [], wiremen = [], zones = []) {
  const total = complaints.length;
  const pending = complaints.filter(
    (c) => c.status === COMPLAINT_STATUS.PENDING
  ).length;
  const assigned = complaints.filter(
    (c) => c.status === COMPLAINT_STATUS.ASSIGNED
  ).length;
  const inProgress = complaints.filter(
    (c) => c.status === COMPLAINT_STATUS.IN_PROGRESS
  ).length;
  const completed = complaints.filter(
    (c) =>
      c.status === COMPLAINT_STATUS.COMPLETED ||
      c.status === COMPLAINT_STATUS.VERIFIED
  ).length;
  const verified = complaints.filter(
    (c) => c.status === COMPLAINT_STATUS.VERIFIED
  ).length;
  const rejected = complaints.filter(
    (c) => c.status === COMPLAINT_STATUS.REJECTED
  ).length;

  const zoneStats = zones.map((z) => {
    const zc = complaints.filter((c) => c.zone === z.zoneName);
    const wardStats = (z.wards || []).map((wardName) => {
      const wc = zc.filter((c) => c.ward === wardName);
      return {
        wardName,
        total: wc.length,
        pending: wc.filter((c) => c.status === COMPLAINT_STATUS.PENDING).length,
        inProgress: wc.filter(
          (c) =>
            c.status === COMPLAINT_STATUS.ASSIGNED ||
            c.status === COMPLAINT_STATUS.IN_PROGRESS
        ).length,
        completed: wc.filter(
          (c) =>
            c.status === COMPLAINT_STATUS.COMPLETED ||
            c.status === COMPLAINT_STATUS.VERIFIED
        ).length,
      };
    });

    return {
      zoneName: z.zoneName,
      total: zc.length,
      pending: zc.filter((c) => c.status === COMPLAINT_STATUS.PENDING).length,
      inProgress: zc.filter(
        (c) =>
          c.status === COMPLAINT_STATUS.ASSIGNED ||
          c.status === COMPLAINT_STATUS.IN_PROGRESS
      ).length,
      completed: zc.filter(
        (c) =>
          c.status === COMPLAINT_STATUS.COMPLETED ||
          c.status === COMPLAINT_STATUS.VERIFIED
      ).length,
      wards: wardStats,
    };
  });

  const wiremanStats = wiremen.map((w) => {
    const uid = w.uid || w.id;
    const wc = complaints.filter((c) => c.assignedWiremanId === uid);
    const done = wc.filter(
      (c) =>
        c.status === COMPLAINT_STATUS.COMPLETED ||
        c.status === COMPLAINT_STATUS.VERIFIED
    ).length;
    const active = wc.filter(
      (c) =>
        c.status === COMPLAINT_STATUS.ASSIGNED ||
        c.status === COMPLAINT_STATUS.IN_PROGRESS
    ).length;
    const rate = wc.length > 0 ? Math.round((done / wc.length) * 100) : 0;

    return {
      name: w.name,
      employeeId: w.employeeId || '—',
      zone: w.zone || '—',
      assignedTotal: wc.length,
      active,
      completed: done,
      rate,
    };
  });

  // Last 7 days trend
  const trends = [];
  const today = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);
    const label = day.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    const dayStart = new Date(day.setHours(0, 0, 0, 0)).getTime();
    const dayEnd = new Date(day.setHours(23, 59, 59, 999)).getTime();

    const registeredCount = complaints.filter((c) => {
      const ms =
        typeof c.createdAt?.toDate === 'function'
          ? c.createdAt.toDate().getTime()
          : new Date(c.createdAt).getTime();
      return ms >= dayStart && ms <= dayEnd;
    }).length;

    const resolvedCount = complaints.filter((c) => {
      if (!c.completedAt) return false;
      const ms =
        typeof c.completedAt?.toDate === 'function'
          ? c.completedAt.toDate().getTime()
          : new Date(c.completedAt).getTime();
      return ms >= dayStart && ms <= dayEnd;
    }).length;

    trends.push({ label, registered: registeredCount, resolved: resolvedCount });
  }

  return {
    summary: {
      total,
      pending,
      assigned,
      inProgress,
      completed,
      verified,
      rejected,
    },
    zoneStats,
    wiremanStats,
    trends,
  };
}

export async function exportReportToPDF(report) {
  const { summary, zoneStats, wiremanStats } = report;
  const generatedOn = new Date().toLocaleString('en-IN');

  const zoneRowsHtml = zoneStats
    .map(
      (z) => `
      <tr>
        <td><strong>${z.zoneName}</strong></td>
        <td>${z.total}</td>
        <td>${z.pending}</td>
        <td>${z.inProgress}</td>
        <td>${z.completed}</td>
      </tr>`
    )
    .join('');

  const wiremanRowsHtml = wiremanStats
    .map(
      (w) => `
      <tr>
        <td>${w.name} (${w.employeeId})</td>
        <td>${w.zone}</td>
        <td>${w.assignedTotal}</td>
        <td>${w.completed}</td>
        <td>${w.rate}%</td>
      </tr>`
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #202A35; }
          .header { border-bottom: 3px solid #142B4A; padding-bottom: 12px; margin-bottom: 20px; }
          .org { font-size: 20px; font-weight: bold; color: #142B4A; }
          .sub { font-size: 14px; color: #2457A7; margin-top: 4px; }
          .meta { font-size: 11px; color: #718096; margin-top: 4px; }
          h2 { color: #142B4A; font-size: 15px; margin-top: 22px; border-left: 4px solid #C5A15B; padding-left: 8px; }
          .kpi-grid { display: flex; gap: 12px; margin-top: 10px; }
          .kpi { flex: 1; border: 1px solid #E2E8F0; border-radius: 6px; padding: 10px; background: #F5F7FA; }
          .kpi-val { font-size: 20px; font-weight: bold; color: #142B4A; }
          .kpi-lbl { font-size: 11px; color: #718096; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
          th { background: #142B4A; color: #FFFFFF; text-align: left; padding: 8px; }
          td { border-bottom: 1px solid #E2E8F0; padding: 8px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="org">Ichalkaranji Municipal Corporation</div>
          <div class="sub">Smart Street Light Management System — Operations Report</div>
          <div class="meta">Generated on: ${generatedOn}</div>
        </div>

        <h2>Overall Summary</h2>
        <div class="kpi-grid">
          <div class="kpi"><div class="kpi-val">${summary.total}</div><div class="kpi-lbl">Total</div></div>
          <div class="kpi"><div class="kpi-val">${summary.pending}</div><div class="kpi-lbl">Pending</div></div>
          <div class="kpi"><div class="kpi-val">${summary.inProgress + summary.assigned}</div><div class="kpi-lbl">Active</div></div>
          <div class="kpi"><div class="kpi-val">${summary.completed}</div><div class="kpi-lbl">Completed</div></div>
          <div class="kpi"><div class="kpi-val">${summary.rejected}</div><div class="kpi-lbl">Rejected</div></div>
        </div>

        <h2>Zone-wise Complaint Breakdown</h2>
        <table>
          <thead><tr><th>Zone</th><th>Total</th><th>Pending</th><th>In Progress</th><th>Completed</th></tr></thead>
          <tbody>${zoneRowsHtml}</tbody>
        </table>

        <h2>Wireman Performance</h2>
        <table>
          <thead><tr><th>Wireman</th><th>Zone</th><th>Assigned</th><th>Completed</th><th>Rate</th></tr></thead>
          <tbody>${wiremanRowsHtml || '<tr><td colspan="5">No wiremen data</td></tr>'}</tbody>
        </table>
      </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Export Municipal Street Light Report (PDF)',
    });
  }
  return uri;
}

export async function exportReportToExcel(report, complaints = []) {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Metric: 'Total Complaints', Count: report.summary.total },
    { Metric: 'Pending', Count: report.summary.pending },
    { Metric: 'Assigned', Count: report.summary.assigned },
    { Metric: 'In Progress', Count: report.summary.inProgress },
    { Metric: 'Completed (incl. Verified)', Count: report.summary.completed },
    { Metric: 'Verified', Count: report.summary.verified },
    { Metric: 'Rejected', Count: report.summary.rejected },
  ];
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(summaryRows),
    'Summary'
  );

  const zoneRows = [];
  report.zoneStats.forEach((z) => {
    z.wards.forEach((w) => {
      zoneRows.push({
        Zone: z.zoneName,
        Ward: w.wardName,
        Total: w.total,
        Pending: w.pending,
        'In Progress': w.inProgress,
        Completed: w.completed,
      });
    });
  });
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(zoneRows),
    'Zone & Ward'
  );

  const wiremanRows = report.wiremanStats.map((w) => ({
    Name: w.name,
    'Employee ID': w.employeeId,
    Zone: w.zone,
    Assigned: w.assignedTotal,
    Active: w.active,
    Completed: w.completed,
    'Completion %': `${w.rate}%`,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(wiremanRows),
    'Wireman Performance'
  );

  const complaintRows = complaints.map((c) => ({
    'Complaint ID': c.complaintId,
    'Pole ID': c.poleId,
    Zone: c.zone,
    Ward: c.ward,
    'Issue Type': c.issueType,
    Status: c.status,
    Citizen: c.citizenName,
    Wireman: c.assignedWiremanName || 'Unassigned',
    'Created Date': formatTimestamp(c.createdAt),
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(complaintRows),
    'Complaints'
  );

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
  const fileUri = `${FileSystem.cacheDirectory}IMC_StreetLight_Report_${Date.now()}.xlsx`;
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Export Municipal Street Light Report (Excel)',
    });
  }
  return fileUri;
}
