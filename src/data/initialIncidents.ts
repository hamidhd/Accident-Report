import type { Incident } from '../types';

export const INITIAL_INCIDENTS: Incident[] = [
  {
    id: 'INC-1403-101',
    formCode: 'F-HS-07-00',
    shift: 'morning',
    shiftOfficerName: 'مهندس علیرضا رضایی',
    shiftOfficerId: 'user-officer-morning',
    severity: 'minor',
    isEmergency: false,
    date: '۱۴۰۳/۰۷/۱۰',
    time: '۰۹:۲۵',
    location: 'سالن شماره ۲ نورد، بخش جمع‌آوری ضایعات میلگرد',
    zone: 'خط نورد گرم مقاطع',
    incidentType: 'cut',
    description:
      'هنگام جابجایی قطعه پلیسه لبه مقطع فولادی با دستکش معمولی، پلیسه تیز لبه دچار لغزش شده و ساعد دست مصدوم دچار بریدگی حدود ۳ سانتی‌متر گردید.',
    injuredPersonnel: 'محمد قنبری (کد ۸۲۹۱)',
    witnessNames: 'حسین احمدی، بهزاد یوسفی',
    rootCause: 'عدم استفاده از دستکش ضدبرش استاندارد هنگام جابجایی ضایعات تیز فولادی',
    correctiveActions: 'شستشو با بتادین، ۲ عدد بخیه سطحی در بهداری، تزریق واکسن کزاز و پانسمان استریل',
    preventiveActions: 'الزام پوشیدن دستکش ضدبرش کولار (Kevlar) و تذکر ایمنی پیش از شروع شیفت',
    status: 'closed',
    reportedBy: 'مهندس علیرضا رضایی',
    injuredPerson: {
      fullName: 'محمد قنبری',
      department: 'خط نورد گرم مقاطع',
      personnelCode: '۸۲۹۱',
      jobTitle: 'اپراتور بستر خنک‌کننده'
    },
    incidentGeneral: {
      types: ['cut'],
      otherExplanation: '',
      bodyPart: 'ساعد دست راست',
      ppeUsed: 'کفش ایمنی، کلاه ایمنی، دستکش برزنتی (دستکش ضدبرش استفاده نشده بود)',
      witnesses: 'حسین احمدی، بهزاد یوسفی',
      incidentDate: '۱۴۰۳/۰۷/۱۰',
      incidentTime: '۰۹:۲۵',
      formCompletionDateTime: '۱۴۰۳/۰۷/۱۰ ساعت ۱۰:۱۵',
      exactLocation: 'سالن شماره ۲ نورد، بخش جمع‌آوری ضایعات میلگرد',
      description:
        'هنگام جابجایی قطعه پلیسه لبه مقطع فولادی با دستکش معمولی، پلیسه تیز لبه دچار لغزش شده و ساعد دست مصدوم دچار بریدگی حدود ۳ سانتی‌متر گردید.'
    },
    supervisorSection: {
      fullName: 'مهندس بهرام صادقی',
      phone: '۰۹۱۴۴۴۴۴۰۰۴',
      unit: 'خط نورد گرم مقاطع',
      organizationalRole: 'سرپرست تولید خط نورد',
      date: '۱۴۰۳/۰۷/۱۰',
      signature: 'بهرام صادقی (تایید سیستمی)',
      isSigned: true,
      notes: 'تذکر شفاهی به پرسنل جهت الزام پوشیدن دستکش ضدبرش کولار Kevlar صادر گردید.'
    },
    hseSection: {
      clinicActions:
        'شستشو با بتادین و نرمال سالین، بخیه سطحی (۲ عدد) در خانه بهداشت کارخانه، تزریق واکسن کزاز، پانسمان استریل.',
      lostWorkdays: 0,
      hseOfficerName: 'مهندس حمید رفیعیان',
      hseRegistrationDate: '۱۴۰۳/۰۷/۱۰',
      status: 'closed'
    },
    createdAt: '2026-10-10T09:30:00Z',
    updatedAt: '2026-10-10T11:00:00Z'
  },
  {
    id: 'INC-1403-102',
    formCode: 'F-HS-07-00',
    shift: 'night',
    shiftOfficerName: 'مهندس مرتضی عباسی',
    shiftOfficerId: 'user-officer-night',
    severity: 'severe',
    isEmergency: true,
    date: '۱۴۰۳/۰۷/۱۸',
    time: '۰۲:۴۰',
    location: 'سکوی شارژ کوره القایی شماره ۱',
    zone: 'واحد کوره و ذوب',
    incidentType: 'burn, contusion',
    description:
      'هنگام اضافه نمودن قراضه به دلیل رطوبت جزیی در مخزن، پاشش جرقه و سرباره مذاب رخ داد که بخشی از گتر پا را سوزاند و به دلیل عقب‌نشینی ناگهانی، پای مصدوم به لبه سکو برخورد کرده و ضربه دید.',
    injuredPersonnel: 'رضا میرزایی (کد ۶۱۴۰)',
    witnessNames: 'اکبر نظری، داوود مرادی',
    rootCause: 'وجود رطوبت در قراضه شارژشده به کوره القایی',
    correctiveActions: 'پماد سوختگی، یخ‌درمانی و اعزام به بیمارستان سوانح و سوختگی توسط آمبولانس کارخانه',
    preventiveActions: 'توقف شارژ قراضه مرطوب و بازرسی الزامی هیتر پیش‌گرم قراضه',
    status: 'closed',
    reportedBy: 'مهندس مرتضی عباسی',
    injuredPerson: {
      fullName: 'رضا میرزایی',
      department: 'واحد کوره و ذوب',
      personnelCode: '۶۱۴۰',
      jobTitle: 'تکنسین شارژ قراضه کوره'
    },
    incidentGeneral: {
      types: ['burn', 'contusion'],
      otherExplanation: '',
      bodyPart: 'مچ پا و پشت دست چپ',
      ppeUsed: 'لباس کار ضدجرقه آلومینیومی، گتر نسوز، کلاه نقابدار، کفش ایمنی ذوب',
      witnesses: 'اکبر نظری، داوود مرادی',
      incidentDate: '۱۴۰۳/۰۷/۱۸',
      incidentTime: '۰۲:۴۰',
      formCompletionDateTime: '۱۴۰۳/۰۷/۱۸ ساعت ۰۳:۳۰',
      exactLocation: 'سکوی شارژ کوره القایی شماره ۱',
      description:
        'هنگام اضافه نمودن قراضه به دلیل رطوبت جزیی در مخزن، پاشش جرقه و سرباره مذاب رخ داد که بخشی از گتر پا را سوزاند و به دلیل عقب‌نشینی ناگهانی، پای مصدوم به لبه سکو برخورد کرده و ضربه دید.'
    },
    supervisorSection: {
      fullName: 'مهندس کاظم محمدی',
      phone: '۰۹۱۵۵۵۵۵۰۰۵',
      unit: 'واحد کوره و ذوب',
      organizationalRole: 'مدیر شیفت ذوب و کوره',
      date: '۱۴۰۳/۰۷/۱۸',
      signature: 'کاظم محمدی',
      isSigned: true,
      notes: 'دستور توقف فوری شارژ قراضه مرطوب و بازرسی هیتر پیش‌گرم قراضه صادر شد.'
    },
    hseSection: {
      clinicActions:
        'پماد سوختگی سیلور سولفادیازین، شستشوی ضدعفونی، یخ‌درمانی موضع ضرب‌دیدگی، اعزام به بیمارستان سوانح و سوختگی توسط آمبولانس کارخانه.',
      lostWorkdays: 4,
      hseOfficerName: 'مهندس حمید رفیعیان',
      hseRegistrationDate: '۱۴۰۳/۰۷/۱۸',
      status: 'closed'
    },
    createdAt: '2026-10-18T02:45:00Z',
    updatedAt: '2026-10-18T06:00:00Z'
  },
  {
    id: 'INC-1403-103',
    formCode: 'F-HS-07-00',
    shift: 'evening',
    shiftOfficerName: 'مهندس سجاد کریمی',
    shiftOfficerId: 'user-officer-evening',
    severity: 'moderate',
    isEmergency: false,
    date: '۱۴۰۳/۰۷/۲۲',
    time: '۱۸:۱۵',
    location: 'کارگاه ماشینکاری، پای دستگاه تراش غلتک ۴ متری',
    zone: 'کارگاه تراشکاری و غلتک',
    incidentType: 'contusion, superficial_injury',
    description:
      'هنگام جابجایی فک دستگاه گیره توسط جراثقال سقفی، تکان ناگهانی بار باعث اصابت گوشه گیره به روی کفش مصدوم گردید. به لطف سرپنجه فولادی کفش ایمنی از خردشدگی جلوگیری شد ولی ضربه باعث کوفتگی شدید انگشت گردید.',
    injuredPersonnel: 'سعید پناهی (کد ۵۰۴۳)',
    witnessNames: 'مجید شریفی، علی فراهانی',
    rootCause: 'نوسان بار معلق حین جابجایی با جرثقیل سقفی بدون طناب هدایت‌گر',
    correctiveActions: 'کمپرس سرد، ارزیابی رادیولوژی (عدم شکستگی تایید شد)، باند کشی و تجویز مسکن',
    preventiveActions: 'بازرسی سیم بکسل و بالابر سقفی و الزام استفاده از طناب هدایت بار (Tag Line)',
    status: 'closed',
    reportedBy: 'مهندس سجاد کریمی',
    injuredPerson: {
      fullName: 'سعید پناهی',
      department: 'کارگاه تراشکاری و غلتک',
      personnelCode: '۵۰۴۳',
      jobTitle: 'تراشکار غلتک سنگین نورد'
    },
    incidentGeneral: {
      types: ['contusion', 'superficial_injury'],
      otherExplanation: '',
      bodyPart: 'شست پای راست',
      ppeUsed: 'کفش ایمنی سرپنجه فولادی، لباس کار، عینک حفاظتی',
      witnesses: 'مجید شریفی، علی فراهانی',
      incidentDate: '۱۴۰۳/۰۷/۲۲',
      incidentTime: '۱۸:۱۵',
      formCompletionDateTime: '۱۴۰۳/۰۷/۲۲ ساعت ۱۹:۰۰',
      exactLocation: 'کارگاه ماشینکاری، پای دستگاه تراش غلتک ۴ متری',
      description:
        'هنگام جابجایی فک دستگاه گیره توسط جراثقال سقفی، تکان ناگهانی بار باعث اصابت گوشه گیره به روی کفش مصدوم گردید. به لطف سرپنجه فولادی کفش ایمنی از خردشدگی جلوگیری شد ولی ضربه باعث کوفتگی شدید انگشت گردید.'
    },
    supervisorSection: {
      fullName: 'مهندس هادی رستمی',
      phone: '۰۹۱۶۶۶۶۶۰۰۶',
      unit: 'واحد نگهداری و تعمیرات (نت)',
      organizationalRole: 'سرپرست کارگاه‌های مکانیک',
      date: '۱۴۰۳/۰۷/۲۲',
      signature: 'هادی رستمی',
      isSigned: true,
      notes: 'بازرسی سیم بکسل و بالابر سقفی انجام شد.'
    },
    hseSection: {
      clinicActions: 'کمپرس سرد، ارزیابی رادیولوژی (عدم شکستگی تایید شد)، باند کشی و تجویز مسکن.',
      lostWorkdays: 2,
      hseOfficerName: 'مهندس حمید رفیعیان',
      hseRegistrationDate: '۱۴۰۳/۰۷/۲۲',
      status: 'closed'
    },
    createdAt: '2026-10-22T18:20:00Z',
    updatedAt: '2026-10-22T20:00:00Z'
  },
  {
    id: 'INC-1403-104',
    formCode: 'F-HS-07-00',
    shift: 'morning',
    shiftOfficerName: 'مهندس علیرضا رضایی',
    shiftOfficerId: 'user-officer-morning',
    severity: 'critical',
    isEmergency: true,
    date: '۱۴۰۳/۰۸/۰۱',
    time: '۱۱:۱۰',
    location: 'انبار روباز بندیل‌های میلگرد، پای استکر شماره ۳',
    zone: 'انبار محصول و بارگیری',
    incidentType: 'fracture, contusion',
    description:
      'هنگام بستن قلاب و تسمه به بندیل ۲ تنی مقاطع استیل، حرکت ناگهانی کفی تریلی باعث لغزش بندیل و گیر افتادن ساعد دست راست بین دو بندیل گردید که منجر به شکستگی استخوان رادیوس شد.',
    injuredPersonnel: 'فرزاد نعمتی (کد ۷۷۲۹)',
    witnessNames: 'قاسم علیزاده، ناصر احمدوند',
    rootCause: 'عدم مهار چرخ‌های تریلی (Wheel Chock) قبل از شروع عملیات قلاب‌زنی و لیفت بار',
    correctiveActions: 'آتل‌بندی اورژانسی دست، تزریق مسکن و اعزام فوری با کد بحرانی به بیمارستان ارتوپدی',
    preventiveActions: 'الزامی‌سازی پروتکل مهار چرخ تریلی و ممنوعیت قرارگیری دست در نقاط گیرش بندیل',
    status: 'under_review',
    reportedBy: 'مهندس علیرضا رضایی',
    injuredPerson: {
      fullName: 'فرزاد نعمتی',
      department: 'انبار محصول و بارگیری',
      personnelCode: '۷۷۲۹',
      jobTitle: 'کمک انباردار و ریگر جرثقیل'
    },
    incidentGeneral: {
      types: ['fracture', 'contusion'],
      otherExplanation: '',
      bodyPart: 'مچ و ساق دست راست',
      ppeUsed: 'کلاه ایمنی، کفش ایمنی، جلیقه شبرنگ، دستکش چرمی',
      witnesses: 'قاسم علیزاده، ناصر احمدوند',
      incidentDate: '۱۴۰۳/۰۸/۰۱',
      incidentTime: '۱۱:۱۰',
      formCompletionDateTime: '۱۴۰۳/۰۸/۰۱ ساعت ۱۱:۵۰',
      exactLocation: 'انبار روباز بندیل‌های میلگرد، پای استکر شماره ۳',
      description:
        'هنگام بستن قلاب و تسمه به بندیل ۲ تنی مقاطع استیل، حرکت ناگهانی کفی تریلی باعث لغزش بندیل و گیر افتادن ساعد دست راست بین دو بندیل گردید که منجر به شکستگی استخوان رادیوس شد.'
    },
    supervisorSection: {
      fullName: 'مهندس بهرام صادقی',
      phone: '۰۹۱۴۴۴۴۴۰۰۴',
      unit: 'انبار محصول و بارگیری',
      organizationalRole: 'مدیر لجستیک و انبار کارخانه',
      date: '۱۴۰۳/۰۸/۰۱',
      signature: 'بهرام صادقی',
      isSigned: true,
      notes: 'پروتکل ایمنی مهار چرخ‌های تریلی (Wheel Chock) الزامی شد.'
    },
    hseSection: {
      clinicActions: 'آتل‌بندی اورژانسی دست، تزریق مسکن، اعزام فوری با کد بحرانی به بیمارستان تخصصی ارتوپدی.',
      lostWorkdays: 21,
      hseOfficerName: 'مهندس حمید رفیعیان',
      hseRegistrationDate: '۱۴۰۳/۰۸/۰۱',
      status: 'under_review'
    },
    createdAt: '2026-11-01T11:15:00Z',
    updatedAt: '2026-11-01T13:00:00Z'
  },
  {
    id: 'INC-1403-105',
    formCode: 'F-HS-07-00',
    shift: 'night',
    shiftOfficerName: 'مهندس مرتضی عباسی',
    shiftOfficerId: 'user-officer-night',
    severity: 'minor',
    isEmergency: false,
    date: '۱۴۰۳/۰۸/۰۳',
    time: '۰۴:۱۰',
    location: 'سالن تولید نورد پیوسته، استندهای نهایی',
    zone: 'خط نورد گرم مقاطع',
    incidentType: 'superficial_injury',
    description:
      'پرتاب پلیسه ریز اکسید آهن داغ هنگام خروج تسمه از قفسه نورد به سمت صورت اپراتور و ایجاد سوختگی سطحی نقطه‌ای.',
    injuredPersonnel: 'مهدی کشاورز (کد ۹۱۲۰)',
    witnessNames: 'حامد زارعی، رسول مرادی',
    rootCause: 'عدم استفاده از شیلد محافظ صورت در ایستگاه خروجی استندهای نورد گرم',
    correctiveActions: 'شستشوی چشم و پوست، پماد آنتی‌بیوتیک موضعی و ترخیص پس از نیم ساعت استراحت',
    preventiveActions: 'توزیع و الزام استفاده از عینک بغل‌دار و شیلد صورت در ایستگاه استند',
    status: 'closed',
    reportedBy: 'مهندس مرتضی عباسی',
    injuredPerson: {
      fullName: 'مهدی کشاورز',
      department: 'خط نورد گرم مقاطع',
      personnelCode: '۹۱۲۰',
      jobTitle: 'کمک نوردکار استند ۵'
    },
    incidentGeneral: {
      types: ['superficial_injury'],
      otherExplanation: '',
      bodyPart: 'گونه و لاله گوش راست',
      ppeUsed: 'کلاه ایمنی، کفش ایمنی، لباس کار (بدون شیلد محافظ صورت)',
      witnesses: 'حامد زارعی، رسول مرادی',
      incidentDate: '۱۴۰۳/۰۸/۰۳',
      incidentTime: '۰۴:۱۰',
      formCompletionDateTime: '۱۴۰۳/۰۸/۰۳ ساعت ۰۴:۵۰',
      exactLocation: 'سالن تولید نورد پیوسته، استندهای نهایی',
      description:
        'پرتاب پلیسه ریز اکسید آهن داغ هنگام خروج تسمه از قفسه نورد به سمت صورت اپراتور و ایجاد سوختگی سطحی نقطه‌ای.'
    },
    supervisorSection: {
      fullName: 'مهندس بهرام صادقی',
      phone: '۰۹۱۴۴۴۴۴۰۰۴',
      unit: 'خط نورد گرم مقاطع',
      organizationalRole: 'سرپرست تولید خط نورد',
      date: '۱۴۰۳/۰۸/۰۳',
      signature: 'بهرام صادقی',
      isSigned: true,
      notes: 'توزیع عینک‌های حفاظتی بغل‌دار و شیلد صورت در قفسه ایستگاه استند.'
    },
    hseSection: {
      clinicActions: 'شستشوی چشم و پوست، پماد آنتی‌بیوتیک موضعی، ترخیص پس از نیم ساعت استراحت.',
      lostWorkdays: 0,
      hseOfficerName: 'مهندس حمید رفیعیان',
      hseRegistrationDate: '۱۴۰۳/۰۸/۰۳',
      status: 'closed'
    },
    createdAt: '2026-11-03T04:15:00Z',
    updatedAt: '2026-11-03T05:30:00Z'
  }
];

export default INITIAL_INCIDENTS;
