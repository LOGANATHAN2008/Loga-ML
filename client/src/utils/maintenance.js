export function isMaintenanceActive(maintenanceMode) {
  if (!maintenanceMode || maintenanceMode.enabled !== true) return false;
  const now = Date.now();
  if (maintenanceMode.startsAt) {
    const startMs = new Date(maintenanceMode.startsAt).getTime();
    if (!Number.isNaN(startMs) && now < startMs) return false;
  }
  if (maintenanceMode.endsAt) {
    const endMs = new Date(maintenanceMode.endsAt).getTime();
    if (!Number.isNaN(endMs) && now > endMs) return false;
  }
  return true;
}
