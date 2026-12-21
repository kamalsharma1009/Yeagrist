import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import { COMPLAINT_STATUS } from '../constants/complaintStatus';
import { formatDateTime } from '../utils/dateUtils';
import {
  estimateBase64SizeKB,
  formatBase64DataUri,
} from './imageService';

function toMillis(ts) {
  if (!ts) return null;
  if (typeof ts?.toDate === 'function') return ts.toDate().getTime();
  if (ts instanceof Date) return ts.getTime();
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

function formatDurationHours(startTs, endTs) {
  const start = toMillis(startTs);
  const end = toMillis(endTs);
  if (!start || !end || end < start) return '—';
  const hours = (end - start) / (1000 * 60 * 60);
  if (hours < 1) {
    return `${Math.max(1, Math.round(hours * 60))} mins`;
  }
  return `${hours.toFixed(1)} hrs`;
}

function buildMapsUrl(lat, lng) {
  if (lat == null || lng == null) return '—';
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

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
      const ms = toMillis(c.createdAt);
      return ms !== null && ms >= dayStart && ms <= dayEnd;
    }).length;

    const resolvedCount = complaints.filter((c) => {
      const ms = toMillis(c.completedAt);
      return ms !== null && ms >= dayStart && ms <= dayEnd;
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

export async function exportReportToPDF(report, complaints = []) {
  const { summary, zoneStats, wiremanStats } = report;
  const generatedOn = new Date().toLocaleString('en-IN');

  const zoneRowsHtml = zoneStats
    .map(
      (z) => `
      <tr>
        <td><strong>${escapeHtml(z.zoneName)}</strong></td>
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
        <td>${escapeHtml(w.name)} (${escapeHtml(w.employeeId)})</td>
        <td>${escapeHtml(w.zone)}</td>
        <td>${w.assignedTotal}</td>
        <td>${w.completed}</td>
        <td>${w.rate}%</td>
      </tr>`
    )
    .join('');

  const complaintDetailsHtml = complaints
    .map((c) => {
      const mapsUrl = buildMapsUrl(c.latitude, c.longitude);
      const citizenImg = c.complaintPhotoBase64
        ? `<img src="${formatBase64DataUri(c.complaintPhotoBase64)}" style="width:140px;height:100px;object-fit:cover;border-radius:6px;border:1px solid #D8D5CB;" />`
        : '<span style="color:#78827B;font-size:11px;">No citizen photo</span>';
      const repairImg = c.repairPhotoBase64
        ? `<img src="${formatBase64DataUri(c.repairPhotoBase64)}" style="width:140px;height:100px;object-fit:cover;border-radius:6px;border:1px solid #D8D5CB;" />`
        : '<span style="color:#78827B;font-size:11px;">No repair photo</span>';

      return `
      <div class="complaint-card">
        <div class="cc-header">
          <strong>${escapeHtml(c.complaintId)}</strong> — Pole ${escapeHtml(c.poleId)}
          <span class="cc-status">${escapeHtml(c.status)}</span>
        </div>
        <div class="cc-meta">
          <strong>Issue:</strong> ${escapeHtml(c.issueType)} |
          <strong>Location:</strong> ${escapeHtml(c.zone)}, ${escapeHtml(c.ward)} |
          <strong>Citizen:</strong> ${escapeHtml(c.citizenName)} |
          <strong>Wireman:</strong> ${escapeHtml(c.assignedWiremanName || 'Unassigned')}
        </div>
        <div class="cc-meta"><strong>Description:</strong> ${escapeHtml(c.description)}</div>
        ${c.repairDescription ? `<div class="cc-meta"><strong>Repair Notes:</strong> ${escapeHtml(c.repairDescription)}</div>` : ''}
        ${c.rejectionReason ? `<div class="cc-meta"><strong>Rejection Reason:</strong> ${escapeHtml(c.rejectionReason)}</div>` : ''}
        <div class="cc-meta">
          <strong>Registered:</strong> ${c.createdAt ? formatDateTime(c.createdAt) : '—'} |
          <strong>Assigned:</strong> ${c.assignedAt ? formatDateTime(c.assignedAt) : '—'} |
          <strong>Started:</strong> ${c.startedAt ? formatDateTime(c.startedAt) : '—'} |
          <strong>Completed:</strong> ${c.completedAt ? formatDateTime(c.completedAt) : '—'} |
          <strong>Verified:</strong> ${c.verifiedAt ? formatDateTime(c.verifiedAt) : '—'} |
          <strong>Resolution Time:</strong> ${formatDurationHours(c.createdAt, c.completedAt || c.verifiedAt)}
        </div>
        ${mapsUrl !== '—' ? `<div class="cc-meta"><strong>GPS Map:</strong> <a href="${mapsUrl}">${c.latitude}, ${c.longitude}</a></div>` : ''}
        <div class="cc-photos">
          <div><div class="photo-lbl">Citizen Photo</div>${citizenImg}</div>
          <div><div class="photo-lbl">Repair Photo</div>${repairImg}</div>
        </div>
      </div>`;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #111B19; }
          .header { border-bottom: 3px solid #111B19; padding-bottom: 12px; margin-bottom: 20px; }
          .org { font-size: 20px; font-weight: bold; color: #111B19; }
          .sub { font-size: 13px; color: #357F5B; margin-top: 4px; font-weight: bold; }
          .meta { font-size: 11px; color: #78827B; margin-top: 4px; }
          h2 { color: #111B19; font-size: 15px; margin-top: 22px; border-left: 4px solid #C8F36A; padding-left: 8px; }
          .kpi-grid { display: flex; gap: 10px; margin-top: 10px; }
          .kpi { flex: 1; border: 1px solid #D8D5CB; border-radius: 6px; padding: 10px; background: #F5F3ED; }
          .kpi-val { font-size: 18px; font-weight: bold; color: #111B19; }
          .kpi-lbl { font-size: 11px; color: #78827B; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
          th { background: #111B19; color: #FFFFFF; text-align: left; padding: 8px; }
          td { border-bottom: 1px solid #D8D5CB; padding: 8px; }
          .complaint-card { border: 1px solid #D8D5CB; border-radius: 8px; padding: 12px; margin-top: 12px; background: #FFFFFF; page-break-inside: avoid; }
          .cc-header { font-size: 13px; margin-bottom: 6px; display: flex; justify-content: space-between; }
          .cc-status { background: #E8F6EE; color: #215B3E; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: bold; }
          .cc-meta { font-size: 11px; color: #202A35; margin-bottom: 4px; line-height: 1.4; }
          .cc-photos { display: flex; gap: 16px; margin-top: 8px; }
          .photo-lbl { font-size: 10px; color: #78827B; margin-bottom: 3px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="org">URBANFLOW • Ichalkaranji Mahanagarpalika</div>
          <div class="sub">Smart Street Light Management System — Detailed Operations Report</div>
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

        <h2>Detailed Complaint & Resolution Log (${complaints.length})</h2>
        ${complaintDetailsHtml || '<p style="font-size:12px;color:#78827B;">No complaints recorded.</p>'}
      </body>
    </html>
  `;

  // Write PDF via base64 into FileSystem.cacheDirectory so Sharing works in Expo Go & APK;
  // fall back to native Print dialog if file sharing is unavailable.
  try {
    const result = await Print.printToFileAsync({ html, base64: true });
    if (result?.base64) {
      const targetUri = `${FileSystem.cacheDirectory}URBANFLOW_Report_${Date.now()}.pdf`;
      await FileSystem.writeAsStringAsync(targetUri, result.base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(targetUri, {
          mimeType: 'application/pdf',
          UTI: '.pdf',
          dialogTitle: 'Export Municipal Street Light Report (PDF)',
        });
        return targetUri;
      }
    }
  } catch (err) {
    // Fallback to native Android print / Save as PDF dialog
  }

  await Print.printAsync({ html });
  return null;
}

export async function exportReportToExcel(report, complaints = []) {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Metric: 'Organization', Value: 'Ichalkaranji Mahanagarpalika' },
    { Metric: 'System', Value: 'URBANFLOW Smart Street Light Management System' },
    { Metric: 'Generated On', Value: new Date().toLocaleString('en-IN') },
    { Metric: 'Total Complaints', Value: report.summary.total },
    { Metric: 'Pending', Value: report.summary.pending },
    { Metric: 'Assigned', Value: report.summary.assigned },
    { Metric: 'In Progress', Value: report.summary.inProgress },
    { Metric: 'Completed (incl. Verified)', Value: report.summary.completed },
    { Metric: 'Verified', Value: report.summary.verified },
    { Metric: 'Rejected', Value: report.summary.rejected },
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

  const trendRows = report.trends.map((t) => ({
    Date: t.label,
    Registered: t.registered,
    Resolved: t.resolved,
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(trendRows),
    '7-Day Trend'
  );

  const complaintRows = complaints.map((c) => {
    const citizenPhotoKB = estimateBase64SizeKB(c.complaintPhotoBase64);
    const repairPhotoKB = estimateBase64SizeKB(c.repairPhotoBase64);

    return {
      'Complaint ID': c.complaintId || c.id || '—',
      'Pole ID': c.poleId || '—',
      Zone: c.zone || '—',
      Ward: c.ward || '—',
      'Issue Type': c.issueType || '—',
      'Complaint Description': c.description || '—',
      Status: c.status || '—',
      'Citizen Name': c.citizenName || '—',
      'Citizen ID': c.citizenId || '—',
      'Assigned Wireman': c.assignedWiremanName || 'Unassigned',
      'Wireman ID': c.assignedWiremanId || '—',
      Latitude: c.latitude ?? '—',
      Longitude: c.longitude ?? '—',
      'Google Maps Link': buildMapsUrl(c.latitude, c.longitude),
      'Citizen Photo': c.complaintPhotoBase64
        ? `Attached (${citizenPhotoKB} KB JPEG Base64 in Firestore)`
        : 'Not Attached',
      'Repair Description': c.repairDescription || '—',
      'Repair Photo': c.repairPhotoBase64
        ? `Attached (${repairPhotoKB} KB JPEG Base64 in Firestore)`
        : 'Not Attached',
      'Rejection Reason': c.rejectionReason || '—',
      'Registered At': c.createdAt ? formatDateTime(c.createdAt) : '—',
      'Assigned At': c.assignedAt ? formatDateTime(c.assignedAt) : '—',
      'Repair Started At': c.startedAt ? formatDateTime(c.startedAt) : '—',
      'Repair Completed At': c.completedAt ? formatDateTime(c.completedAt) : '—',
      'Verified At': c.verifiedAt ? formatDateTime(c.verifiedAt) : '—',
      'Last Updated At': c.updatedAt ? formatDateTime(c.updatedAt) : '—',
      'Resolution Duration': formatDurationHours(
        c.createdAt,
        c.completedAt || c.verifiedAt
      ),
    };
  });

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(complaintRows),
    'Complaints Detailed'
  );

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
  const fileUri = `${FileSystem.cacheDirectory}URBANFLOW_Report_${Date.now()}.xlsx`;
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
