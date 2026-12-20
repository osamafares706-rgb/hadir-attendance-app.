import { AlertTriangle, CheckCircle2, Clock, Home, Plane, XCircle } from 'lucide-react';
import type {
  AnomalySeverity,
  AnomalyType,
  AttendanceStatus,
  LeaveType,
  RequestStatus,
  VerificationMethod,
  WorkMode,
} from '../types';

export const STATUS_META: Record<
  AttendanceStatus,
  { label: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  present: { label: 'حاضر', textClass: 'text-emerald-700', Icon: CheckCircle2 },
  late: { label: 'متأخر', textClass: 'text-amber-700', Icon: Clock },
  remote: { label: 'عن بُعد', textClass: 'text-teal-700', Icon: Home },
  leave: { label: 'إجازة', textClass: 'text-slate-600', Icon: Plane },
  absent: { label: 'غائب', textClass: 'text-rose-700', Icon: XCircle },
  missing_checkout: { label: 'دون انصراف', textClass: 'text-amber-700', Icon: AlertTriangle },
};

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  office: 'مكتبي',
  field: 'ميداني',
  remote: 'عن بُعد',
};

export const METHOD_LABEL: Record<VerificationMethod, string> = {
  qr_wifi: 'QR متغير + Wi-Fi',
  gps_geofence: 'GPS سياج جغرافي',
  remote_task: 'جلسة مهمة عن بُعد',
  kiosk_pin: 'كشك المدخل / PIN',
};

export const LEAVE_TYPE_LABEL: Record<LeaveType, string> = {
  annual: 'إجازة سنوية',
  sick: 'إجازة مرضية',
  emergency: 'إجازة عارضة',
  permission: 'إذن انصراف/تأخير',
};

export const REQUEST_STATUS_META: Record<
  RequestStatus,
  { label: string; textClass: string }
> = {
  pending: { label: 'بانتظار الاعتماد', textClass: 'text-amber-700' },
  approved: { label: 'معتمد', textClass: 'text-emerald-700' },
  rejected: { label: 'مرفوض', textClass: 'text-rose-700' },
};

export const ANOMALY_TYPE_LABEL: Record<AnomalyType, string> = {
  device_change: 'تغيير جهاز غير معتمد',
  mock_gps: 'موقع GPS وهمي',
  vpn_detected: 'اتصال VPN نشط',
  expired_qr: 'رمز QR منتهي الصلاحية',
};

export const SEVERITY_META: Record<
  AnomalySeverity,
  { label: string; textClass: string }
> = {
  high: { label: 'مرتفعة', textClass: 'text-rose-700' },
  medium: { label: 'متوسطة', textClass: 'text-amber-700' },
  low: { label: 'منخفضة', textClass: 'text-slate-600' },
};

export function StatusText({ status }: { status: AttendanceStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.textClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
