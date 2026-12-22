import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import type { FactorySettings, PersonnelRecord, UserProfile } from '../types';
import {
  Users,
  Upload,
  Download,
  FileSpreadsheet,
  Search,
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  CheckCircle2,
  AlertTriangle,
  Building,
  RefreshCw,
} from 'lucide-react';
import { toAsciiDigits } from '../utils/hseMetrics';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  personnel: PersonnelRecord[];
  departments: string[];
  currentUser: UserProfile;
  onImportBulk: (payload: {
    records: PersonnelRecord[];
    mode: 'merge' | 'replace';
    syncDepartments: boolean;
    syncTotalWorkers: boolean;
  }) => Promise<{
    imported: number;
    total: number;
    addedDepartments: string[];
    settings: FactorySettings;
    personnel: PersonnelRecord[];
  } | null>;
  onSavePersonnel: (record: PersonnelRecord) => Promise<void>;
  onDeletePersonnel: (personnelCode: string) => Promise<void>;
}

function normalizeHeaderKey(header: string): string {
  return String(header || '')
    .replace(/[\u200c\u200b\u00a0]/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function normalizeText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u200c\u200b]/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDigits(value: unknown): string {
  return toAsciiDigits(normalizeText(value)).replace(/\s+/g, '');
}

function mapExcelRowToPersonnel(raw: Record<string, unknown>): PersonnelRecord | null {
  const normalizedEntries = Object.entries(raw).map(([k, v]) => ({
    key: normalizeHeaderKey(k),
    val: v,
  }));

  const findValue = (patterns: string[]): unknown => {
    for (const pattern of patterns) {
      const exact = normalizedEntries.find((entry) => entry.key === pattern);
      if (exact && normalizeText(exact.val) !== '') return exact.val;
    }
    for (const pattern of patterns) {
      const partial = normalizedEntries.find((entry) => entry.key.includes(pattern));
      if (partial && normalizeText(partial.val) !== '') return partial.val;
    }
    return '';
  };

  const personnelCode = normalizeDigits(
    findValue([
      'کد پرسنلی',
      'شماره پرسنلی',
      'کدپرسنلی',
      'شماره کارمندی',
      'personnelcode',
      'personnel code',
      'code',
      'id',
    ])
  );

  const fullName = normalizeText(
    findValue([
      'نام و نام خانوادگی',
      'نام و نامخانوادگی',
      'نام کامل',
      'نام پرسنل',
      'نام',
      'fullname',
      'full name',
      'name',
    ])
  );

  const department = normalizeText(
    findValue([
      'واحد',
      'بخش',
      'قسمت',
      'دپارتمان',
      'واحد کاری',
      'محل خدمت',
      'department',
      'unit',
    ])
  );

  const nationalId = normalizeDigits(
    findValue([
      'کد ملی',
      'کدملی',
      'شماره ملی',
      'nationalid',
      'national id',
    ])
  );

  const phone = normalizeDigits(
    findValue([
      'شماره همراه',
      'موبایل',
      'تلفن همراه',
      'تلفن',
      'شماره تماس',
      'همراه',
      'phone',
      'mobile',
    ])
  );

  const startDate = normalizeText(
    findValue([
      'تاریخ شروع به کار',
      'تاریخ استخدام',
      'تاریخ شروع',
      'شروع به کار',
      'startdate',
      'start date',
    ])
  );

  if (!personnelCode || !fullName) {
    return null;
  }

  return {
    personnelCode,
    fullName,
    department: department || 'نامشخص',
    nationalId: nationalId || undefined,
    phone: phone || undefined,
    startDate: startDate ? toAsciiDigits(startDate) : undefined,
  };
}

export const PersonnelManagerModal: React.FC<Props> = (props) => {
  if (!props.isOpen) return null;
  return <PersonnelManagerModalInner {...props} />;
};

const PersonnelManagerModalInner: React.FC<Props> = ({
  onClose,
  personnel,
  departments,
  currentUser,
  onImportBulk,
  onSavePersonnel,
  onDeletePersonnel,
}) => {
  const isDeveloper = currentUser.role === 'hse_manager';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<'list' | 'import' | 'add_edit'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('all');

  // استیت بارگذاری اکسل
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [parsedRecords, setParsedRecords] = useState<PersonnelRecord[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [syncDepartments, setSyncDepartments] = useState(true);
  const [syncTotalWorkers, setSyncTotalWorkers] = useState(true);
  const [isImporting, setIsImporting] = useState(false);

  // استیت افزودن / ویرایش تکی
  const [editingRecord, setEditingRecord] = useState<PersonnelRecord | null>(null);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  // استخراج واحدهای منحصربه‌فرد از لیست فعلی + تنظیمات
  const allKnownDepartments = useMemo(() => {
    const set = new Set<string>(departments);
    personnel.forEach((p) => {
      if (p.department?.trim()) set.add(p.department.trim());
    });
    return Array.from(set);
  }, [departments, personnel]);

  const filteredPersonnel = useMemo(() => {
    const q = normalizeDigits(searchQuery) || normalizeText(searchQuery).toLowerCase();
    const rawQ = normalizeText(searchQuery).toLowerCase();
    return personnel.filter((item) => {
      if (selectedDeptFilter !== 'all' && item.department !== selectedDeptFilter) {
        return false;
      }
      if (!rawQ) return true;
      return (
        item.personnelCode.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(rawQ) ||
        (item.nationalId || '').toLowerCase().includes(q) ||
        (item.phone || '').toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(rawQ)
      );
    });
  }, [personnel, searchQuery, selectedDeptFilter]);

  const previewSummary = useMemo(() => {
    const deptSet = new Set<string>();
    const newDepts: string[] = [];
    const existingSet = new Set(departments.map((d) => d.trim()));

    parsedRecords.forEach((rec) => {
      const dept = rec.department?.trim();
      if (dept && dept !== 'نامشخص' && !deptSet.has(dept)) {
        deptSet.add(dept);
        if (!existingSet.has(dept)) {
          newDepts.push(dept);
        }
      }
    });

    return {
      totalRows: parsedRecords.length,
      uniqueDepartments: deptSet.size,
      newDepartments: newDepts,
    };
  }, [parsedRecords, departments]);

  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        'کد پرسنلی': '22718',
        'نام و نام خانوادگی': 'حمید رفیعیان',
        'کد ملی': '4569955177',
        'شماره همراه': '09107412100',
        'واحد': 'ایمنی و بهداشت',
        'تاریخ شروع به کار': '1403/01/01',
      },
      {
        'کد پرسنلی': '22294',
        'نام و نام خانوادگی': 'سعید شفیعی',
        'کد ملی': '4569416667',
        'شماره همراه': '09123316022',
        'واحد': 'ایمنی و بهداشت',
        'تاریخ شروع به کار': '1401/06/01',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateRows);
    ws['!cols'] = [{ wch: 14 }, { wch: 24 }, { wch: 14 }, { wch: 16 }, { wch: 24 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'پرسنل');
    XLSX.writeFile(wb, 'نمونه_لیست_پرسنل_دانیال_استیل.xlsx');
  };

  const handleExportCurrentExcel = () => {
    const exportRows = personnel.map((p) => ({
      'کد پرسنلی': p.personnelCode,
      'نام و نام خانوادگی': p.fullName,
      'کد ملی': p.nationalId || '',
      'شماره همراه': p.phone || '',
      'واحد': p.department,
      'تاریخ شروع به کار': p.startDate || '',
    }));
    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws['!cols'] = [{ wch: 14 }, { wch: 24 }, { wch: 14 }, { wch: 16 }, { wch: 24 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'پرسنل');
    XLSX.writeFile(wb, 'لیست_پرسنل_دانیال_استیل.xlsx');
  };

  const processExcelFile = async (file: File) => {
    setParseError(null);
    setSelectedFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setParseError('فایل اکسل فاقد شیت معتبر است.');
        setParsedRecords([]);
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
        raw: false,
      });

      if (rawRows.length === 0) {
        setParseError('هیچ ردیف داده‌ای در شیت اول فایل یافت نشد.');
        setParsedRecords([]);
        return;
      }

      // حذف تکراری بر اساس کد پرسنلی (نگهداری آخرین ردیف)
      const deduped = new Map<string, PersonnelRecord>();
      rawRows.forEach((row) => {
        const mapped = mapExcelRowToPersonnel(row);
        if (mapped) {
          deduped.set(mapped.personnelCode, mapped);
        }
      });

      const list = Array.from(deduped.values());
      if (list.length === 0) {
        setParseError(
          'ستون‌های الزامی «کد پرسنلی» و «نام و نام خانوادگی» در فایل پیدا نشدند. لطفاً از فایل نمونه استفاده کنید.'
        );
        setParsedRecords([]);
        return;
      }

      setParsedRecords(list);
    } catch {
      setParseError('خطا در خواندن فایل اکسل. لطفاً از معتبر بودن فرمت .xlsx، .xls یا .csv اطمینان حاصل کنید.');
      setParsedRecords([]);
    }
  };

  const handleConfirmImport = async () => {
    if (!isDeveloper || parsedRecords.length === 0) return;
    setIsImporting(true);
    try {
      const result = await onImportBulk({
        records: parsedRecords,
        mode: importMode,
        syncDepartments,
        syncTotalWorkers,
      });
      if (result) {
        setParsedRecords([]);
        setSelectedFileName('');
        setActiveTab('list');
      }
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingRecord({
      personnelCode: '',
      fullName: '',
      nationalId: '',
      phone: '',
      department: allKnownDepartments[0] || 'ایمنی و بهداشت',
      startDate: '',
    });
    setIsEditingExisting(false);
    setActiveTab('add_edit');
  };

  const handleOpenEdit = (record: PersonnelRecord) => {
    setEditingRecord({ ...record });
    setIsEditingExisting(true);
    setActiveTab('add_edit');
  };

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDeveloper || !editingRecord) return;
    const cleanCode = normalizeDigits(editingRecord.personnelCode);
    const cleanName = normalizeText(editingRecord.fullName);
    if (!cleanCode || !cleanName) return;

    await onSavePersonnel({
      personnelCode: cleanCode,
      fullName: cleanName,
      nationalId: normalizeDigits(editingRecord.nationalId) || undefined,
      phone: normalizeDigits(editingRecord.phone) || undefined,
      department: normalizeText(editingRecord.department) || 'نامشخص',
      startDate: normalizeText(editingRecord.startDate)
        ? toAsciiDigits(normalizeText(editingRecord.startDate))
        : undefined,
    });
    setEditingRecord(null);
    setActiveTab('list');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 font-['Vazirmatn',sans-serif]">
      <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* هدر */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-xl text-white">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base md:text-lg">
                مدیریت لیست پرسنل و بارگذاری فایل اکسل
              </h3>
              <p className="text-xs text-slate-400">
                ثبت، جستجو و واردسازی انبوه پرسنل شرکت دانیال استیل (.xlsx / .xls / .csv) و همگام‌سازی واحدها
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* تب‌ها و اکشن‌های سریع */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`py-2.5 px-4 border-b-2 transition cursor-pointer ${
                activeTab === 'list'
                  ? 'border-emerald-600 text-emerald-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              لیست پرسنل ثبت‌شده ({personnel.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              className={`py-2.5 px-4 border-b-2 flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'import'
                  ? 'border-emerald-600 text-emerald-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>بارگذاری فایل اکسل</span>
            </button>
            {activeTab === 'add_edit' && (
              <button
                type="button"
                className="py-2.5 px-4 border-b-2 border-emerald-600 text-emerald-700 bg-white"
              >
                {isEditingExisting ? 'ویرایش مشخصات پرسنل' : 'افزودن پرسنل جدید'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 py-1.5">
            <button
              type="button"
              onClick={handleExportCurrentExcel}
              disabled={personnel.length === 0}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg transition cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>خروجی اکسل</span>
            </button>
            {isDeveloper && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن پرسنل</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {!isDeveloper && (
            <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                توجه: بارگذاری فایل اکسل، افزودن، ویرایش و حذف پرسنل فقط برای نقش{' '}
                <strong>دولپر / مدیر ارشد HSE</strong> (حمید رفیعیان) فعال است.
              </span>
            </div>
          )}

          {/* تب ۱: لیست و جستجوی پرسنل */}
          {activeTab === 'list' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جستجو بر اساس نام، کد پرسنلی، کد ملی، شماره همراه یا واحد..."
                    className="w-full pr-9 pl-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <select
                  value={selectedDeptFilter}
                  onChange={(e) => setSelectedDeptFilter(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-medium min-w-[200px]"
                >
                  <option value="all">همه واحدها ({personnel.length})</option>
                  {allKnownDepartments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {personnel.length <= 4 && (
                <div className="p-3.5 bg-cyan-50 border border-cyan-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-cyan-950">
                    <FileSpreadsheet className="w-5 h-5 text-cyan-700 shrink-0" />
                    <div>
                      <div className="font-bold">فقط ۴ نفر از مهندسان ایمنی و بهداشت در لیست فعلی موجودند</div>
                      <div className="text-[11px] text-cyan-800">
                        برای وارد کردن کل لیست پرسنل کارخانه (۳۱۸ نفر)، فایل اکسل پرسنل را در تب «بارگذاری فایل اکسل» آپلود کنید.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('import')}
                    className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg font-bold transition cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>آپلود اکسل پرسنل</span>
                  </button>
                </div>
              )}

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">کد پرسنلی</th>
                        <th className="p-2.5">نام و نام خانوادگی</th>
                        <th className="p-2.5">واحد</th>
                        <th className="p-2.5">کد ملی</th>
                        <th className="p-2.5">شماره همراه</th>
                        <th className="p-2.5">تاریخ شروع</th>
                        {isDeveloper && <th className="p-2.5 text-center w-24">عملیات</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPersonnel.length === 0 ? (
                        <tr>
                          <td colSpan={isDeveloper ? 7 : 6} className="p-8 text-center text-slate-400">
                            پرسنلی با این فیلتر یافت نشد.
                          </td>
                        </tr>
                      ) : (
                        filteredPersonnel.map((emp) => (
                          <tr key={emp.personnelCode} className="hover:bg-slate-50 transition">
                            <td className="p-2.5 font-mono font-bold text-slate-900">{emp.personnelCode}</td>
                            <td className="p-2.5 font-semibold text-slate-800">{emp.fullName}</td>
                            <td className="p-2.5">
                              <span className="inline-block px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                                {emp.department}
                              </span>
                            </td>
                            <td className="p-2.5 font-mono text-slate-600">{emp.nationalId || '—'}</td>
                            <td className="p-2.5 font-mono text-slate-700">{emp.phone || '—'}</td>
                            <td className="p-2.5 font-mono text-slate-600">{emp.startDate || '—'}</td>
                            {isDeveloper && (
                              <td className="p-2.5 text-center">
                                {deletingCode === emp.personnelCode ? (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onDeletePersonnel(emp.personnelCode);
                                        setDeletingCode(null);
                                      }}
                                      className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold hover:bg-rose-700 cursor-pointer"
                                    >
                                      حذف
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingCode(null)}
                                      className="px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded text-[10px] cursor-pointer"
                                    >
                                      لغو
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEdit(emp)}
                                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                                      title="ویرایش"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingCode(emp.personnelCode)}
                                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg cursor-pointer"
                                      title="حذف"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center justify-between">
                <span>نمایش {filteredPersonnel.length} نفر از مجموع {personnel.length} پرسنل ثبت‌شده</span>
                <span>تعداد کل واحدهای کاری فعال: {departments.length} واحد</span>
              </div>
            </div>
          )}

          {/* تب ۲: بارگذاری فایل اکسل */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800">ستون‌های مورد پشتیبانی در فایل اکسل:</div>
                  <div className="text-[11px] text-slate-600">
                    کد پرسنلی (الزامی) • نام و نام خانوادگی (الزامی) • واحد • کد ملی • شماره همراه • تاریخ شروع به کار
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl font-bold transition cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4 text-cyan-700" />
                  <span>دانلود فایل نمونه اکسل</span>
                </button>
              </div>

              {/* ناحیه Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (isDeveloper) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (!isDeveloper) return;
                  const file = e.dataTransfer.files?.[0];
                  if (file) void processExcelFile(file);
                }}
                onClick={() => {
                  if (isDeveloper) fileInputRef.current?.click();
                }}
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition ${
                  !isDeveloper
                    ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                    : isDragging
                    ? 'border-emerald-500 bg-emerald-50 cursor-pointer'
                    : 'border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/40 cursor-pointer'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void processExcelFile(file);
                    e.target.value = '';
                  }}
                />
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="font-bold text-sm text-slate-800">
                  {selectedFileName
                    ? `فایل انتخاب شده: ${selectedFileName}`
                    : 'فایل اکسل لیست پرسنل را اینجا رها کنید یا برای انتخاب کلیک کنید'}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  فرمت‌های مجاز: .xlsx ، .xls ، .csv — تشخیص خودکار عنوان ستون‌های فارسی و انگلیسی
                </div>
              </div>

              {parseError && (
                <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* پیش‌نمایش و تنظیمات ایمپورت */}
              {parsedRecords.length > 0 && (
                <div className="space-y-4 p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 bg-white rounded-xl border border-emerald-200">
                      <div className="text-[11px] text-slate-500">تعداد پرسنل قابل ثبت</div>
                      <div className="text-lg font-black text-emerald-700 font-mono">{previewSummary.totalRows} نفر</div>
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-emerald-200">
                      <div className="text-[11px] text-slate-500">تعداد واحدهای شناسایی‌شده</div>
                      <div className="text-lg font-black text-slate-800 font-mono">{previewSummary.uniqueDepartments} واحد</div>
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-emerald-200">
                      <div className="text-[11px] text-slate-500">واحدهای جدید (افزوده می‌شوند)</div>
                      <div className="text-lg font-black text-cyan-700 font-mono">{previewSummary.newDepartments.length} واحد</div>
                    </div>
                  </div>

                  {previewSummary.newDepartments.length > 0 && (
                    <div className="p-2.5 bg-white rounded-xl border border-cyan-200 text-[11px] flex flex-wrap items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                      <span className="font-bold text-slate-700">واحدهای جدید:</span>
                      {previewSummary.newDepartments.map((d) => (
                        <span key={d} className="px-2 py-0.5 bg-cyan-50 text-cyan-900 border border-cyan-200 rounded font-medium">
                          {d}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* گزینه‌های نحوه ثبت */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                      <div className="font-bold text-slate-800">نحوه واردسازی:</div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'merge'}
                          onChange={() => setImportMode('merge')}
                        />
                        <span>ادغام و به‌روزرسانی (افزودن جدیدها و آپدیت تکراری‌ها)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                        />
                        <span className="text-rose-700 font-semibold">جایگزینی کامل لیست فعلی با فایل جدید</span>
                      </label>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                      <div className="font-bold text-slate-800">همگام‌سازی تنظیمات کارخانه:</div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={syncDepartments}
                          onChange={(e) => setSyncDepartments(e.target.checked)}
                        />
                        <span>افزودن خودکار واحدهای جدید فایل اکسل به لیست واحدهای شرکت</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={syncTotalWorkers}
                          onChange={(e) => setSyncTotalWorkers(e.target.checked)}
                        />
                        <span>به‌روزرسانی خودکار «تعداد کل پرسنل فعال» در تنظیمات HSE</span>
                      </label>
                    </div>
                  </div>

                  {/* پیش‌نمایش ۸ ردیف اول */}
                  <div>
                    <div className="font-bold text-slate-700 mb-1.5">
                      پیش‌نمایش ۸ ردیف اول خوانده‌شده از فایل:
                    </div>
                    <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
                      <table className="w-full text-right text-[11px]">
                        <thead className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                          <tr>
                            <th className="p-2">کد پرسنلی</th>
                            <th className="p-2">نام و نام خانوادگی</th>
                            <th className="p-2">واحد</th>
                            <th className="p-2">کد ملی</th>
                            <th className="p-2">شماره همراه</th>
                            <th className="p-2">تاریخ شروع</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedRecords.slice(0, 8).map((row) => (
                            <tr key={row.personnelCode}>
                              <td className="p-2 font-mono font-bold">{row.personnelCode}</td>
                              <td className="p-2">{row.fullName}</td>
                              <td className="p-2">{row.department}</td>
                              <td className="p-2 font-mono">{row.nationalId || '—'}</td>
                              <td className="p-2 font-mono">{row.phone || '—'}</td>
                              <td className="p-2 font-mono">{row.startDate || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setParsedRecords([]);
                        setSelectedFileName('');
                      }}
                      className="px-4 py-2 bg-white border border-slate-300 rounded-xl text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
                    >
                      پاک کردن پیش‌نمایش
                    </button>
                    <button
                      type="button"
                      disabled={!isDeveloper || isImporting}
                      onClick={() => void handleConfirmImport()}
                      className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
                    >
                      {isImporting ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>تایید و ذخیره {parsedRecords.length} پرسنل در پایگاه داده</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* تب ۳: افزودن / ویرایش تکی پرسنل */}
          {activeTab === 'add_edit' && editingRecord && isDeveloper && (
            <form
              onSubmit={(e) => void handleSaveSingle(e)}
              className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4"
            >
              <h4 className="font-bold text-sm text-slate-800 border-b border-slate-200 pb-2">
                {isEditingExisting
                  ? `ویرایش مشخصات پرسنل (${editingRecord.personnelCode})`
                  : 'ثبت پرسنل جدید'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    کد پرسنلی <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isEditingExisting}
                    value={editingRecord.personnelCode}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, personnelCode: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    نام و نام خانوادگی <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingRecord.fullName}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, fullName: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    واحد کاری <span className="text-rose-500">*</span>
                  </label>
                  <input
                    list="personnel-dept-list"
                    required
                    value={editingRecord.department}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, department: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  />
                  <datalist id="personnel-dept-list">
                    {allKnownDepartments.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">کد ملی</label>
                  <input
                    type="text"
                    value={editingRecord.nationalId || ''}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, nationalId: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">شماره همراه</label>
                  <input
                    type="text"
                    value={editingRecord.phone || ''}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, phone: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">تاریخ شروع به کار</label>
                  <input
                    type="text"
                    placeholder="1403/01/01"
                    value={editingRecord.startDate || ''}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, startDate: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRecord(null);
                    setActiveTab('list');
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره پرسنل</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* فوتر */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            بستن پنجره پرسنل
          </button>
        </div>
      </div>
    </div>
  );
};
