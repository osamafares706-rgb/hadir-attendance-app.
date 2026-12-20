import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import type { Employee, LeaveRequest, LeaveType } from '../types';
import { LEAVE_TYPE_LABEL, REQUEST_STATUS_META } from './Labels';

interface EmployeeLeavesViewProps {
  employee: Employee;
  requests: LeaveRequest[];
  onSubmitRequest: (input: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    durationLabel: string;
    hoursOrDays: number;
    reason: string;
  }) => void;
}

export function EmployeeLeavesView({
  employee,
  requests,
  onSubmitRequest,
}: EmployeeLeavesViewProps) {
  const [type, setType] = useState<LeaveType>('annual');
  const [startDate, setStartDate] = useState('2026-12-24');
  const [endDate, setEndDate] = useState('2026-12-24');
  const [hours, setHours] = useState(2);
  const [reason, setReason] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const myRequests = requests.filter((r) => r.employeeId === employee.id);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;

    let hoursOrDays = 1;
    let durationLabel = 'يوم واحد';
    if (type === 'permission') {
      hoursOrDays = hours;
      durationLabel = `${hours} ${hours === 1 ? 'ساعة' : 'ساعات'}`;
    } else {
      const start = new Date(startDate).getTime();
      const end = new Date(endDate).getTime();
      const diff = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
      hoursOrDays = diff;
      durationLabel = diff === 1 ? 'يوم واحد' : `${diff} أيام عمل`;
    }

    onSubmitRequest({
      type,
      startDate,
      endDate: type === 'permission' ? startDate : endDate,
      durationLabel,
      hoursOrDays,
      reason: reason.trim(),
    });
    setReason('');
    setSubmittedNotice(true);
    window.setTimeout(() => setSubmittedNotice(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Balances Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجازة سنوية</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {employee.leaveBalances.annual}
          </p>
          <p className="text-xs text-slate-400 mt-1">يوم متاح</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجازة مرضية</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {employee.leaveBalances.sick}
          </p>
          <p className="text-xs text-slate-400 mt-1">يوم متاح</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">إجازة عارضة</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
            {employee.leaveBalances.emergency}
          </p>
          <p className="text-xs text-slate-400 mt-1">يوم متاح</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">أذونات شهرية</p>
          <p className="text-2xl font-semibold text-teal-700 font-mono tabular-nums mt-2">
            {employee.leaveBalances.permissionHours}
          </p>
          <p className="text-xs text-slate-400 mt-1">ساعات متبقية</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* New Request Form */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900">تقديم طلب إجازة أو إذن</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            يُرسل الطلب مباشرة إلى لوحة اعتماد المدير والموارد البشرية.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="leave-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                نوع الطلب
              </label>
              <select
                id="leave-type"
                value={type}
                onChange={(e) => setType(e.target.value as LeaveType)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="annual">إجازة سنوية</option>
                <option value="sick">إجازة مرضية</option>
                <option value="emergency">إجازة عارضة</option>
                <option value="permission">إذن انصراف / تأخير</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="start-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {type === 'permission' ? 'التاريخ' : 'من تاريخ'}
                </label>
                <input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (endDate < e.target.value) setEndDate(e.target.value);
                  }}
                  required
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {type === 'permission' ? (
                <div>
                  <label htmlFor="perm-hours" className="block text-xs font-medium text-slate-700 mb-1.5">
                    عدد الساعات
                  </label>
                  <select
                    id="perm-hours"
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value={1}>ساعة واحدة</option>
                    <option value={2}>ساعتان</option>
                    <option value={3}>3 ساعات</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label htmlFor="end-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                    إلى تاريخ
                  </label>
                  <input
                    id="end-date"
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="leave-reason" className="block text-xs font-medium text-slate-700 mb-1.5">
                السبب أو التفاصيل
              </label>
              <textarea
                id="leave-reason"
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="اكتب توضيحًا مختصرًا لسبب الطلب..."
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>إرسال الطلب للاعتماد</span>
            </button>

            {submittedNotice && (
              <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>تم إرسال الطلب وحفظه بنجاح.</span>
              </p>
            )}
          </form>
        </section>

        {/* My Requests List */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">طلباتي السابقة والحالية</h3>
          </div>
          {myRequests.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              لم تقم بتقديم أي طلبات إجازة أو أذونات بعد.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {myRequests.map((req) => {
                const statusMeta = REQUEST_STATUS_META[req.status];
                return (
                  <li key={req.id} className="p-5 space-y-2 hover:bg-slate-50/60 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                        <span>{LEAVE_TYPE_LABEL[req.type]}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-xs text-slate-500 font-normal">{req.durationLabel}</span>
                      </div>
                      <span className={`text-xs font-medium ${statusMeta.textClass}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{req.reason}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
                      <span className="font-mono tabular-nums">
                        {req.startDate}{req.endDate !== req.startDate ? ` إلى ${req.endDate}` : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>أُرسل {req.submittedAt}</span>
                    </div>
                    {req.managerNote && (
                      <p className="text-xs text-slate-600 pt-1 border-t border-slate-100">
                        ملاحظة المدير: {req.managerNote}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
