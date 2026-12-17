import { DEFAULT_CATEGORIES, getDamageIncidentCount, isActiveRecurringLocation } from '../data/seedData.js';
import { formatMonthLabel, formatTrackingCode } from './formatters.js';

const ALL_CONDITIONS = ['Baik', 'Rusak Ringan', 'Rusak Berat'];

export function computeCivicMetrics(items = [], categories = DEFAULT_CATEGORIES) {
  const totalInfrastructures = items.length;
  const allIncidents = items.flatMap((item) => item.incidents || []);
  const totalIncidents = allIncidents.length;
  const recurringCount = items.filter(isActiveRecurringLocation).length;
  const resolvedCount = allIncidents.filter((inc) => inc.resolutionStatus === 'Selesai').length;

  const reports = items
    .flatMap((item) =>
      (item.incidents || []).map((incident) => ({
        ...incident,
        infraId: item.id,
        locationName: item.name,
        address: item.address,
        district: item.district,
        lat: item.lat,
        lng: item.lng,
        locationCategory: item.category,
        locationCondition: item.condition,
        beforePhotoUrl: incident.photoUrl || item.beforePhotoUrl || item.thumbnailUrl,
        afterPhotoUrl: incident.afterPhotoUrl || item.afterPhotoUrl || '',
        beforeCaption: item.beforeCaption || '',
        afterCaption: item.afterCaption || '',
        trackingCode: formatTrackingCode(incident.id),
      })),
    )
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const pendingReports = reports.filter((r) => r.resolutionStatus === 'Dilaporkan').length;
  const inProgressReports = reports.filter(
    (r) => r.resolutionStatus === 'Diverifikasi' || r.resolutionStatus === 'Dalam Penanganan',
  ).length;
  const completedReports = reports.filter((r) => r.resolutionStatus === 'Selesai').length;
  const rejectedReports = reports.filter((r) => r.resolutionStatus === 'Ditolak').length;

  const conditionBreakdown = ALL_CONDITIONS.map((condition) => {
    const count = items.filter((item) => item.condition === condition).length;
    const percentage = totalInfrastructures > 0 ? Math.round((count / totalInfrastructures) * 100) : 0;
    return { condition, count, percentage };
  });

  const monthMap = new Map();
  for (const inc of allIncidents) {
    const ym = String(inc.date || '').slice(0, 7);
    if (!ym) continue;
    const current = monthMap.get(ym) ?? {
      kerusakan: 0,
      perbaikan: 0,
      inspeksi: 0,
      total: 0,
    };
    if (inc.type === 'Kerusakan') current.kerusakan += 1;
    else if (inc.type === 'Perbaikan') current.perbaikan += 1;
    else current.inspeksi += 1;
    current.total += 1;
    monthMap.set(ym, current);
  }

  const verifiedProofIds = items
    .filter((item) => item.resolutionStatus === 'Selesai')
    .map((item) => item.id);

  const monthlyTrend = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, counts]) => ({
      month,
      label: formatMonthLabel(month),
      ...counts,
    }));

  const categoryDistribution = categories.map((category) => {
    const matching = items.filter((item) => item.category === category);
    return {
      category,
      count: matching.length,
      incidentCount: matching.reduce((sum, item) => sum + (item.incidents?.length || 0), 0),
    };
  });

  const districtMap = new Map();
  for (const item of items) {
    const current = districtMap.get(item.district) ?? {
      totalLocations: 0,
      recurringLocations: 0,
      damageIncidents: 0,
    };
    current.totalLocations += 1;
    if (isActiveRecurringLocation(item)) current.recurringLocations += 1;
    current.damageIncidents += getDamageIncidentCount(item);
    districtMap.set(item.district, current);
  }

  const districtHotspots = Array.from(districtMap.entries())
    .map(([district, data]) => ({ district, ...data }))
    .sort((a, b) => b.damageIncidents - a.damageIncidents);

  return {
    totalInfrastructures,
    totalIncidents,
    totalReports: reports.length,
    reports,
    pendingReports,
    inProgressReports,
    completedReports,
    rejectedReports,
    recurringCount,
    resolvedCount,
    verifiedProofIds,
    conditionBreakdown,
    monthlyTrend,
    categoryDistribution,
    districtHotspots,
  };
}
