import React, { useState } from 'react';
import { UserProfile, RoleType, ShiftType } from '../types';
import { Shield, Key, Users, Check, X, Lock, Sliders, ChevronDown, Plus, Edit2, Trash2, Save, AlertTriangle } from 'lucide-react';

interface Props {
  users: UserProfile[];
  currentUser: UserProfile;
  onSelectUser: (user: UserProfile) => void;
  onSaveUser?: (user: UserProfile) => Promise<void>;
  onDeleteUser?: (id: string) => Promise<void>;
  departments: string[];
  isOpenModal: boolean;
  onCloseModal: () => void;
}

export const UserAccessManager: React.FC<Props> = ({
  users,
  currentUser,
  onSelectUser,
  onSaveUser,
  onDeleteUser,
  departments,
  isOpenModal,
  onCloseModal
}) => {
  const [activeTab, setActiveTab] = useState<'users_list' | 'matrix' | 'add_edit'>('users_list');
  const [editingUser, setEditingUser] = useState<Partial<UserProfile> | null>(null);

  const isDeveloper = currentUser.role === 'hse_manager';

  const ROLE_NAMES: Record<RoleType, { title: string; badge: string; desc: string }> = {
    hse_manager: {
      title: 'مدیر ارشد HSE کارخانه (دولوپر / ادمین)',
      badge: 'bg-purple-100 text-purple-800 border-purple-300',
      desc: 'دسترسی کامل مدیریتی، نظارت بر تمام ۳ شیفت، تحلیل FSI، تایید پرونده‌ها و مدیریت پرسنل و ساختار'
    },
    safety_officer: {
      title: 'افسر ایمنی صنعتی (شیفت)',
      badge: 'bg-cyan-100 text-cyan-800 border-cyan-300',
      desc: 'ثبت فوری حوادث در شیفت‌های صبح/عصر/شب، بررسی میدانی، ثبت کد قرمز و تریاژ'
    },
    unit_supervisor: {
      title: 'سرپرست / مدیر واحد تولیدی',
      badge: 'bg-blue-100 text-blue-800 border-blue-300',
      desc: 'دریافت نوتیفیکیشن حوادث واحد خود، تکمیل بخش سرپرستی، امضای دیجیتال و دستورات پیشگیرانه'
    },
    clinic_officer: {
      title: 'مسئول بهداری و طب کار',
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      desc: 'ثبت اقدامات درمانی خانه بهداشت کارخانه، ثبت روزهای استراحت کاری (Lost Workdays) جهت فرمول FSI'
    }
  };

  const PERMISSION_MATRIX = [
    { name: 'ثبت گزارش حوادث در شیفت کاری', hse: true, officer: true, supervisor: true, clinic: false },
    { name: 'ثبت سریع کد قرمز (SOS بحرانی)', hse: true, officer: true, supervisor: true, clinic: true },
    { name: 'تکمیل و امضای بخش سرپرست واحد', hse: true, officer: false, supervisor: true, clinic: false },
    { name: 'ثبت اقدامات بهداری و روزهای تلف شده (استراحت)', hse: true, officer: false, supervisor: false, clinic: true },
    { name: 'مشاهده داشبورد آماری و شاخص‌های FSI و AFR', hse: true, officer: true, supervisor: true, clinic: true },
    { name: 'خروجی اکسل پیشرفته (Excel Export)', hse: true, officer: true, supervisor: false, clinic: false },
    { name: 'افزودن، ویرایش و حذف پرسنل / افسران ایمنی (دولوپر)', hse: true, officer: false, supervisor: false, clinic: false },
    { name: 'ویرایش نفر-ساعت و ساختار کارخانه (دولوپر)', hse: true, officer: false, supervisor: false, clinic: false }
  ];

  const handleOpenNewUser = () => {
    if (!isDeveloper) {
      alert('دسترسی محدود: عملیات افزودن پرسنل جدید فقط برای دولوپر / مدیر ارشد HSE مجاز است.');
      return;
    }
    setEditingUser({
      id: `user-${Date.now()}`,
      name: '',
      role: 'safety_officer',
      department: departments[0] || 'واحد ایمنی صنعتی',
      shift: 'morning',
      phone: '۰۹',
      avatar: '👷‍♂️'
    });
    setActiveTab('add_edit');
  };

  const handleOpenEditUser = (user: UserProfile) => {
    if (!isDeveloper) {
      alert('دسترسی محدود: ویرایش اطلاعات پرسنل فقط برای دولوپر / مدیر ارشد HSE مجاز است.');
      return;
    }
    setEditingUser({ ...user });
    setActiveTab('add_edit');
  };

  const handleSaveUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDeveloper) {
      alert('دسترسی غیرمجاز.');
      return;
    }
    if (!editingUser || !editingUser.name || !editingUser.id) {
      alert('لطفا نام و مشخصات معتبر وارد کنید.');
      return;
    }

    const payload: UserProfile = {
      id: editingUser.id,
      name: editingUser.name.trim(),
      role: (editingUser.role as RoleType) || 'safety_officer',
      department: editingUser.department || departments[0],
      shift: editingUser.role === 'safety_officer' ? (editingUser.shift as ShiftType) || 'morning' : undefined,
      phone: editingUser.phone?.trim() || '۰۹۰۰۰۰۰۰۰۰۰',
      avatar: editingUser.avatar || '👤'
    };

    if (onSaveUser) {
      await onSaveUser(payload);
    }
    setActiveTab('users_list');
    setEditingUser(null);
  };

  const handleDeleteUserClick = async (id: string) => {
    if (!isDeveloper) {
      alert('دسترسی محدود: حذف پرسنل فقط برای دولوپر / مدیر ارشد HSE مجاز است.');
      return;
    }
    if (users.length <= 1) {
      alert('حداقل یک کاربر باید در سیستم باقی بماند.');
      return;
    }
    if (id === currentUser.id) {
      alert('نمی‌توانید کاربری که در حال حاضر با آن وارد شده‌اید را حذف کنید.');
      return;
    }
    if (window.confirm('آیا از حذف این پرسنل / افسر ایمنی از پایگاه داده اطمینان دارید؟')) {
      if (onDeleteUser) {
        await onDeleteUser(id);
      }
    }
  };

  if (!isOpenModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200 font-['Vazirmatn',sans-serif]">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* هدر مدال */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-xl text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base md:text-lg">
                مدیریت پرسنل، افسران ایمنی و سطوح دسترسی
              </h3>
              <p className="text-xs text-slate-400">
                مدیریت اختصاصی دولوپر: افزودن، ویرایش و حذف افسران ایمنی، سرپرستان و ماتریس مجوزها
              </p>
            </div>
          </div>

          <button
            onClick={onCloseModal}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* تب‌های داخل مدال */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 flex items-center justify-between text-xs font-bold">
          <div className="flex space-x-2 space-x-reverse">
            <button
              onClick={() => setActiveTab('users_list')}
              className={`py-2.5 px-4 border-b-2 transition cursor-pointer ${
                activeTab === 'users_list'
                  ? 'border-indigo-600 text-indigo-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              لیست پرسنل و افسران ({users.length})
            </button>
            <button
              onClick={() => setActiveTab('matrix')}
              className={`py-2.5 px-4 border-b-2 transition cursor-pointer ${
                activeTab === 'matrix'
                  ? 'border-indigo-600 text-indigo-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              ماتریس مجوزهای سازمانی
            </button>
            {activeTab === 'add_edit' && isDeveloper && (
              <button
                onClick={() => setActiveTab('add_edit')}
                className="py-2.5 px-4 border-b-2 border-indigo-600 text-indigo-700 bg-white"
              >
                {editingUser?.id && users.some(u => u.id === editingUser.id) ? 'ویرایش مشخصات پرسنل' : 'افزودن پرسنل / افسر جدید'}
              </button>
            )}
          </div>

          {activeTab === 'users_list' && isDeveloper && (
            <button
              onClick={handleOpenNewUser}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition cursor-pointer shadow-xs my-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن افسر یا پرسنل جدید (دولوپر)</span>
            </button>
          )}
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* بنر راهنما در صورت عدم ورود با نقش دولوپر */}
          {!isDeveloper && (
            <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl flex items-center gap-2 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                توجه: عملیات مدیریتی شامل <strong>افزودن، ویرایش و حذف پرسنل</strong> صرفاً برای نقش <strong>دولپر / مدیر ارشد HSE</strong> (مهندس حمید رفیعیان) مجاز است. شما با نقش فعلی می‌توانید حساب کاربری خود را جهت تست تغییر دهید.
              </span>
            </div>
          )}

          {/* تب ۱: لیست کاربران */}
          {activeTab === 'users_list' && (
            <div className="space-y-4">
              {/* کارت کاربر فعال جاری */}
              <div className="p-4 bg-gradient-to-r from-cyan-900 to-slate-900 text-white rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-2xl border border-white/20">
                    {currentUser.avatar || '👤'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base">{currentUser.name}</span>
                      <span className="text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 px-2 py-0.5 rounded-full font-medium">
                        کاربر فعال جاری {isDeveloper ? '(دولوپر سیستم)' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-cyan-100 mt-0.5">
                      نقش: {ROLE_NAMES[currentUser.role]?.title} • {currentUser.department || 'واحد HSE'}
                      {currentUser.shift ? ` • شیفت: ${currentUser.shift === 'morning' ? 'صبح' : currentUser.shift === 'evening' ? 'عصر' : 'شب'}` : ''}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-300 bg-white/5 p-2 rounded-lg border border-white/10">
                  شماره همراه: <span className="font-mono text-white">{currentUser.phone}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {users.map((user) => {
                  const isSelected = user.id === currentUser.id;
                  const roleInfo = ROLE_NAMES[user.role] || { title: user.role, badge: 'bg-slate-100 text-slate-700', desc: '' };

                  return (
                    <div
                      key={user.id}
                      className={`p-3.5 rounded-xl border transition flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'bg-cyan-50/80 border-cyan-500 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                            {user.avatar || '👤'}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-slate-900">{user.name}</span>
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-cyan-600"></span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">{user.department}</p>
                            <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded border ${roleInfo.badge}`}>
                              {roleInfo.title} {user.shift ? `(${user.shift === 'morning' ? 'صبح' : user.shift === 'evening' ? 'عصر' : 'شب'})` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {!isSelected && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectUser(user);
                                onCloseModal();
                              }}
                              className="px-2.5 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                            >
                              ورود
                            </button>
                          )}
                          {isDeveloper && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditUser(user)}
                                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                                title="ویرایش مشخصات (دولوپر)"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUserClick(user.id)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg transition cursor-pointer"
                                title="حذف کاربر (دولوپر)"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2 flex items-center justify-between">
                        <span>شماره تماس: <span className="font-mono text-slate-800 font-semibold">{user.phone}</span></span>
                        <span className="text-[10px] text-slate-400 font-mono">{user.id}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* تب ۲: ماتریس مجوزها */}
          {activeTab === 'matrix' && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Key className="w-4 h-4 text-indigo-600" />
                <span>ماتریس مجوزهای سازمانی سیستم بر اساس نقش‌ها:</span>
              </h4>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600 font-bold bg-slate-100">
                      <th className="p-2.5">عملیات و دسترسی</th>
                      <th className="p-2.5 text-center">مدیر HSE (دولوپر)</th>
                      <th className="p-2.5 text-center">افسران ایمنی ۳ شیفت</th>
                      <th className="p-2.5 text-center">سرپرستان واحدها</th>
                      <th className="p-2.5 text-center">بهداری کارخانه</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {PERMISSION_MATRIX.map((perm, idx) => (
                      <tr key={idx} className="hover:bg-white transition">
                        <td className="p-2.5 font-medium text-slate-800">{perm.name}</td>
                        <td className="p-2.5 text-center">
                          {perm.hse ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                        </td>
                        <td className="p-2.5 text-center">
                          {perm.officer ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                        </td>
                        <td className="p-2.5 text-center">
                          {perm.supervisor ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                        </td>
                        <td className="p-2.5 text-center">
                          {perm.clinic ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* تب ۳: فرم افزودن / ویرایش کاربر */}
          {activeTab === 'add_edit' && editingUser && isDeveloper && (
            <form onSubmit={handleSaveUserSubmit} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-200 pb-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>{users.some(u => u.id === editingUser.id) ? 'ویرایش مشخصات پرسنل / افسر ایمنی' : 'تعریف پرسنل یا افسر ایمنی جدید'}</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    value={editingUser.name || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                    placeholder="مثلا: مهندس رضا کیانی"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">نقش سازمانی در سیستم</label>
                  <select
                    value={editingUser.role || 'safety_officer'}
                    onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as RoleType })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                  >
                    <option value="hse_manager">مدیر ارشد HSE کارخانه (دولوپر)</option>
                    <option value="safety_officer">افسر ایمنی صنعتی (شیفت)</option>
                    <option value="unit_supervisor">سرپرست / مدیر واحد تولیدی</option>
                    <option value="clinic_officer">مسئول بهداری و طب کار</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">واحد کاری / دپارتمان مربوطه</label>
                  <select
                    value={editingUser.department || departments[0]}
                    onChange={(e) => setEditingUser({ ...editingUser, department: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  >
                    {departments.map((dept, i) => (
                      <option key={i} value={dept}>{dept}</option>
                    ))}
                    <option value="مدیریت ایمنی، بهداشت و محیط زیست (HSE)">مدیریت ایمنی، بهداشت و محیط زیست (HSE)</option>
                    <option value="بهداری و طب کار کارخانه">بهداری و طب کار کارخانه</option>
                  </select>
                </div>

                {editingUser.role === 'safety_officer' && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">شیفت کاری مسئول</label>
                    <select
                      value={editingUser.shift || 'morning'}
                      onChange={(e) => setEditingUser({ ...editingUser, shift: e.target.value as ShiftType })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                    >
                      <option value="morning">شیفت ۱ (صبح ۰۶ الی ۱۴)</option>
                      <option value="evening">شیفت ۲ (عصر ۱۴ الی ۲۲)</option>
                      <option value="night">شیفت ۳ (شب ۲۲ الی ۰۶)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">شماره تماس همراه</label>
                  <input
                    type="text"
                    value={editingUser.phone || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">آواتار / شکلک (Emoji)</label>
                  <select
                    value={editingUser.avatar || '👷‍♂️'}
                    onChange={(e) => setEditingUser({ ...editingUser, avatar: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="👷‍♂️">👷‍♂️ افسر ایمنی مرد</option>
                    <option value="👩‍💼">👩‍💼 مدیر زن</option>
                    <option value="👨‍💼">👨‍💼 مدیر مرد</option>
                    <option value="👨‍🏭">👨‍🏭 سرپرست تولید</option>
                    <option value="👩‍⚕️">👩‍⚕️ پزشک / بهداری</option>
                    <option value="👨‍🔧">👨‍🔧 تکنسین / نت</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('users_list')}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition cursor-pointer shadow-xs"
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
            onClick={onCloseModal}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            بستن پنجره مدیریت دسترسی
          </button>
        </div>
      </div>
    </div>
  );
};
