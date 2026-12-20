export type UserRole = 'employee' | 'hr';

export type WorkMode = 'office' | 'field' | 'remote';

export type AttendanceStatus =
  | 'present'
  | 'late'
  | 'remote'
  | 'leave'
  | 'absent'
  | 'missing_checkout';

export type VerificationMethod = 'qr_wifi' | 'gps_geofence' | 'remote_task' | 'kiosk_pin';

export type LeaveType = 'annual' | 'sick' | 'emergency' | 'permission';

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export type AnomalyType = 'device_change' | 'mock_gps' | 'vpn_detected' | 'expired_qr';

export type AnomalySeverity = 'high' | 'medium' | 'low';

export interface Employee {
  id: string;
  name: string;
  roleTitle: string;
  department: string;
  email: string;
  avatar?: string;
  initials: string;
  workMode: WorkMode;
  shiftId: string;
  pin: string;
  deviceId: string;
  hourlyRate: number;
  leaveBalances: {
    annual: number;
    sick: number;
    emergency: number;
    permissionHours: number;
  };
  todayStatus: AttendanceStatus;
  lastCheckIn?: string;
  lastCheckOut?: string;
  lastMethod?: VerificationMethod;
  activeLocation?: string;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  graceMinutes: number;
  overtimeAfterMinutes: number;
  workMode: WorkMode | 'hybrid';
  days: string;
  assignedCount: number;
}

export interface GeofenceLocation {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  wifiSsid: string;
  beaconId: string;
  isPrimary?: boolean;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // HH:mm
  checkOut?: string; // HH:mm
  mode: WorkMode;
  method: VerificationMethod;
  locationLabel: string;
  taskLabel?: string;
  status: AttendanceStatus;
  delayMinutes: number;
  overtimeMinutes: number;
  workedMinutes: number;
  integrityHash: string;
  synced: boolean;
  offlineCaptured?: boolean;
}

export interface OfflineSyncItem {
  id: string;
  recordId: string;
  capturedAt: string;
  encryptedPayload: string;
  integrityHash: string;
  action: 'check_in' | 'check_out';
  employeeName: string;
  mode: WorkMode;
  locationLabel: string;
  syncedAt?: string;
  status: 'queued' | 'synced';
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  durationLabel: string;
  hoursOrDays: number;
  reason: string;
  status: RequestStatus;
  submittedAt: string;
  managerNote?: string;
}

export interface AnomalyEvent {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  type: AnomalyType;
  severity: AnomalySeverity;
  timestamp: string;
  details: string;
  deviceInfo: string;
  status: 'open' | 'resolved' | 'dismissed';
  actionNote?: string;
}

export interface SmartNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  category: 'reminder' | 'alert' | 'approval' | 'security';
  read: boolean;
  targetTab?: NavTab;
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: 'ERP & HR' | 'التواصل' | 'أجهزة البصمة' | 'الرواتب';
  description: string;
  connected: boolean;
  lastSync?: string;
}

export interface SecurityPolicy {
  requireRotatingQr: boolean;
  enforceGeofence: boolean;
  blockVpnAndMockGps: boolean;
  gpsOnlyAtPunch: boolean;
  e2eOfflineEncryption: boolean;
  retentionMonths: number;
  autoCheckoutReminderMinutes: number;
}

export interface ActiveRemoteSession {
  taskId: string;
  taskTitle: string;
  project: string;
  startedAt: number; // epoch ms
  note: string;
}

export type NavTab =
  | 'employee_clock'
  | 'employee_log'
  | 'employee_leaves'
  | 'hr_overview'
  | 'hr_shifts'
  | 'hr_approvals'
  | 'hr_anomalies'
  | 'hr_payroll'
  | 'kiosk'
  | 'integrations'
  | 'blueprint';
