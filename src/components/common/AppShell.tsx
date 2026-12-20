import { useEffect, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  Contrast,
  FileLock2,
  Home,
  Info,
  MapPin,
  Menu,
  MessageSquare,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';
import { LanguageSwitcher } from './LanguageSwitcher';
import { GuidedTour } from './GuidedTour';

interface NavItem {
  to: string;
  labelKey: string;
  icon: typeof Home;
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home },
  { to: '/consent', labelKey: 'nav.consent', icon: ShieldCheck },
  { to: '/start', labelKey: 'nav.wizard', icon: Sparkles },
  { to: '/chat', labelKey: 'nav.chat', icon: MessageSquare },
  { to: '/result', labelKey: 'nav.result', icon: FileLock2 },
  { to: '/calculator', labelKey: 'nav.calculator', icon: Calculator },
  { to: '/partners', labelKey: 'nav.partners', icon: MapPin },
  { to: '/checklist', labelKey: 'nav.checklist', icon: ClipboardCheck },
  { to: '/audit', labelKey: 'nav.audit', icon: ShieldCheck },
  { to: '/learn', labelKey: 'nav.learn', icon: BookOpen },
  { to: '/about', labelKey: 'nav.about', icon: Info },
  { to: '/officer', labelKey: 'nav.officer', icon: SlidersHorizontal },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const highContrast = useAppStore((s) => s.highContrast);
  const largeText = useAppStore((s) => s.largeText);
  const toggleHighContrast = useAppStore((s) => s.toggleHighContrast);
  const toggleLargeText = useAppStore((s) => s.toggleLargeText);
  const revokeAndDeleteAll = useAppStore((s) => s.revokeAndDeleteAll);
  const toastMessage = useAppStore((s) => s.toastMessage);
  const showToast = useAppStore((s) => s.showToast);
  const clearToast = useAppStore((s) => s.clearToast);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? 'high' : 'normal';
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.dataset.textSize = largeText ? 'large' : 'normal';
  }, [largeText]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => clearToast(), 4200);
    return () => window.clearTimeout(timer);
  }, [toastMessage, clearToast]);

  const handleConfirmRevoke = () => {
    revokeAndDeleteAll();
    setConfirmRevoke(false);
    setMobileMenuOpen(false);
    showToast(t('app.revokedToast'));
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-base">
      {/* Synthetic sample data banner */}
      <div className="bg-saffron-100 border-b border-saffron-200 px-3 py-2 text-center text-xs font-medium text-saffron-700">
        <span>{t('app.sampleBanner')} </span>
        <Link to="/about" className="underline font-semibold hover:text-saffron-700">
          {t('app.viewAbout')}
        </Link>
      </div>

      {/* Main sticky header */}
      <header className="hc-surface sticky top-0 z-40 border-b border-surface-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-lg" />
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-brand-700">
                {t('app.name')}
              </div>
              <div className="hidden text-[11px] font-medium text-slate-500 sm:block">
                {t('app.onDeviceBadge')}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher size="sm" />

            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              aria-label={t('app.highContrast')}
              title={t('app.highContrast')}
              className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border px-2 text-xs font-semibold transition ${
                highContrast
                  ? 'border-brand-700 bg-brand-600 text-white'
                  : 'border-surface-border bg-white text-slate-700 hover:bg-surface-muted'
              }`}
            >
              <Contrast className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleLargeText}
              aria-pressed={largeText}
              aria-label={t('app.largeText')}
              title={t('app.largeText')}
              className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border px-2 text-xs font-semibold transition ${
                largeText
                  ? 'border-brand-700 bg-brand-600 text-white'
                  : 'border-surface-border bg-white text-slate-700 hover:bg-surface-muted'
              }`}
            >
              <Type className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setConfirmRevoke(true)}
              aria-label={t('app.revokeBtn')}
              title={t('app.revokeBtn')}
              className="hidden md:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t('app.revokeBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={t('nav.menu')}
              className="inline-flex lg:hidden min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-surface-border bg-white text-slate-700"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Desktop horizontal nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:block border-t border-surface-border bg-surface-base/60"
        >
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-white hover:text-brand-700'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{t(item.labelKey)}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-surface-border bg-white px-3 py-3 shadow-lg"
          >
            <div className="grid grid-cols-2 gap-1.5">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `tap-target inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                        isActive
                          ? 'bg-brand-600 text-white'
                          : 'bg-surface-base text-slate-800 hover:bg-surface-muted'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t(item.labelKey)}</span>
                  </NavLink>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setConfirmRevoke(true)}
              className="tap-target mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
              {t('app.revokeBtn')}
            </button>
          </nav>
        )}
      </header>

      {/* Main content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {children}
      </main>

      {/* Footer with always-visible Revoke button for mobile */}
      <footer className="hc-surface border-t border-surface-border bg-white px-4 py-6 text-center text-xs text-slate-600">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-3">
          <p className="max-w-2xl font-medium italic text-slate-700">“{t('app.closingQuote')}”</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmRevoke(true)}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('app.revokeBtn')}
            </button>
            <Link
              to="/about"
              className="tap-target inline-flex items-center rounded-xl border border-surface-border px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-surface-muted"
            >
              {t('app.viewAbout')}
            </Link>
          </div>
          <p className="text-[11px] text-slate-500">
            {t('app.name')} • SIH26092 • {t('app.offlineReady')} • © OpenStreetMap contributors
          </p>
        </div>
      </footer>

      {/* Revoke confirmation modal */}
      {confirmRevoke && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="hc-surface w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">{t('app.revokeConfirmTitle')}</h2>
            <p className="mt-2 text-sm text-slate-600">{t('app.revokeConfirmBody')}</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRevoke(false)}
                className="tap-target rounded-xl border border-surface-border px-4 py-2 text-sm font-semibold text-slate-700"
              >
                {t('app.revokeCancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmRevoke}
                className="tap-target rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                {t('app.revokeConfirmYes')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-xl max-w-[92vw] text-center"
        >
          {toastMessage}
        </div>
      )}

      <GuidedTour />
    </div>
  );
}
