import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileSpreadsheet,
  Fingerprint,
  Layers,
  LayoutDashboard,
  Menu,
  Monitor,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  ActiveRemoteSession,
  AnomalyEvent,
  AttendanceRecord,
  Employee,
  GeofenceLocation,
  IntegrationItem,
  LeaveRequest,
  LeaveType,
  NavTab,
  OfflineSyncItem,
  SecurityPolicy,
  Shift,
  SmartNotification,
  VerificationMethod,
  WorkMode,
} from './types';
import {
  INITIAL_ANOMALIES,
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_EMPLOYEES,
  INITIAL_INTEGRATIONS,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_LOCATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POLICY,
  INITIAL_SHIFTS,
} from './data/initialData';
import {
  computeIntegrityHash,
  encryptOfflinePayload,
  formatNowTime,
  formatTodayDate,
} from './utils/cryptoSync';
import { EmployeeClockView } from './components/EmployeeClockView';
import { EmployeeLogView } from './components/EmployeeLogView';
import { EmployeeLeavesView } from './components/EmployeeLeavesView';
import { HrOverviewView } from './components/HrOverviewView';
import { HrShiftsView } from './components/HrShiftsView';
import { HrApprovalsView } from './components/HrApprovalsView';
import { HrAnomaliesView } from './components/HrAnomaliesView';
import { HrPayrollView } from './components/HrPayrollView';
import { KioskView } from './components/KioskView';
import { IntegrationsBillingView } from './components/IntegrationsBillingView';
import { BlueprintView } from './components/BlueprintView';
import { Avatar } from './components/Avatar';

const STORAGE_KEY = 'hadir_attendance_state_v1';

interface PersistedState {
  employees: Employee[];
  shifts: Shift[];
  locations: GeofenceLocation[];
  records: AttendanceRecord[];
  requests: LeaveRequest[];
  anomalies: AnomalyEvent[];
  notifications: SmartNotification[];
  integrations: IntegrationItem[];
  policy: SecurityPolicy;
  offlineQueue: OfflineSyncItem[];
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        employees: parsed.employees ?? INITIAL_EMPLOYEES,
        shifts: parsed.shifts ?? INITIAL_SHIFTS,
        locations: parsed.locations ?? INITIAL_LOCATIONS,
        records: parsed.records ?? INITIAL_ATTENDANCE_RECORDS,
        requests: parsed.requests ?? INITIAL_LEAVE_REQUESTS,
        anomalies: parsed.anomalies ?? INITIAL_ANOMALIES,
        notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
        integrations: parsed.integrations ?? INITIAL_INTEGRATIONS,
        policy: parsed.policy ?? INITIAL_POLICY,
        offlineQueue: parsed.offlineQueue ?? [],
      };
    }
  } catch {
    // Fallback to initial seed
  }
  return {
    employees: INITIAL_EMPLOYEES,
    shifts: INITIAL_SHIFTS,
    locations: INITIAL_LOCATIONS,
    records: INITIAL_ATTENDANCE_RECORDS,
    requests: INITIAL_LEAVE_REQUESTS,
    anomalies: INITIAL_ANOMALIES,
    notifications: INITIAL_NOTIFICATIONS,
    integrations: INITIAL_INTEGRATIONS,
    policy: INITIAL_POLICY,
    offlineQueue: [],
  };
}

const TAB_TITLES: Record<NavTab, { group: string; title: string }> = {
  employee_clock: { group: 'بوابة الموظف', title: 'تسجيل الحضور والانصراف' },
  employee_log: { group: 'بوابة الموظف', title: 'السجل الشهري' },
  employee_leaves: { group: 'بوابة الموظف', title: 'الإجازات والأذونات' },
  hr_overview: { group: 'إدارة الموارد البشرية', title: 'المتابعة اللحظية' },
  hr_shifts: { group: 'إدارة الموارد البشرية', title: 'الورديات والمواقع' },
  hr_approvals: { group: 'إدارة الموارد البشرية', title: 'اعتماد الطلبات' },
  hr_anomalies: { group: 'إدارة الموارد البشرية', title: 'كشف السلوكيات الشاذة' },
  hr_payroll: { group: 'إدارة الموارد البشرية', title: 'تقارير الرواتب والتصدير' },
  kiosk: { group: 'مزايا متقدمة', title: 'وضع الكشك عند المدخل' },
  integrations: { group: 'مزايا متقدمة', title: 'التكاملات والاشتراك' },
  blueprint: { group: 'مخطط النظام', title: 'قاعدة البيانات وخطة MVP' },
};

export default function App() {
  const [state, setState] = useState<PersistedState>(loadState);
  const [activeTab, setActiveTab] = useState<NavTab>('employee_clock');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [isOfflineSimulated, setIsOfflineSimulated] = useState(false);
  const [activeRemoteSession, setActiveRemoteSession] = useState<ActiveRemoteSession | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const currentEmployee = state.employees[0];
  const currentShift =
    state.shifts.find((s) => s.id === currentEmployee.shiftId) ?? state.shifts[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3500);
  }, []);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const pendingApprovals = useMemo(
    () => state.requests.filter((r) => r.status === 'pending').length,
    [state.requests]
  );

  const openAnomalies = useMemo(
    () => state.anomalies.filter((a) => a.status === 'open').length,
    [state.anomalies]
  );

  const handleSyncQueue = useCallback(() => {
    const queuedCount = state.offlineQueue.filter((q) => q.status === 'queued').length;
    if (queuedCount === 0) return;

    const syncedAt = formatNowTime();
    setState((prev) => {
      const queuedIds = new Set(prev.offlineQueue.filter((q) => q.status === 'queued').map((q) => q.recordId));
      return {
        ...prev,
        offlineQueue: prev.offlineQueue.map((item) =>
          item.status === 'queued' ? { ...item, status: 'synced', syncedAt } : item
        ),
        records: prev.records.map((rec) =>
          queuedIds.has(rec.id) ? { ...rec, synced: true } : rec
        ),
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: 'اكتملت المزامنة المشفرة',
            message: `تم رفع ${queuedCount} سجل أوفلاين بنجاح والتحقق من بصمات SHA-256.`,
            time: 'الآن',
            category: 'reminder',
            read: false,
            targetTab: 'employee_log',
          },
          ...prev.notifications,
        ],
      };
    });
    showToast(`تمت مزامنة ${queuedCount} سجل مشفر بنجاح.`);
  }, [state.offlineQueue, showToast]);

  const handleToggleOffline = () => {
    setIsOfflineSimulated((prev) => {
      const next = !prev;
      if (!next) {
        // Returning online triggers auto sync shortly after
        window.setTimeout(() => {
          setState((curr) => {
            const hasQueued = curr.offlineQueue.some((q) => q.status === 'queued');
            if (!hasQueued) return curr;
            const syncedAt = formatNowTime();
            const queuedIds = new Set(curr.offlineQueue.filter((q) => q.status === 'queued').map((q) => q.recordId));
            return {
              ...curr,
              offlineQueue: curr.offlineQueue.map((q) =>
                q.status === 'queued' ? { ...q, status: 'synced', syncedAt } : q
              ),
              records: curr.records.map((r) => (queuedIds.has(r.id) ? { ...r, synced: true } : r)),
            };
          });
          showToast('عاد الاتصال وتمت مزامنة سجلات الأوفلاين تلقائيًا.');
        }, 450);
      }
      return next;
    });
  };

  const handlePunch = async (params: {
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
  }) => {
    const timeStr = formatNowTime();
    const dateStr = formatTodayDate();
    const recordId = `rec-${Date.now()}`;
    const payload = {
      employeeId: currentEmployee.id,
      action: params.action,
      mode: params.mode,
      method: params.method,
      locationLabel: params.locationLabel,
      date: dateStr,
      time: timeStr,
      deviceId: currentEmployee.deviceId,
    };
    const integrityHash = await computeIntegrityHash(JSON.stringify(payload));
    const offlineMode = isOfflineSimulated;

    if (params.anomalyTriggered && params.anomalyTriggered.type !== 'vpn_detected') {
      const anomaly: AnomalyEvent = {
        id: `ano-${Date.now()}`,
        employeeId: currentEmployee.id,
        employeeName: currentEmployee.name,
        department: currentEmployee.department,
        type: params.anomalyTriggered.type,
        severity: params.anomalyTriggered.type === 'mock_gps' ? 'high' : 'medium',
        timestamp: `${dateStr} · ${timeStr}`,
        details: params.anomalyTriggered.details,
        deviceInfo: currentEmployee.deviceId,
        status: 'open',
      };
      setState((prev) => ({
        ...prev,
        anomalies: [anomaly, ...prev.anomalies],
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: 'تنبيه أمني جديد',
            message: params.anomalyTriggered!.details,
            time: 'الآن',
            category: 'security',
            read: false,
            targetTab: 'hr_anomalies',
          },
          ...prev.notifications,
        ],
      }));
      return;
    }

    if (params.mode === 'remote') {
      if (params.action === 'check_in') {
        setActiveRemoteSession({
          taskId: params.taskId ?? 'task-1',
          taskTitle: params.taskLabel ?? 'جلسة عمل عن بُعد',
          project: params.project ?? 'عام',
          startedAt: Date.now(),
          note: params.note ?? '',
        });
      } else {
        setActiveRemoteSession(null);
      }
    }

    setState((prev) => {
      const nextQueue: OfflineSyncItem[] = offlineMode
        ? [
            {
              id: `sync-${Date.now()}`,
              recordId,
              capturedAt: `${dateStr} ${timeStr}`,
              encryptedPayload: encryptOfflinePayload(payload),
              integrityHash,
              action: params.action,
              employeeName: currentEmployee.name,
              mode: params.mode,
              locationLabel: params.locationLabel,
              status: 'queued',
            },
            ...prev.offlineQueue,
          ]
        : prev.offlineQueue;

      const updatedEmployees = prev.employees.map((emp) => {
        if (emp.id !== currentEmployee.id) return emp;
        return {
          ...emp,
          todayStatus:
            params.action === 'check_in'
              ? params.mode === 'remote'
                ? 'remote'
                : 'present'
              : emp.todayStatus,
          lastCheckIn: params.action === 'check_in' ? timeStr : emp.lastCheckIn,
          lastCheckOut: params.action === 'check_out' ? timeStr : emp.lastCheckOut,
          lastMethod: params.method,
          activeLocation: params.taskLabel
            ? `عن بُعد — ${params.taskLabel}`
            : params.locationLabel,
        } as Employee;
      });

      const existingToday = prev.records.find(
        (r) => r.employeeId === currentEmployee.id && r.date === dateStr
      );

      let updatedRecords: AttendanceRecord[];
      if (params.action === 'check_out' && existingToday) {
        updatedRecords = prev.records.map((r) =>
          r.id === existingToday.id
            ? {
                ...r,
                checkOut: timeStr,
                workedMinutes: Math.max(r.workedMinutes, 480),
                overtimeMinutes: Math.max(r.overtimeMinutes, 20),
                synced: !offlineMode,
                offlineCaptured: r.offlineCaptured || offlineMode,
              }
            : r
        );
      } else {
        const newRec: AttendanceRecord = {
          id: recordId,
          employeeId: currentEmployee.id,
          date: dateStr,
          checkIn: timeStr,
          mode: params.mode,
          method: params.method,
          locationLabel: params.locationLabel,
          taskLabel: params.taskLabel,
          status: params.mode === 'remote' ? 'remote' : 'present',
          delayMinutes: 0,
          overtimeMinutes: 0,
          workedMinutes: 30,
          integrityHash,
          synced: !offlineMode,
          offlineCaptured: offlineMode,
        };
        updatedRecords = [newRec, ...prev.records];
      }

      const extraAnomalies: AnomalyEvent[] = params.anomalyTriggered
        ? [
            {
              id: `ano-${Date.now()}`,
              employeeId: currentEmployee.id,
              employeeName: currentEmployee.name,
              department: currentEmployee.department,
              type: params.anomalyTriggered.type,
              severity: 'low',
              timestamp: `${dateStr} · ${timeStr}`,
              details: params.anomalyTriggered.details,
              deviceInfo: currentEmployee.deviceId,
              status: 'open',
            },
          ]
        : [];

      return {
        ...prev,
        employees: updatedEmployees,
        records: updatedRecords,
        offlineQueue: nextQueue,
        anomalies: [...extraAnomalies, ...prev.anomalies],
      };
    });
  };

  const handleKioskPunch = async (employee: Employee, action: 'check_in' | 'check_out') => {
    const timeStr = formatNowTime();
    const dateStr = formatTodayDate();
    const integrityHash = await computeIntegrityHash(`${employee.id}-${action}-${dateStr}-${timeStr}`);
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === employee.id
          ? {
              ...e,
              todayStatus: action === 'check_in' ? 'present' : e.todayStatus,
              lastCheckIn: action === 'check_in' ? timeStr : e.lastCheckIn,
              lastCheckOut: action === 'check_out' ? timeStr : e.lastCheckOut,
              lastMethod: 'kiosk_pin',
              activeLocation: prev.locations[0]?.name ?? 'المقر الرئيسي',
            }
          : e
      ),
      records: [
        {
          id: `rec-kiosk-${Date.now()}`,
          employeeId: employee.id,
          date: dateStr,
          checkIn: timeStr,
          checkOut: action === 'check_out' ? timeStr : undefined,
          mode: 'office',
          method: 'kiosk_pin',
          locationLabel: prev.locations[0]?.name ?? 'المقر الرئيسي',
          status: 'present',
          delayMinutes: 0,
          overtimeMinutes: 0,
          workedMinutes: 30,
          integrityHash,
          synced: true,
        },
        ...prev.records,
      ],
    }));
  };

  const handleSubmitLeave = (input: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    durationLabel: string;
    hoursOrDays: number;
    reason: string;
  }) => {
    const newReq: LeaveRequest = {
      id: `req-${Date.now()}`,
      employeeId: currentEmployee.id,
      employeeName: currentEmployee.name,
      department: currentEmployee.department,
      type: input.type,
      startDate: input.startDate,
      endDate: input.endDate,
      durationLabel: input.durationLabel,
      hoursOrDays: input.hoursOrDays,
      reason: input.reason,
      status: 'pending',
      submittedAt: `${formatTodayDate()} · ${formatNowTime()}`,
    };
    setState((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          title: 'طلب جديد بانتظار الاعتماد',
          message: `قدّم ${currentEmployee.name} طلب ${input.durationLabel}.`,
          time: 'الآن',
          category: 'approval',
          read: false,
          targetTab: 'hr_approvals',
        },
        ...prev.notifications,
      ],
    }));
    showToast('تم إرسال الطلب إلى صندوق اعتماد الموارد البشرية.');
  };

  const handleDecideRequest = (id: string, status: 'approved' | 'rejected', managerNote: string) => {
    setState((prev) => {
      const target = prev.requests.find((r) => r.id === id);
      const updatedRequests = prev.requests.map((r) =>
        r.id === id ? { ...r, status, managerNote: managerNote.trim() || undefined } : r
      );
      let updatedEmployees = prev.employees;
      if (target && status === 'approved') {
        updatedEmployees = prev.employees.map((emp) => {
          if (emp.id !== target.employeeId) return emp;
          const bal = { ...emp.leaveBalances };
          if (target.type === 'annual') bal.annual = Math.max(0, bal.annual - target.hoursOrDays);
          if (target.type === 'sick') bal.sick = Math.max(0, bal.sick - target.hoursOrDays);
          if (target.type === 'emergency') bal.emergency = Math.max(0, bal.emergency - target.hoursOrDays);
          if (target.type === 'permission') bal.permissionHours = Math.max(0, bal.permissionHours - target.hoursOrDays);
          return { ...emp, leaveBalances: bal };
        });
      }
      return {
        ...prev,
        requests: updatedRequests,
        employees: updatedEmployees,
      };
    });
    showToast(status === 'approved' ? 'تم اعتماد الطلب وتحديث رصيد الموظف.' : 'تم رفض الطلب وإشعار الموظف.');
  };

  const handleAddShift = (shift: Omit<Shift, 'id' | 'assignedCount'>) => {
    setState((prev) => ({
      ...prev,
      shifts: [{ ...shift, id: `shift-${Date.now()}`, assignedCount: 0 }, ...prev.shifts],
    }));
    showToast('تمت إضافة الوردية الجديدة.');
  };

  const handleDeleteShift = (id: string) => {
    setState((prev) => ({
      ...prev,
      shifts: prev.shifts.filter((s) => s.id !== id),
    }));
  };

  const handleAddLocation = (loc: Omit<GeofenceLocation, 'id'>) => {
    setState((prev) => ({
      ...prev,
      locations: [{ ...loc, id: `loc-${Date.now()}` }, ...prev.locations],
    }));
    showToast('تم اعتماد الموقع الجغرافي الجديد.');
  };

  const handleDeleteLocation = (id: string) => {
    setState((prev) => ({
      ...prev,
      locations: prev.locations.filter((l) => l.id !== id),
    }));
  };

  const handleUpdateAnomaly = (id: string, status: 'resolved' | 'dismissed', note: string) => {
    setState((prev) => ({
      ...prev,
      anomalies: prev.anomalies.map((a) =>
        a.id === id ? { ...a, status, actionNote: note } : a
      ),
    }));
    showToast('تم تحديث حالة التنبيه الأمني.');
  };

  const handleTogglePolicy = (
    key: keyof Pick<
      SecurityPolicy,
      'requireRotatingQr' | 'enforceGeofence' | 'blockVpnAndMockGps' | 'gpsOnlyAtPunch' | 'e2eOfflineEncryption'
    >
  ) => {
    setState((prev) => ({
      ...prev,
      policy: { ...prev.policy, [key]: !prev.policy[key] },
    }));
  };

  const handleToggleIntegration = (id: string) => {
    setState((prev) => ({
      ...prev,
      integrations: prev.integrations.map((item) =>
        item.id === id
          ? {
              ...item,
              connected: !item.connected,
              lastSync: !item.connected ? `اليوم · ${formatNowTime()}` : undefined,
            }
          : item
      ),
    }));
  };

  const handleSendReminder = (emp: Employee) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `ntf-${Date.now()}`,
          title: `تذكير ذكي إلى ${emp.name}`,
          message:
            emp.todayStatus === 'missing_checkout'
              ? 'تم إرسال تنبيه لمراجعة وتسجيل الانصراف المفقود.'
              : 'تم إرسال تذكير بتأكيد حالة الحضور اليوم.',
          time: 'الآن',
          category: 'reminder',
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    showToast(`تم إرسال تذكير فوري إلى ${emp.name}.`);
  };

  const navGroups: { label: string; items: { id: NavTab; label: string; Icon: typeof Clock; count?: number }[] }[] = [
    {
      label: 'بوابة الموظف',
      items: [
        { id: 'employee_clock', label: 'تسجيل الحضور', Icon: Fingerprint },
        { id: 'employee_log', label: 'السجل الشهري', Icon: Clock },
        { id: 'employee_leaves', label: 'الإجازات والأذونات', Icon: CalendarClock },
      ],
    },
    {
      label: 'لوحة الموارد البشرية',
      items: [
        { id: 'hr_overview', label: 'المتابعة اللحظية', Icon: LayoutDashboard },
        { id: 'hr_shifts', label: 'الورديات والمواقع', Icon: UserCheck },
        { id: 'hr_approvals', label: 'اعتماد الطلبات', Icon: ClipboardCheck, count: pendingApprovals },
        { id: 'hr_anomalies', label: 'السلوكيات الشاذة', Icon: ShieldAlert, count: openAnomalies },
        { id: 'hr_payroll', label: 'تقارير الرواتب', Icon: FileSpreadsheet },
      ],
    },
    {
      label: 'منظومة SaaS',
      items: [
        { id: 'kiosk', label: 'وضع الكشك', Icon: Monitor },
        { id: 'integrations', label: 'التكاملات والاشتراك', Icon: CreditCard },
        { id: 'blueprint', label: 'قاعدة البيانات وخطة MVP', Icon: Layers },
      ],
    },
  ];

  const meta = TAB_TITLES[activeTab];

  const selectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Right Sidebar Navigation */}
      <aside
        className={`no-print fixed lg:sticky top-0 right-0 z-40 h-screen w-64 bg-white border-l border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
            <span className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
              حاضر
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="إغلاق القائمة"
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="التنقل الرئيسي">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-3 text-[11px] font-medium text-slate-400 mb-2">
                  {group.label}
                </p>
                {group.items.map(({ id, label, Icon, count }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectTab(id)}
                      className={`w-full px-3 py-2.5 rounded-lg text-xs font-medium flex items-center justify-between gap-2 transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-teal-50 text-teal-800'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{label}</span>
                      </span>
                      {typeof count === 'number' && count > 0 && (
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-700">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="p-4 border-t border-slate-200 flex items-center gap-3 shrink-0">
          <Avatar
            src={state.employees[3]?.avatar}
            name={state.employees[3]?.name ?? 'مدير الموارد البشرية'}
            initials="نق"
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {state.employees[3]?.name}
            </p>
            <p className="text-[11px] text-slate-500 truncate">شركة النخبة التقنية</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="no-print sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">{meta.group}</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{meta.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="الإشعارات الذكية"
              className="relative px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">الإشعارات</span>
              {unreadCount > 0 && (
                <span className="font-mono tabular-nums text-[11px] font-semibold text-rose-700">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                selectTab(activeTab.startsWith('hr_') ? 'employee_clock' : 'hr_overview')
              }
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {activeTab.startsWith('hr_') ? 'تسجيل حضور سريع' : 'لوحة HR'}
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto">
          {activeTab === 'employee_clock' && (
            <EmployeeClockView
              employee={currentEmployee}
              shift={currentShift}
              locations={state.locations}
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={handleToggleOffline}
              offlineQueue={state.offlineQueue}
              onSyncQueue={handleSyncQueue}
              activeRemoteSession={activeRemoteSession}
              onPunch={handlePunch}
              onOpenKiosk={() => selectTab('kiosk')}
            />
          )}

          {activeTab === 'employee_log' && (
            <EmployeeLogView employee={currentEmployee} records={state.records} />
          )}

          {activeTab === 'employee_leaves' && (
            <EmployeeLeavesView
              employee={currentEmployee}
              requests={state.requests}
              onSubmitRequest={handleSubmitLeave}
            />
          )}

          {activeTab === 'hr_overview' && (
            <HrOverviewView
              employees={state.employees}
              shifts={state.shifts}
              requests={state.requests}
              anomalies={state.anomalies}
              onSendReminder={handleSendReminder}
              onNavigateTab={(tab) => selectTab(tab)}
            />
          )}

          {activeTab === 'hr_shifts' && (
            <HrShiftsView
              shifts={state.shifts}
              locations={state.locations}
              onAddShift={handleAddShift}
              onDeleteShift={handleDeleteShift}
              onAddLocation={handleAddLocation}
              onDeleteLocation={handleDeleteLocation}
            />
          )}

          {activeTab === 'hr_approvals' && (
            <HrApprovalsView requests={state.requests} onDecide={handleDecideRequest} />
          )}

          {activeTab === 'hr_anomalies' && (
            <HrAnomaliesView
              anomalies={state.anomalies}
              policy={state.policy}
              onUpdateAnomaly={handleUpdateAnomaly}
              onTogglePolicy={handleTogglePolicy}
            />
          )}

          {activeTab === 'hr_payroll' && (
            <HrPayrollView employees={state.employees} records={state.records} />
          )}

          {activeTab === 'kiosk' && (
            <KioskView
              employees={state.employees}
              officeName={state.locations[0]?.name ?? 'المقر الرئيسي'}
              onKioskPunch={handleKioskPunch}
            />
          )}

          {activeTab === 'integrations' && (
            <IntegrationsBillingView
              integrations={state.integrations}
              onToggleIntegration={handleToggleIntegration}
            />
          )}

          {activeTab === 'blueprint' && <BlueprintView />}
        </main>
      </div>

      {/* Smart Notifications Slide-Over */}
      {notificationsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <div
            className="absolute inset-0 bg-slate-900/30"
            onClick={() => setNotificationsOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative w-full max-w-md bg-white h-full border-r border-slate-200 shadow-xl flex flex-col"
            aria-label="الإشعارات الذكية"
          >
            <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">الإشعارات والتنبيهات الذكية</h2>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                      }))
                    }
                    className="text-xs text-teal-700 font-medium hover:underline"
                  >
                    تحديد الكل كمقروء
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  aria-label="إغلاق الإشعارات"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <ul className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {state.notifications.map((n) => (
                <li
                  key={n.id}
                  className={`p-5 space-y-1.5 ${n.read ? 'bg-white' : 'bg-teal-50/30'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">{n.time}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                  {n.targetTab && (
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((item) =>
                            item.id === n.id ? { ...item, read: true } : item
                          ),
                        }));
                        selectTab(n.targetTab!);
                        setNotificationsOpen(false);
                      }}
                      className="text-xs text-teal-700 font-medium hover:underline pt-1"
                    >
                      الانتقال للمراجعة
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 left-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
