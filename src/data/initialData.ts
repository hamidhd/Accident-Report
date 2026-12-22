import type { FactorySettings, UserProfile, NotificationItem } from '../types';
import { INITIAL_INCIDENTS } from './initialIncidents';

export { INITIAL_INCIDENTS };

export const COMPANY_DEPARTMENTS_FROM_PDF: string[] = [
  'تولید گالوانیزه',
  'تولید گالوانیزه و رنگی',
  'تولید نورد سرد',
  'تولید اسید شویی',
  'تولید نورد سرد و اسید شویی',
  'انبار مواد اولیه و محصول',
  'انبار قطعات',
  'برش',
  'بسته بندی',
  'برش و بسته بندی',
  'تاسیسات',
  'برق',
  'الکترونیک',
  'هیدرولیک',
  'تعمیرات',
  'نگهداری و تعمیرات',
  'ماشین سازی',
  'CNC سنگ',
  'جوشکاری',
  'نقاشی',
  'کالیبراسیون',
  'کنترل کیفیت',
  'تضمین کیفیت',
  'آزمایشگاه',
  'بازرسی',
  'فنی و مهندسی',
  'تحقیق و توسعه',
  'آمار و برنامه ریزی',
  'بهره برداری',
  'ایمنی و بهداشت',
  'لیفتراک',
  'انتظامات',
  'خدمات',
  'آشپزخانه',
  'انفورماتیک',
  'اداری',
  'آموزش',
  'مالی و صندوق',
  'فروش',
  'بازرگانی',
  'دفتر مدیریت',
  'مدیر فنی',
  'مدیریت کارخانه',
  'مدیران اجرایی و مشاوران',
  'مدیرعامل شرکت دانیال استیل'
];

export const ROTATING_SAFETY_OFFICERS: string[] = [
  'سعید شفیعی',
  'مهدی احمدی',
  'محمد مونسان'
];

export const INITIAL_SETTINGS: FactorySettings = {
  factoryName: 'کارخانه دانیال استیل',
  companyName: 'شرکت دانیال استیل',
  formCode: 'F-HS-07-00',
  totalWorkers: 318,
  totalManHours: 645000, // نفر-ساعت کارکرد تجمعی دوره جاری
  manHoursMode: 'manual',
  hoursPerWorker: 220,
  formulaBasis: 1000000,
  departments: COMPANY_DEPARTMENTS_FROM_PDF,
  shifts: {
    morning: { label: 'شیفت ۱ (صبح)', hours: '۰۶:۰۰ الی ۱۴:۰۰', officer: 'سعید شفیعی' },
    evening: { label: 'شیفت ۲ (عصر)', hours: '۱۴:۰۰ الی ۲۲:۰۰', officer: 'مهدی احمدی' },
    night: { label: 'شیفت ۳ (شب)', hours: '۲۲:۰۰ الی ۰۶:۰۰', officer: 'محمد مونسان' },
    rotatingMode: true,
    rotatingOfficers: ROTATING_SAFETY_OFFICERS
  }
};

export const INITIAL_USERS: UserProfile[] = [
  {
    id: 'user-hse-head',
    name: 'حمید رفیعیان',
    role: 'hse_manager',
    department: 'ایمنی و بهداشت',
    personnelCode: '22718',
    phone: '09107412100',
    avatar: '👨‍💼'
  },
  {
    id: 'user-officer-22294',
    name: 'سعید شفیعی',
    role: 'safety_officer',
    shift: 'morning',
    isRotatingShift: true,
    department: 'ایمنی و بهداشت',
    personnelCode: '22294',
    phone: '09123316022',
    avatar: '👷‍♂️'
  },
  {
    id: 'user-officer-22478',
    name: 'مهدی احمدی',
    role: 'safety_officer',
    shift: 'evening',
    isRotatingShift: true,
    department: 'ایمنی و بهداشت',
    personnelCode: '22478',
    phone: '09193327611',
    avatar: '👷‍♂️'
  },
  {
    id: 'user-officer-22605',
    name: 'محمد مونسان',
    role: 'safety_officer',
    shift: 'night',
    isRotatingShift: true,
    department: 'ایمنی و بهداشت',
    personnelCode: '22605',
    phone: '09303009828',
    avatar: '👷‍♂️'
  },
  {
    id: 'user-sup-galvanize',
    name: 'سرپرست تولید گالوانیزه',
    role: 'unit_supervisor',
    department: 'تولید گالوانیزه',
    phone: '09120000000',
    avatar: '👨‍🏭'
  },
  {
    id: 'user-sup-repairs',
    name: 'سرپرست نگهداری و تعمیرات',
    role: 'unit_supervisor',
    department: 'نگهداری و تعمیرات',
    phone: '09120000001',
    avatar: '👨‍🔧'
  },
  {
    id: 'user-clinic',
    name: 'مسئول بهداری و طب کار',
    role: 'clinic_officer',
    department: 'ایمنی و بهداشت',
    phone: '09120000002',
    avatar: '👩‍⚕️'
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    incidentId: 'INC-1403-104',
    title: 'هشدار بحرانی: حادثه در انبار محصول و بارگیری',
    message: 'حادثه شکستگی دست راست آقای فرزاد نعمتی ثبت شد. نیاز به بررسی فوری و تایید سرپرست واحد.',
    department: 'انبار محصول و بارگیری',
    severity: 'critical',
    timestamp: '۱۴۰۳/۰۸/۰۱ - ۱۱:۱۵',
    isRead: false,
    targetRole: 'unit_supervisor',
    targetUnit: 'انبار محصول و بارگیری'
  },
  {
    id: 'notif-2',
    incidentId: 'INC-1403-105',
    title: 'ثبت حادثه جدید در خط نورد گرم',
    message: 'جراحت سطحی آقای مهدی کشاورز در شیفت شب ثبت شد. جهت تکمیل بخش سرپرست اقدام فرمایید.',
    department: 'خط نورد گرم مقاطع',
    severity: 'minor',
    timestamp: '۱۴۰۳/۰۸/۰۳ - ۰۴:۱۵',
    isRead: false,
    targetRole: 'unit_supervisor',
    targetUnit: 'خط نورد گرم مقاطع'
  }
];
