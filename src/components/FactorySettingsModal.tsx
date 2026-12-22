import React, { useMemo, useState } from 'react';
import { FactorySettings, UserProfile } from '../types';
import { Sliders, Save, X, Building, Plus, AlertTriangle, RefreshCw, Search, Calendar } from 'lucide-react';
import { ROTATING_SAFETY_OFFICERS } from '../data/initialData';
import { getTodayJalaliDate } from '../utils/hseMetrics';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: FactorySettings;
  currentUser: UserProfile;
  safetyOfficers?: string[];
  onSaveSettings: (settings: FactorySettings) => void;
}

export const FactorySettingsModal: React.FC<Props> = (props) => {
  if (!props.isOpen) return null;
  return <FactorySettingsModalInner {...props} />;
};

const FactorySettingsModalInner: React.FC<Props> = ({
  onClose,
  settings,
  currentUser,
  safetyOfficers = [],
  onSaveSettings
}) => {
  const isDeveloper = currentUser.role === 'hse_manager';

  const [companyName, setCompanyName] = useState(settings.companyName);
  const [formCode, setFormCode] = useState(settings.formCode);
  const [totalWorkers, setTotalWorkers] = useState(settings.totalWorkers);
  const [totalManHours, setTotalManHours] = useState(settings.totalManHours);
  const [manHoursMode, setManHoursMode] = useState<'manual' | 'auto'>(settings.manHoursMode || 'manual');
  const [hoursPerWorker, setHoursPerWorker] = useState<number>(settings.hoursPerWorker || 220);
  const [referenceDate, setReferenceDate] = useState<string>(settings.referenceDate || '');
  const [formulaBasis, setFormulaBasis] = useState<1000000 | 200000>(settings.formulaBasis || 1000000);
  const [morningOfficer, setMorningOfficer] = useState(settings.shifts.morning.officer);
  const [eveningOfficer, setEveningOfficer] = useState(settings.shifts.evening.officer);
  const [nightOfficer, setNightOfficer] = useState(settings.shifts.night.officer);
  const [rotatingMode, setRotatingMode] = useState<boolean>(settings.shifts.rotatingMode ?? true);
  const [departments, setDepartments] = useState<string[]>(settings.departments || []);
  const [newDeptInput, setNewDeptInput] = useState<string>('');
  const [deptSearch, setDeptSearch] = useState<string>('');
  const [inlineError, setInlineError] = useState<string | null>(null);

  const availableOfficers = useMemo(() => {
    const list = new Set<string>([
      ...(settings.shifts.rotatingOfficers || []),
      ...ROTATING_SAFETY_OFFICERS,
      ...safetyOfficers,
      morningOfficer,
      eveningOfficer,
      nightOfficer,
    ]);
    return Array.from(list).map((s) => s.trim()).filter(Boolean);
  }, [settings.shifts.rotatingOfficers, safetyOfficers, morningOfficer, eveningOfficer, nightOfficer]);

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter((d) => d.toLowerCase().includes(q));
  }, [departments, deptSearch]);

  const handleRotateShifts = () => {
    if (!isDeveloper) return;
    // چرخش استاندارد: صبح ← عصر، عصر ← شب، شب ← صبح
    const prevMorning = morningOfficer;
    const prevEvening = eveningOfficer;
    const prevNight = nightOfficer;
    setMorningOfficer(prevNight);
    setEveningOfficer(prevMorning);
    setNightOfficer(prevEvening);
    setInlineError(null);
  };

  const handleAddDepartment = () => {
    if (!isDeveloper) {
      setInlineError('دسترسی محدود: افزودن واحد کاری فقط برای دولوپر / مدیر ارشد HSE مجاز است.');
      return;
    }
    const trimmed = newDeptInput.trim();
    if (!trimmed) return;
    if (departments.includes(trimmed)) {
      setInlineError('این واحد کاری قبلاً ثبت شده است.');
      return;
    }
    setDepartments([...departments, trimmed]);
    setNewDeptInput('');
    setInlineError(null);
  };

  const handleRemoveDepartment = (deptToRemove: string) => {
    if (!isDeveloper) {
      setInlineError('دسترسی محدود: حذف واحد کاری فقط برای دولوپر / مدیر ارشد HSE مجاز است.');
      return;
    }
    if (departments.length <= 1) {
      setInlineError('حداقل یک واحد کاری باید در سیستم باقی بماند.');
      return;
    }
    setDepartments(departments.filter((d) => d !== deptToRemove));
    setInlineError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDeveloper) {
      setInlineError('دسترسی محدود: ذخیره تنظیمات کارخانه و ساختار فقط برای دولوپر / مدیر ارشد HSE مجاز است.');
      return;
    }
    const rotatingOfficers = Array.from(
      new Set([morningOfficer, eveningOfficer, nightOfficer].map((s) => s.trim()).filter(Boolean))
    );

    const finalWorkers = Math.max(1, Number(totalWorkers) || 318);
    const finalHoursPerWorker = Math.max(1, Number(hoursPerWorker) || 220);
    const finalManHours =
      manHoursMode === 'manual'
        ? Math.max(1, Number(totalManHours) || 500000)
        : Math.max(1, Math.round(finalWorkers * finalHoursPerWorker));

    onSaveSettings({
      ...settings,
      companyName,
      formCode,
      totalWorkers: finalWorkers,
      totalManHours: finalManHours,
      manHoursMode,
      hoursPerWorker: finalHoursPerWorker,
      referenceDate: referenceDate.trim() || undefined,
      formulaBasis,
      departments,
      shifts: {
        morning: { ...settings.shifts.morning, officer: morningOfficer },
        evening: { ...settings.shifts.evening, officer: eveningOfficer },
        night: { ...settings.shifts.night, officer: nightOfficer },
        rotatingMode,
        rotatingOfficers: rotatingOfficers.length > 0 ? rotatingOfficers : ROTATING_SAFETY_OFFICERS,
      }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 font-['Vazirmatn',sans-serif]">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-600 rounded-xl text-white">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base md:text-lg">تنظیمات پایه‌ای کارخانه، واحدها و ضرایب HSE</h3>
              <p className="text-xs text-slate-400">تنظیم پارامترهای فرمول‌های FSI، نفر-ساعت، شیفت چرخشی و تعریف واحدهای کاری</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
          {!isDeveloper && (
            <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl flex items-center gap-2 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                توجه: ویرایش تنظیمات کارخانه و واحدهای کاری صرفاً برای نقش <strong>دولپر / مدیر ارشد HSE</strong> مجاز است.
              </span>
            </div>
          )}

          {inlineError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold flex items-center justify-between">
              <span>{inlineError}</span>
              <button type="button" onClick={() => setInlineError(null)} className="text-rose-500 hover:text-rose-700 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام سازمان / کارخانه</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={!isDeveloper}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs disabled:bg-slate-100 disabled:text-slate-500"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">کد فرم مصوب گزارش حادثه</label>
              <input
                type="text"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                disabled={!isDeveloper}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold disabled:bg-slate-100 disabled:text-slate-500"
                required
              />
            </div>

            <div className="p-3 bg-cyan-50 rounded-xl border border-cyan-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-bold text-cyan-950">
                  کل نفر-ساعت کارکرد کارخانه (Man-Hours)
                </label>
                <div className="inline-flex rounded-lg border border-cyan-300 bg-white overflow-hidden text-[10px] font-bold">
                  <button
                    type="button"
                    disabled={!isDeveloper}
                    onClick={() => setManHoursMode('manual')}
                    className={`px-2 py-0.5 cursor-pointer disabled:opacity-60 ${
                      manHoursMode === 'manual' ? 'bg-cyan-700 text-white' : 'text-cyan-900 hover:bg-cyan-50'
                    }`}
                  >
                    ورود دستی
                  </button>
                  <button
                    type="button"
                    disabled={!isDeveloper}
                    onClick={() => setManHoursMode('auto')}
                    className={`px-2 py-0.5 cursor-pointer disabled:opacity-60 ${
                      manHoursMode === 'auto' ? 'bg-cyan-700 text-white' : 'text-cyan-900 hover:bg-cyan-50'
                    }`}
                  >
                    محاسبه خودکار
                  </button>
                </div>
              </div>
              {manHoursMode === 'manual' ? (
                <>
                  <p className="text-[10px] text-cyan-800">مقدار واقعی محاسبه‌شده (مخرج فرمول‌های AFR، ASR و FSI)</p>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={totalManHours}
                    onChange={(e) => setTotalManHours(Number(e.target.value))}
                    disabled={!isDeveloper}
                    className="w-full px-3 py-2 bg-white border border-cyan-400 rounded-lg text-sm font-bold text-cyan-950 font-mono disabled:bg-slate-100 disabled:text-slate-500"
                    required
                  />
                </>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-cyan-800 shrink-0">ساعت کارکرد هر نفر:</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={hoursPerWorker}
                      onChange={(e) => setHoursPerWorker(Number(e.target.value))}
                      disabled={!isDeveloper}
                      className="w-24 px-2 py-1 bg-white border border-cyan-400 rounded-lg text-xs font-bold text-cyan-950 font-mono disabled:bg-slate-100"
                    />
                  </div>
                  <div className="text-[11px] font-bold text-cyan-900 bg-white/80 px-2.5 py-1.5 rounded-lg border border-cyan-200 font-mono">
                    {((Number(totalWorkers) || 0) * (Number(hoursPerWorker) || 0)).toLocaleString('fa-IR')} نفر-ساعت
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div>
                <label className="block font-bold text-slate-800 mb-1">تعداد کل پرسنل فعال کارخانه</label>
                <p className="text-[10px] text-slate-500 mb-1.5">جهت محاسبه سرانه آسیب و نفر-ساعت خودکار</p>
                <input
                  type="number"
                  min="1"
                  value={totalWorkers}
                  onChange={(e) => setTotalWorkers(Number(e.target.value))}
                  disabled={!isDeveloper}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-800 font-mono disabled:bg-slate-100 disabled:text-slate-500"
                  required
                />
              </div>
              <div className="pt-1 border-t border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 flex items-center gap-1 text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-cyan-700" />
                    <span>تاریخ مبنای محاسبه روزهای ایمن (اختیاری)</span>
                  </label>
                  {referenceDate && isDeveloper && (
                    <button
                      type="button"
                      onClick={() => setReferenceDate('')}
                      className="text-[10px] text-cyan-700 hover:underline cursor-pointer"
                    >
                      خودکار تهران
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  dir="ltr"
                  placeholder={`خودکار تهران (${getTodayJalaliDate()})`}
                  value={referenceDate}
                  onChange={(e) => setReferenceDate(e.target.value)}
                  disabled={!isDeveloper}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-mono text-left disabled:bg-slate-100"
                />
              </div>
            </div>
          </div>

          {/* بخش تعریف و مدیریت واحدهای کاری کارخانه */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="font-bold text-slate-800 flex items-center gap-2">
                <Building className="w-4 h-4 text-cyan-700" />
                <span>واحدهای کاری / کارگاه‌های شرکت ({departments.length}):</span>
              </label>
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="جستجو در واحدها..."
                  value={deptSearch}
                  onChange={(e) => setDeptSearch(e.target.value)}
                  className="w-full pr-8 pl-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px]"
                />
              </div>
            </div>

            {isDeveloper && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="نام واحد جدید (مثلا: خط برش لیزر)"
                  value={newDeptInput}
                  onChange={(e) => setNewDeptInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDepartment();
                    }
                  }}
                  className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddDepartment}
                  className="flex items-center gap-1 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن واحد</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2 bg-white rounded-lg border border-slate-200">
              {filteredDepartments.length === 0 ? (
                <span className="text-[11px] text-slate-400 p-1">واحدی مطابق جستجو یافت نشد.</span>
              ) : (
                filteredDepartments.map((dept) => (
                  <div
                    key={dept}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-300 text-xs text-slate-800 font-medium"
                  >
                    <span>{dept}</span>
                    {isDeveloper && (
                      <button
                        type="button"
                        onClick={() => handleRemoveDepartment(dept)}
                        className="text-slate-400 hover:text-rose-600 transition cursor-pointer"
                        title="حذف واحد کاری"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <label className="block font-bold text-slate-800 mb-1">مبنای استاندارد ضریب تکرار (AFR Basis)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
              <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="basis"
                  checked={formulaBasis === 1000000}
                  disabled={!isDeveloper}
                  onChange={() => setFormulaBasis(1000000)}
                />
                <span className="font-semibold">استاندارد بین‌المللی ۱,۰۰۰,۰۰۰ ساعت (ISO/ILO)</span>
              </label>
              <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="basis"
                  checked={formulaBasis === 200000}
                  disabled={!isDeveloper}
                  onChange={() => setFormulaBasis(200000)}
                />
                <span className="font-semibold">استاندارد ۲۰۰,۰۰۰ ساعت (OSHA Rate)</span>
              </label>
            </div>
          </div>

          {/* مهندسان ایمنی و بهداشت — چیدمان شیفت چرخشی */}
          <div className="p-3.5 bg-cyan-50/70 rounded-xl border border-cyan-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="block font-bold text-slate-900">
                  شیفت‌های چرخشی ۳ مهندس ایمنی و بهداشت
                </span>
                <label className="inline-flex items-center gap-1.5 mt-1 text-[11px] text-cyan-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rotatingMode}
                    disabled={!isDeveloper}
                    onChange={(e) => setRotatingMode(e.target.checked)}
                  />
                  <span>فعال‌سازی حالت شیفت چرخشی بین مهندسان ایمنی و بهداشت</span>
                </label>
              </div>

              {isDeveloper && rotatingMode && (
                <button
                  type="button"
                  onClick={handleRotateShifts}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-700 hover:bg-cyan-800 text-white rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 shadow-xs"
                  title="انتقال نوبتی: صبح ← عصر ← شب ← صبح"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>چرخش شیفت‌ها (صبح ← عصر ← شب)</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <span className="text-[11px] font-semibold text-slate-700 block mb-1">شیفت ۱ (صبح ۰۶-۱۴):</span>
                <select
                  value={morningOfficer}
                  onChange={(e) => setMorningOfficer(e.target.value)}
                  disabled={!isDeveloper}
                  className="w-full px-2.5 py-1.5 bg-white border border-cyan-300 rounded-lg text-xs font-semibold disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {availableOfficers.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-700 block mb-1">شیفت ۲ (عصر ۱۴-۲۲):</span>
                <select
                  value={eveningOfficer}
                  onChange={(e) => setEveningOfficer(e.target.value)}
                  disabled={!isDeveloper}
                  className="w-full px-2.5 py-1.5 bg-white border border-cyan-300 rounded-lg text-xs font-semibold disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {availableOfficers.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-700 block mb-1">شیفت ۳ (شب ۲۲-۰۶):</span>
                <select
                  value={nightOfficer}
                  onChange={(e) => setNightOfficer(e.target.value)}
                  disabled={!isDeveloper}
                  className="w-full px-2.5 py-1.5 bg-white border border-cyan-300 rounded-lg text-xs font-semibold disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {availableOfficers.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              انصراف
            </button>
            {isDeveloper && (
              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-bold transition cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>ذخیره تنظیمات</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
