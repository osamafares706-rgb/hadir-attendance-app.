import { useMemo, useState } from 'react';
import { Bell, Search } from 'lucide-react';
import type { AnomalyEvent, AttendanceStatus, Employee, LeaveRequest, Shift } from '../types';
import { HOURLY_CHECKIN_DISTRIBUTION } from '../data/initialData';
import { METHOD_LABEL, StatusText, WORK_MODE_LABEL } from './Labels';
import { Avatar } from './Avatar';

interface HrOverviewViewProps {
  employees: Employee[];
  shifts: Shift[];
  requests: LeaveRequest[];
  anomalies: AnomalyEvent[];
  onSendReminder: (employee: Employee) => void;
  onNavigateTab: (tab: 'hr_approvals' | 'hr_anomalies' | 'hr_payroll') => void;
}

export function HrOverviewView({
  employees,
  shifts,
  requests,
  anomalies,
  onSendReminder,
  onNavigateTab,
}: HrOverviewViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'all'>('all');
  const [remindedIds, setRemindedIds] = useState<string[]>([]);

  const shiftMap = useMemo(() => new Map(shifts.map((s) => [s.id, s])), [shifts]);

  const counts = useMemo(() => {
    const present = employees.filter((e) => e.todayStatus === 'present' || e.todayStatus === 'remote').length;
    const late = employees.filter((e) => e.todayStatus === 'late').length;
    const absent = employees.filter((e) => e.todayStatus === 'absent').length;
    const missingOut = employees.filter((e) => e.todayStatus === 'missing_checkout').length;
    const pendingReqs = requests.filter((r) => r.status === 'pending').length;
    const openAnomalies = anomalies.filter((a) => a.status === 'open').length;
    const rate = employees.length > 0 ? Math.round(((present + late) / employees.length) * 100) : 0;
    return { present, late, absent, missingOut, pendingReqs, openAnomalies, rate };
  }, [employees, requests, anomalies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (statusFilter !== 'all' && emp.todayStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q) ||
        emp.roleTitle.toLowerCase().includes(q)
      );
    });
  }, [employees, search, statusFilter]);

  const maxBar = Math.max(...HOURLY_CHECKIN_DISTRIBUTION.map((d) => d.count));

  const handleRemind = (emp: Employee) => {
    onSendReminder(emp);
    setRemindedIds((prev) => (prev.includes(emp.id) ? prev : [...prev, emp.id]));
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">نسبة الالتزام بالدوام اليوم</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {counts.rate}%
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {counts.present + counts.late} من أصل {employees.length} موظف
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">الحاضرون الآن</p>
          <p className="text-2xl font-semibold text-emerald-700 font-mono tabular-nums mt-2">
            {counts.present}
          </p>
          <p className="text-xs text-slate-400 mt-1">مكتبي وميداني وعن بُعد</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">تأخير / نسيان انصراف</p>
          <p className="text-2xl font-semibold text-amber-700 font-mono tabular-nums mt-2">
            {counts.late + counts.missingOut}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {counts.late} متأخر · {counts.missingOut} دون انصراف
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab(counts.openAnomalies > 0 ? 'hr_anomalies' : 'hr_approvals')}
          className="text-right bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors"
        >
          <p className="text-xs text-slate-500">إجراءات تتطلب مراجعة</p>
          <p className="text-2xl font-semibold text-rose-700 font-mono tabular-nums mt-2">
            {counts.pendingReqs + counts.openAnomalies}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {counts.pendingReqs} طلب إجازة · {counts.openAnomalies} تنبيه أمني
          </p>
        </button>
      </section>

      {/* Hourly Distribution Chart + Quick Insights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">توزيع أوقات تسجيل الدخول اليوم</h3>
              <p className="text-xs text-slate-500 mt-0.5">ذروة الوصول الصباحي عبر جميع الفروع والورديات</p>
            </div>
            <span className="text-xs text-slate-400 font-mono tabular-nums">2026-12-20</span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end flex-1 pt-4 min-h-[168px]">
            {HOURLY_CHECKIN_DISTRIBUTION.map((item) => {
              const heightPct = Math.max(12, Math.round((item.count / maxBar) * 100));
              const isLate = item.label === 'متأخر';
              return (
                <div key={item.hour} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-mono tabular-nums text-slate-700 font-medium">
                    {item.count}
                  </span>
                  <div className="w-full max-w-[44px] bg-slate-100 rounded-t-md flex items-end h-28 overflow-hidden">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-md transition-all ${
                        isLate ? 'bg-amber-500' : item.label === 'الذروة' ? 'bg-teal-700' : 'bg-slate-700'
                      }`}
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] font-mono tabular-nums text-slate-600">{item.hour}</p>
                    <p className="text-[10px] text-slate-400">{item.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">توزيع أنماط العمل اليوم</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">إجمالي القوى العاملة المسجلة في النظام</p>

            <dl className="space-y-4">
              {(
                [
                  { mode: 'office', label: 'عمل مكتبي (QR + Wi-Fi)', color: 'bg-teal-700' },
                  { mode: 'field', label: 'عمل ميداني (GPS)', color: 'bg-slate-800' },
                  { mode: 'remote', label: 'عمل عن بُعد (مهام)', color: 'bg-teal-400' },
                ] as const
              ).map(({ mode, label, color }) => {
                const count = employees.filter((e) => e.workMode === mode).length;
                const pct = employees.length > 0 ? Math.round((count / employees.length) * 100) : 0;
                return (
                  <div key={mode} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <dt className="text-slate-700">{label}</dt>
                      <dd className="font-mono tabular-nums text-slate-900 font-medium">
                        {count} ({pct}%)
                      </dd>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </dl>
          </div>

          <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">تقرير الرواتب الشهري جاهز</span>
            <button
              type="button"
              onClick={() => onNavigateTab('hr_payroll')}
              className="text-teal-700 font-medium hover:underline"
            >
              عرض التقرير
            </button>
          </div>
        </div>
      </section>

      {/* Live Team Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">المتابعة اللحظية للموظفين</h3>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو القسم..."
                className="pr-9 pl-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 w-52"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'present', label: 'حاضر' },
                  { id: 'late', label: 'متأخر' },
                  { id: 'missing_checkout', label: 'دون انصراف' },
                  { id: 'absent', label: 'غائب' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusFilter(t.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    statusFilter === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="text-right font-medium px-5 py-3">الموظف</th>
                <th className="text-right font-medium px-4 py-3">النمط / الوردية</th>
                <th className="text-right font-medium px-4 py-3">الحالة</th>
                <th className="text-right font-medium px-4 py-3">وقت الدخول</th>
                <th className="text-right font-medium px-4 py-3">الموقع والوسيلة</th>
                <th className="text-left font-medium px-5 py-3">إجراء ذكي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    لا توجد نتائج مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const shift = shiftMap.get(emp.shiftId);
                  const needsReminder = emp.todayStatus === 'missing_checkout' || emp.todayStatus === 'absent';
                  const sent = remindedIds.includes(emp.id);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar src={emp.avatar} name={emp.name} initials={emp.initials} size="sm" />
                          <div>
                            <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">{emp.name}</p>
                            <p className="text-[11px] text-slate-500 whitespace-nowrap">{emp.department}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-slate-800 whitespace-nowrap">{WORK_MODE_LABEL[emp.workMode]}</p>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums whitespace-nowrap">
                          {shift ? `${shift.startTime} – ${shift.endTime}` : '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText status={emp.todayStatus} />
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {emp.lastCheckIn ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-slate-800 truncate max-w-[210px]">{emp.activeLocation ?? '—'}</p>
                        <p className="text-[11px] text-slate-500">
                          {emp.lastMethod ? METHOD_LABEL[emp.lastMethod] : 'لم يُسجل اليوم'}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-left whitespace-nowrap">
                        {needsReminder ? (
                          <button
                            type="button"
                            onClick={() => handleRemind(emp)}
                            disabled={sent}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              sent
                                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-default'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Bell className="w-3 h-3" aria-hidden="true" />
                            <span>{sent ? 'أُرسل التنبيه' : 'تذكير فوري'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">مكتمل</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
