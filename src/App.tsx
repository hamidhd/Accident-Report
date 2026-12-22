import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Incident, 
  FactorySettings, 
  UserProfile, 
  NotificationItem, 
  ShiftType,
  PersonnelRecord,
} from './types';
import { 
  INITIAL_SETTINGS, 
  INITIAL_USERS, 
} from './data/initialData';
import {
  calculateHseMetrics,
  SHIFT_LABELS,
  getCurrentIranShift,
  getFullIranDateLabel,
  getCurrentIranTimeWithSeconds,
  getCurrentIranTime,
  getTodayJalaliDate,
} from './utils/hseMetrics';
import { exportIncidentsToExcel } from './utils/excelExport';
import {
  fetchIncidents,
  createIncidentApi,
  updateIncidentApi,
  deleteIncidentApi,
  bulkDeleteIncidentsApi,
  resetIncidentsApi,
  exportIncidentsJsonApi,
  fetchSettingsApi,
  saveSettingsApi,
  fetchUsersApi,
  saveUserApi,
  deleteUserApi,
  fetchPersonnelApi,
  importPersonnelBulkApi,
  savePersonnelApi,
  deletePersonnelApi,
  fetchNotificationsApi,
  createNotificationApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
} from './lib/api';

// کامپوننت‌ها
import { OfficialIncidentForm } from './components/OfficialIncidentForm';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { IncidentListTable } from './components/IncidentListTable';
import { IncidentFormModal } from './components/IncidentFormModal';
import { EmergencyAlertModal } from './components/EmergencyAlertModal';
import { NotificationCenter } from './components/NotificationCenter';
import { UserAccessManager } from './components/UserAccessManager';
import { FactorySettingsModal } from './components/FactorySettingsModal';
import { PersonnelManagerModal } from './components/PersonnelManagerModal';

import { 
  Bell, 
  PlusCircle, 
  AlertOctagon, 
  FileSpreadsheet, 
  BarChart3, 
  ListFilter, 
  Sliders, 
  Clock, 
  ChevronDown, 
  CheckCircle2, 
  FileText,
  Users,
  RotateCcw,
  FileJson,
  RefreshCw,
} from 'lucide-react';

export default function App() {
  // اطلاعات پایه و استیت‌ها (بارگذاری کامل از API سرور و SQLite بدون localStorage)
  const [settings, setSettings] = useState<FactorySettings>(INITIAL_SETTINGS);
  const [users, setUsers] = useState<UserProfile[]>(INITIAL_USERS);
  const [personnel, setPersonnel] = useState<PersonnelRecord[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(INITIAL_USERS[0]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // ناوبری تب‌های اصلی برنامه
  const [currentTab, setCurrentTab] = useState<'analytics' | 'incidents' | 'form_preview'>('analytics');

  // مودال‌ها
  const [isNewIncidentOpen, setIsNewIncidentOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isAccessManagerOpen, setIsAccessManagerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPersonnelModalOpen, setIsPersonnelModalOpen] = useState(false);
  
  // پرونده فعال جهت مشاهده فرم رسمی یا ویرایش
  const [selectedIncidentForForm, setSelectedIncidentForForm] = useState<Incident | null>(null);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);

  // پیام موفقیت یا هشدار گذرا (Toast)
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'danger' | 'info' } | null>(null);

  // زمان زنده تهران (Asia/Tehran) برای دقت محاسبه شیفت و روزهای بدون حادثه
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeShift: ShiftType = getCurrentIranShift(now);
  const shiftInfo = SHIFT_LABELS[activeShift];
  const iranDateLabel = getFullIranDateLabel(now);
  const iranClock = getCurrentIranTimeWithSeconds(now);

  const showToast = useCallback((text: string, type: 'success' | 'danger' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  const loadAllFromServer = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [loadedIncidents, loadedSettings, loadedUsers, loadedPersonnel, loadedNotifs] = await Promise.all([
        fetchIncidents(),
        fetchSettingsApi(),
        fetchUsersApi(),
        fetchPersonnelApi(),
        fetchNotificationsApi(),
      ]);

      setIncidents(loadedIncidents);
      setSettings(loadedSettings);
      if (loadedUsers.length > 0) {
        setUsers(loadedUsers);
        setCurrentUser((prev) => loadedUsers.find((u) => u.id === prev.id) || loadedUsers[0]);
      }
      setPersonnel(loadedPersonnel);
      setNotifications(loadedNotifs);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در اتصال به سرور پایگاه داده';
      setLoadError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllFromServer();
  }, [loadAllFromServer]);

  const lostDaysTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const incidentsRef = useRef<Incident[]>(incidents);
  incidentsRef.current = incidents;

  // به‌روزرسانی آنی تعداد روزهای از دست رفته کاری و همگام‌سازی خودکار با سرور
  const handleUpdateLostWorkdays = useCallback((incidentId: string, days: number) => {
    const cleanDays = Math.max(0, Math.min(365, Math.floor(Number(days) || 0)));
    const currentTarget = incidentsRef.current.find((inc) => inc.id === incidentId);
    if (!currentTarget) return;

    const updatedTarget: Incident = {
      ...currentTarget,
      hseSection: {
        ...currentTarget.hseSection,
        lostWorkdays: cleanDays,
      },
      updatedAt: new Date().toISOString(),
    };

    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? updatedTarget : inc))
    );

    setSelectedIncidentForForm((prev) => {
      if (!prev || prev.id !== incidentId) return prev;
      return {
        ...prev,
        hseSection: {
          ...prev.hseSection,
          lostWorkdays: cleanDays,
        },
        updatedAt: updatedTarget.updatedAt,
      };
    });

    if (lostDaysTimersRef.current[incidentId]) {
      clearTimeout(lostDaysTimersRef.current[incidentId]);
    }

    lostDaysTimersRef.current[incidentId] = setTimeout(async () => {
      try {
        await updateIncidentApi(incidentId, updatedTarget);
        showToast(`روزهای از دست رفته پرونده ${incidentId} (${cleanDays} روز) ذخیره و شاخص‌ها به‌روز شد.`, 'success');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'خطا در ذخیره روزهای از دست رفته در سرور';
        showToast(msg, 'danger');
      }
    }, 400);
  }, [showToast]);

  // افزودن یا ویرایش حادثه از طریق API سرور
  const handleSaveIncident = async (incident: Incident) => {
    const exists = incidents.some(i => i.id === incident.id);

    try {
      if (exists) {
        const updated = await updateIncidentApi(incident.id, incident);
        setIncidents(prev => prev.map(i => (i.id === updated.id ? updated : i)));
        if (selectedIncidentForForm?.id === updated.id) {
          setSelectedIncidentForForm(updated);
        }
        showToast(`پرونده حادثه ${updated.id} با موفقیت در سرور به‌روزرسانی شد.`, 'success');
      } else {
        const created = await createIncidentApi(incident);
        setIncidents(prev => [created, ...prev]);
        showToast(`گزارش حادثه جدید با شناسه ${created.id} و کدفرم ${created.formCode} در دیتابیس ثبت شد.`, 'success');

        const newNotif: NotificationItem = {
          id: `notif-${Date.now()}`,
          incidentId: created.id,
          title: `ثبت حادثه جدید در ${created.injuredPerson.department}`,
          message: `مصدوم: ${created.injuredPerson.fullName} (${created.injuredPerson.personnelCode}) در شیفت ${SHIFT_LABELS[created.shift].title}. جهت تایید و امضای بخش سرپرست اقدام فرمایید.`,
          department: created.injuredPerson.department,
          severity: created.severity,
          timestamp: getCurrentIranTime(now),
          isRead: false,
          targetRole: 'unit_supervisor',
          targetUnit: created.injuredPerson.department
        };

        try {
          const savedNotif = await createNotificationApi(newNotif);
          setNotifications(prev => [savedNotif, ...prev]);
        } catch {
          setNotifications(prev => [newNotif, ...prev]);
        }
      }
      setEditingIncident(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در ذخیره پرونده در سرور';
      showToast(msg, 'danger');
    }
  };

  // ثبت وضعیت بحرانی اضطراری
  const handleEmergencySubmit = async (emergencyIncident: Incident) => {
    try {
      const created = await createIncidentApi(emergencyIncident);
      setIncidents(prev => [created, ...prev]);

      const criticalNotif: NotificationItem = {
        id: `notif-crit-${Date.now()}`,
        incidentId: created.id,
        title: `🚨 هشدار بحرانی: کد قرمز در ${created.injuredPerson.department}`,
        message: `حادثه بحرانی در ${created.incidentGeneral.exactLocation} ثبت شد. تیم بهداری و سرپرست واحد سریعا اعزام گردند!`,
        department: created.injuredPerson.department,
        severity: 'critical',
        timestamp: 'همین الان',
        isRead: false,
        targetRole: 'unit_supervisor',
        targetUnit: created.injuredPerson.department
      };

      try {
        const savedNotif = await createNotificationApi(criticalNotif);
        setNotifications(prev => [savedNotif, ...prev]);
      } catch {
        setNotifications(prev => [criticalNotif, ...prev]);
      }

      showToast(`کد قرمز در واحد ${created.injuredPerson.department} فعال شد! در پایگاه داده ثبت گردید.`, 'danger');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در ثبت وضعیت بحرانی';
      showToast(msg, 'danger');
    }
  };

  // امضای سریع سرپرست واحد
  const handleQuickSignSupervisor = async (incident: Incident) => {
    const updated: Incident = {
      ...incident,
      supervisorSection: {
        ...incident.supervisorSection,
        fullName: currentUser.name,
        phone: currentUser.phone,
        unit: incident.injuredPerson.department,
        organizationalRole: currentUser.role === 'unit_supervisor' ? 'سرپرست واحد' : 'مدیر HSE',
        date: getTodayJalaliDate(now),
        signature: `${currentUser.name} (تایید سیستمی دیجیتال)`,
        isSigned: true,
        notes: incident.supervisorSection?.notes || 'بررسی و تایید شد.'
      }
    };
    await handleSaveIncident(updated);
  };

  // حذف تکی پرونده
  const handleDeleteIncident = async (id: string) => {
    try {
      await deleteIncidentApi(id);
      setIncidents(prev => prev.filter(i => i.id !== id));
      if (selectedIncidentForForm?.id === id) {
        setSelectedIncidentForForm(null);
      }
      showToast(`پرونده ${id} از پایگاه داده حذف شد.`, 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در حذف پرونده';
      showToast(msg, 'danger');
    }
  };

  // حذف گروهی پرونده‌ها
  const handleBulkDeleteIncidents = async (ids: string[]) => {
    try {
      const res = await bulkDeleteIncidentsApi(ids);
      setIncidents(prev => prev.filter(i => !ids.includes(i.id)));
      if (selectedIncidentForForm && ids.includes(selectedIncidentForForm.id)) {
        setSelectedIncidentForForm(null);
      }
      showToast(`${res.deletedCount} پرونده با موفقیت حذف شدند.`, 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در حذف گروهی';
      showToast(msg, 'danger');
    }
  };

  // بازنشانی به داده‌های اولیه
  const handleResetToInitial = async () => {
    try {
      const res = await resetIncidentsApi();
      setIncidents(res.incidents);
      setSelectedIncidentForForm(res.incidents[0] || null);
      setConfirmReset(false);
      showToast('پایگاه داده حوادث با موفقیت به داده‌های اولیه بازنشانی شد.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در بازنشانی اطلاعات';
      showToast(msg, 'danger');
    }
  };

  const handleSaveUser = async (user: UserProfile) => {
    try {
      const saved = await saveUserApi(user);
      setUsers(prev => {
        const exists = prev.some(u => u.id === saved.id);
        if (exists) {
          return prev.map(u => u.id === saved.id ? saved : u);
        }
        return [...prev, saved];
      });
      if (currentUser.id === saved.id) {
        setCurrentUser(saved);
      }
      showToast(`مشخصات پرسنل / کاربر ${saved.name} با موفقیت ذخیره شد.`, 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در ذخیره کاربر';
      showToast(msg, 'danger');
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await deleteUserApi(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      showToast('کاربر مورد نظر با موفقیت حذف شد.', 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در حذف کاربر';
      showToast(msg, 'danger');
    }
  };

  const handleImportPersonnelBulk = async (payload: {
    records: PersonnelRecord[];
    mode: 'merge' | 'replace';
    syncDepartments: boolean;
    syncTotalWorkers: boolean;
  }) => {
    try {
      const result = await importPersonnelBulkApi(payload);
      setPersonnel(result.personnel);
      setSettings(result.settings);
      const addedDeptMsg =
        result.addedDepartments.length > 0
          ? ` و ${result.addedDepartments.length} واحد جدید به تنظیمات افزوده شد`
          : '';
      showToast(
        `${result.imported} پرسنل با موفقیت ثبت شدند (مجموع: ${result.total} نفر)${addedDeptMsg}.`,
        'success'
      );
      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در بارگذاری فایل اکسل پرسنل';
      showToast(msg, 'danger');
      return null;
    }
  };

  const handleSavePersonnel = async (record: PersonnelRecord) => {
    try {
      const saved = await savePersonnelApi(record);
      setPersonnel((prev) => {
        const exists = prev.some((p) => p.personnelCode === saved.personnelCode);
        if (exists) {
          return prev.map((p) => (p.personnelCode === saved.personnelCode ? saved : p));
        }
        return [...prev, saved].sort((a, b) => a.personnelCode.localeCompare(b.personnelCode));
      });
      if (saved.department && saved.department !== 'نامشخص' && !settings.departments.includes(saved.department)) {
        const nextSettings = { ...settings, departments: [...settings.departments, saved.department] };
        setSettings(nextSettings);
      }
      showToast(`مشخصات پرسنل «${saved.fullName}» ذخیره شد.`, 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در ذخیره اطلاعات پرسنل';
      showToast(msg, 'danger');
    }
  };

  const handleDeletePersonnel = async (personnelCode: string) => {
    try {
      await deletePersonnelApi(personnelCode);
      setPersonnel((prev) => prev.filter((p) => p.personnelCode !== personnelCode));
      showToast(`پرسنل با کد ${personnelCode} حذف شد.`, 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در حذف پرسنل';
      showToast(msg, 'danger');
    }
  };

  const handleSaveSettings = useCallback(async (newSettings: FactorySettings) => {
    try {
      const saved = await saveSettingsApi(newSettings);
      setSettings(saved);
      showToast('تنظیمات کارخانه، نفر-ساعت، واحدها و شیفت چرخشی با موفقیت ذخیره شد.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در ذخیره تنظیمات';
      showToast(msg, 'danger');
    }
  }, [showToast]);

  const safetyOfficerNames = users
    .filter((u) => u.role === 'safety_officer')
    .map((u) => u.name);

  // خروجی JSON مستقیم از سرور
  const handleExportJson = async () => {
    try {
      const payload = await exportIncidentsJsonApi();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `accidents-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('فایل خروجی JSON حوادث دانلود شد.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در دریافت خروجی JSON';
      showToast(msg, 'danger');
    }
  };

  // محاسبه شاخص‌های جاری
  const metrics = calculateHseMetrics(incidents, settings);

  // بررسی آیا حادثه بحرانی نیازمند اقدام فوری داریم
  const criticalUnresolved = incidents.filter(
    i => i.severity === 'critical' && (!i.supervisorSection.isSigned || i.hseSection.status === 'under_review')
  );

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-['Vazirmatn',sans-serif] text-slate-800 antialiased selection:bg-cyan-500 selection:text-white pb-16">
      
      {/* پیام گذرا (Toast Notification) */}
      {toastMessage && (
        <div className="fixed bottom-5 left-5 z-50 animate-in slide-in-from-bottom duration-300">
          <div className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-bold ${
            toastMessage.type === 'danger'
              ? 'bg-rose-600 text-white border-rose-700'
              : toastMessage.type === 'info'
              ? 'bg-slate-900 text-white border-slate-800'
              : 'bg-emerald-600 text-white border-emerald-700'
          }`}>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* بنر وضعیت بحرانی جاری (در صورت وجود حادثه کد قرمز حل نشده) */}
      {criticalUnresolved.length > 0 && (
        <div className="bg-rose-600 text-white px-4 py-2 flex items-center justify-between text-xs font-bold shadow-md animate-pulse">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 shrink-0" />
            <span>
              هشدار بحرانی: {criticalUnresolved.length} مورد حادثه کد قرمز در خطوط تولید نیازمند اقدام اورژانسی است!
            </span>
          </div>
          <button
            onClick={() => {
              setCurrentTab('incidents');
              setSelectedIncidentForForm(criticalUnresolved[0]);
            }}
            className="bg-white text-rose-700 px-3 py-1 rounded-lg text-xs font-black hover:bg-rose-50 transition cursor-pointer"
          >
            مشاهده پرونده بحرانی
          </button>
        </div>
      )}

      {/* هدر بالایی برنامه */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          
          {/* سمت راست: لوگو و نام سامانه دانیال استیل */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-cyan-500 flex items-center justify-center text-white font-black text-sm shadow-sm border border-blue-900">
                <span>D</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-black text-base md:text-lg text-slate-900 tracking-tight">
                    شرکت دانیال استیل
                  </h1>
                  <span className="text-[10px] font-mono font-bold bg-cyan-100 text-cyan-800 px-2 py-0.5 rounded border border-cyan-300">
                    {settings.formCode || 'F-HS-07-00'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  سامانه مدیریت و گزارش‌دهی حوادث صنعتی ۳ شیفت
                </p>
              </div>
            </div>

            {/* شیفت فعال و ساعت زنده تهران */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg text-xs border border-slate-200">
              <Clock className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
              <div className="flex flex-col leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-700">{iranDateLabel}</span>
                  <span className="text-[10px] font-mono font-black text-cyan-800 bg-white px-1.5 py-0.5 rounded border border-cyan-200" dir="ltr">
                    {iranClock}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] text-slate-500">شیفت فعال:</span>
                  <span className="text-[10px] font-bold text-slate-800">{shiftInfo.title}</span>
                  <span className="text-[9px] text-slate-400 font-mono">({shiftInfo.time})</span>
                  {settings.shifts[activeShift]?.officer && (
                    <span className="text-[10px] font-bold bg-cyan-50 text-cyan-900 border border-cyan-200 px-1.5 py-0.2 rounded">
                      مهندس ایمنی و بهداشت: {settings.shifts[activeShift].officer}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* سمت چپ: دکمه‌های اکشن سریع، نوتیفیکیشن، و تعویض کاربر */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* دکمه ثبت سریع بحرانی (SOS کد قرمز) */}
            <button
              onClick={() => setIsEmergencyModalOpen(true)}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/20 transition cursor-pointer group"
              title="ثبت سریع حادثه بحرانی"
            >
              <AlertOctagon className="w-4 h-4 shrink-0 group-hover:animate-spin" />
              <span className="hidden sm:inline">ثبت سریع بحرانی (کد قرمز)</span>
              <span className="sm:hidden">SOS</span>
            </button>

            {/* دکمه ثبت گزارش حادثه استاندارد */}
            <button
              onClick={() => {
                setEditingIncident(null);
                setIsNewIncidentOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">ثبت حادثه جدید (مهندس ایمنی)</span>
              <span className="sm:hidden">ثبت حادثه</span>
            </button>

            {/* زنگوله نوتیفیکیشن با شمارنده */}
            <div className="relative">
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer border border-slate-200"
                title="مرکز اعلان‌های سرپرستی"
              >
                <Bell className="w-5 h-5" />
                {notifications.filter(n => !n.isRead).length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-600 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white">
                    {notifications.filter(n => !n.isRead).length}
                  </span>
                )}
              </button>

              <NotificationCenter
                notifications={notifications}
                currentUser={currentUser}
                isOpen={isNotifOpen}
                onClose={() => setIsNotifOpen(false)}
                onSelectNotification={(incidentId) => {
                  const target = incidents.find(i => i.id === incidentId);
                  if (target) {
                    setSelectedIncidentForForm(target);
                    setCurrentTab('incidents');
                  }
                }}
                onMarkAsRead={async (id) => {
                  setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
                  try {
                    await markNotificationReadApi(id);
                  } catch {
                    // ignore
                  }
                }}
                onMarkAllAsRead={async () => {
                  setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
                  try {
                    await markAllNotificationsReadApi();
                  } catch {
                    // ignore
                  }
                }}
              />
            </div>

            {/* پروفایل کاربر فعال و تعویض نقش سازمانی */}
            <button
              onClick={() => setIsAccessManagerOpen(true)}
              className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition cursor-pointer bg-white"
              title="مدیریت دسترسی و تغییر کاربر"
            >
              <span className="text-xl">{currentUser.avatar || '👨‍💼'}</span>
              <div className="text-right hidden md:block">
                <div className="text-xs font-bold text-slate-800 leading-tight">{currentUser.name}</div>
                <div className="text-[10px] text-cyan-700 font-semibold">{currentUser.department || 'واحد HSE'}</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>

        {/* نوار تب‌های ناوبری اصلی */}
        <div className="border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
            <nav className="flex space-x-2 space-x-reverse text-xs md:text-sm font-bold">
              <button
                onClick={() => setCurrentTab('analytics')}
                className={`py-3 px-4 border-b-2 flex items-center gap-2 transition cursor-pointer ${
                  currentTab === 'analytics'
                    ? 'border-cyan-600 text-cyan-700 bg-cyan-50/50'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>داشبورد تحلیلی و شاخص‌های FSI</span>
              </button>

              <button
                onClick={() => setCurrentTab('incidents')}
                className={`py-3 px-4 border-b-2 flex items-center gap-2 transition cursor-pointer ${
                  currentTab === 'incidents'
                    ? 'border-cyan-600 text-cyan-700 bg-cyan-50/50'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListFilter className="w-4 h-4" />
                <span>لیست حوادث ثبت شده ۳ شیفت ({incidents.length})</span>
              </button>

              <button
                onClick={() => {
                  setSelectedIncidentForForm(incidents[0] || null);
                  setCurrentTab('form_preview');
                }}
                className={`py-3 px-4 border-b-2 flex items-center gap-2 transition cursor-pointer ${
                  currentTab === 'form_preview'
                    ? 'border-cyan-600 text-cyan-700 bg-cyan-50/50'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>پیش‌نمایش فرم رسمی پیوست (F-HS-07-00)</span>
              </button>
            </nav>

            <div className="hidden sm:flex items-center gap-2 py-2">
              <button
                onClick={() => setIsPersonnelModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg text-xs font-bold transition cursor-pointer"
                title="مدیریت و بارگذاری اکسل لیست پرسنل"
              >
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                <span>لیست پرسنل / اکسل ({personnel.length})</span>
              </button>

              <button
                onClick={() => setIsSettingsOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                title="تنظیمات نفر-ساعت، واحدها و شیفت چرخشی"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>تنظیمات پایه‌ای</span>
              </button>

              <button
                onClick={() => exportIncidentsToExcel(incidents, settings, metrics, 'HSE_DanialSteel_Report')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold transition cursor-pointer"
                title="خروجی کامل اکسل"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>خروجی اکسل</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* محتوای اصلی صفحه بر اساس تب فعال */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 flex-1 w-full">
        {loadError && (
          <div className="mb-4 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-800">
            <span className="font-bold">خطا در دریافت اطلاعات از سرور: {loadError}</span>
            <button
              onClick={() => void loadAllFromServer()}
              className="flex items-center gap-1 px-3 py-1.5 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تلاش مجدد</span>
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            در حال بارگذاری اطلاعات حوادث از پایگاه داده کارخانه...
          </div>
        ) : (
          <>
            {/* تب ۱: داشبورد تحلیلی و ضرایب FSI / AFR / ASR */}
            {currentTab === 'analytics' && (
              <AnalyticsPanel
                incidents={incidents}
                settings={settings}
                onSelectIncident={(inc) => {
                  setSelectedIncidentForForm(inc);
                  setCurrentTab('form_preview');
                }}
                onUpdateLostWorkdays={handleUpdateLostWorkdays}
                onSaveSettings={handleSaveSettings}
              />
            )}

            {/* تب ۲: لیست حوادث ثبت شده کارخانه */}
            {currentTab === 'incidents' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      دفتر ثبت و پیگیری حوادث در ۳ شیفت کاری
                    </h2>
                    <p className="text-xs text-slate-500">
                      ثبت توسط مهندسان ایمنی و بهداشت، تایید توسط سرپرستان واحدها، و اقدامات درمانی بهداری کارخانه دانیال استیل
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => void handleExportJson()}
                      className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      <FileJson className="w-4 h-4 text-cyan-700" />
                      <span>خروجی JSON</span>
                    </button>

                    <button
                      onClick={() => exportIncidentsToExcel(incidents, settings, metrics, 'HSE_Incidents_Log')}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>دانلود فایل اکسل</span>
                    </button>

                    {currentUser.role === 'hse_manager' && (
                      confirmReset ? (
                        <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-300 px-2.5 py-1.5 rounded-xl text-xs">
                          <span className="font-bold text-amber-900">بازنشانی به داده‌های اولیه؟</span>
                          <button
                            onClick={() => void handleResetToInitial()}
                            className="px-2 py-0.5 bg-amber-600 text-white rounded font-bold hover:bg-amber-700 cursor-pointer"
                          >
                            بله
                          </button>
                          <button
                            onClick={() => setConfirmReset(false)}
                            className="px-2 py-0.5 bg-white text-slate-700 border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                          >
                            انصراف
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmReset(true)}
                          className="flex items-center gap-1.5 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold transition cursor-pointer"
                          title="بازنشانی پایگاه داده به ۵ پرونده نمونه اولیه"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>بازنشانی اولیه</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                <IncidentListTable
                  incidents={incidents}
                  currentUser={currentUser}
                  settings={settings}
                  onViewOfficialForm={(inc) => {
                    setSelectedIncidentForForm(inc);
                  }}
                  onEditIncident={(inc) => {
                    setEditingIncident(inc);
                    setIsNewIncidentOpen(true);
                  }}
                  onQuickSignSupervisor={(inc) => {
                    void handleQuickSignSupervisor(inc);
                  }}
                  onDeleteIncident={(id) => {
                    void handleDeleteIncident(id);
                  }}
                  onBulkDeleteIncidents={(ids) => {
                    void handleBulkDeleteIncidents(ids);
                  }}
                  onUpdateLostWorkdays={handleUpdateLostWorkdays}
                />
              </div>
            )}

            {/* تب ۳: پیش‌نمایش فرم رسمی پیوست F-HS-07-00 */}
            {currentTab === 'form_preview' && (
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base text-slate-800">
                      پیش‌نمایش فرم چاپی استاندارد گزارش حادثه
                    </h3>
                    <p className="text-xs text-slate-500">
                      فرمت پیوستی معتبر شرکت دانیال استیل با کدفرم F-HS-07-00 جهت بایگانی فیزیکی و بازرسی اداره کار
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">انتخاب پرونده:</span>
                    <select
                      value={selectedIncidentForForm?.id || incidents[0]?.id || ''}
                      onChange={(e) => {
                        const found = incidents.find(i => i.id === e.target.value);
                        if (found) setSelectedIncidentForForm(found);
                      }}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 cursor-pointer"
                    >
                      {incidents.map(inc => (
                        <option key={inc.id} value={inc.id}>
                          {inc.id} - {inc.injuredPerson?.fullName} ({inc.injuredPerson?.department})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedIncidentForForm ? (
                  <OfficialIncidentForm
                    incident={selectedIncidentForForm}
                    currentUserRole={currentUser.role}
                    onUpdateIncident={(inc) => {
                      void handleSaveIncident(inc);
                    }}
                    onUpdateLostWorkdays={handleUpdateLostWorkdays}
                  />
                ) : (
                  <div className="p-12 text-center bg-white rounded-xl border border-slate-200 text-slate-400">
                    پرونده‌ای جهت نمایش فرم انتخاب نشده است.
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* مدال مشاهده و چاپ فرم رسمی F-HS-07-00 هنگام کلیک روی ردیف‌های جدول */}
      {selectedIncidentForForm && currentTab !== 'form_preview' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] p-4 sm:p-6 overflow-y-auto">
            <OfficialIncidentForm
              incident={selectedIncidentForForm}
              onClose={() => setSelectedIncidentForForm(null)}
              currentUserRole={currentUser.role}
              onUpdateIncident={(inc) => {
                void handleSaveIncident(inc);
              }}
              onUpdateLostWorkdays={handleUpdateLostWorkdays}
              isPrintModal={true}
            />
          </div>
        </div>
      )}

      {/* مدال ثبت و ویرایش حادثه */}
      <IncidentFormModal
        isOpen={isNewIncidentOpen}
        onClose={() => {
          setIsNewIncidentOpen(false);
          setEditingIncident(null);
        }}
        onSave={(inc) => {
          void handleSaveIncident(inc);
        }}
        settings={settings}
        currentUser={currentUser}
        personnel={personnel}
        safetyOfficers={safetyOfficerNames}
        initialIncident={editingIncident}
      />

      {/* مدال ثبت سریع وضعیت بحرانی (SOS / کد قرمز) */}
      <EmergencyAlertModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        settings={settings}
        currentShift={activeShift}
        currentOfficerName={settings.shifts[activeShift]?.officer || currentUser.name}
        onEmergencySubmit={(inc) => {
          void handleEmergencySubmit(inc);
        }}
      />

      {/* مدال مدیریت دسترسی و ماتریس مجوزها */}
      <UserAccessManager
        users={users}
        currentUser={currentUser}
        isOpenModal={isAccessManagerOpen}
        onCloseModal={() => setIsAccessManagerOpen(false)}
        onSelectUser={(user) => {
          setCurrentUser(user);
          showToast(`کاربر جاری به «${user.name}» (${user.department || 'HSE'}) تغییر یافت.`, 'info');
        }}
        onSaveUser={handleSaveUser}
        onDeleteUser={handleDeleteUser}
        onOpenPersonnelManager={() => setIsPersonnelModalOpen(true)}
        departments={settings.departments}
      />

      {/* مدال تنظیمات کارخانه و نفر-ساعت */}
      <FactorySettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        currentUser={currentUser}
        safetyOfficers={safetyOfficerNames}
        onSaveSettings={handleSaveSettings}
      />

      {/* مدال مدیریت و بارگذاری اکسل لیست پرسنل */}
      <PersonnelManagerModal
        isOpen={isPersonnelModalOpen}
        onClose={() => setIsPersonnelModalOpen(false)}
        personnel={personnel}
        departments={settings.departments}
        currentUser={currentUser}
        onImportBulk={handleImportPersonnelBulk}
        onSavePersonnel={handleSavePersonnel}
        onDeletePersonnel={handleDeletePersonnel}
      />
    </div>
  );
}
