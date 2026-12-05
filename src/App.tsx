import { ExternalLink, LogIn, LogOut, X } from 'lucide-react';
import { useState } from 'react';
import { DailyNewsSection } from './components/DailyNewsSection';
import { DebateSection } from './components/DebateSection';
import { GameSection } from './components/GameSection';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { OverviewSection } from './components/OverviewSection';
import { ProfileSection } from './components/ProfileSection';
import { TopBar } from './components/TopBar';
import { useCreator } from './context/CreatorContext';
import type { AppSection } from './types';
import { countUnreadNotifications } from './utils/formatters';

function getInitialRoute(): { section: AppSection; autostart: boolean } {
  if (typeof window === 'undefined') {
    return { section: 'overview', autostart: false };
  }
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const requested = params.get('section');
  if (autostart) {
    return { section: 'game', autostart: true };
  }
  if (
    requested === 'overview' ||
    requested === 'game' ||
    requested === 'news' ||
    requested === 'debate' ||
    requested === 'profile'
  ) {
    return { section: requested, autostart: false };
  }
  return { section: 'overview', autostart: false };
}

export default function App() {
  const initial = getInitialRoute();
  const [activeSection, setActiveSection] = useState<AppSection>(initial.section);
  const [gameAutostart] = useState<boolean>(initial.autostart);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [pushStatus, setPushStatus] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const {
    user,
    isCreator,
    signingIn,
    authError,
    signInAsCreator,
    signOutCreator,
    clearAuthError,
    alerts,
    siteConfig,
    latestIncomingAlert,
    dismissIncomingToast,
    markAlertRead,
    markAllAlertsRead,
    hasCloudSiteConfig,
    seedDefaultsToCloud,
  } = useCreator();

  const handleSelectSection = (section: AppSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setPushStatus(perm);
  };

  const handleSeedCloud = async () => {
    setSeedingCloud(true);
    try {
      await seedDefaultsToCloud();
    } finally {
      setSeedingCloud(false);
    }
  };

  const unreadCount = countUnreadNotifications(alerts);
  const latestLiveDebate = alerts.find((n) => n.kind === 'debate');
  const latestVideo = alerts.find((n) => n.kind === 'video');

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F172A]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        unreadCount={unreadCount}
        onOpenAlerts={() => setAlertsOpen(true)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8">
        {authError && !alertsOpen && (
          <div
            role="alert"
            className="mb-6 bg-white border border-[#FCA5A5] rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#991B1B]"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="Dismiss authentication message"
              className="text-[#475569] hover:text-[#0B2240] p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeSection === 'overview' && (
          <OverviewSection
            onNavigate={handleSelectSection}
            latestLiveDebate={latestLiveDebate}
            latestVideo={latestVideo}
            onOpenAlerts={() => setAlertsOpen(true)}
          />
        )}
        {activeSection === 'game' && <GameSection autostart={gameAutostart} />}
        {activeSection === 'news' && <DailyNewsSection />}
        {activeSection === 'debate' && (
          <DebateSection onOpenAlerts={() => setAlertsOpen(true)} />
        )}
        {activeSection === 'profile' && <ProfileSection />}
      </main>

      {/* Quiet Editorial Footer with Discreet Creator Sign-In */}
      <footer className="border-t border-[#DCE3EE] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#475569]">
          <div className="space-y-0.5">
            <span className="font-display text-sm font-bold text-[#0B2240]">
              Bradbury Town Hall
            </span>
            <p>
              {siteConfig.creatorName} ({siteConfig.handle}) · British Conservatism, Faith &amp; Free Markets
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium">
            <a
              href={siteConfig.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#00539F]"
            >
              <span>TikTok</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href={siteConfig.debateFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#00539F]"
            >
              <span>Debate Form</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <a
              href={siteConfig.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#00539F]"
            >
              <span>Discord</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>

            <span aria-hidden="true" className="text-[#CBD5E1]">
              ·
            </span>

            {isCreator ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[#00539F] font-semibold">
                  Creator Active ({user?.email})
                </span>
                {!hasCloudSiteConfig && (
                  <button
                    type="button"
                    disabled={seedingCloud}
                    onClick={() => void handleSeedCloud()}
                    className="text-[#0B2240] underline hover:text-[#00539F] disabled:opacity-60"
                  >
                    {seedingCloud ? 'Syncing...' : 'Sync Defaults to Cloud'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void signOutCreator()}
                  className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0B2240]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInAsCreator()}
                className="inline-flex items-center gap-1 text-[#64748B] hover:text-[#00539F] disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Creator Sign-In'}</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Real-time Toast for Incoming Live Notification */}
      {latestIncomingAlert && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 max-w-sm bg-[#0B2240] text-white border border-[#1E4976] rounded-xl p-4 shadow-xl flex items-start gap-3"
        >
          <div className="flex-1 space-y-1">
            <div className="text-[11px] font-semibold text-[#93C5FD]">
              {latestIncomingAlert.kind === 'debate'
                ? 'LIVE DISCORD DEBATE'
                : 'NEW TIKTOK VIDEO'}
            </div>
            <p className="text-sm font-bold leading-snug">{latestIncomingAlert.title}</p>
            <a
              href={latestIncomingAlert.actionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#93C5FD] hover:underline"
            >
              <span>{latestIncomingAlert.actionLabel}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
          <button
            type="button"
            onClick={dismissIncomingToast}
            aria-label="Dismiss notification banner"
            className="text-[#94A3B8] hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <NotificationsDrawer
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        notifications={alerts}
        onMarkRead={markAlertRead}
        onMarkAllRead={markAllAlertsRead}
        browserPushStatus={pushStatus}
        onRequestPushPermission={handleRequestPushPermission}
      />
    </div>
  );
}
