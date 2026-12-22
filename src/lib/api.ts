import type { FactorySettings, Incident, NotificationItem, PersonnelRecord, UserProfile } from '../types';

export function getBaseUrl(): string {
  const raw = import.meta.env.BASE_URL || '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function buildApiUrl(endpoint: string): string {
  const base = getBaseUrl();
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  return `${base}${cleanEndpoint}`;
}

async function apiRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = buildApiUrl(endpoint);
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    let errorMessage = 'خطا در ارتباط با سرور';
    try {
      const data = (await response.json()) as { error?: string };
      if (data?.error) {
        errorMessage = data.error;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as T;
}

export async function checkServerHealth(): Promise<{
  status: string;
  records: number;
  basePath: string;
  timestamp: string;
}> {
  return apiRequest('api/health');
}

export async function fetchIncidents(): Promise<Incident[]> {
  return apiRequest<Incident[]>('api/incidents');
}

export async function fetchIncidentById(id: string): Promise<Incident> {
  return apiRequest<Incident>(`api/incidents/${encodeURIComponent(id)}`);
}

export async function createIncidentApi(incident: Incident): Promise<Incident> {
  return apiRequest<Incident>('api/incidents', {
    method: 'POST',
    body: JSON.stringify(incident),
  });
}

export async function updateIncidentApi(id: string, incident: Incident): Promise<Incident> {
  return apiRequest<Incident>(`api/incidents/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(incident),
  });
}

export async function deleteIncidentApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `api/incidents/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function bulkDeleteIncidentsApi(
  ids: string[]
): Promise<{ deletedCount: number; remainingCount: number }> {
  return apiRequest<{ deletedCount: number; remainingCount: number }>(
    'api/incidents/bulk-delete',
    {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }
  );
}

export async function resetIncidentsApi(): Promise<{
  message: string;
  incidents: Incident[];
}> {
  return apiRequest<{ message: string; incidents: Incident[] }>(
    'api/incidents/reset',
    {
      method: 'POST',
    }
  );
}

export async function exportIncidentsJsonApi(): Promise<{
  exportedAt: string;
  total: number;
  incidents: Incident[];
}> {
  return apiRequest('api/incidents/export');
}

export async function fetchSettingsApi(): Promise<FactorySettings> {
  return apiRequest<FactorySettings>('api/settings');
}

export async function saveSettingsApi(settings: FactorySettings): Promise<FactorySettings> {
  return apiRequest<FactorySettings>('api/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

export async function fetchUsersApi(): Promise<UserProfile[]> {
  return apiRequest<UserProfile[]>('api/users');
}

export async function saveUserApi(user: UserProfile): Promise<UserProfile> {
  return apiRequest<UserProfile>('api/users', {
    method: 'POST',
    body: JSON.stringify(user),
  });
}

export async function deleteUserApi(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`api/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchPersonnelApi(): Promise<PersonnelRecord[]> {
  return apiRequest<PersonnelRecord[]>('api/personnel');
}

export async function importPersonnelBulkApi(payload: {
  records: PersonnelRecord[];
  mode: 'merge' | 'replace';
  syncDepartments: boolean;
  syncTotalWorkers: boolean;
}): Promise<{
  imported: number;
  total: number;
  addedDepartments: string[];
  settings: FactorySettings;
  personnel: PersonnelRecord[];
}> {
  return apiRequest('api/personnel/import', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function savePersonnelApi(record: PersonnelRecord): Promise<PersonnelRecord> {
  return apiRequest<PersonnelRecord>('api/personnel', {
    method: 'POST',
    body: JSON.stringify(record),
  });
}

export async function deletePersonnelApi(code: string): Promise<{ deleted: boolean; personnelCode: string }> {
  return apiRequest<{ deleted: boolean; personnelCode: string }>(
    `api/personnel/${encodeURIComponent(code)}`,
    { method: 'DELETE' }
  );
}

export async function fetchNotificationsApi(): Promise<NotificationItem[]> {
  return apiRequest<NotificationItem[]>('api/notifications');
}

export async function createNotificationApi(
  notification: NotificationItem
): Promise<NotificationItem> {
  return apiRequest<NotificationItem>('api/notifications', {
    method: 'POST',
    body: JSON.stringify(notification),
  });
}

export async function markNotificationReadApi(id: string): Promise<void> {
  await apiRequest(`api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'POST',
  });
}

export async function markAllNotificationsReadApi(): Promise<void> {
  await apiRequest('api/notifications/read-all', {
    method: 'POST',
  });
}
