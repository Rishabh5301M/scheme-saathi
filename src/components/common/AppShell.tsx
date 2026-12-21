import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Calculator,
  ChevronDown,
  ClipboardCheck,
  Contrast,
  FileCheck2,
  FileText,
  History,
  Home,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  SlidersHorizontal,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';
import { LanguageSwitcher } from './LanguageSwitcher';
import { GuidedTour } from './GuidedTour';

interface NavItem {
  to: string;
  labelKey: string;
  icon: typeof Home;
}

const DESKTOP_PRIMARY_NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home },
  { to: '/start', labelKey: 'nav.checkEligibility', icon: FileCheck2 },
  { to: '/calculator', labelKey: 'nav.calculator', icon: Calculator },
  { to: '/partners', labelKey: 'nav.partners', icon: MapPin },
];

const GROUP_APPLICATION: NavItem[] = [
  { to: '/result', labelKey: 'nav.result', icon: FileText },
  { to: '/checklist', labelKey: 'nav.checklist', icon: ClipboardCheck },
  { to: '/chat', labelKey: 'nav.chat', icon: MessageSquare },
];

const GROUP_TRUST: NavItem[] = [
  { to: '/consent', labelKey: 'nav.consentPrivacy', icon: Lock },
  { to: '/audit', labelKey: 'nav.audit', icon: History },
  { to: '/learn', labelKey: 'nav.learn', icon: BookOpen },
  { to: '/about', labelKey: 'nav.about', icon: Info },
  { to: '/officer', labelKey: 'nav.officer', icon: SlidersHorizontal },
];

const MOBILE_BOTTOM_NAV: Array<NavItem & { shortKey: string }> = [
  { to: '/', labelKey: 'nav.home', shortKey: 'nav.home', icon: Home },
  { to: '/start', labelKey: 'nav.checkEligibility', shortKey: 'nav.checkShort', icon: FileCheck2 },
  { to: '/calculator', labelKey: 'nav.calculator', shortKey: 'nav.emiShort', icon: Calculator },
  { to: '/partners', labelKey: 'nav.partners', shortKey: 'nav.partners', icon: MapPin },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const highContrast = useAppStore((s) => s.highContrast);
  const largeText = useAppStore((s) => s.largeText);
  const toggleHighContrast = useAppStore((s) => s.toggleHighContrast);
  const toggleLargeText = useAppStore((s) => s.toggleLargeText);
  const revokeAndDeleteAll = useAppStore((s) => s.revokeAndDeleteAll);
  const toastMessage = useAppStore((s) => s.toastMessage);
  const showToast = useAppStore((s) => s.showToast);
  const clearToast = useAppStore((s) => s.clearToast);

  const [moreOpen, setMoreOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const moreRef = useRef<HTMLDivElement | null>(null);
  const a11yRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    setMoreOpen(false);
    setA11yOpen(false);
    setMobileDrawerOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (a11yRef.current && !a11yRef.current.contains(target)) {
        setA11yOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setA11yOpen(false);
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const isMoreRouteActive = [...GROUP_APPLICATION, ...GROUP_TRUST].some(
    (item) => item.to === location.pathname,
  );

  const handleConfirmRevoke = () => {
    revokeAndDeleteAll();
    setConfirmRevoke(false);
    setMobileDrawerOpen(false);
    showToast(t('app.revokedToast'));
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper-base text-ink-primary">
      {/* Subtle muted demo-data strip */}
      <div className="hc-surface border-b border-paper-border bg-paper-raised px-4 py-2 text-center text-xs text-ink-secondary">
        <span>{t('app.sampleBanner')} </span>
        <Link
          to="/about"
          className="font-medium text-ink-primary underline decoration-paper-rule underline-offset-4 hover:text-brand-600"
        >
          {t('app.viewAbout')}
        </Link>
      </div>

      {/* Single-row flat sticky header */}
      <header className="hc-surface sticky top-0 z-40 border-b border-paper-border bg-paper-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
          {/* Brand wordmark */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-lg" />
            <div className="leading-tight">
              <div className="text-base font-semibold tracking-tight text-ink-primary">
                {t('app.name')}
              </div>
              <div className="hidden text-xs text-ink-muted sm:block">
                {t('app.onDeviceBadge')}
              </div>
            </div>
          </Link>

          {/* Desktop center nav: 4 primary links + More popover */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {DESKTOP_PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `inline-flex min-h-[44px] items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors duration-150 ease-passbook ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-ink-secondary hover:bg-paper-raised hover:text-ink-primary'
                  }`
                }
              >
                {t(item.labelKey)}
              </NavLink>
            ))}

            <div className="relative" ref={moreRef}>
              <button
                type="button"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setMoreOpen((v) => !v);
                  setA11yOpen(false);
                }}
                className={`inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors duration-150 ease-passbook ${
                  isMoreRouteActive || moreOpen
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-ink-secondary hover:bg-paper-raised hover:text-ink-primary'
                }`}
              >
                <span>{t('nav.more')}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-150 ease-passbook ${
                    moreOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.5}
                />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="hc-surface absolute right-0 top-[calc(100%+8px)] w-64 rounded-xl border border-paper-border bg-paper-card p-2 shadow-[0_8px_24px_rgba(31,27,22,0.08)]"
                >
                  <div className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-ink-muted">
                    {t('nav.yourApplication')}
                  </div>
                  <div className="space-y-0.5">
                    {GROUP_APPLICATION.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          className={({ isActive }) =>
                            `flex min-h-[40px] items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 ease-passbook ${
                              isActive
                                ? 'bg-brand-50 text-brand-700'
                                : 'text-ink-secondary hover:bg-paper-raised hover:text-ink-primary'
                            }`
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                          <span>{t(item.labelKey)}</span>
                        </NavLink>
                      );
                    })}
                  </div>

                  <div className="passbook-rule my-2" />

                  <div className="px-2.5 pb-1 text-xs font-medium text-ink-muted">
                    {t('nav.trustInfo')}
                  </div>
                  <div className="space-y-0.5">
                    {GROUP_TRUST.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          className={({ isActive }) =>
                            `flex min-h-[40px] items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 ease-passbook ${
                              isActive
                                ? 'bg-brand-50 text-brand-700'
                                : 'text-ink-secondary hover:bg-paper-raised hover:text-ink-primary'
                            }`
                          }
                        >
                          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                          <span>{t(item.labelKey)}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right controls: Language switcher + single Display Options popover */}
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher size="sm" />

            <div className="relative" ref={a11yRef}>
              <button
                type="button"
                aria-expanded={a11yOpen}
                aria-haspopup="menu"
                aria-label={t('nav.accessibility')}
                title={t('nav.accessibility')}
                onClick={() => {
                  setA11yOpen((v) => !v);
                  setMoreOpen(false);
                }}
                className={`tap-target inline-flex items-center justify-center rounded-lg border px-2 transition-colors duration-150 ease-passbook ${
                  highContrast || largeText || a11yOpen
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-paper-border bg-paper-card text-ink-secondary hover:bg-paper-raised hover:text-ink-primary'
                }`}
              >
                <Contrast className="h-4 w-4" strokeWidth={1.5} />
              </button>

              {a11yOpen && (
                <div
                  role="menu"
                  className="hc-surface absolute right-0 top-[calc(100%+8px)] w-56 rounded-xl border border-paper-border bg-paper-card p-2 shadow-[0_8px_24px_rgba(31,27,22,0.08)]"
                >
                  <div className="px-2.5 pb-1.5 pt-1 text-xs font-medium text-ink-muted">
                    {t('nav.accessibility')}
                  </div>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={highContrast}
                    onClick={toggleHighContrast}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 ease-passbook ${
                      highContrast
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-ink-primary hover:bg-paper-raised'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Contrast className="h-4 w-4" strokeWidth={1.5} />
                      <span>{t('app.highContrast')}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums">
                      {highContrast ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={largeText}
                    onClick={toggleLargeText}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 ease-passbook ${
                      largeText
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-ink-primary hover:bg-paper-raised'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Type className="h-4 w-4" strokeWidth={1.5} />
                      <span>{t('app.largeText')}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums">
                      {largeText ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-12 md:pt-8">
        {children}
      </main>

      {/* Calm footer with single Revoke control */}
      <footer className="hc-surface mb-16 border-t border-paper-border bg-paper-card px-4 py-8 text-center md:mb-0">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4">
          <p className="max-w-xl text-sm leading-relaxed text-ink-secondary">
            “{t('app.closingQuote')}”
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmRevoke(true)}
              className="tap-target inline-flex items-center gap-2 rounded-lg border border-paper-border bg-paper-base px-4 text-xs font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              <span>{t('app.revokeBtn')}</span>
            </button>
            <Link
              to="/about"
              className="tap-target inline-flex items-center rounded-lg border border-paper-border px-4 text-xs font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:bg-paper-raised hover:text-ink-primary"
            >
              {t('app.viewAbout')}
            </Link>
          </div>
          <p className="text-xs text-ink-muted">
            {t('app.name')} · {t('app.onDeviceBadge')} · © OpenStreetMap contributors
          </p>
        </div>
      </footer>

      {/* Mobile fixed bottom navigation bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="hc-surface safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-paper-border bg-paper-card md:hidden"
      >
        <div className="grid h-16 grid-cols-5">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150 ease-passbook ${
                    isActive ? 'text-brand-600' : 'text-ink-muted hover:text-ink-primary'
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                <span className="truncate">{t(item.shortKey)}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            aria-expanded={mobileDrawerOpen}
            onClick={() => setMobileDrawerOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150 ease-passbook ${
              mobileDrawerOpen || isMoreRouteActive
                ? 'text-brand-600'
                : 'text-ink-muted hover:text-ink-primary'
            }`}
          >
            <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.5} />
            <span>{t('nav.more')}</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('nav.more')}
          className="fixed inset-0 z-50 flex items-end bg-ink-primary/40 md:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="hc-surface safe-bottom max-h-[82vh] w-full overflow-y-auto rounded-t-2xl border-t border-paper-border bg-paper-card p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-semibold text-ink-primary">{t('nav.more')}</span>
              <button
                type="button"
                aria-label={t('app.close')}
                onClick={() => setMobileDrawerOpen(false)}
                className="tap-target inline-flex items-center justify-center rounded-lg border border-paper-border text-ink-secondary"
              >
                <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
              </button>
            </div>

            <div className="mb-2 text-xs font-medium text-ink-muted">
              {t('nav.yourApplication')}
            </div>
            <div className="space-y-1">
              {GROUP_APPLICATION.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium ${
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-ink-primary hover:bg-paper-raised'
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.5} />
                    <span>{t(item.labelKey)}</span>
                  </NavLink>
                );
              })}
            </div>

            <div className="passbook-rule my-4" />

            <div className="mb-2 text-xs font-medium text-ink-muted">{t('nav.trustInfo')}</div>
            <div className="space-y-1">
              {GROUP_TRUST.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium ${
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-ink-primary hover:bg-paper-raised'
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.5} />
                    <span>{t(item.labelKey)}</span>
                  </NavLink>
                );
              })}
            </div>

            <div className="passbook-rule my-4" />

            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                setConfirmRevoke(true);
              }}
              className="tap-target flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-sm font-medium text-rose-700"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              <span>{t('app.revokeBtn')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Revoke confirmation modal */}
      {confirmRevoke && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 p-4"
        >
          <div className="hc-surface w-full max-w-md rounded-2xl border border-paper-border bg-paper-card p-6 shadow-[0_8px_24px_rgba(31,27,22,0.12)]">
            <h2 className="text-lg font-semibold text-ink-primary">
              {t('app.revokeConfirmTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              {t('app.revokeConfirmBody')}
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRevoke(false)}
                className="tap-target rounded-lg border border-paper-border px-4 text-sm font-medium text-ink-primary hover:bg-paper-raised"
              >
                {t('app.revokeCancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmRevoke}
                className="tap-target rounded-lg bg-rose-700 px-4 text-sm font-medium text-white hover:bg-rose-800"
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
          className="fixed bottom-20 left-1/2 z-50 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-lg border border-paper-border bg-ink-primary px-4 py-3 text-center text-xs font-medium text-paper-card shadow-[0_8px_24px_rgba(31,27,22,0.16)] md:bottom-6"
        >
          {toastMessage}
        </div>
      )}

      <GuidedTour />
    </div>
  );
}
