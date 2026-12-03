import type { FactorySettings, UserProfile, NotificationItem } from '../types';
import { INITIAL_INCIDENTS } from './initialIncidents';

export { INITIAL_INCIDENTS };

export const INITIAL_SETTINGS: FactorySettings = {
  factoryName: 'کارخانه دانیال استیل',
  companyName: 'شرکت دانیال استیل',
  formCode: 'F-HS-07-00',
  totalWorkers: 380,
  totalManHours: 645000, // نفر-ساعت کارکرد تجمعی دوره جاری
  formulaBasis: 1000000,
  departments: [
    'خط نورد گرم مقاطع',
    'خط نورد سرد',
    'واحد کوره و ذوب',
    'کارگاه تراشکاری و غلتک',
    'انبار محصول و بارگیری',
    'واحد نگهداری و تعمیرات (نت)',
    'آزمایشگاه و کنترل کیفی',
    'تاسیسات و برق قدرت'
  ],
  shifts: {
    morning: { label: 'شیفت ۱ (صبح)', hours: '۰۶:۰۰ الی ۱۴:۰۰', officer: 'مهندس رضایی' },
    evening: { label: 'شیفت ۲ (عصر)', hours: '۱۴:۰۰ الی ۲۲:۰۰', officer: 'مهندس کریمی' },
    night: { label: 'شیفت ۳ (شب)', hours: '۲۲:۰۰ الی ۰۶:۰۰', officer: 'مهندس عباسی' }
  }
};

export const INITIAL_USERS: UserProfile[] = [
  {
    id: 'user-hse-head',
    name: 'مهندس حمید رفیعیان',
    role: 'hse_manager',
    department: 'مدیریت ایمنی، بهداشت و محیط زیست (HSE)',
    phone: '۰۹۱۲۳۴۵۶۷۸۹',
    avatar: '👨‍💼'
  },
  {
    id: 'user-officer-morning',
    name: 'مهندس علیرضا رضایی',
    role: 'safety_officer',
    shift: 'morning',
    department: 'واحد ایمنی صنعتی',
    phone: '۰۹۱۳۱۱۱۱۰۰۱',
    avatar: '👷‍♂️'
  },
  {
    id: 'user-officer-evening',
    name: 'مهندس سجاد کریمی',
    role: 'safety_officer',
    shift: 'evening',
    department: 'واحد ایمنی صنعتی',
    phone: '۰۹۱۳۲۲۲۲۰۰۲',
    avatar: '👷‍♂️'
  },
  {
    id: 'user-officer-night',
    name: 'مهندس مرتضی عباسی',
    role: 'safety_officer',
    shift: 'night',
    department: 'واحد ایمنی صنعتی',
    phone: '۰۹۱۳۳۳۳۳۰۰۳',
    avatar: '👷‍♂️'
  },
  {
    id: 'user-sup-rolling',
    name: 'مهندس بهرام صادقی',
    role: 'unit_supervisor',
    department: 'خط نورد گرم مقاطع',
    phone: '۰۹۱۴۴۴۴۴۰۰۴',
    avatar: '👨‍🏭'
  },
  {
    id: 'user-sup-furnace',
    name: 'مهندس کاظم محمدی',
    role: 'unit_supervisor',
    department: 'واحد کوره و ذوب',
    phone: '۰۹۱۵۵۵۵۵۰۰۵',
    avatar: '👨‍🏭'
  },
  {
    id: 'user-sup-repairs',
    name: 'مهندس هادی رستمی',
    role: 'unit_supervisor',
    department: 'واحد نگهداری و تعمیرات (نت)',
    phone: '۰۹۱۶۶۶۶۶۰۰۶',
    avatar: '👨‍🔧'
  },
  {
    id: 'user-clinic',
    name: 'خانم دکتر مریم اسدی',
    role: 'clinic_officer',
    department: 'بهداری و طب کار کارخانه',
    phone: '۰۹۱۷۷۷۷۷۰۰۷',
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
