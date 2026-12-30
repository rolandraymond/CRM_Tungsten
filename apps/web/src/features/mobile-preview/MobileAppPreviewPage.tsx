import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Download, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import Brand from '../../components/Brand';
import Preferences from '../../components/Preferences';

export default function MobileAppPreviewPage() {
  const { i18n } = useTranslation();
  const ar = i18n.resolvedLanguage === 'ar';
  const [hasApk, setHasApk] = useState<boolean | null>(null);
  const [hasIpa, setHasIpa] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/downloads/tungsten-crm-app.apk', { method: 'HEAD' })
      .then((r) => setHasApk(r.ok && !(r.headers.get('content-type') || '').includes('text/html')))
      .catch(() => setHasApk(false));

    fetch('/downloads/tungsten-crm-app.ipa', { method: 'HEAD' })
      .then((r) => setHasIpa(r.ok && !(r.headers.get('content-type') || '').includes('text/html')))
      .catch(() => setHasIpa(false));
  }, []);

  return (
    <div className="page-backdrop min-h-dvh p-4 sm:p-8 flex flex-col" dir={ar ? 'rtl' : 'ltr'}>
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink hover:border-amber-500 transition"
          >
            <ArrowRight className={`h-4 w-4 ${!ar ? 'rotate-180' : ''}`} />
            <span>{ar ? 'العودة للموقع' : 'Back to Site'}</span>
          </Link>
          <Brand />
        </div>
        <Preferences />
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center">
        <div className="glass max-w-2xl w-full rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex items-center gap-4 border-b border-line pb-5">
            <img
              src="/tungsten-logo.png"
              alt="Tungsten CRM APP"
              className="h-16 w-16 rounded-2xl shadow-md object-contain shrink-0"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-ink">Tungsten CRM APP</h1>
                <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-600">
                  v1.0.0
                </span>
              </div>
              <p className="text-xs text-muted mt-1">
                {ar
                  ? 'التطبيق الرسمي للأندرويد والآيفون لإدارة العملاء والصفقات والعيادات والحجوزات من موبايلك.'
                  : 'Official Android & iOS mobile app for managing leads, deals, clinics, and bookings.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-line bg-surface/70 p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-ink">
                    <Smartphone className="h-4 w-4 text-emerald-600" />
                    <span>Android (.apk)</span>
                  </span>
                  {hasApk ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{ar ? 'جاهز للتحميل' : 'Ready'}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>{ar ? 'في انتظار البناء' : 'Build Needed'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  {ar
                    ? 'ملف التثبيت المباشر لهواتف الأندرويد بصيغة APK.'
                    : 'Direct Android installer package (.apk).'}
                </p>
              </div>

              {hasApk ? (
                <a
                  href="/downloads/tungsten-crm-app.apk"
                  download="Tungsten-CRM-APP.apk"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition shadow-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>{ar ? 'تحميل ملف APK' : 'Download APK'}</span>
                </a>
              ) : (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-[11px] text-ink space-y-1">
                  <div className="font-bold">{ar ? 'لاستخراج ملف الـ APK:' : 'To generate the APK:'}</div>
                  <code className="block font-mono text-[10px] text-amber-700" dir="ltr">
                    cd apps/mobile && npx eas-cli build -p android --profile preview
                  </code>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-line bg-surface/70 p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-ink">
                    <Smartphone className="h-4 w-4 text-blue-600" />
                    <span>iPhone / iOS</span>
                  </span>
                  {hasIpa ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{ar ? 'جاهز للتحميل' : 'Ready'}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{ar ? 'متاح عبر Expo Go' : 'Expo Go Ready'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                  {hasIpa
                    ? ar
                      ? 'نسخة الآيفون والأيباد (iOS IPA / TestFlight).'
                      : 'iPhone & iPad installer package (.ipa).'
                    : ar
                    ? 'نزّل تطبيق Expo Go مجانًا من App Store ثم افتح التطبيق مباشرةً على الآيفون:'
                    : 'Install Expo Go free from the App Store, then launch the app directly on your iPhone:'}
                </p>
              </div>

              {hasIpa ? (
                <a
                  href="/downloads/tungsten-crm-app.ipa"
                  download="Tungsten-CRM-APP.ipa"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition shadow-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>{ar ? 'تحميل ملف IPA' : 'Download IPA'}</span>
                </a>
              ) : (
                <div className="space-y-2">
                  <a
                    href="exp://u.expo.dev/update/01a27f7c-d6be-7699-afbe-80e30f0cc63a"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition shadow-sm"
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>{ar ? 'تشغيل في Expo Go' : 'Open in Expo Go'}</span>
                  </a>
                  <div className="rounded-xl bg-blue-500/10 border border-blue-500/30 p-2.5 text-[11px] text-ink leading-relaxed">
                    {ar
                      ? '1. نزّل Expo Go من App Store • 2. اضغط «تشغيل في Expo Go» بالأعلى (أو سجّل بحساب فريق Expo).'
                      : '1. Install Expo Go from App Store • 2. Tap "Open in Expo Go" above.'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
