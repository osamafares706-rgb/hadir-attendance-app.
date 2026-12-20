const DB_TABLES = [
  {
    name: 'tenants',
    purpose: 'عزل الشركات والاشتراكات (Multi-Tenant SaaS)',
    fields: ['id (UUID PK)', 'company_name', 'plan_tier', 'seats_limit', 'security_policy_json', 'created_at'],
  },
  {
    name: 'users',
    purpose: 'الموظفون والمديرون وأدوار الصلاحيات (RBAC)',
    fields: ['id (UUID PK)', 'tenant_id (FK)', 'role (employee|manager|hr)', 'shift_id (FK)', 'trusted_device_id', 'pin_hash', 'hourly_rate'],
  },
  {
    name: 'shifts',
    purpose: 'جداول الورديات وقواعد التأخير والإضافي',
    fields: ['id (UUID PK)', 'tenant_id (FK)', 'start_time', 'end_time', 'grace_minutes', 'overtime_after_min', 'work_mode'],
  },
  {
    name: 'geofences',
    purpose: 'الفروع والأسوار الجغرافية وشبكات Wi-Fi المعتمدة',
    fields: ['id (UUID PK)', 'tenant_id (FK)', 'name', 'lat / lng', 'radius_meters', 'wifi_bssid', 'beacon_uuid'],
  },
  {
    name: 'attendance_logs',
    purpose: 'السجلات النهائية الموثقة ببصمة النزاهة',
    fields: ['id (UUID PK)', 'user_id (FK)', 'date', 'check_in / check_out', 'method', 'delay_min', 'overtime_min', 'integrity_sha256', 'offline_synced_at'],
  },
  {
    name: 'leave_requests',
    purpose: 'طلبات الإجازات والأذونات وسير الاعتماد',
    fields: ['id (UUID PK)', 'user_id (FK)', 'type', 'start_date / end_date', 'hours_or_days', 'status', 'approved_by (FK)', 'manager_note'],
  },
  {
    name: 'anomaly_events',
    purpose: 'رصد التلاعب وتغيير الجهاز و VPN والموقع الوهمي',
    fields: ['id (UUID PK)', 'user_id (FK)', 'type', 'severity', 'device_fingerprint', 'resolution_status', 'reviewed_by'],
  },
  {
    name: 'offline_sync_queue',
    purpose: 'طابور التخزين المشفر محليًا على الجهاز',
    fields: ['local_id (PK)', 'encrypted_payload', 'monotonic_ts', 'integrity_sha256', 'retry_count', 'sync_status'],
  },
];

const ROADMAP = [
  {
    phase: 'المرحلة 01 · الأسابيع 1–6 (MVP الأساسي)',
    items: [
      'بوابة الموظف: تسجيل حضور/انصراف عبر QR متغير + Wi-Fi + GPS Geofence + جلسة عن بُعد.',
      'دعم العمل أوفلاين عبر IndexedDB مع تشفير ومزامنة تلقائية.',
      'لوحة تحكم الموارد البشرية: متابعة لحظية، إدارة الورديات، وطلبات الإجازات والأذونات.',
      'تقارير جاهزة قابلة للتصدير بصيغة Excel/CSV و PDF لدعم الرواتب.',
    ],
  },
  {
    phase: 'المرحلة 02 · الأسابيع 7–10 (الثقة والأتمتة)',
    items: [
      'وضع الكشك عند المداخل مع رمز TOTP متجدد كل 15 ثانية وتسجيل بالـ PIN.',
      'محرك كشف السلوكيات الشاذة (Mock GPS، VPN، تغيير الجهاز، تكرار QR منتهي).',
      'إشعارات ذكية عبر البريد و Push وتذكير الانصراف التلقائي.',
    ],
  },
  {
    phase: 'المرحلة 03 · الأسابيع 11–14 (التوسع و SaaS)',
    items: [
      'تكامل ثنائي الاتجاه مع Odoo / SAP / Slack / Microsoft Teams / أجهزة ZKTeco.',
      'بوابة الفوترة الشهرية والسنوية لكل موظف وإدارة التراخيص.',
      'تقارير تحليلية متقدمة لمؤشرات الانضباط ودوران العمل وتوقعات الإضافي.',
    ],
  },
];

const TECH_STACK = [
  { layer: 'تطبيق الموظف (Mobile / PWA)', stack: 'Flutter أو React Native + SQLite/IndexedDB مشفرة للعمل أوفلاين' },
  { layer: 'لوحة الويب ووضع الكشك', stack: 'React 19 + TypeScript + Tailwind CSS (دعم كامل RTL)' },
  { layer: 'الخادم و API', stack: 'Node.js / NestJS أو Go · REST + WebSockets للمتابعة اللحظية' },
  { layer: 'قاعدة البيانات', stack: 'PostgreSQL مع PostGIS للاستعلامات الجغرافية + Redis للـ TOTP والذاكرة المؤقتة' },
  { layer: 'الأمان والخصوصية', stack: 'TLS 1.3 · AES-256 · توقيع SHA-256 لكل بصمة أوفلاين · JWT + Device Binding' },
];

export function BlueprintView() {
  return (
    <div className="space-y-8">
      {/* Database Schema */}
      <section className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">هيكل قاعدة البيانات المقترح (Multi-Tenant Schema)</h3>
          <p className="text-xs text-slate-500 mt-1">
            مصمم لعزل بيانات الشركات، منع التلاعب الزمني، وتسريع تقارير الرواتب الشهرية.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {DB_TABLES.map((table) => (
            <div key={table.name} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div>
                <h4 className="text-sm font-mono font-semibold text-teal-800" dir="ltr">
                  {table.name}
                </h4>
                <p className="text-xs text-slate-500 mt-1">{table.purpose}</p>
              </div>
              <ul className="space-y-1.5 pt-2 border-t border-slate-100 text-[11px] font-mono text-slate-700" dir="ltr">
                {table.fields.map((f) => (
                  <li key={f} className="truncate">{f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* MVP Roadmap */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">خطة تنفيذ MVP والتوسع</h3>
          <p className="text-xs text-slate-500 mt-1">جدول زمني عملي لإطلاق النسخة الأولى خلال 6 أسابيع والتدرج نحو المزايا المتقدمة.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {ROADMAP.map((stage) => (
            <div key={stage.phase} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4">
                <p className="text-sm font-semibold text-slate-900">{stage.phase}</p>
              </div>
              <ul className="lg:col-span-8 space-y-2">
                {stage.items.map((item) => (
                  <li key={item} className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed">
                    <span className="text-teal-700 font-bold mt-0.5" aria-hidden="true">–</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Tech Stack Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">التقنيات المقترحة لبناء المنصة</h3>
        </div>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            {TECH_STACK.map((row) => (
              <tr key={row.layer} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5 text-xs font-semibold text-slate-900 whitespace-nowrap w-56">
                  {row.layer}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  {row.stack}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
