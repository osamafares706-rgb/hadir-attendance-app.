import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, Copy, Delete, ShieldCheck, XCircle } from 'lucide-react';
import type { Employee } from '../types';
import { getRotatingKioskCode } from '../utils/cryptoSync';
import { QrMatrix } from './QrMatrix';

interface KioskViewProps {
  employees: Employee[];
  officeName: string;
  onKioskPunch: (employee: Employee, action: 'check_in' | 'check_out') => void;
}

export function KioskView({ employees, officeName, onKioskPunch }: KioskViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pin, setPin] = useState('');
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const rotating = useMemo(() => getRotatingKioskCode(nowMs), [nowMs]);

  const timeString = useMemo(() => {
    const d = new Date(nowMs);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  }, [nowMs]);

  const dateString = useMemo(() => {
    return new Intl.DateTimeFormat('ar-SA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(nowMs));
  }, [nowMs]);

  const progressPct = (rotating.secondsRemaining / 15) * 100;

  const handleDigit = (digit: string) => {
    setResult(null);
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const handleSubmit = (action: 'check_in' | 'check_out') => {
    const matched = employees.find((e) => e.pin === pin);
    if (!matched) {
      setResult({ ok: false, text: 'الرمز السري (PIN) غير مطابق لأي موظف مسجل.' });
      setPin('');
      return;
    }
    onKioskPunch(matched, action);
    setResult({
      ok: true,
      text: `تم تسجيل ${action === 'check_in' ? 'حضور' : 'انصراف'} ${matched.name} بنجاح عبر كشك المدخل.`,
    });
    setPin('');
  };

  const handleCopyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(rotating.code).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 p-6 lg:p-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <p className="text-xs text-teal-400 font-medium">وضع الكشك التفاعلي</p>
          <h2 className="text-xl font-semibold text-white mt-1">{officeName}</h2>
        </div>
        <div className="sm:text-left">
          <p className="text-3xl font-mono tabular-nums font-semibold text-white tracking-tight">
            {timeString}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">{dateString}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
        {/* Rotating QR Zone */}
        <section className="lg:col-span-6 flex flex-col items-center text-center space-y-5 lg:border-l lg:border-slate-800 lg:pl-8">
          <div className="p-4 bg-white rounded-2xl shadow-lg">
            <QrMatrix matrix={rotating.matrix} dark size={210} />
          </div>

          <div className="space-y-2 w-full max-w-xs">
            <p className="text-xs text-slate-400">رمز التحقق المتغير للنسخ أو الإدخال في تطبيق الموظف</p>
            <div className="flex items-center justify-center gap-3">
              <span className="text-3xl font-mono tabular-nums font-semibold tracking-widest text-white" dir="ltr">
                {rotating.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="نسخ رمز التحقق"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-teal-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-teal-400 transition-all duration-1000 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              يتجدد تلقائيًا خلال {rotating.secondsRemaining} ثانية
            </p>
          </div>

          <p className="text-xs text-slate-400 flex items-center gap-1.5 max-w-sm">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
            <span>لا يمكن تصوير هذا الرمز أو مشاركته عن بُعد لتغيره كل 15 ثانية بالتزامن مع الخادم.</span>
          </p>
        </section>

        {/* Quick PIN Pad Zone */}
        <section className="lg:col-span-6 max-w-sm mx-auto w-full space-y-5">
          <div className="text-center">
            <h3 className="text-base font-semibold text-white">التسجيل السريع بالرمز الشخصي (PIN)</h3>
            <p className="text-xs text-slate-400 mt-1">
              للموظفين دون هاتف محمول — مثال للتجربة: <span className="font-mono text-slate-200">4821</span> (أحمد المنصور)
            </p>
          </div>

          {/* PIN Dots */}
          <div className="flex items-center justify-center gap-4 py-3" dir="ltr" aria-label="الرمز السري المدخل">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`w-4 h-4 rounded-full border transition-colors ${
                  pin.length > i ? 'bg-teal-400 border-teal-400' : 'border-slate-600 bg-transparent'
                }`}
              />
            ))}
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-3 gap-3" dir="ltr">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="h-14 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-lg font-mono font-semibold text-white transition-colors"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPin('')}
              className="h-14 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-medium text-slate-400 transition-colors"
            >
              مسح
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-14 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-lg font-mono font-semibold text-white transition-colors"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((prev) => prev.slice(0, -1))}
              aria-label="حذف رقم"
              className="h-14 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 flex items-center justify-center text-slate-300 transition-colors"
            >
              <Delete className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={pin.length !== 4}
              onClick={() => handleSubmit('check_in')}
              className="py-3 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
            >
              تسجيل دخول
            </button>
            <button
              type="button"
              disabled={pin.length !== 4}
              onClick={() => handleSubmit('check_out')}
              className="py-3 rounded-xl border border-slate-700 hover:bg-slate-800 disabled:border-slate-800 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
            >
              تسجيل خروج
            </button>
          </div>

          {result && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                result.ok
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-800 text-rose-200'
              }`}
            >
              {result.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" aria-hidden="true" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 text-rose-400" aria-hidden="true" />
              )}
              <span>{result.text}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
