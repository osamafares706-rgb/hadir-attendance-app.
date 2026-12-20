import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { AttendanceRecord, Employee } from '../types';
import { exportRowsToCsv, formatMinutesAsHours } from '../utils/cryptoSync';

interface HrPayrollViewProps {
  employees: Employee[];
  records: AttendanceRecord[];
}

export function HrPayrollView({ employees, records }: HrPayrollViewProps) {
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(1.5);
  const [monthLabel] = useState('ديسمبر 2026');

  const payrollRows = useMemo(() => {
    return employees.map((emp) => {
      const empRecs = records.filter((r) => r.employeeId === emp.id);
      const workedMinutes = empRecs.reduce((sum, r) => sum + r.workedMinutes, 0);
      const delayMinutes = empRecs.reduce((sum, r) => sum + r.delayMinutes, 0);
      const overtimeMinutes = empRecs.reduce((sum, r) => sum + r.overtimeMinutes, 0);

      // Baseline monthly regular estimate scaled to demo records plus real logged delta
      const delayDeduction = Math.round((delayMinutes / 60) * emp.hourlyRate);
      const overtimeBonus = Math.round((overtimeMinutes / 60) * emp.hourlyRate * overtimeMultiplier);
      const netAdjustment = overtimeBonus - delayDeduction;

      return {
        employee: emp,
        days: empRecs.length,
        workedMinutes,
        delayMinutes,
        overtimeMinutes,
        delayDeduction,
        overtimeBonus,
        netAdjustment,
      };
    });
  }, [employees, records, overtimeMultiplier]);

  const totals = useMemo(() => {
    return payrollRows.reduce(
      (acc, r) => {
        acc.delayMinutes += r.delayMinutes;
        acc.overtimeMinutes += r.overtimeMinutes;
        acc.deduction += r.delayDeduction;
        acc.bonus += r.overtimeBonus;
        return acc;
      },
      { delayMinutes: 0, overtimeMinutes: 0, deduction: 0, bonus: 0 }
    );
  }, [payrollRows]);

  const handleExportCsv = () => {
    exportRowsToCsv(
      `تقرير-الرواتب-والحضور-${monthLabel}.csv`,
      [
        'الموظف',
        'القسم',
        'أيام مسجلة',
        'إجمالي الساعات',
        'دقائق التأخير',
        'خصم التأخير (ر.س)',
        'دقائق الإضافي',
        'استحقاق الإضافي (ر.س)',
        'صافي التسوية (ر.س)',
      ],
      payrollRows.map((row) => [
        row.employee.name,
        row.employee.department,
        row.days,
        formatMinutesAsHours(row.workedMinutes),
        row.delayMinutes,
        row.delayDeduction,
        row.overtimeMinutes,
        row.overtimeBonus,
        row.netAdjustment,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Totals KPI */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجمالي دقائق التأخير</p>
          <p className="text-2xl font-semibold text-amber-700 font-mono tabular-nums mt-2">
            {totals.delayMinutes} د
          </p>
          <p className="text-xs text-slate-400 mt-1">{monthLabel}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجمالي خصم التأخيرات</p>
          <p className="text-2xl font-semibold text-rose-700 font-mono tabular-nums mt-2">
            {totals.deduction.toLocaleString('en-US')} ر.س
          </p>
          <p className="text-xs text-slate-400 mt-1">وفق أجر الساعة الفعلي</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجمالي الساعات الإضافية</p>
          <p className="text-2xl font-semibold text-teal-700 font-mono tabular-nums mt-2">
            {formatMinutesAsHours(totals.overtimeMinutes)}
          </p>
          <p className="text-xs text-slate-400 mt-1">بمعامل ×{overtimeMultiplier}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجمالي مستحقات الإضافي</p>
          <p className="text-2xl font-semibold text-emerald-700 font-mono tabular-nums mt-2">
            {totals.bonus.toLocaleString('en-US')} ر.س
          </p>
          <p className="text-xs text-slate-400 mt-1">جاهز للترحيل للرواتب</p>
        </div>
      </section>

      {/* Report Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">كشف تسويات الحضور لدعم الرواتب</h3>
            <p className="text-xs text-slate-500 mt-1">
              حساب تلقائي للتأخيرات والعمل الإضافي مع تصدير فوري متوافق مع Excel وطباعة PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 no-print">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>معامل الإضافي</span>
              <select
                value={overtimeMultiplier}
                onChange={(e) => setOvertimeMultiplier(Number(e.target.value))}
                className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value={1.25}>×1.25</option>
                <option value={1.5}>×1.50</option>
                <option value={2}>×2.00</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تصدير Excel (CSV)</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة / PDF</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="text-right font-medium px-5 py-3">الموظف</th>
                <th className="text-left font-medium px-4 py-3">أجر الساعة</th>
                <th className="text-left font-medium px-4 py-3">أيام مسجلة</th>
                <th className="text-left font-medium px-4 py-3">الساعات</th>
                <th className="text-left font-medium px-4 py-3">خصم التأخير</th>
                <th className="text-left font-medium px-4 py-3">استحقاق الإضافي</th>
                <th className="text-left font-medium px-5 py-3">صافي التسوية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrollRows.map((row) => (
                <tr key={row.employee.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-semibold text-slate-900">{row.employee.name}</p>
                    <p className="text-[11px] text-slate-500">{row.employee.department}</p>
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {row.employee.hourlyRate} ر.س
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {row.days}
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                    {formatMinutesAsHours(row.workedMinutes)}
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-rose-700 whitespace-nowrap">
                    {row.delayDeduction > 0 ? `-${row.delayDeduction} ر.س` : '0 ر.س'}
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-emerald-700 whitespace-nowrap">
                    {row.overtimeBonus > 0 ? `+${row.overtimeBonus} ر.س` : '0 ر.س'}
                  </td>
                  <td
                    className={`px-5 py-3.5 text-left font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${
                      row.netAdjustment > 0
                        ? 'text-emerald-700'
                        : row.netAdjustment < 0
                          ? 'text-rose-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {row.netAdjustment > 0 ? `+${row.netAdjustment}` : row.netAdjustment} ر.س
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
