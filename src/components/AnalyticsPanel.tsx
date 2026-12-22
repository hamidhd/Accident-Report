import React, { useState } from 'react';
import { Incident, FactorySettings, HseMetrics, ShiftType } from '../types';
import { calculateHseMetrics, SHIFT_LABELS, INCIDENT_TYPE_LABELS, SEVERITY_LABELS, getTodayJalaliDate } from '../utils/hseMetrics';
import { exportIncidentsToExcel } from '../utils/excelExport';
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  Calendar, 
  Download, 
  Award,
  HelpCircle,
  Building2,
  Activity,
  Layers,
  Edit3,
  ChevronUp,
  Save,
  RotateCcw
} from 'lucide-react';

interface Props {
  incidents: Incident[];
  settings: FactorySettings;
  onSelectIncident?: (incident: Incident) => void;
  onUpdateLostWorkdays?: (incidentId: string, days: number) => void;
  onSaveSettings?: (settings: FactorySettings) => Promise<void> | void;
}

export const AnalyticsPanel: React.FC<Props> = ({
  incidents,
  settings,
  onSelectIncident,
  onUpdateLostWorkdays,
  onSaveSettings
}) => {
  const [selectedShiftFilter, setSelectedShiftFilter] = useState<string>('all');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('all');
  const [showFormulaGuide, setShowFormulaGuide] = useState<boolean>(false);
  const [showLostDaysEditor, setShowLostDaysEditor] = useState<boolean>(false);
  const [showManHoursEditor, setShowManHoursEditor] = useState<boolean>(false);

  const [manHoursMode, setManHoursMode] = useState<'manual' | 'auto'>(settings.manHoursMode || 'manual');
  const [manualManHoursInput, setManualManHoursInput] = useState<string>(String(settings.totalManHours));
  const [hoursPerWorkerInput, setHoursPerWorkerInput] = useState<string>(String(settings.hoursPerWorker || 220));
  const [refDateInput, setRefDateInput] = useState<string>(settings.referenceDate || '');

  const effectiveManHours = showManHoursEditor
    ? manHoursMode === 'manual'
      ? Math.max(1, Number(manualManHoursInput) || settings.totalManHours)
      : Math.max(1, Math.round((settings.totalWorkers || 1) * (Number(hoursPerWorkerInput) || 220)))
    : settings.totalManHours;

  const effectiveSettings: FactorySettings = showManHoursEditor
    ? {
        ...settings,
        totalManHours: effectiveManHours,
        manHoursMode,
        hoursPerWorker: Number(hoursPerWorkerInput) || 220,
        referenceDate: refDateInput.trim() || undefined,
      }
    : settings;

  const openManHoursEditor = () => {
    if (!showManHoursEditor) {
      setManHoursMode(settings.manHoursMode || 'manual');
      setManualManHoursInput(String(settings.totalManHours));
      setHoursPerWorkerInput(String(settings.hoursPerWorker || 220));
      setRefDateInput(settings.referenceDate || '');
    }
    setShowManHoursEditor(!showManHoursEditor);
  };

  const handleSaveManHours = async () => {
    if (!onSaveSettings) return;
    const cleanHours = Math.max(1, Math.round(Number(hoursPerWorkerInput) || 220));
    const finalManHours =
      manHoursMode === 'manual'
        ? Math.max(1, Math.round(Number(manualManHoursInput) || settings.totalManHours))
        : Math.max(1, Math.round((settings.totalWorkers || 1) * cleanHours));

    await onSaveSettings({
      ...settings,
      totalManHours: finalManHours,
      manHoursMode,
      hoursPerWorker: cleanHours,
      referenceDate: refDateInput.trim() || undefined,
    });
    setShowManHoursEditor(false);
  };

  // فیلتر داده‌ها
  const filteredIncidents = incidents.filter(inc => {
    if (selectedShiftFilter !== 'all' && inc.shift !== selectedShiftFilter) return false;
    if (selectedDeptFilter !== 'all' && inc.injuredPerson.department !== selectedDeptFilter) return false;
    return true;
  });

  const metrics: HseMetrics = calculateHseMetrics(filteredIncidents, effectiveSettings);
  const activeRefDateLabel = effectiveSettings.referenceDate?.trim() || `${getTodayJalaliDate()} (به وقت تهران)`;

  const handleExport = () => {
    exportIncidentsToExcel(filteredIncidents, effectiveSettings, metrics, 'HSE_Analytics_DanialSteel');
  };

  // رنگ‌بندی کارت FSI
  const getFsiTheme = (status: string) => {
    switch (status) {
      case 'ideal':
        return {
          bg: 'bg-emerald-50 border-emerald-300',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          text: 'text-emerald-700',
          label: 'ایمن و مطلوب (FSI < 0.1)'
        };
      case 'good':
        return {
          bg: 'bg-teal-50 border-teal-300',
          badge: 'bg-teal-100 text-teal-800 border-teal-300',
          text: 'text-teal-700',
          label: 'قابل قبول (۰.۱ تا ۰.۳)'
        };
      case 'moderate':
        return {
          bg: 'bg-amber-50 border-amber-300',
          badge: 'bg-amber-100 text-amber-800 border-amber-300',
          text: 'text-amber-700',
          label: 'هشدار متوسط (۰.۳ تا ۰.۷)'
        };
      default:
        return {
          bg: 'bg-rose-50 border-rose-300',
          badge: 'bg-rose-100 text-rose-800 border-rose-300',
          text: 'text-rose-700',
          label: 'بحرانی و پرخطر (FSI ≥ 0.7)'
        };
    }
  };

  const fsiTheme = getFsiTheme(metrics.fsiStatus);

  return (
    <div className="space-y-6">
      {/* هدر کنترل پنل و فیلترها و دکمه اکسل */}
      <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-cyan-600" />
            <h2 className="text-lg md:text-xl font-bold text-slate-800">
              داشبورد تحلیلی شاخص‌های حوادث و ایمنی کارخانه
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-500 mt-1">
            محاسبه خودکار ضرایب FSI، AFR و ASR بر اساس{' '}
            <strong className="text-slate-800">{effectiveManHours.toLocaleString('fa-IR')}</strong>{' '}
            نفر-ساعت کارکرد ({effectiveSettings.manHoursMode === 'auto' ? 'محاسبه تقریبی' : 'مقدار دستی'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* دکمه ورود دستی نفر-ساعت و تاریخ مرجع */}
          {onSaveSettings && (
            <button
              type="button"
              onClick={openManHoursEditor}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs md:text-sm font-bold border transition cursor-pointer ${
                showManHoursEditor
                  ? 'bg-cyan-700 text-white border-cyan-800 shadow-xs'
                  : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border-cyan-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>نفر-ساعت ({effectiveManHours.toLocaleString('fa-IR')})</span>
            </button>
          )}

          {/* دکمه ورود و ویرایش سریع روزهای از دست رفته */}
          {onUpdateLostWorkdays && (
            <button
              onClick={() => setShowLostDaysEditor(!showLostDaysEditor)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs md:text-sm font-bold border transition cursor-pointer ${
                showLostDaysEditor
                  ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
              }`}
            >
              <Edit3 className="w-4 h-4" />
              <span>ورود روزهای از دست رفته ({metrics.totalLostWorkdays} روز)</span>
            </button>
          )}

          {/* دکمه راهنمای فرمول‌ها */}
          <button
            onClick={() => setShowFormulaGuide(!showFormulaGuide)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs md:text-sm font-medium transition cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-cyan-700" />
            <span>فرمول‌های محاسباتی</span>
          </button>

          {/* فیلتر شیفت */}
          <select
            value={selectedShiftFilter}
            onChange={(e) => setSelectedShiftFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs md:text-sm text-slate-700 font-medium focus:ring-2 focus:ring-cyan-500 cursor-pointer"
          >
            <option value="all">همه شیفت‌ها (۳ شیفت)</option>
            <option value="morning">شیفت ۱ (صبح)</option>
            <option value="evening">شیفت ۲ (عصر)</option>
            <option value="night">شیفت ۳ (شب)</option>
          </select>

          {/* فیلتر واحد */}
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs md:text-sm text-slate-700 font-medium focus:ring-2 focus:ring-cyan-500 cursor-pointer"
          >
            <option value="all">تمام واحدهای کارخانه</option>
            {settings.departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>

          {/* خروجی اکسل */}
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs md:text-sm font-semibold shadow-xs transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>خروجی اکسل (Excel)</span>
          </button>
        </div>
      </div>

      {/* پنل بازشونده ورود دستی نفر-ساعت و تنظیم تاریخ مرجع روزهای ایمن */}
      {showManHoursEditor && onSaveSettings && (
        <div className="bg-cyan-50/80 border border-cyan-300 rounded-xl p-4 md:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-cyan-200 pb-3">
            <div>
              <h3 className="font-bold text-cyan-950 text-sm md:text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-700" />
                <span>ورود دستی نفر-ساعت کارکرد و تاریخ مرجع محاسبه</span>
              </h3>
              <p className="text-xs text-cyan-800 mt-0.5">
                با تغییر مقدار نفر-ساعت، شاخص‌های <strong>AFR</strong>، <strong>ASR</strong> و <strong>FSI</strong> در لحظه پیش‌نمایش داده می‌شوند و با ذخیره در پایگاه داده ثبت می‌گردند.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowManHoursEditor(false)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-cyan-100 text-cyan-900 border border-cyan-300 rounded-lg text-xs font-bold cursor-pointer self-start"
            >
              <ChevronUp className="w-4 h-4" />
              <span>بستن</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-white p-3.5 rounded-xl border border-cyan-200 space-y-2.5 md:col-span-2">
              <div className="flex flex-wrap gap-3">
                <label className="flex items-center gap-1.5 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name="mhMode"
                    checked={manHoursMode === 'manual'}
                    onChange={() => setManHoursMode('manual')}
                  />
                  <span>ورود دستی نفر-ساعت دقیق (توصیه‌شده)</span>
                </label>
                <label className="flex items-center gap-1.5 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name="mhMode"
                    checked={manHoursMode === 'auto'}
                    onChange={() => setManHoursMode('auto')}
                  />
                  <span>محاسبه خودکار (تعداد پرسنل × ساعت دوره)</span>
                </label>
              </div>

              {manHoursMode === 'manual' ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label className="text-slate-700 font-semibold shrink-0">نفر-ساعت کل دوره:</label>
                  <input
                    type="number"
                    min="1"
                    step="100"
                    value={manualManHoursInput}
                    onChange={(e) => setManualManHoursInput(e.target.value)}
                    placeholder="مثلا: 645000"
                    className="flex-1 px-3 py-2 border border-cyan-400 rounded-lg font-mono font-bold text-sm text-cyan-950 bg-white"
                  />
                  <span className="text-slate-500 text-[11px] shrink-0">نفر-ساعت</span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-2 bg-slate-100 rounded-lg font-bold text-slate-700 font-mono">
                    {settings.totalWorkers} نفر
                  </span>
                  <span className="font-bold text-slate-500">×</span>
                  <input
                    type="number"
                    min="1"
                    max="5000"
                    value={hoursPerWorkerInput}
                    onChange={(e) => setHoursPerWorkerInput(e.target.value)}
                    className="w-28 px-3 py-2 border border-cyan-400 rounded-lg font-mono font-bold text-sm text-cyan-950 bg-white text-center"
                  />
                  <span className="text-slate-600">ساعت =</span>
                  <span className="px-3 py-2 bg-cyan-100 text-cyan-950 rounded-lg font-mono font-black text-sm">
                    {effectiveManHours.toLocaleString('fa-IR')} نفر-ساعت
                  </span>
                </div>
              )}
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-cyan-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800">تاریخ مرجع امروز (اختیاری)</label>
                {refDateInput && (
                  <button
                    type="button"
                    onClick={() => setRefDateInput('')}
                    className="text-[10px] text-cyan-700 hover:text-cyan-950 font-bold flex items-center gap-0.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>خودکار تهران</span>
                  </button>
                )}
              </div>
              <input
                type="text"
                value={refDateInput}
                onChange={(e) => setRefDateInput(e.target.value)}
                placeholder={getTodayJalaliDate()}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs text-slate-900 bg-white"
              />
              <p className="text-[10px] text-slate-500 leading-relaxed">
                در صورت خالی بودن، محاسبه روزهای ایمن بر اساس تاریخ رسمی ایران (<strong>{getTodayJalaliDate()}</strong>) انجام می‌شود.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManHoursEditor(false)}
              className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => void handleSaveManHours()}
              className="flex items-center gap-1.5 px-5 py-2 bg-cyan-700 hover:bg-cyan-800 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>ذخیره نفر-ساعت و تاریخ مرجع</span>
            </button>
          </div>
        </div>
      )}

      {/* مودال یا بخش بازشونده راهنمای فرمول‌های استاندارد HSE */}
      {showFormulaGuide && (
        <div className="bg-slate-900 text-slate-100 p-5 rounded-xl border border-slate-700 text-xs md:text-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-cyan-400 text-sm">
              مبانی ریاضی و استانداردهای بین‌المللی محاسبات شاخص‌های ایمنی کارخانه دانیال استیل
            </span>
            <button
              onClick={() => setShowFormulaGuide(false)}
              className="text-slate-400 hover:text-white"
            >
              بستن ×
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
              <div className="font-bold text-cyan-300 mb-1">۱. ضریب تکرار حوادث (AFR)</div>
              <div className="text-[11px] text-slate-400 mb-2">Accident Frequency Rate</div>
              <div className="font-mono bg-slate-950 p-2 rounded text-emerald-400 text-xs text-center direction-ltr">
                AFR = (Total Incidents × 1,000,000) / Man-Hours
              </div>
              <p className="mt-2 text-[11px] text-slate-300">
                بیانگر تعداد حوادث به ازای هر یک میلیون نفر-ساعت کارکرد پرسنل کارخانه است.
              </p>
            </div>

            <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
              <div className="font-bold text-amber-300 mb-1">۲. ضریب شدت حوادث (ASR)</div>
              <div className="text-[11px] text-slate-400 mb-2">Accident Severity Rate</div>
              <div className="font-mono bg-slate-950 p-2 rounded text-amber-400 text-xs text-center direction-ltr">
                ASR = (Lost Workdays × 1,000) / Man-Hours
              </div>
              <p className="mt-2 text-[11px] text-slate-300">
                بیانگر تعداد روزهای کاری تلف شده (استراحت پزشکی) به ازای هر هزار نفر-ساعت کارکرد است.
              </p>
            </div>

            <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
              <div className="font-bold text-rose-300 mb-1">۳. شاخص فراوانی-شدت (FSI)</div>
              <div className="text-[11px] text-slate-400 mb-2">Frequency Severity Index</div>
              <div className="font-mono bg-slate-950 p-2 rounded text-rose-400 text-xs text-center direction-ltr">
                FSI = √ [ (AFR × ASR) / 1000 ]
              </div>
              <p className="mt-2 text-[11px] text-slate-300">
                شاخص ترکیبی سنجش همزمان تواتر و عمق آسیب‌ها. کمتر از ۰.۱ وضعیت عالی و بالای ۰.۷ وضعیت بحرانی است.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ردیف کارت‌های شاخص‌های کلیدی (KPI Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* کارت ویژه FSI */}
        <div className={`p-5 rounded-xl border ${fsiTheme.bg} shadow-xs relative overflow-hidden transition`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-700">شاخص FSI (تواتر و شدت)</span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${fsiTheme.badge}`}>
              {fsiTheme.label}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-black ${fsiTheme.text}`}>{metrics.fsi}</span>
            <span className="text-xs text-slate-500 font-medium">ضریب بدون بعد</span>
          </div>
          <div className="mt-3 text-[11px] text-slate-600 flex items-center justify-between pt-2 border-t border-slate-200">
            <span>فرمول: √(AFR × ASR / ۱۰۰۰)</span>
            <span className="font-semibold text-slate-800">
              {metrics.fsiStatus === 'ideal' ? 'وضعیت عالی' : metrics.fsiStatus === 'good' ? 'مطلوب' : 'نیازمند پایش'}
            </span>
          </div>
        </div>

        {/* ضریب تکرار حوادث (AFR) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-600">ضریب تکرار حوادث (AFR)</span>
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-md">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-800">{metrics.afr}</span>
            <span className="text-xs text-slate-400">به ازای ۱M ساعت</span>
          </div>
          <div className="mt-3 text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>حوادث: <strong className="text-slate-700">{metrics.totalIncidents} مورد</strong></span>
            {onSaveSettings && (
              <button
                type="button"
                onClick={openManHoursEditor}
                className="text-blue-700 hover:text-blue-900 font-bold underline cursor-pointer"
              >
                ویرایش نفر-ساعت
              </button>
            )}
          </div>
        </div>

        {/* ضریب شدت حوادث (ASR) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-600">ضریب شدت حوادث (ASR)</span>
              <div className="p-1.5 bg-amber-50 text-amber-600 rounded-md">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-800">{metrics.asr}</span>
              <span className="text-xs text-slate-400">به ازای ۱K ساعت</span>
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>روزهای از دست رفته: <strong className="text-amber-700">{metrics.totalLostWorkdays} روز</strong></span>
            {onUpdateLostWorkdays && (
              <button
                type="button"
                onClick={() => setShowLostDaysEditor(!showLostDaysEditor)}
                className="text-amber-800 hover:text-amber-950 font-bold underline cursor-pointer"
              >
                {showLostDaysEditor ? 'بستن ویرایش' : 'ورود / ویرایش'}
              </button>
            )}
          </div>
        </div>

        {/* روزهای بدون حادثه (LTI و کل حوادث) */}
        <div className="bg-gradient-to-br from-cyan-900 to-slate-900 text-white p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-cyan-200">روزهای ایمن متوالی (بدون LTI)</span>
              <div className="p-1.5 bg-white/10 text-cyan-300 rounded-md">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              {metrics.hasLtiIncident ? (
                <>
                  <span className="text-3xl font-black text-cyan-400">{metrics.safeDaysWithoutLTI}</span>
                  <span className="text-xs text-cyan-200 font-medium">روز از آخرین LTI</span>
                </>
              ) : (
                <>
                  <span className="text-2xl font-black text-emerald-300">بدون LTI</span>
                  <span className="text-[11px] text-cyan-200/80 font-medium">غیبت کاری ثبت نشده</span>
                </>
              )}
            </div>
            {metrics.lastLtiDateLabel && (
              <div className="text-[10px] text-cyan-200/80 mt-1">
                آخرین حادثه LTI: <span className="font-mono text-white">{metrics.lastLtiDateLabel}</span>
              </div>
            )}
          </div>
          <div className="mt-3 text-[11px] text-cyan-100 flex flex-col gap-1 pt-2 border-t border-cyan-800/60">
            <div className="flex items-center justify-between">
              <span>بدون هرگونه حادثه:</span>
              <span className="font-bold text-white">
                {metrics.safeDaysWithoutIncident === null || metrics.safeDaysWithoutIncident === undefined
                  ? 'حادثه‌ای ثبت نشده'
                  : `${metrics.safeDaysWithoutIncident} روز`}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-cyan-200/90">
              <span>مبنای تاریخ امروز:</span>
              <span className="font-mono font-bold text-white">{activeRefDateLabel}</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-cyan-200/90">
              <span>نرخ بروز حادثه (IR):</span>
              <span className="font-bold text-white">{metrics.incidentRate} (OSHA)</span>
            </div>
          </div>
        </div>
      </div>

      {/* پنل بازشونده ورود مستقیم روزهای از دست رفته کاری (LTI) برای محاسبه آنی ASR و FSI */}
      {showLostDaysEditor && onUpdateLostWorkdays && (
        <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4 md:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200 pb-3">
            <div>
              <h3 className="font-bold text-amber-950 text-sm md:text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-700" />
                <span>ثبت و اصلاح مستقیم روزهای از دست رفته کاری (Lost Workdays)</span>
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                با تغییر مقدار روزهای استراحت پزشکی هر پرونده، شاخص‌های <strong>ASR</strong>، <strong>FSI</strong> و گزارش اکسل در لحظه به‌روزرسانی و در پایگاه داده ذخیره می‌شوند.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <div className="bg-white px-3 py-1.5 rounded-lg border border-amber-300 font-bold text-amber-950">
                جمع کل: <span className="font-mono text-sm">{metrics.totalLostWorkdays}</span> روز
              </div>
              <button
                type="button"
                onClick={() => setShowLostDaysEditor(false)}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg font-bold cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" />
                <span>بستن</span>
              </button>
            </div>
          </div>

          {filteredIncidents.length === 0 ? (
            <div className="p-6 text-center text-xs text-amber-800 bg-white rounded-lg border border-amber-200">
              هیچ پرونده حادثه‌ای در فیلتر انتخابی وجود ندارد. ابتدا یک حادثه ثبت کنید.
            </div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-xl border border-amber-200">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-amber-100/70 border-b border-amber-200 text-amber-950 font-bold">
                    <th className="p-3">شناسه پرونده</th>
                    <th className="p-3">نام مصدوم و واحد</th>
                    <th className="p-3">تاریخ حادثه</th>
                    <th className="p-3">شدت</th>
                    <th className="p-3">تعداد روزهای از دست رفته کاری (LTI)</th>
                    <th className="p-3 text-center">فرم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100">
                  {filteredIncidents.map((inc) => {
                    const days = inc.hseSection?.lostWorkdays || 0;
                    const sevInfo = SEVERITY_LABELS[inc.severity];
                    return (
                      <tr key={inc.id} className="hover:bg-amber-50/40 transition">
                        <td className="p-3 font-mono font-bold text-slate-800">{inc.id}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-800">{inc.injuredPerson?.fullName || 'نامشخص'}</div>
                          <div className="text-[11px] text-slate-500">{inc.injuredPerson?.department}</div>
                        </td>
                        <td className="p-3 font-mono text-slate-600">{inc.incidentGeneral?.incidentDate || '—'}</td>
                        <td className="p-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${sevInfo.bg} ${sevInfo.color}`}>
                            {sevInfo.label.split(' ')[0]}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateLostWorkdays(inc.id, Math.max(0, days - 1))}
                              className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center border border-slate-300 cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="0"
                              max="365"
                              value={days}
                              onChange={(e) => onUpdateLostWorkdays(inc.id, Math.max(0, Number(e.target.value) || 0))}
                              className="w-16 px-2 py-1 border border-amber-400 rounded-lg text-center font-mono font-bold text-slate-900 bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => onUpdateLostWorkdays(inc.id, Math.min(365, days + 1))}
                              className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center border border-slate-300 cursor-pointer"
                            >
                              +
                            </button>
                            <span className="text-[11px] text-slate-600">روز</span>
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          {onSelectIncident && (
                            <button
                              type="button"
                              onClick={() => onSelectIncident(inc)}
                              className="text-cyan-700 hover:text-cyan-900 font-bold underline cursor-pointer"
                            >
                              مشاهده فرم
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* نمودارهای تحلیلی ۳ شیفت، نوع حادثه و توزیع واحدها */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ستون ۱: تحلیل مقایسه‌ای سه شیفت کاری مهندسان ایمنی و بهداشت */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm md:text-base">توزیع حوادث در سه شیفت کاری</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full">
                مهندسان ایمنی و بهداشت
              </span>
            </div>

            <div className="space-y-4">
              {(['morning', 'evening', 'night'] as ShiftType[]).map((shiftKey) => {
                const shiftInfo = SHIFT_LABELS[shiftKey];
                const shiftOfficer = settings.shifts[shiftKey].officer;
                const count = metrics.byShift[shiftKey] || 0;
                const percent = metrics.totalIncidents > 0 ? Math.round((count / metrics.totalIncidents) * 100) : 0;

                return (
                  <div key={shiftKey} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-800">{shiftInfo.title}</span>
                      <span className="text-slate-500 font-normal">{shiftInfo.time}</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                      <span>مهندس مسئول: <strong className="text-slate-700">{shiftOfficer}</strong></span>
                      <span className="font-bold text-slate-800">{count} حادثه ({percent}٪)</span>
                    </div>

                    <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${
                          shiftKey === 'morning' ? 'bg-amber-500' : shiftKey === 'evening' ? 'bg-blue-600' : 'bg-purple-600'
                        }`}
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 p-3 bg-indigo-50/60 rounded-lg border border-indigo-100 text-[11px] text-indigo-900 leading-relaxed">
            💡 <strong>تحلیل نوبتی:</strong> شیفت شب به دلیل افت هوشیاری و شیفت صبح به دلیل بارگیری‌های سنگین نیازمند بازرسی‌های مضاعف چک‌لیست تجهیزات حفاظت فردی هستند.
          </div>
        </div>

        {/* ستون ۲: انواع حوادث ثبت شده (مطابق چک‌باکس‌های فرم پیوست F-HS-07-00) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-600" />
                <h3 className="font-bold text-slate-800 text-sm md:text-base">تحلیل نوع جراحات و آسیب‌ها</h3>
              </div>
              <span className="text-xs text-slate-400">فرم F-HS-07-00</span>
            </div>

            <div className="space-y-3">
              {Object.entries(metrics.byType).map(([typeKey, count]) => {
                const label = INCIDENT_TYPE_LABELS[typeKey] || typeKey;
                const percent = metrics.totalIncidents > 0 ? Math.round((count / metrics.totalIncidents) * 100) : 0;

                return (
                  <div key={typeKey} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{label}</span>
                      <span className="font-bold text-slate-800">{count} مورد ({percent}٪)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-cyan-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>شدیدترین نوع: <strong className="text-rose-600">شکستگی و سوختگی</strong></span>
            <span>بیشترین فراوانی: <strong className="text-cyan-700">بریدگی با پلیسه</strong></span>
          </div>
        </div>

        {/* ستون ۳: توزیع حوادث در واحدهای کارخانه */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-sm md:text-base">رتبه‌بندی حوادث بر اساس واحدها</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">
                واحدهای کارخانه
              </span>
            </div>

            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {settings.departments.map((dept) => {
                const count = metrics.byDepartment[dept] || 0;
                const isHighRisk = count >= 2;

                return (
                  <div 
                    key={dept} 
                    className={`flex items-center justify-between p-2.5 rounded-lg border text-xs transition ${
                      isHighRisk ? 'bg-rose-50/60 border-rose-200' : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className={`w-2 h-2 rounded-full ${isHighRisk ? 'bg-rose-500' : 'bg-slate-300'}`}></span>
                      <span className="font-semibold text-slate-800 truncate">{dept}</span>
                    </div>
                    <span className={`font-bold px-2 py-0.5 rounded text-xs ${
                      isHighRisk ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {count} حادثه
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>تعداد واحدهای فعال: <strong>{settings.departments.length} واحد</strong></span>
            <span>کل پرسنل: <strong>{settings.totalWorkers} نفر</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
