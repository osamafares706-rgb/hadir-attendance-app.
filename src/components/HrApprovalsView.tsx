import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { LeaveRequest, RequestStatus } from '../types';
import { LEAVE_TYPE_LABEL, REQUEST_STATUS_META } from './Labels';

interface HrApprovalsViewProps {
  requests: LeaveRequest[];
  onDecide: (id: string, status: 'approved' | 'rejected', managerNote: string) => void;
}

export function HrApprovalsView({ requests, onDecide }: HrApprovalsViewProps) {
  const [filter, setFilter] = useState<RequestStatus | 'all'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const visible = requests.filter((r) => (filter === 'all' ? true : r.status === filter));
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">صندوق اعتماد الإجازات والأذونات</h3>
          <p className="text-xs text-slate-500 mt-1">
            يوجد <span className="font-mono tabular-nums font-medium text-slate-800">{pendingCount}</span> طلب بانتظار المراجعة والاعتماد.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'pending', label: 'المعلقة' },
              { id: 'approved', label: 'المعتمدة' },
              { id: 'rejected', label: 'المرفوضة' },
              { id: 'all', label: 'الكل' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="p-12 text-center text-xs text-slate-500">
          لا توجد طلبات ضمن هذا التصنيف حاليًا.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visible.map((req) => {
            const statusMeta = REQUEST_STATUS_META[req.status];
            return (
              <li key={req.id} className="p-5 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-slate-900">{req.employeeName}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-xs text-slate-500">{req.department}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-xs font-medium text-teal-800">{LEAVE_TYPE_LABEL[req.type]}</span>
                    </div>
                    <p className="text-xs text-slate-700">{req.reason}</p>
                    <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {req.startDate}{req.endDate !== req.startDate ? ` إلى ${req.endDate}` : ''} · {req.durationLabel} · أُرسل {req.submittedAt}
                    </p>
                  </div>

                  <span className={`text-xs font-medium whitespace-nowrap ${statusMeta.textClass}`}>
                    {statusMeta.label}
                  </span>
                </div>

                {req.status === 'pending' ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
                    <input
                      type="text"
                      value={notes[req.id] ?? ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="ملاحظة المدير للموظف (اختياري)..."
                      className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDecide(req.id, 'approved', notes[req.id] ?? '')}
                        className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>اعتماد</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDecide(req.id, 'rejected', notes[req.id] ?? '')}
                        className="px-4 py-2 rounded-lg border border-slate-200 text-rose-700 text-xs font-medium hover:bg-rose-50 flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>رفض</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  req.managerNote && (
                    <p className="text-xs text-slate-500 pt-1">ملاحظة المراجعة: {req.managerNote}</p>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
