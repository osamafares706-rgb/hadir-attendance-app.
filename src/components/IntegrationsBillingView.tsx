import { useState } from 'react';
import { Check, Link2, Shield } from 'lucide-react';
import type { IntegrationItem } from '../types';

interface IntegrationsBillingViewProps {
  integrations: IntegrationItem[];
  onToggleIntegration: (id: string) => void;
}

const PLANS = [
  {
    id: 'starter',
    name: 'الأساسية — للفرق الناشئة',
    monthly: 9,
    annual: 7,
    limit: 'حتى 50 موظفًا',
    features: ['تسجيل حضور QR / Wi-Fi / GPS', 'السجل الشهري وإدارة الإجازات', 'مزامنة أوفلاين مشفرة', 'تصدير CSV و PDF'],
  },
  {
    id: 'growth',
    name: 'المتقدمة — للشركات الهجينة',
    monthly: 16,
    annual: 13,
    limit: 'حتى 500 موظف',
    highlight: true,
    features: ['جميع مزايا الباقة الأساسية', 'كشف السلوكيات الشاذة (VPN/Mock GPS)', 'وضع الكشك عند المداخل', 'تكامل Slack و Teams و Odoo'],
  },
  {
    id: 'enterprise',
    name: 'المؤسسات — للعمليات الواسعة',
    monthly: 26,
    annual: 21,
    limit: 'موظفون غير محدودين',
    features: ['جميع مزايا الباقة المتقدمة', 'ربط مباشر مع SAP و ZKTeco', 'تخصيص سياسات الاحتفاظ والتشفير', 'دعم مخصص واتفاقية SLA 99.95%'],
  },
];

export function IntegrationsBillingView({
  integrations,
  onToggleIntegration,
}: IntegrationsBillingViewProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [seats, setSeats] = useState(85);
  const [selectedPlanId, setSelectedPlanId] = useState('growth');

  const selectedPlan = PLANS.find((p) => p.id === selectedPlanId) ?? PLANS[1];
  const unitPrice = billing === 'annual' ? selectedPlan.annual : selectedPlan.monthly;
  const totalMonthly = unitPrice * seats;
  const totalAnnual = totalMonthly * 12;

  return (
    <div className="space-y-8">
      {/* Integrations Grid */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">التكاملات مع أنظمة الموارد البشرية والتواصل</h3>
          <p className="text-xs text-slate-500 mt-1">
            ربط مباشر مع أنظمة الـ ERP والرواتب وأدوات التواصل لتدفق البيانات دون إدخال يدوي.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {integrations.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{item.name}</h4>
                    <p className="text-[11px] text-slate-500">{item.category}</p>
                  </div>
                  <span className={`text-xs font-medium whitespace-nowrap ${item.connected ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {item.connected ? 'متصل' : 'غير متصل'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 font-mono">
                  {item.connected && item.lastSync ? `آخر مزامنة: ${item.lastSync}` : 'جاهز للربط'}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleIntegration(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                    item.connected
                      ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                      : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.connected ? 'فصل الربط' : 'ربط الآن'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SaaS Pricing Calculator */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">باقات الاشتراك SaaS لكل موظف</h3>
            <p className="text-xs text-slate-500 mt-1">
              نموذج تسعير مرن يتيح توفير 20% تقريبًا عند اختيار الفوترة السنوية.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  billing === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                شهري
              </button>
              <button
                type="button"
                onClick={() => setBilling('annual')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  billing === 'annual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                سنوي (توفير حتى 22%)
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {PLANS.map((plan) => {
            const active = selectedPlanId === plan.id;
            const price = billing === 'annual' ? plan.annual : plan.monthly;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`text-right p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                  active ? 'border-teal-700 bg-teal-50/30' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{plan.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{plan.limit}</p>
                  </div>
                  <p className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-mono tabular-nums font-semibold text-slate-900">
                      {price}
                    </span>
                    <span className="text-xs text-slate-500">ر.س / موظف / شهر</span>
                  </p>
                  <ul className="space-y-2 pt-2 border-t border-slate-100">
                    {plan.features.map((f) => (
                      <li key={f} className="text-xs text-slate-600 flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <span className={`text-xs font-medium ${active ? 'text-teal-800' : 'text-slate-500'}`}>
                  {active ? 'الباقة المختارة في الحاسبة' : 'اختيار الباقة'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Live Estimator Bar */}
        <div className="pt-5 border-t border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex-1 max-w-md space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="seats-range" className="font-medium text-slate-700">
                عدد الموظفين المتوقع
              </label>
              <span className="font-mono tabular-nums font-semibold text-slate-900">{seats} موظفًا</span>
            </div>
            <input
              id="seats-range"
              type="range"
              min={10}
              max={500}
              step={5}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-8">
            <div>
              <p className="text-xs text-slate-500">التكلفة الشهرية</p>
              <p className="text-2xl font-mono tabular-nums font-semibold text-slate-900">
                {totalMonthly.toLocaleString('en-US')} ر.س
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">الإجمالي السنوي</p>
              <p className="text-2xl font-mono tabular-nums font-semibold text-teal-800">
                {totalAnnual.toLocaleString('en-US')} ر.س
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Compliance Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3">
        <Shield className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h4 className="text-sm font-semibold text-slate-900">مبدأ الخصوصية أولًا وحماية البيانات</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            تُشفّر جميع سجلات الحضور أثناء النقل والتخزين (TLS 1.3 + AES-256) مع عزل كامل لبيانات كل شركة (Multi-Tenant Isolation). لا يُلتقط الموقع الجغرافي للموظف خارج لحظة التسجيل الفعلية، مع إمكانية جدولة سياسة الاحتفاظ بالبيانات وحذفها تلقائيًا.
          </p>
        </div>
      </section>
    </div>
  );
}
