import AsyncStorage from '@react-native-async-storage/async-storage';

const QUEUE_KEY = 'offline_sync_queue_v1';

export function isNetworkOfflineError(error) {
  if (!error) return false;
  if (!error.response) return true;
  const code = String(error.code || '');
  return code === 'ERR_NETWORK' || code === 'ECONNABORTED';
}

export async function getOfflineQueue() {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineAction(item) {
  const queue = await getOfflineQueue();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    created_at: new Date().toISOString(),
    ...item,
  };
  queue.push(entry);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return entry;
}

export async function syncOfflineQueue(installerService) {
  const queue = await getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      if (item.type === 'check_in') {
        await installerService.checkInJob(item.confirmationId, item.payload || {});
      } else if (item.type === 'job_status') {
        await installerService.updateJobStatus(item.confirmationId, item.payload);
      } else if (item.type === 'site_inspection') {
        await installerService.saveSiteInspection(item.confirmationId, item.payload);
      } else if (item.type === 'completion_report') {
        await installerService.saveCompletionReport(item.confirmationId, item.payload);
      } else if (item.type === 'evidence_upload') {
        const fd = new FormData();
        fd.append('file', item.file);
        fd.append('evidence_type', item.evidence_type || 'work_photo');
        if (item.stage) fd.append('stage', item.stage);
        if (item.category) fd.append('category', item.category);
        await installerService.uploadEvidence(item.confirmationId, fd);
      }
      synced += 1;
    } catch (err) {
      if (isNetworkOfflineError(err)) {
        remaining.push(item);
      } else {
        // Keep failed server validation items out of infinite retry or keep? Drop non-network errors after log
        remaining.push({ ...item, last_error: err?.response?.data?.message || 'Sync error' });
      }
    }
  }

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}
