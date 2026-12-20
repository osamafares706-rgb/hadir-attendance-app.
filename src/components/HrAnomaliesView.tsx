import { ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AnomalyEvent, SecurityPolicy } from '../types';
import { ANOMALY_TYPE_LABEL, SEVERITY_META } from './Labels';

interface HrAnomaliesViewProps {
  anomalies: AnomalyEvent[];
  policy: SecurityPolicy;
  onUpdateAnomaly: (id: string, status: 'resolved' | 'dismissed', note: string) => void;
  onTogglePolicy: (key: keyof Pick<SecurityPolicy, 'requireRotatingQr' | 'enforceGeofence' | 'blockVpnAndMockGps' | 'gpsOnlyAtPunch' | 'e2eOfflineEncryption'>) => void;
}

export function HrAnomaliesView({
  anomalies,
  policy,
  onUpdateAnomaly,
  onTogglePolicy,
}: HrAnomaliesViewProps) {
  const openCount = anomalies.filter((a) => a.status === 'open').length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Anomaly Feed */}
      <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">سجل كشف السلوكيات الشاذة</h3>
            <p className="text-xs text-slate-500 mt-1">
              رصد تغيير الأجهزة، مواقع GPS الوهمية، شبكات VPN، ومحاولات استخدام QR منتهي الصلاحية.
            </p>
          </div>
          <span className={`text-xs font-medium whitespace-nowrap ${openCount > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
            {openCount > 0 ? `${openCount} قيد المراجعة` : 'لا توجد مخاطر مفتوحة'}
          </span>
        </div>

        <ul className="divide-y divide-slate-100">
          {anomalies.map((item) => {
            const sev = SEVERITY_META[item.severity];
            return (
              <li key={item.id} className="p-5 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      {item.status === 'open' ? (
                        <ShieldAlert className={`w-4 h-4 shrink-0 ${sev.textClass}`} aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      )}
                      <span className="font-semibold text-slate-900">{ANOMALY_TYPE_LABEL[item.type]}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className={`text-xs font-medium ${sev.textClass}`}>خطورة {sev.label}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {item.employeeName} · {item.department} · <span className="font-mono">{item.deviceInfo}</span>
                    </p>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">{item.timestamp}</span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{item.details}</p>

                {item.status === 'open' ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onUpdateAnomaly(item.id, 'resolved', 'تم التحقق مع الموظف وتوثيق السبب.')}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap"
                    >
                      اعتماد بعد التحقق
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateAnomaly(item.id, 'dismissed', 'تنبيه غير مؤثر / تم إغلاقه.')}
                      className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 whitespace-nowrap"
                    >
                      إغلاق التنبيه
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-emerald-700 font-medium">
                    {item.status === 'resolved' ? 'تمت المعالجة' : 'مغلق'} · {item.actionNote}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Policy Controls */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">سياسات الثقة وحماية الخصوصية</h3>
          <p className="text-xs text-slate-500 mt-1">تطبيق فوري على جميع الموظفين والأجهزة المرتبطة.</p>
        </div>

        <ul className="divide-y divide-slate-100">
          {(
            [
              {
                key: 'requireRotatingQr',
                title: 'رمز QR متغير كل 15 ثانية',
                desc: 'يمنع تصوير الشاشة ومشاركة الرمز.',
              },
              {
                key: 'enforceGeofence',
                title: 'إلزامية السياج الجغرافي',
                desc: 'يرفض البصمة الميدانية خارج النطاق المحدد.',
              },
              {
                key: 'blockVpnAndMockGps',
                title: 'كشف VPN والمواقع الوهمية',
                desc: 'يوقف المحاولات المشبوهة ويرسل تنبيهًا فوريًا.',
              },
              {
                key: 'gpsOnlyAtPunch',
                title: 'خصوصية الموقع (لحظة البصمة فقط)',
                desc: 'عدم تتبع الموظف نهائيًا في الخلفية.',
              },
              {
                key: 'e2eOfflineEncryption',
                title: 'تشفير سجلات الأوفلاين SHA-256',
                desc: 'يحمي التوقيت المحلي من أي تعديل يدوي.',
              },
            ] as const
          ).map((item) => (
            <li key={item.key} className="py-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-900">{item.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={policy[item.key]}
                onClick={() => onTogglePolicy(item.key)}
                className={`relative w-10 h-5 rounded-full transition-colors shrink-0 mt-0.5 ${
                  policy[item.key] ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
                    policy[item.key] ? '-translate-x-5' : '-translate-x-0.5'
                  }`}
                />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
