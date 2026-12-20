import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  Laptop,
  Lock,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Timer,
  Wifi,
} from 'lucide-react';
import type {
  ActiveRemoteSession,
  Employee,
  GeofenceLocation,
  OfflineSyncItem,
  Shift,
  VerificationMethod,
  WorkMode,
} from '../types';
import { REMOTE_TASKS } from '../data/initialData';
import { getRotatingKioskCode } from '../utils/cryptoSync';
import { METHOD_LABEL, StatusText } from './Labels';
import { Avatar } from './Avatar';

interface EmployeeClockViewProps {
  employee: Employee;
  shift: Shift;
  locations: GeofenceLocation[];
  isOfflineSimulated: boolean;
  onToggleOffline: () => void;
  offlineQueue: OfflineSyncItem[];
  onSyncQueue: () => void;
  activeRemoteSession: ActiveRemoteSession | null;
  onPunch: (params: {
    action: 'check_in' | 'check_out';
    mode: WorkMode;
    method: VerificationMethod;
    locationLabel: string;
    taskLabel?: string;
    taskId?: string;
    project?: string;
    note?: string;
    anomalyTriggered?: {
      type: 'mock_gps' | 'expired_qr' | 'vpn_detected';
      details: string;
    };
  }) => void;
  onOpenKiosk: () => void;
}

export function EmployeeClockView({
  employee,
  shift,
  locations,
  isOfflineSimulated,
  onToggleOffline,
  offlineQueue,
  onSyncQueue,
  activeRemoteSession,
  onPunch,
  onOpenKiosk,
}: EmployeeClockViewProps) {
  const [selectedMode, setSelectedMode] = useState<WorkMode>(employee.workMode);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  // Office QR + Wi-Fi states
  const [wifiConnected, setWifiConnected] = useState(true);
  const [qrInput, setQrInput] = useState('');
  const [selectedOfficeId, setSelectedOfficeId] = useState(locations[0]?.id ?? '');

  // Field GPS states
  const [selectedSiteId, setSelectedSiteId] = useState(locations[2]?.id ?? locations[0]?.id ?? '');
  const [simulatedDistance, setSimulatedDistance] = useState(65);
  const [simulateMockGps, setSimulateMockGps] = useState(false);

  // Remote Session states
  const [selectedTaskId, setSelectedTaskId] = useState(REMOTE_TASKS[0].id);
  const [sessionNote, setSessionNote] = useState('');
  const [simulateVpn, setSimulateVpn] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const rotating = useMemo(() => getRotatingKioskCode(nowMs), [nowMs]);
  const selectedOffice = locations.find((l) => l.id === selectedOfficeId) ?? locations[0];
  const selectedSite = locations.find((l) => l.id === selectedSiteId) ?? locations[0];
  const insideGeofence = simulatedDistance <= (selectedSite?.radiusMeters ?? 150);

  const isClockedIn = employee.todayStatus === 'present' || employee.todayStatus === 'late' || employee.todayStatus === 'remote';
  const pendingQueueCount = offlineQueue.filter((item) => item.status === 'queued').length;

  const formattedClock = useMemo(() => {
    const d = new Date(nowMs);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  }, [nowMs]);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('ar-SA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(nowMs));
  }, [nowMs]);

  const remoteElapsed = useMemo(() => {
    if (!activeRemoteSession) return null;
    const totalSec = Math.max(0, Math.floor((nowMs - activeRemoteSession.startedAt) / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [activeRemoteSession, nowMs]);

  const normalizedInput = qrInput.replace(/\s+/g, '');
  const normalizedLive = rotating.code.replace(/\s+/g, '');
  const qrMatches = normalizedInput.length === 0 || normalizedInput === normalizedLive;

  const handleAction = (action: 'check_in' | 'check_out') => {
    setFeedback(null);

    if (selectedMode === 'office') {
      if (!wifiConnected) {
        setFeedback({
          kind: 'warn',
          text: `يجب الاتصال بشبكة المكتب المعتمدة (${selectedOffice.wifiSsid}) أو استخدام وضع الكشك.`,
        });
        return;
      }
      if (normalizedInput.length > 0 && normalizedInput !== normalizedLive) {
        onPunch({
          action,
          mode: 'office',
          method: 'qr_wifi',
          locationLabel: selectedOffice.name,
          anomalyTriggered: {
            type: 'expired_qr',
            details: `تم إدخال رمز QR غير مطابق أو منتهي الصلاحية (${qrInput}) في ${selectedOffice.name}.`,
          },
        });
        setFeedback({
          kind: 'warn',
          text: 'الرمز المدخل منتهي الصلاحية (تجاوز نافذة 15 ثانية). تم تسجيل تنبيه أمني — استخدم الرمز الحالي.',
        });
        return;
      }
      onPunch({
        action,
        mode: 'office',
        method: 'qr_wifi',
        locationLabel: selectedOffice.name,
      });
      setQrInput('');
      setFeedback({
        kind: 'ok',
        text: isOfflineSimulated
          ? `تم حفظ ${action === 'check_in' ? 'الحضور' : 'الانصراف'} محليًا بتشفير SHA-256 وسيُزامَن تلقائيًا عند عودة الاتصال.`
          : `تم تسجيل ${action === 'check_in' ? 'الحضور' : 'الانصراف'} بنجاح بعد التحقق من Wi-Fi ورمز QR المتغير.`,
      });
      return;
    }

    if (selectedMode === 'field') {
      if (simulateMockGps) {
        onPunch({
          action,
          mode: 'field',
          method: 'gps_geofence',
          locationLabel: selectedSite.name,
          anomalyTriggered: {
            type: 'mock_gps',
            details: `رُصد تطبيق موقع وهمي (Mock Location) عند محاولة تسجيل حضور ميداني في ${selectedSite.name}.`,
          },
        });
        setFeedback({
          kind: 'warn',
          text: 'تم حظر العملية مؤقتًا لرصد موقع GPS وهمي وإرسال إشعار للتحقق إلى الموارد البشرية.',
        });
        return;
      }
      if (!insideGeofence) {
        setFeedback({
          kind: 'warn',
          text: `أنت خارج السياج الجغرافي المعتمد (${simulatedDistance}م مقابل الحد المسموح ${selectedSite.radiusMeters}م).`,
        });
        return;
      }
      onPunch({
        action,
        mode: 'field',
        method: 'gps_geofence',
        locationLabel: selectedSite.name,
      });
      setFeedback({
        kind: 'ok',
        text: isOfflineSimulated
          ? `تم حفظ إحداثيات ${action === 'check_in' ? 'الحضور' : 'الانصراف'} مشفرة محليًا للمزامنة التلقائية.`
          : `تم توثيق ${action === 'check_in' ? 'الحضور' : 'الانصراف'} الميداني داخل السياج الجغرافي (${simulatedDistance}م).`,
      });
      return;
    }

    const task = REMOTE_TASKS.find((t) => t.id === selectedTaskId) ?? REMOTE_TASKS[0];
    onPunch({
      action,
      mode: 'remote',
      method: 'remote_task',
      locationLabel: 'عمل عن بُعد',
      taskLabel: task.title,
      taskId: task.id,
      project: task.project,
      note: sessionNote.trim(),
      anomalyTriggered: simulateVpn
        ? {
            type: 'vpn_detected',
            details: `تم تسجيل جلسة عن بُعد عبر VPN غير مصنف أثناء العمل على "${task.title}".`,
          }
        : undefined,
    });
    setFeedback({
      kind: simulateVpn ? 'warn' : 'ok',
      text: simulateVpn
        ? 'تم بدء الجلسة مع إرفاق ملاحظة تحقق للموارد البشرية بسبب نشاط شبكة VPN.'
        : action === 'check_in'
          ? `بدأت جلسة العمل عن بُعد المرتبطة بمهمة: ${task.title}.`
          : `تم إنهاء جلسة العمل وتحديث إجمالي الساعات اليومية.`,
    });
    setSessionNote('');
  };

  return (
    <div className="space-y-6">
      {/* Top Employee Snapshot Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="flex items-center gap-4">
          <Avatar src={employee.avatar} name={employee.name} initials={employee.initials} size="lg" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">{employee.name}</h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>{employee.roleTitle}</span>
              <span aria-hidden="true">·</span>
              <span>{employee.department}</span>
              <span aria-hidden="true">·</span>
              <span>{shift.name} ({shift.startTime} – {shift.endTime})</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
              <StatusText status={employee.todayStatus} />
              {employee.lastCheckIn && (
                <span className="text-xs text-slate-500 tabular-nums font-mono">
                  دخول {employee.lastCheckIn}
                </span>
              )}
              {employee.lastMethod && (
                <span className="text-xs text-slate-500">
                  {METHOD_LABEL[employee.lastMethod]}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 lg:border-r lg:border-slate-200 lg:pr-6">
          <div>
            <p className="text-xs text-slate-500">{formattedDate}</p>
            <p className="text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight mt-0.5">
              {formattedClock}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onToggleOffline}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                isOfflineSimulated
                  ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isOfflineSimulated ? 'العمل أوفلاين مفعّل (إعادة الاتصال)' : 'محاكاة انقطاع الإنترنت'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Primary Column: Multi-Layer Verification Panel */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">التحقق متعدد الطبقات</h3>
              <p className="text-xs text-slate-500 mt-1">
                اختر قناة تسجيل الحضور المناسبة لموقع عملك الحالي لمنع التلاعب وضمان الدقة.
              </p>
            </div>

            {/* Interactive Segmented Control */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start sm:self-auto" role="tablist" aria-label="طريقة العمل">
              {(
                [
                  { id: 'office', label: 'داخل المكتب', Icon: Wifi },
                  { id: 'field', label: 'ميداني (GPS)', Icon: MapPin },
                  { id: 'remote', label: 'عن بُعد', Icon: Laptop },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={selectedMode === id}
                  type="button"
                  onClick={() => {
                    setSelectedMode(id);
                    setFeedback(null);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    selectedMode === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 space-y-6">
            {selectedMode === 'office' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="office-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                      الفرع / المقر
                    </label>
                    <select
                      id="office-select"
                      value={selectedOfficeId}
                      onChange={(e) => setSelectedOfficeId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.city})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1.5">حالة شبكة Wi-Fi / Beacon</p>
                    <button
                      type="button"
                      onClick={() => setWifiConnected((v) => !v)}
                      className={`w-full px-3 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between transition-colors ${
                        wifiConnected
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50/70 border-rose-200 text-rose-800'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Wifi className="w-4 h-4" aria-hidden="true" />
                        <span className="font-mono">{selectedOffice.wifiSsid}</span>
                      </span>
                      <span>{wifiConnected ? 'متصل · Beacon مطابق' : 'غير متصل (اضغط للمحاكاة)'}</span>
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex-1">
                    <label htmlFor="qr-code-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                      رمز QR المتجدد من شاشة الكشك (اختياري للتحقق اليدوي)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="qr-code-input"
                        type="text"
                        dir="ltr"
                        placeholder={rotating.code}
                        value={qrInput}
                        onChange={(e) => setQrInput(e.target.value)}
                        className="flex-1 px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 text-center tracking-widest"
                      />
                      <button
                        type="button"
                        onClick={() => setQrInput(rotating.code)}
                        className="px-3 py-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 flex items-center gap-1.5"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>التقاط الرمز الحالي</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      يتجدد الرمز تلقائيًا كل 15 ثانية (المتبقي{' '}
                      <span className="font-mono tabular-nums font-medium text-slate-800">{rotating.secondsRemaining}</span>{' '}
                      ثانية) ·{' '}
                      <button
                        type="button"
                        onClick={onOpenKiosk}
                        className="text-teal-700 hover:underline font-medium"
                      >
                        فتح شاشة الكشك المباشرة
                      </button>
                    </p>
                  </div>
                </div>
                {!qrMatches && qrInput.length > 0 && (
                  <p className="text-xs text-amber-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>الرمز لا يطابق النافذة الزمنية الحالية ({rotating.code}).</span>
                  </p>
                )}
              </div>
            )}

            {selectedMode === 'field' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  {/* Custom Interactive SVG Geofence Map */}
                  <div className="md:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <svg viewBox="0 0 280 200" className="w-full h-44 block" role="img" aria-label="خريطة السياج الجغرافي للموقع الميداني">
                      {/* Grid lines */}
                      {[40, 80, 120, 160].map((y) => (
                        <line key={`h-${y}`} x1="0" y1={y} x2="280" y2={y} stroke="#e2e8f0" strokeWidth="1" />
                      ))}
                      {[46, 92, 140, 188, 234].map((x) => (
                        <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="200" stroke="#e2e8f0" strokeWidth="1" />
                      ))}
                      {/* Outer boundary */}
                      <circle
                        cx="140"
                        cy="100"
                        r="68"
                        fill={insideGeofence && !simulateMockGps ? 'rgba(13, 148, 136, 0.08)' : 'rgba(225, 29, 72, 0.07)'}
                        stroke={insideGeofence && !simulateMockGps ? '#0d9488' : '#e11d48'}
                        strokeWidth="1.5"
                        strokeDasharray="5 4"
                      />
                      {/* Site pin center */}
                      <circle cx="140" cy="100" r="6" fill="#0f172a" />
                      <text x="140" y="122" textAnchor="middle" fontSize="10" fill="#334155" fontFamily="IBM Plex Sans Arabic, sans-serif">
                        مركز الموقع ({selectedSite.radiusMeters}م)
                      </text>
                      {/* Employee dynamic dot */}
                      {(() => {
                        const maxRadiusPx = 95;
                        const ratio = Math.min(1.4, simulatedDistance / Math.max(1, selectedSite.radiusMeters));
                        const offsetPx = Math.min(maxRadiusPx, ratio * 68);
                        const empX = 140 + offsetPx * 0.85;
                        const empY = 100 - offsetPx * 0.45;
                        return (
                          <g>
                            <line
                              x1="140"
                              y1="100"
                              x2={empX}
                              y2={empY}
                              stroke={simulateMockGps ? '#e11d48' : insideGeofence ? '#0f766e' : '#d97706'}
                              strokeWidth="1.5"
                            />
                            <circle
                              cx={empX}
                              cy={empY}
                              r="7"
                              fill={simulateMockGps ? '#e11d48' : insideGeofence ? '#0f766e' : '#d97706'}
                              stroke="#ffffff"
                              strokeWidth="2"
                            />
                          </g>
                        );
                      })()}
                    </svg>
                    <div className="flex items-center justify-between text-xs text-slate-600 mt-2 pt-2 border-t border-slate-200">
                      <span className="font-mono tabular-nums">
                        {selectedSite.lat.toFixed(4)}, {selectedSite.lng.toFixed(4)}
                      </span>
                      <span className={insideGeofence && !simulateMockGps ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                        {simulateMockGps
                          ? 'تحذير: موقع وهمي'
                          : insideGeofence
                            ? `داخل النطاق (${simulatedDistance}م)`
                            : `خارج النطاق (${simulatedDistance}م)`}
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-6 space-y-4">
                    <div>
                      <label htmlFor="site-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                        الموقع الميداني المعتمد
                      </label>
                      <select
                        id="site-select"
                        value={selectedSiteId}
                        onChange={(e) => setSelectedSiteId(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                      >
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name} — نطاق {loc.radiusMeters}م
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label htmlFor="distance-slider" className="font-medium text-slate-700">
                          محاكاة المسافة الحالية عن الموقع
                        </label>
                        <span className="font-mono tabular-nums text-slate-900 font-medium">
                          {simulatedDistance} متر
                        </span>
                      </div>
                      <input
                        id="distance-slider"
                        type="range"
                        min={10}
                        max={450}
                        value={simulatedDistance}
                        onChange={(e) => setSimulatedDistance(Number(e.target.value))}
                        className="w-full accent-teal-700"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none pt-1">
                      <input
                        type="checkbox"
                        checked={simulateMockGps}
                        onChange={(e) => setSimulateMockGps(e.target.checked)}
                        className="w-4 h-4 accent-rose-600 rounded"
                      />
                      <span>محاكاة تفعيل موقع GPS وهمي (لاختبار الحماية وكشف التلاعب)</span>
                    </label>
                    <p className="text-xs text-slate-500">
                      حماية الخصوصية: يُلتقط الموقع الجغرافي فقط لحظة تسجيل الحضور أو الانصراف دون تتبع مستمر بالخلفية.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {selectedMode === 'remote' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="task-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                      المهمة المرتبطة بجلسة العمل
                    </label>
                    <select
                      id="task-select"
                      value={selectedTaskId}
                      onChange={(e) => setSelectedTaskId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {REMOTE_TASKS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.project})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="remote-note" className="block text-xs font-medium text-slate-700 mb-1.5">
                      ملاحظة مختصرة للجلسة (اختياري)
                    </label>
                    <input
                      id="remote-note"
                      type="text"
                      placeholder="مثال: إنجاز مراجعة التصميم قبل الاجتماع..."
                      value={sessionNote}
                      onChange={(e) => setSessionNote(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>

                {activeRemoteSession && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Timer className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {activeRemoteSession.taskTitle}
                        </p>
                        <p className="text-xs text-slate-500">
                          {activeRemoteSession.project} · جلسة عمل جارية
                        </p>
                      </div>
                    </div>
                    <p className="text-2xl font-mono tabular-nums font-semibold text-teal-800">
                      {remoteElapsed}
                    </p>
                  </div>
                )}

                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={simulateVpn}
                    onChange={(e) => setSimulateVpn(e.target.checked)}
                    className="w-4 h-4 accent-amber-600 rounded"
                  />
                  <span>محاكاة اتصال VPN خارجي أثناء الجلسة (لإطلاق تنبيه المراجعة الذكية)</span>
                </label>
              </div>
            )}

            {/* Action Bar */}
            <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>الجهاز الموثق: <span className="font-mono text-slate-700">{employee.deviceId}</span></span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleAction('check_in')}
                  className="px-5 py-2.5 rounded-lg text-sm font-medium bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{selectedMode === 'remote' ? 'بدء جلسة عمل' : 'تسجيل حضور'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('check_out')}
                  disabled={!isClockedIn && !activeRemoteSession}
                  className={`px-5 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    isClockedIn || activeRemoteSession
                      ? 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50'
                      : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {selectedMode === 'remote' ? 'إنهاء الجلسة' : 'تسجيل انصراف'}
                </button>
              </div>
            </div>

            {feedback && (
              <div
                role="status"
                className={`p-3.5 rounded-lg border text-xs font-medium flex items-start gap-2.5 ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {feedback.kind === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}
          </div>
        </section>

        {/* Left Secondary Column: Encrypted Offline Sync Queue & Balances Snapshot */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-700" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">طابور المزامنة المشفرة</h3>
              </div>
              <span className={`text-xs font-medium ${pendingQueueCount > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                {pendingQueueCount > 0 ? `${pendingQueueCount} بالانتظار` : 'متزامن بالكامل'}
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              تُوقّع السجلات المسجلة أوفلاين ببصمة SHA-256 وتُشفّر محليًا لمنع تعديل الوقت قبل رفعها للخادم.
            </p>

            {offlineQueue.length === 0 ? (
              <div className="py-5 text-center border-t border-slate-100">
                <p className="text-xs text-slate-500">لا توجد عمليات أوفلاين مسجلة حاليًا.</p>
                <p className="text-xs text-slate-400 mt-1">
                  فعّل «محاكاة انقطاع الإنترنت» وسجّل حضورًا لاختبار التشفير المحلي.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100 max-h-60 overflow-y-auto">
                {offlineQueue.slice(0, 6).map((item) => (
                  <li key={item.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-900">
                        {item.action === 'check_in' ? 'تسجيل حضور' : 'تسجيل انصراف'} · {item.locationLabel}
                      </span>
                      <span className={item.status === 'synced' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                        {item.status === 'synced' ? 'تمت المزامنة' : 'محلي مشفر'}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 truncate" dir="ltr">
                      {item.encryptedPayload}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                      SHA-256: {item.integrityHash} · {item.capturedAt}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={onSyncQueue}
              disabled={pendingQueueCount === 0 || isOfflineSimulated}
              className={`w-full py-2.5 px-4 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                pendingQueueCount > 0 && !isOfflineSimulated
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isOfflineSimulated
                  ? 'أعد الاتصال لتفعيل المزامنة'
                  : pendingQueueCount > 0
                    ? `مزامنة ${pendingQueueCount} سجل الآن`
                    : 'لا توجد سجلات معلقة'}
              </span>
            </button>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">ملخص رصيد الإجازات</h3>
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <dt className="text-slate-600">الرصيد السنوي المتبقي</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">{employee.leaveBalances.annual} يوم</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <dt className="text-slate-600">الإجازات المرضية</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">{employee.leaveBalances.sick} يوم</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <dt className="text-slate-600">الإجازات العارضة</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">{employee.leaveBalances.emergency} يوم</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <dt className="text-slate-600">ساعات الأذونات الشهرية</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">{employee.leaveBalances.permissionHours} ساعات</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
