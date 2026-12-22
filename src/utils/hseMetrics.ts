import { Incident, FactorySettings, HseMetrics, ShiftType, SeverityLevel } from '../types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function toAsciiDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  let gy = jy <= 979 ? 621 : 1600;
  const jyAdj = jy <= 979 ? jy : jy - 979;
  let days =
    365 * jyAdj +
    Math.floor(jyAdj / 33) * 8 +
    Math.floor(((jyAdj % 33) + 3) / 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  gy += 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  gy += Math.floor((days - 1) / 365);
  if (days > 365) days = (days - 1) % 365;

  let gd = days + 1;
  const isLeap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const monthDays = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 1;
  while (gm <= 12 && gd > monthDays[gm]) {
    gd -= monthDays[gm];
    gm++;
  }

  return [gy, gm, gd];
}

export const IRAN_TIMEZONE = 'Asia/Tehran';

export function getIranDateParts(date: Date = new Date()): {
  jy: number;
  jm: number;
  jd: number;
  hour: number;
  minute: number;
  second: number;
  weekday: string;
  monthName: string;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian', {
      timeZone: IRAN_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const jy = Number(parts.find((p) => p.type === 'year')?.value);
    const jm = Number(parts.find((p) => p.type === 'month')?.value);
    const jd = Number(parts.find((p) => p.type === 'day')?.value);
    const rawHour = Number(parts.find((p) => p.type === 'hour')?.value);
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value);
    const second = Number(parts.find((p) => p.type === 'second')?.value);

    const faFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      timeZone: IRAN_TIMEZONE,
      weekday: 'long',
      month: 'long',
    });
    const faParts = faFmt.formatToParts(date);
    const weekday = faParts.find((p) => p.type === 'weekday')?.value || '';
    const monthName = faParts.find((p) => p.type === 'month')?.value || '';

    if (Number.isFinite(jy) && Number.isFinite(jm) && Number.isFinite(jd)) {
      return { jy, jm, jd, hour, minute, second, weekday, monthName };
    }
  } catch {
    // Fallback below
  }
  return {
    jy: date.getFullYear(),
    jm: date.getMonth() + 1,
    jd: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
    weekday: '',
    monthName: '',
  };
}

export function getTodayJalaliDate(date: Date = new Date()): string {
  const { jy, jm, jd } = getIranDateParts(date);
  return `${String(jy).padStart(4, '0')}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
}

export function getCurrentIranTime(date: Date = new Date()): string {
  const { hour, minute } = getIranDateParts(date);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function getCurrentIranTimeWithSeconds(date: Date = new Date()): string {
  const { hour, minute, second } = getIranDateParts(date);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

export function getCurrentIranShift(date: Date = new Date()): ShiftType {
  const { hour } = getIranDateParts(date);
  if (hour >= 6 && hour < 14) return 'morning';
  if (hour >= 14 && hour < 22) return 'evening';
  return 'night';
}

export function getFullIranDateLabel(date: Date = new Date()): string {
  const { weekday, jd, monthName, jy } = getIranDateParts(date);
  const toFa = (n: number) => n.toLocaleString('fa-IR', { useGrouping: false });
  return `${weekday} ${toFa(jd)} ${monthName} ${toFa(jy)}`.trim();
}

export function parseDateStringToUtcMidnightMs(rawDate: string): number | null {
  const trimmed = (rawDate || '').trim();
  if (!trimmed) return null;
  const normalized = toAsciiDigits(trimmed).replace(/\s+/g, '');
  const match = normalized.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!match) return null;

  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;

  if (y >= 1300 && y <= 1500) {
    const [gy, gm, gd] = jalaliToGregorian(y, m, d);
    return Date.UTC(gy, gm - 1, gd);
  }
  if (y >= 1900 && y <= 2200) {
    return Date.UTC(y, m - 1, d);
  }
  return null;
}

export function getIranTodayUtcMidnightMs(date: Date = new Date()): number {
  const { jy, jm, jd } = getIranDateParts(date);
  if (jy >= 1300 && jy <= 1500) {
    const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
    return Date.UTC(gy, gm - 1, gd);
  }
  return Date.UTC(jy, jm - 1, jd);
}

function parseIncidentDateInfo(inc: Incident): { ms: number; label: string } | null {
  const rawDate = (inc.incidentGeneral?.incidentDate || inc.date || '').trim();
  if (rawDate) {
    const utcMs = parseDateStringToUtcMidnightMs(rawDate);
    if (utcMs !== null) {
      return {
        ms: utcMs,
        label: rawDate,
      };
    }
  }

  if (inc.createdAt) {
    const created = new Date(inc.createdAt);
    if (!Number.isNaN(created.getTime())) {
      return {
        ms: getIranTodayUtcMidnightMs(created),
        label: rawDate || getTodayJalaliDate(created),
      };
    }
  }

  return null;
}

export function calculateHseMetrics(incidents: Incident[], settings: FactorySettings): HseMetrics {
  const totalIncidents = incidents.length;
  
  // حوادث دارای غیبت کاری / روزهای استراحت
  const lostTimeIncidents = incidents.filter(inc => (Number(inc.hseSection?.lostWorkdays) || 0) > 0).length;
  
  const totalLostWorkdays = incidents.reduce((sum, inc) => {
    return sum + (Number(inc.hseSection?.lostWorkdays) || 0);
  }, 0);

  const manHours = Math.max(Number(settings.totalManHours) || 0, 1);
  const basis = settings.formulaBasis || 1000000;

  // ضریب تکرار حوادث (AFR: Accident Frequency Rate)
  const afr = Number(((totalIncidents * basis) / manHours).toFixed(2));

  // ضریب شدت حوادث (ASR: Accident Severity Rate)
  const asr = Number(((totalLostWorkdays * 1000) / manHours).toFixed(3));

  // شاخص فراوانی - شدت (FSI: Frequency Severity Index)
  const fsiRaw = Math.sqrt((afr * asr) / 1000);
  const fsi = Number(fsiRaw.toFixed(3));

  // نرخ شیوع حادثه بر اساس استاندارد ۲۰۰,۰۰۰ ساعت کاری OSHA
  const incidentRate = Number(((totalIncidents * 200000) / manHours).toFixed(2));

  // محاسبه وضعیت FSI
  let fsiStatus: 'ideal' | 'good' | 'moderate' | 'critical' = 'ideal';
  if (fsi >= 0.7) {
    fsiStatus = 'critical';
  } else if (fsi >= 0.3) {
    fsiStatus = 'moderate';
  } else if (fsi >= 0.1) {
    fsiStatus = 'good';
  } else {
    fsiStatus = 'ideal';
  }

  // تفکیک شیفت‌ها
  const byShift: Record<ShiftType, number> = {
    morning: 0,
    evening: 0,
    night: 0
  };

  // تفکیک نوع حادثه
  const byType: Record<string, number> = {
    superficial_injury: 0,
    contusion: 0,
    fracture: 0,
    cut: 0,
    burn: 0,
    other: 0
  };

  // تفکیک شدت
  const bySeverity: Record<SeverityLevel, number> = {
    minor: 0,
    moderate: 0,
    severe: 0,
    critical: 0
  };

  // تفکیک واحدها
  const byDepartment: Record<string, number> = {};
  settings.departments.forEach(dept => {
    byDepartment[dept] = 0;
  });

  incidents.forEach(inc => {
    if (byShift[inc.shift] !== undefined) {
      byShift[inc.shift]++;
    }
    
    if (bySeverity[inc.severity] !== undefined) {
      bySeverity[inc.severity]++;
    }

    const dept = inc.injuredPerson.department;
    if (dept) {
      byDepartment[dept] = (byDepartment[dept] || 0) + 1;
    }

    if (inc.incidentGeneral?.types) {
      inc.incidentGeneral.types.forEach(t => {
        if (byType[t] !== undefined) {
          byType[t]++;
        } else {
          byType[t] = 1;
        }
      });
    }
  });

  // محاسبه دقیق روزهای ایمن متوالی بر اساس تاریخ رسمی ایران (Asia/Tehran) یا تاریخ مرجع دستی کاربر
  const refOverrideMs = settings.referenceDate
    ? parseDateStringToUtcMidnightMs(settings.referenceDate)
    : null;
  const todayStart = refOverrideMs !== null ? refOverrideMs : getIranTodayUtcMidnightMs(new Date());

  let latestLti: { ms: number; label: string } | null = null;
  let latestAny: { ms: number; label: string } | null = null;

  incidents.forEach(inc => {
    const info = parseIncidentDateInfo(inc);
    if (!info) return;

    if (!latestAny || info.ms > latestAny.ms) {
      latestAny = info;
    }

    if ((Number(inc.hseSection?.lostWorkdays) || 0) > 0) {
      if (!latestLti || info.ms > latestLti.ms) {
        latestLti = info;
      }
    }
  });

  const hasLtiIncident = latestLti !== null;
  const safeDaysWithoutLTI = latestLti
    ? Math.max(0, Math.round((todayStart - (latestLti as { ms: number; label: string }).ms) / MS_PER_DAY))
    : 0;

  const safeDaysWithoutIncident = latestAny
    ? Math.max(0, Math.round((todayStart - (latestAny as { ms: number; label: string }).ms) / MS_PER_DAY))
    : null;

  return {
    totalIncidents,
    lostTimeIncidents,
    totalLostWorkdays,
    afr,
    asr,
    fsi,
    incidentRate,
    safeDaysWithoutLTI,
    hasLtiIncident,
    lastLtiDateLabel: latestLti ? (latestLti as { ms: number; label: string }).label : undefined,
    safeDaysWithoutIncident,
    lastIncidentDateLabel: latestAny ? (latestAny as { ms: number; label: string }).label : undefined,
    fsiStatus,
    byShift,
    byDepartment,
    byType,
    bySeverity
  };
}

export const INCIDENT_TYPE_LABELS: Record<string, string> = {
  superficial_injury: 'جراحت سطحی',
  contusion: 'ضرب دیدگی',
  fracture: 'شکستگی',
  cut: 'بریدگی',
  burn: 'سوختگی',
  other: 'سایر موارد'
};

export const SHIFT_LABELS: Record<ShiftType, { title: string; time: string; badgeColor: string }> = {
  morning: { title: 'شیفت ۱ (صبح)', time: '۰۶:۰۰ الی ۱۴:۰۰', badgeColor: 'bg-amber-100 text-amber-800 border-amber-300' },
  evening: { title: 'شیفت ۲ (عصر)', time: '۱۴:۰۰ الی ۲۲:۰۰', badgeColor: 'bg-blue-100 text-blue-800 border-blue-300' },
  night: { title: 'شیفت ۳ (شب)', time: '۲۲:۰۰ الی ۰۶:۰۰', badgeColor: 'bg-purple-100 text-purple-800 border-purple-300' }
};

export const SEVERITY_LABELS: Record<SeverityLevel, { label: string; color: string; bg: string }> = {
  minor: { label: 'خفیف (بدون نیاز به بستری)', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-300' },
  moderate: { label: 'متوسط (درمانگاهی/پانسمان)', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-300' },
  severe: { label: 'شدید (ارجاع به بیمارستان)', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-300' },
  critical: { label: 'بحرانی (خطر جانی/نقص عضو)', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-300' }
};
