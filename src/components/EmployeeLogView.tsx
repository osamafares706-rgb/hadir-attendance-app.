import { useMemo, useState } from 'react';
import { Download, Search, ShieldCheck } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, Employee } from '../types';
import { exportRowsToCsv, formatMinutesAsHours } from '../utils/cryptoSync';
import { METHOD_LABEL, STATUS_META, StatusText } from './Labels';

interface EmployeeLogViewProps {
  employee: Employee;
  records: AttendanceRecord[];
}

export function EmployeeLogView({ employee, records }: EmployeeLogViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'all'>('all');

  const employeeRecords = useMemo(() => {
    return records
      .filter((r) => r.employeeId === employee.id)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [records, employee.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employeeRecords.filter((rec) => {
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        rec.date.includes(q) ||
        rec.locationLabel.toLowerCase().includes(q) ||
        (rec.taskLabel?.toLowerCase().includes(q) ?? false) ||
        rec.integrityHash.toLowerCase().includes(q)
      );
    });
  }, [employeeRecords, search, statusFilter]);

  const stats = useMemo(() => {
    return employeeRecords.reduce(
      (acc, r) => {
        acc.totalMinutes += r.workedMinutes;
        acc.delayMinutes += r.delayMinutes;
        acc.overtimeMinutes += r.overtimeMinutes;
        acc.days += 1;
        return acc;
      },
      { totalMinutes: 0, delayMinutes: 0, overtimeMinutes: 0, days: 0 }
    );
  }, [employeeRecords]);

  const handleExport = () => {
    exportRowsToCsv(
      `سجل-حضور-${employee.name}.csv`,
      ['التاريخ', 'الدخول', 'الانصراف', 'الموقع / المهمة', 'الوسيلة', 'الحالة', 'دقائق التأخير', 'دقائق الإضافي', 'إجمالي الساعات', 'بصمة التحقق'],
      filtered.map((r) => [
        r.date,
        r.checkIn,
        r.checkOut ?? '—',
        r.taskLabel ? `${r.locationLabel} (${r.taskLabel})` : r.locationLabel,
        METHOD_LABEL[r.method],
        STATUS_META[r.status].label,
        r.delayMinutes,
        r.overtimeMinutes,
        formatMinutesAsHours(r.workedMinutes),
        r.integrityHash,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">أيام العمل المسجلة</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {stats.days}
          </p>
          <p className="text-xs text-slate-400 mt-1">ديسمبر 2026</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجمالي الساعات</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {formatMinutesAsHours(stats.totalMinutes)}
          </p>
          <p className="text-xs text-slate-400 mt-1">ساعة : دقيقة</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">دقائق التأخير</p>
          <p className="text-2xl font-semibold text-amber-700 font-mono tabular-nums mt-2">
            {stats.delayMinutes}
          </p>
          <p className="text-xs text-slate-400 mt-1">بعد فترة السماح</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">الساعات الإضافية</p>
          <p className="text-2xl font-semibold text-teal-700 font-mono tabular-nums mt-2">
            {formatMinutesAsHours(stats.overtimeMinutes)}
          </p>
          <p className="text-xs text-slate-400 mt-1">مؤهلة للرواتب</p>
        </div>
      </section>

      {/* Log Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالتاريخ أو الموقع..."
                className="pr-9 pl-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 w-56"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'present', label: 'حاضر' },
                  { id: 'late', label: 'متأخر' },
                  { id: 'remote', label: 'عن بُعد' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تصدير CSV (Excel)</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="text-right font-medium px-5 py-3">التاريخ</th>
                <th className="text-right font-medium px-4 py-3">الدخول / الانصراف</th>
                <th className="text-right font-medium px-4 py-3">الموقع والوسيلة</th>
                <th className="text-right font-medium px-4 py-3">الحالة</th>
                <th className="text-left font-medium px-4 py-3">التأخير</th>
                <th className="text-left font-medium px-4 py-3">الإضافي</th>
                <th className="text-left font-medium px-4 py-3">الساعات</th>
                <th className="text-right font-medium px-5 py-3">بصمة النزاهة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-xs text-slate-500">
                    لا توجد سجلات تطابق معايير البحث الحالية.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                      {rec.date}
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {rec.checkIn} — {rec.checkOut ?? 'جاري'}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-medium text-slate-900">
                        {rec.taskLabel ?? rec.locationLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {METHOD_LABEL[rec.method]}
                        {rec.offlineCaptured ? ' · أوفلاين متزامن' : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusText status={rec.status} />
                    </td>
                    <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {rec.delayMinutes > 0 ? `${rec.delayMinutes} د` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-teal-700 whitespace-nowrap">
                      {rec.overtimeMinutes > 0 ? `${rec.overtimeMinutes} د` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs font-medium text-slate-900 whitespace-nowrap">
                      {formatMinutesAsHours(rec.workedMinutes)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span>{rec.integrityHash.slice(0, 10)}</span>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
