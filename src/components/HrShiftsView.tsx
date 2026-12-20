import { useState, type FormEvent } from 'react';
import { MapPin, Plus, Trash2, Wifi } from 'lucide-react';
import type { GeofenceLocation, Shift, WorkMode } from '../types';
import { WORK_MODE_LABEL } from './Labels';

interface HrShiftsViewProps {
  shifts: Shift[];
  locations: GeofenceLocation[];
  onAddShift: (shift: Omit<Shift, 'id' | 'assignedCount'>) => void;
  onDeleteShift: (id: string) => void;
  onAddLocation: (loc: Omit<GeofenceLocation, 'id'>) => void;
  onDeleteLocation: (id: string) => void;
}

export function HrShiftsView({
  shifts,
  locations,
  onAddShift,
  onDeleteShift,
  onAddLocation,
  onDeleteLocation,
}: HrShiftsViewProps) {
  const [showShiftForm, setShowShiftForm] = useState(false);
  const [shiftName, setShiftName] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:30');
  const [graceMinutes, setGraceMinutes] = useState(15);
  const [overtimeAfterMinutes, setOvertimeAfterMinutes] = useState(30);
  const [shiftMode, setShiftMode] = useState<WorkMode | 'hybrid'>('hybrid');
  const [days, setDays] = useState('الأحد – الخميس');

  const [showLocForm, setShowLocForm] = useState(false);
  const [locName, setLocName] = useState('');
  const [city, setCity] = useState('الرياض');
  const [radiusMeters, setRadiusMeters] = useState(150);
  const [wifiSsid, setWifiSsid] = useState('HADIR-BRANCH-5G');
  const [beaconId, setBeaconId] = useState('BCN-NEW-04');

  const handleShiftSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!shiftName.trim()) return;
    onAddShift({
      name: shiftName.trim(),
      startTime,
      endTime,
      graceMinutes,
      overtimeAfterMinutes,
      workMode: shiftMode,
      days: days.trim() || 'الأحد – الخميس',
    });
    setShiftName('');
    setShowShiftForm(false);
  };

  const handleLocationSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!locName.trim()) return;
    onAddLocation({
      name: locName.trim(),
      city: city.trim() || 'الرياض',
      lat: 24.71 + Math.random() * 0.08,
      lng: 46.67 + Math.random() * 0.08,
      radiusMeters,
      wifiSsid: wifiSsid.trim() || 'HADIR-CORP',
      beaconId: beaconId.trim() || 'BCN-01',
    });
    setLocName('');
    setShowLocForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Shifts Section */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">إدارة الورديات وقواعد التأخير</h3>
            <p className="text-xs text-slate-500 mt-1">حدد ساعات العمل، دقائق السماح، وبداية احتساب العمل الإضافي.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowShiftForm((v) => !v)}
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showShiftForm ? 'إلغاء' : 'إضافة وردية جديدة'}</span>
          </button>
        </div>

        {showShiftForm && (
          <form onSubmit={handleShiftSubmit} className="p-5 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">اسم الوردية</label>
              <input
                type="text"
                required
                value={shiftName}
                onChange={(e) => setShiftName(e.target.value)}
                placeholder="مثال: الوردية المسائية للدعم"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">البداية</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">النهاية</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">السماح (دقيقة)</label>
              <input
                type="number"
                min={0}
                max={60}
                value={graceMinutes}
                onChange={(e) => setGraceMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">النظام</label>
              <select
                value={shiftMode}
                onChange={(e) => setShiftMode(e.target.value as WorkMode | 'hybrid')}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="hybrid">هجين</option>
                <option value="office">مكتبي</option>
                <option value="field">ميداني</option>
                <option value="remote">عن بُعد</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">أيام العمل</label>
              <input
                type="text"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">الإضافي بعد (د)</label>
              <input
                type="number"
                min={0}
                max={120}
                value={overtimeAfterMinutes}
                onChange={(e) => setOvertimeAfterMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                حفظ الوردية
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="text-right font-medium px-5 py-3">الوردية</th>
                <th className="text-right font-medium px-4 py-3">الوقت</th>
                <th className="text-right font-medium px-4 py-3">النظام</th>
                <th className="text-left font-medium px-4 py-3">السماح</th>
                <th className="text-left font-medium px-4 py-3">الإضافي بعد</th>
                <th className="text-left font-medium px-4 py-3">الموظفون</th>
                <th className="text-left font-medium px-5 py-3">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shifts.map((shift) => (
                <tr key={shift.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-semibold text-slate-900">{shift.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{shift.days}</p>
                  </td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {shift.startTime} – {shift.endTime}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                    {shift.workMode === 'hybrid' ? 'هجين' : WORK_MODE_LABEL[shift.workMode]}
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {shift.graceMinutes} د
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                    {shift.overtimeAfterMinutes} د
                  </td>
                  <td className="px-4 py-3.5 text-left font-mono tabular-nums text-xs text-slate-900 font-medium whitespace-nowrap">
                    {shift.assignedCount}
                  </td>
                  <td className="px-5 py-3.5 text-left">
                    <button
                      type="button"
                      onClick={() => onDeleteShift(shift.id)}
                      disabled={shifts.length <= 1}
                      aria-label={`حذف ${shift.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Locations & Geo-fences */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">المواقع المعتمدة والأسوار الجغرافية</h3>
            <p className="text-xs text-slate-500 mt-1">شبكات Wi-Fi و Beacons ونطاق الـ GPS المسموح به لكل فرع أو موقع ميداني.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowLocForm((v) => !v)}
            className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showLocForm ? 'إلغاء' : 'إضافة موقع جغرافي'}</span>
          </button>
        </div>

        {showLocForm && (
          <form onSubmit={handleLocationSubmit} className="p-5 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">اسم الفرع / الموقع</label>
              <input
                type="text"
                required
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="مثال: مستودع المنطقة الصناعية"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">المدينة</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">نطاق GPS (متر)</label>
              <input
                type="number"
                min={50}
                max={2000}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">شبكة Wi-Fi</label>
              <input
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">معرّف Beacon</label>
              <input
                type="text"
                value={beaconId}
                onChange={(e) => setBeaconId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div className="lg:col-span-3 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                اعتماد الموقع
              </button>
            </div>
          </form>
        )}

        <ul className="divide-y divide-slate-100">
          {locations.map((loc) => (
            <li key={loc.id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/60">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <h4 className="text-sm font-semibold text-slate-900">{loc.name}</h4>
                  <span className="text-xs text-slate-500">· {loc.city}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pr-6">
                  <span className="font-mono tabular-nums">نطاق {loc.radiusMeters} متر</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Wifi className="w-3 h-3" aria-hidden="true" />
                    {loc.wifiSsid}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{loc.beaconId}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteLocation(loc.id)}
                disabled={locations.length <= 1}
                aria-label={`حذف ${loc.name}`}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 self-start sm:self-center"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
