import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  FactorySettings,
  Incident,
  IncidentCategory,
  NotificationItem,
  PersonnelRecord,
  SeverityLevel,
  ShiftType,
  UserProfile,
} from '../src/types/index.ts';
import { INITIAL_INCIDENTS } from '../src/data/initialIncidents.ts';
import { INITIAL_PERSONNEL } from '../src/data/initialPersonnel.ts';
import {
  COMPANY_DEPARTMENTS_FROM_PDF,
  INITIAL_NOTIFICATIONS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
  ROTATING_SAFETY_OFFICERS,
} from '../src/data/initialData.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'accidents.db');

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (!dbInstance) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    dbInstance = new DatabaseSync(DB_PATH, { timeout: 5000 });
    dbInstance.exec('PRAGMA journal_mode = WAL;');
    dbInstance.exec('PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}

interface IncidentRow {
  id: string;
  date: string;
  time: string;
  location: string;
  zone: string;
  incidentType: string;
  severity: string;
  description: string;
  injuredPersonnel: string;
  witnessNames: string;
  rootCause: string;
  correctiveActions: string;
  preventiveActions: string;
  status: string;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
  payload: string;
}

function normalizeSeverity(val: unknown): SeverityLevel {
  if (val === 'minor' || val === 'moderate' || val === 'severe' || val === 'critical') {
    return val;
  }
  return 'minor';
}

function normalizeShift(val: unknown): ShiftType {
  if (val === 'morning' || val === 'evening' || val === 'night') {
    return val;
  }
  return 'morning';
}

function normalizeHseStatus(val: unknown): 'under_review' | 'closed' | 'referred_hospital' {
  if (val === 'under_review' || val === 'closed' || val === 'referred_hospital') {
    return val;
  }
  return 'under_review';
}

function normalizeIncidentInput(
  raw: Partial<Incident>,
  existing?: Incident
): { flat: Omit<IncidentRow, 'payload'>; full: Incident } {
  const nowIso = new Date().toISOString();
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : existing?.id || `INC-1403-${Math.floor(100 + Math.random() * 900)}`;

  const injuredPerson = {
    fullName:
      raw.injuredPerson?.fullName ??
      (typeof raw.injuredPersonnel === 'string' ? raw.injuredPersonnel : '') ??
      existing?.injuredPerson.fullName ??
      'نامشخص',
    department:
      raw.injuredPerson?.department ??
      (typeof raw.zone === 'string' ? raw.zone : '') ??
      existing?.injuredPerson.department ??
      'خط نورد گرم مقاطع',
    personnelCode:
      raw.injuredPerson?.personnelCode ?? existing?.injuredPerson.personnelCode ?? '—',
    jobTitle: raw.injuredPerson?.jobTitle ?? existing?.injuredPerson.jobTitle ?? '',
  };

  const rawTypes: IncidentCategory[] = Array.isArray(raw.incidentGeneral?.types)
    ? (raw.incidentGeneral.types as IncidentCategory[])
    : typeof raw.incidentType === 'string' && raw.incidentType.trim()
      ? (raw.incidentType
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean) as IncidentCategory[])
      : existing?.incidentGeneral.types || ['superficial_injury'];

  const date =
    raw.incidentGeneral?.incidentDate ??
    (typeof raw.date === 'string' ? raw.date : undefined) ??
    existing?.incidentGeneral.incidentDate ??
    existing?.date ??
    new Date().toLocaleDateString('fa-IR');

  const time =
    raw.incidentGeneral?.incidentTime ??
    (typeof raw.time === 'string' ? raw.time : undefined) ??
    existing?.incidentGeneral.incidentTime ??
    existing?.time ??
    new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

  const location =
    raw.incidentGeneral?.exactLocation ??
    (typeof raw.location === 'string' ? raw.location : undefined) ??
    existing?.incidentGeneral.exactLocation ??
    existing?.location ??
    '';

  const description =
    raw.incidentGeneral?.description ??
    (typeof raw.description === 'string' ? raw.description : undefined) ??
    existing?.incidentGeneral.description ??
    existing?.description ??
    '';

  const witnessNames =
    raw.incidentGeneral?.witnesses ??
    (typeof raw.witnessNames === 'string' ? raw.witnessNames : undefined) ??
    existing?.incidentGeneral.witnesses ??
    existing?.witnessNames ??
    '';

  const incidentGeneral = {
    types: rawTypes,
    otherExplanation:
      raw.incidentGeneral?.otherExplanation ?? existing?.incidentGeneral.otherExplanation ?? '',
    bodyPart: raw.incidentGeneral?.bodyPart ?? existing?.incidentGeneral.bodyPart ?? '',
    ppeUsed: raw.incidentGeneral?.ppeUsed ?? existing?.incidentGeneral.ppeUsed ?? '',
    witnesses: witnessNames,
    incidentDate: date,
    incidentTime: time,
    formCompletionDateTime:
      raw.incidentGeneral?.formCompletionDateTime ??
      existing?.incidentGeneral.formCompletionDateTime ??
      `${date} ساعت ${time}`,
    exactLocation: location,
    description,
  };

  const supervisorSection = {
    fullName:
      raw.supervisorSection?.fullName ?? existing?.supervisorSection.fullName ?? '',
    phone: raw.supervisorSection?.phone ?? existing?.supervisorSection.phone ?? '',
    unit:
      raw.supervisorSection?.unit ??
      existing?.supervisorSection.unit ??
      injuredPerson.department,
    organizationalRole:
      raw.supervisorSection?.organizationalRole ??
      existing?.supervisorSection.organizationalRole ??
      'سرپرست واحد',
    date: raw.supervisorSection?.date ?? existing?.supervisorSection.date ?? date,
    signature:
      raw.supervisorSection?.signature ??
      existing?.supervisorSection.signature ??
      'در انتظار امضا',
    signedAt: raw.supervisorSection?.signedAt ?? existing?.supervisorSection.signedAt,
    isSigned:
      raw.supervisorSection?.isSigned ?? existing?.supervisorSection.isSigned ?? false,
    notes:
      raw.supervisorSection?.notes ??
      (typeof raw.preventiveActions === 'string' ? raw.preventiveActions : undefined) ??
      existing?.supervisorSection.notes ??
      '',
  };

  const status = normalizeHseStatus(
    raw.hseSection?.status ?? raw.status ?? existing?.hseSection.status
  );

  const hseSection = {
    clinicActions:
      raw.hseSection?.clinicActions ??
      (typeof raw.correctiveActions === 'string' ? raw.correctiveActions : undefined) ??
      existing?.hseSection.clinicActions ??
      '',
    lostWorkdays:
      raw.hseSection?.lostWorkdays !== undefined
        ? Number(raw.hseSection.lostWorkdays) || 0
        : existing?.hseSection.lostWorkdays ?? 0,
    hseOfficerName:
      raw.hseSection?.hseOfficerName ??
      existing?.hseSection.hseOfficerName ??
      'مهندس حمید رفیعیان',
    hseRegistrationDate:
      raw.hseSection?.hseRegistrationDate ??
      existing?.hseSection.hseRegistrationDate ??
      date,
    status,
    followUpActions:
      raw.hseSection?.followUpActions ?? existing?.hseSection.followUpActions,
  };

  const shift = normalizeShift(raw.shift ?? existing?.shift);
  const severity = normalizeSeverity(raw.severity ?? existing?.severity);
  const shiftOfficerName =
    raw.shiftOfficerName ??
    (typeof raw.reportedBy === 'string' ? raw.reportedBy : undefined) ??
    existing?.shiftOfficerName ??
    'مهندس ایمنی و بهداشت شیفت';

  const zone =
    (typeof raw.zone === 'string' ? raw.zone : undefined) ??
    injuredPerson.department ??
    existing?.zone ??
    '';

  const injuredPersonnel =
    (typeof raw.injuredPersonnel === 'string' ? raw.injuredPersonnel : undefined) ??
    (injuredPerson.personnelCode && injuredPerson.personnelCode !== '—'
      ? `${injuredPerson.fullName} (کد ${injuredPerson.personnelCode})`
      : injuredPerson.fullName);

  const incidentType =
    (typeof raw.incidentType === 'string' ? raw.incidentType : undefined) ??
    rawTypes.join(', ');

  const rootCause =
    (typeof raw.rootCause === 'string' ? raw.rootCause : undefined) ??
    existing?.rootCause ??
    supervisorSection.notes ??
    '';

  const correctiveActions =
    (typeof raw.correctiveActions === 'string' ? raw.correctiveActions : undefined) ??
    existing?.correctiveActions ??
    hseSection.clinicActions ??
    '';

  const preventiveActions =
    (typeof raw.preventiveActions === 'string' ? raw.preventiveActions : undefined) ??
    existing?.preventiveActions ??
    supervisorSection.notes ??
    '';

  const reportedBy =
    (typeof raw.reportedBy === 'string' ? raw.reportedBy : undefined) ??
    shiftOfficerName;

  const createdAt = existing?.createdAt || (typeof raw.createdAt === 'string' ? raw.createdAt : nowIso);
  const updatedAt = nowIso;

  const full: Incident = {
    id,
    formCode: raw.formCode || existing?.formCode || 'F-HS-07-00',
    shift,
    shiftOfficerName,
    shiftOfficerId: raw.shiftOfficerId || existing?.shiftOfficerId || 'system',
    severity,
    isEmergency:
      typeof raw.isEmergency === 'boolean'
        ? raw.isEmergency
        : existing?.isEmergency ?? severity === 'critical',
    injuredPerson,
    incidentGeneral,
    supervisorSection,
    hseSection,
    date,
    time,
    location,
    zone,
    incidentType,
    description,
    injuredPersonnel,
    witnessNames,
    rootCause,
    correctiveActions,
    preventiveActions,
    status,
    reportedBy,
    createdAt,
    updatedAt,
  };

  return {
    flat: {
      id,
      date,
      time,
      location,
      zone,
      incidentType,
      severity,
      description,
      injuredPersonnel,
      witnessNames,
      rootCause,
      correctiveActions,
      preventiveActions,
      status,
      reportedBy,
      createdAt,
      updatedAt,
    },
    full,
  };
}

function rowToIncident(row: IncidentRow): Incident {
  if (row.payload) {
    try {
      const parsed = JSON.parse(row.payload) as Incident;
      return {
        ...parsed,
        id: row.id,
        date: row.date,
        time: row.time,
        location: row.location,
        zone: row.zone,
        incidentType: row.incidentType,
        severity: normalizeSeverity(row.severity),
        description: row.description,
        injuredPersonnel: row.injuredPersonnel,
        witnessNames: row.witnessNames,
        rootCause: row.rootCause,
        correctiveActions: row.correctiveActions,
        preventiveActions: row.preventiveActions,
        status: row.status,
        reportedBy: row.reportedBy,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    } catch {
      // Fallback to reconstructing from flat columns
    }
  }

  return normalizeIncidentInput({
    id: row.id,
    date: row.date,
    time: row.time,
    location: row.location,
    zone: row.zone,
    incidentType: row.incidentType,
    severity: normalizeSeverity(row.severity),
    description: row.description,
    injuredPersonnel: row.injuredPersonnel,
    witnessNames: row.witnessNames,
    rootCause: row.rootCause,
    correctiveActions: row.correctiveActions,
    preventiveActions: row.preventiveActions,
    status: row.status,
    reportedBy: row.reportedBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }).full;
}

function insertIncidentInternal(
  db: DatabaseSync,
  raw: Partial<Incident>
): Incident {
  const { flat, full } = normalizeIncidentInput(raw);
  const stmt = db.prepare(`
    INSERT INTO incidents (
      id, date, time, location, zone, incidentType, severity,
      description, injuredPersonnel, witnessNames, rootCause,
      correctiveActions, preventiveActions, status, reportedBy,
      createdAt, updatedAt, payload
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    flat.id,
    flat.date,
    flat.time,
    flat.location,
    flat.zone,
    flat.incidentType,
    flat.severity,
    flat.description,
    flat.injuredPersonnel,
    flat.witnessNames,
    flat.rootCause,
    flat.correctiveActions,
    flat.preventiveActions,
    flat.status,
    flat.reportedBy,
    flat.createdAt,
    flat.updatedAt,
    JSON.stringify(full)
  );

  return full;
}

export function initDatabase(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      location TEXT NOT NULL,
      zone TEXT NOT NULL,
      incidentType TEXT NOT NULL,
      severity TEXT NOT NULL,
      description TEXT NOT NULL,
      injuredPersonnel TEXT NOT NULL,
      witnessNames TEXT NOT NULL,
      rootCause TEXT NOT NULL,
      correctiveActions TEXT NOT NULL,
      preventiveActions TEXT NOT NULL,
      status TEXT NOT NULL,
      reportedBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      payload TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_users (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_notifications (
      id TEXT PRIMARY KEY,
      incidentId TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      department TEXT NOT NULL,
      severity TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      isRead INTEGER NOT NULL DEFAULT 0,
      targetRole TEXT NOT NULL,
      targetUnit TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS personnel (
      personnelCode TEXT PRIMARY KEY,
      fullName TEXT NOT NULL,
      nationalId TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL,
      startDate TEXT NOT NULL DEFAULT '',
      updatedAt TEXT NOT NULL
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS count FROM incidents').get() as {
    count: number;
  };
  if (countRow.count === 0) {
    db.exec('BEGIN');
    try {
      for (const item of INITIAL_INCIDENTS) {
        insertIncidentInternal(db, item);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  const settingsRow = db
    .prepare('SELECT value FROM app_settings WHERE key = ?')
    .get('factory_settings') as { value: string } | undefined;
  if (!settingsRow) {
    db.prepare(
      'INSERT INTO app_settings (key, value, updatedAt) VALUES (?, ?, ?)'
    ).run('factory_settings', JSON.stringify(INITIAL_SETTINGS), new Date().toISOString());
  } else {
    try {
      const existingSettings = JSON.parse(settingsRow.value) as FactorySettings;
      const existingDepts = Array.isArray(existingSettings.departments)
        ? existingSettings.departments
        : [];
      const mergedDepts = Array.from(new Set([...COMPANY_DEPARTMENTS_FROM_PDF, ...existingDepts]));
      const needsDeptSync = mergedDepts.length !== existingDepts.length;
      const needsRotatingSync = existingSettings.shifts?.rotatingMode === undefined;

      if (needsDeptSync || needsRotatingSync) {
        const updatedSettings: FactorySettings = {
          ...existingSettings,
          departments: mergedDepts,
          shifts: {
            ...existingSettings.shifts,
            rotatingMode: existingSettings.shifts?.rotatingMode ?? true,
            rotatingOfficers:
              Array.isArray(existingSettings.shifts?.rotatingOfficers) &&
              existingSettings.shifts.rotatingOfficers.length > 0
                ? existingSettings.shifts.rotatingOfficers
                : ROTATING_SAFETY_OFFICERS,
            morning: {
              ...existingSettings.shifts.morning,
              officer:
                existingSettings.shifts.morning.officer === 'مهندس رضایی'
                  ? 'سعید شفیعی'
                  : existingSettings.shifts.morning.officer,
            },
            evening: {
              ...existingSettings.shifts.evening,
              officer:
                existingSettings.shifts.evening.officer === 'مهندس کریمی'
                  ? 'مهدی احمدی'
                  : existingSettings.shifts.evening.officer,
            },
            night: {
              ...existingSettings.shifts.night,
              officer:
                existingSettings.shifts.night.officer === 'مهندس عباسی'
                  ? 'محمد مونسان'
                  : existingSettings.shifts.night.officer,
            },
          },
        };
        db.prepare(
          'UPDATE app_settings SET value = ?, updatedAt = ? WHERE key = ?'
        ).run(JSON.stringify(updatedSettings), new Date().toISOString(), 'factory_settings');
      }
    } catch {
      // Ignore malformed settings JSON
    }
  }

  const usersCount = db.prepare('SELECT COUNT(*) AS count FROM app_users').get() as {
    count: number;
  };
  if (usersCount.count === 0) {
    const insertUser = db.prepare('INSERT INTO app_users (id, payload) VALUES (?, ?)');
    for (const user of INITIAL_USERS) {
      insertUser.run(user.id, JSON.stringify(user));
    }
  } else {
    // Migrate old placeholder safety officer accounts to the 3 real rotating officers from PDF
    const oldOfficerIds = ['user-officer-morning', 'user-officer-evening', 'user-officer-night'];
    const existingOld = db
      .prepare(`SELECT id FROM app_users WHERE id IN (?, ?, ?)`)
      .all(...oldOfficerIds) as Array<{ id: string }>;
    if (existingOld.length > 0) {
      const delStmt = db.prepare('DELETE FROM app_users WHERE id = ?');
      const upsertStmt = db.prepare(
        'INSERT INTO app_users (id, payload) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload'
      );
      for (const old of existingOld) {
        delStmt.run(old.id);
      }
      for (const realUser of INITIAL_USERS.filter((u) => u.role === 'safety_officer' || u.id === 'user-hse-head')) {
        upsertStmt.run(realUser.id, JSON.stringify(realUser));
      }
    }
  }

  const personnelCount = db.prepare('SELECT COUNT(*) AS count FROM personnel').get() as {
    count: number;
  };
  // در صورتی که جدول خالی باشد یا فقط ۴ رکورد اولیه ایمنی و بهداشت ثبت شده باشد، کل لیست رسمی پرسنل کارخانه درج می‌شود
  if (personnelCount.count <= 4) {
    const nowIso = new Date().toISOString();
    const insertPerson = db.prepare(`
      INSERT INTO personnel (
        personnelCode, fullName, nationalId, phone, department, startDate, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(personnelCode) DO UPDATE SET
        fullName = excluded.fullName,
        nationalId = excluded.nationalId,
        phone = excluded.phone,
        department = excluded.department,
        startDate = CASE WHEN excluded.startDate != '' THEN excluded.startDate ELSE personnel.startDate END,
        updatedAt = excluded.updatedAt
    `);
    db.exec('BEGIN');
    try {
      for (const p of INITIAL_PERSONNEL) {
        insertPerson.run(
          p.personnelCode,
          p.fullName,
          p.nationalId || '',
          p.phone || '',
          p.department,
          p.startDate || '',
          nowIso
        );
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    // همگام‌سازی تعداد کل پرسنل در تنظیمات اگر روی مقدار قدیمی بود
    const currentSettingsRow = db
      .prepare('SELECT value FROM app_settings WHERE key = ?')
      .get('factory_settings') as { value: string } | undefined;
    if (currentSettingsRow) {
      try {
        const parsedSettings = JSON.parse(currentSettingsRow.value) as FactorySettings;
        if (!parsedSettings.totalWorkers || parsedSettings.totalWorkers <= 263 || parsedSettings.totalWorkers === 300) {
          parsedSettings.totalWorkers = INITIAL_PERSONNEL.length;
          db.prepare('UPDATE app_settings SET value = ?, updatedAt = ? WHERE key = ?').run(
            JSON.stringify(parsedSettings),
            nowIso,
            'factory_settings'
          );
        }
      } catch {
        // Ignore malformed settings JSON
      }
    }
  }

  const notifsCount = db
    .prepare('SELECT COUNT(*) AS count FROM app_notifications')
    .get() as { count: number };
  if (notifsCount.count === 0) {
    const insertNotif = db.prepare(`
      INSERT INTO app_notifications (
        id, incidentId, title, message, department, severity,
        timestamp, isRead, targetRole, targetUnit, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const n of INITIAL_NOTIFICATIONS) {
      insertNotif.run(
        n.id,
        n.incidentId,
        n.title,
        n.message,
        n.department,
        n.severity,
        n.timestamp,
        n.isRead ? 1 : 0,
        n.targetRole,
        n.targetUnit || '',
        new Date().toISOString()
      );
    }
  }
}

export function getIncidentsCount(): number {
  const db = getDb();
  const row = db.prepare('SELECT COUNT(*) AS count FROM incidents').get() as {
    count: number;
  };
  return row.count;
}

export function getAllIncidents(): Incident[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM incidents ORDER BY createdAt DESC, rowid DESC')
    .all() as unknown as IncidentRow[];
  return rows.map(rowToIncident);
}

export function getIncidentById(id: string): Incident | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM incidents WHERE id = ?')
    .get(id) as unknown as IncidentRow | undefined;
  return row ? rowToIncident(row) : null;
}

export function createIncident(
  data: Partial<Incident>
): Incident {
  const db = getDb();
  return insertIncidentInternal(db, data);
}

export function updateIncident(
  id: string,
  data: Partial<Incident>
): Incident | null {
  const db = getDb();
  const existing = getIncidentById(id);
  if (!existing) {
    return null;
  }

  const { flat, full } = normalizeIncidentInput({ ...data, id }, existing);
  const stmt = db.prepare(`
    UPDATE incidents SET
      date = ?,
      time = ?,
      location = ?,
      zone = ?,
      incidentType = ?,
      severity = ?,
      description = ?,
      injuredPersonnel = ?,
      witnessNames = ?,
      rootCause = ?,
      correctiveActions = ?,
      preventiveActions = ?,
      status = ?,
      reportedBy = ?,
      updatedAt = ?,
      payload = ?
    WHERE id = ?
  `);

  stmt.run(
    flat.date,
    flat.time,
    flat.location,
    flat.zone,
    flat.incidentType,
    flat.severity,
    flat.description,
    flat.injuredPersonnel,
    flat.witnessNames,
    flat.rootCause,
    flat.correctiveActions,
    flat.preventiveActions,
    flat.status,
    flat.reportedBy,
    flat.updatedAt,
    JSON.stringify(full),
    id
  );

  return full;
}

export function deleteIncident(id: string): boolean {
  const db = getDb();
  const result = db.prepare('DELETE FROM incidents WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

export function bulkDeleteIncidents(ids: string[]): number {
  const cleanIds = ids.filter((id) => typeof id === 'string' && id.trim().length > 0);
  if (cleanIds.length === 0) {
    return 0;
  }

  const db = getDb();
  const stmt = db.prepare('DELETE FROM incidents WHERE id = ?');
  let deleted = 0;

  db.exec('BEGIN');
  try {
    for (const id of cleanIds) {
      const res = stmt.run(id.trim());
      deleted += Number(res.changes);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return deleted;
}

export function resetDatabaseToInitial(): Incident[] {
  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM incidents').run();
    for (const item of INITIAL_INCIDENTS) {
      insertIncidentInternal(db, item);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return getAllIncidents();
}

export function exportIncidents(): Incident[] {
  return getAllIncidents();
}

// --- Settings, Users & Notifications helpers (No localStorage needed on client) ---

export function getSettings(): FactorySettings {
  const db = getDb();
  const row = db
    .prepare('SELECT value FROM app_settings WHERE key = ?')
    .get('factory_settings') as { value: string } | undefined;
  if (!row) return INITIAL_SETTINGS;
  try {
    return JSON.parse(row.value) as FactorySettings;
  } catch {
    return INITIAL_SETTINGS;
  }
}

export function saveSettings(settings: FactorySettings): FactorySettings {
  const db = getDb();
  db.prepare(
    `INSERT INTO app_settings (key, value, updatedAt) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt`
  ).run('factory_settings', JSON.stringify(settings), new Date().toISOString());
  return settings;
}

export function getUsers(): UserProfile[] {
  const db = getDb();
  const rows = db.prepare('SELECT payload FROM app_users').all() as { payload: string }[];
  return rows.map((r) => JSON.parse(r.payload) as UserProfile);
}

export function upsertUser(user: UserProfile): UserProfile {
  const db = getDb();
  db.prepare(`
    INSERT INTO app_users (id, payload) VALUES (?, ?)
    ON CONFLICT(id) DO UPDATE SET payload = excluded.payload
  `).run(user.id, JSON.stringify(user));
  return user;
}

export function deleteUser(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM app_users WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function getNotifications(): NotificationItem[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM app_notifications ORDER BY createdAt DESC, rowid DESC')
    .all() as Array<{
      id: string;
      incidentId: string;
      title: string;
      message: string;
      department: string;
      severity: string;
      timestamp: string;
      isRead: number;
      targetRole: string;
      targetUnit: string;
    }>;

  return rows.map((r) => ({
    id: r.id,
    incidentId: r.incidentId,
    title: r.title,
    message: r.message,
    department: r.department,
    severity: normalizeSeverity(r.severity),
    timestamp: r.timestamp,
    isRead: Boolean(r.isRead),
    targetRole: r.targetRole as NotificationItem['targetRole'],
    targetUnit: r.targetUnit || undefined,
  }));
}

export function createNotification(notif: NotificationItem): NotificationItem {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO app_notifications (
      id, incidentId, title, message, department, severity,
      timestamp, isRead, targetRole, targetUnit, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    notif.id,
    notif.incidentId,
    notif.title,
    notif.message,
    notif.department,
    notif.severity,
    notif.timestamp,
    notif.isRead ? 1 : 0,
    notif.targetRole,
    notif.targetUnit || '',
    new Date().toISOString()
  );
  return notif;
}

export function markNotificationAsRead(id: string): void {
  const db = getDb();
  db.prepare('UPDATE app_notifications SET isRead = 1 WHERE id = ?').run(id);
}

export function markAllNotificationsAsRead(): void {
  const db = getDb();
  db.prepare('UPDATE app_notifications SET isRead = 1').run();
}

// --- Personnel Directory & Excel Bulk Import helpers ---

export function getAllPersonnel(): PersonnelRecord[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT personnelCode, fullName, nationalId, phone, department, startDate, updatedAt FROM personnel ORDER BY CAST(personnelCode AS INTEGER) ASC, personnelCode ASC')
    .all() as unknown as PersonnelRecord[];
  return rows;
}

export function getPersonnelCount(): number {
  const db = getDb();
  const row = db.prepare('SELECT COUNT(*) AS count FROM personnel').get() as { count: number };
  return row.count;
}

export function upsertPersonnel(record: PersonnelRecord): PersonnelRecord {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const clean: PersonnelRecord = {
    personnelCode: String(record.personnelCode || '').trim(),
    fullName: String(record.fullName || '').trim(),
    nationalId: String(record.nationalId || '').trim(),
    phone: String(record.phone || '').trim(),
    department: String(record.department || 'نامشخص').trim(),
    startDate: String(record.startDate || '').trim(),
    updatedAt: nowIso,
  };

  db.prepare(`
    INSERT INTO personnel (personnelCode, fullName, nationalId, phone, department, startDate, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(personnelCode) DO UPDATE SET
      fullName = excluded.fullName,
      nationalId = excluded.nationalId,
      phone = excluded.phone,
      department = excluded.department,
      startDate = excluded.startDate,
      updatedAt = excluded.updatedAt
  `).run(
    clean.personnelCode,
    clean.fullName,
    clean.nationalId || '',
    clean.phone || '',
    clean.department,
    clean.startDate || '',
    nowIso
  );

  return clean;
}

export function deletePersonnel(personnelCode: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM personnel WHERE personnelCode = ?').run(personnelCode);
  return Number(res.changes) > 0;
}

export function importPersonnelBulk(
  records: PersonnelRecord[],
  mode: 'merge' | 'replace' = 'merge',
  syncDepartments = true,
  syncTotalWorkers = true
): {
  imported: number;
  total: number;
  addedDepartments: string[];
  settings: FactorySettings;
} {
  const db = getDb();
  const nowIso = new Date().toISOString();

  const validRecords = records
    .map((r) => ({
      personnelCode: String(r.personnelCode || '').trim(),
      fullName: String(r.fullName || '').trim(),
      nationalId: String(r.nationalId || '').trim(),
      phone: String(r.phone || '').trim(),
      department: String(r.department || 'سایر').trim(),
      startDate: String(r.startDate || '').trim(),
    }))
    .filter((r) => r.personnelCode.length > 0 && r.fullName.length > 0);

  db.exec('BEGIN');
  try {
    if (mode === 'replace') {
      db.prepare('DELETE FROM personnel').run();
    }

    const stmt = db.prepare(`
      INSERT INTO personnel (personnelCode, fullName, nationalId, phone, department, startDate, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(personnelCode) DO UPDATE SET
        fullName = excluded.fullName,
        nationalId = excluded.nationalId,
        phone = excluded.phone,
        department = excluded.department,
        startDate = excluded.startDate,
        updatedAt = excluded.updatedAt
    `);

    for (const r of validRecords) {
      stmt.run(
        r.personnelCode,
        r.fullName,
        r.nationalId,
        r.phone,
        r.department,
        r.startDate,
        nowIso
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  const total = getPersonnelCount();
  const currentSettings = getSettings();
  const addedDepartments: string[] = [];

  if (syncDepartments || syncTotalWorkers) {
    const existingSet = new Set(currentSettings.departments || []);
    const nextDepartments = [...(currentSettings.departments || [])];

    if (syncDepartments) {
      for (const r of validRecords) {
        if (r.department && r.department !== 'سایر' && !existingSet.has(r.department)) {
          existingSet.add(r.department);
          nextDepartments.push(r.department);
          addedDepartments.push(r.department);
        }
      }
    }

    const updatedSettings: FactorySettings = {
      ...currentSettings,
      departments: syncDepartments ? nextDepartments : currentSettings.departments,
      totalWorkers: syncTotalWorkers && total > 0 ? total : currentSettings.totalWorkers,
    };
    saveSettings(updatedSettings);

    return {
      imported: validRecords.length,
      total,
      addedDepartments,
      settings: updatedSettings,
    };
  }

  return {
    imported: validRecords.length,
    total,
    addedDepartments,
    settings: currentSettings,
  };
}

