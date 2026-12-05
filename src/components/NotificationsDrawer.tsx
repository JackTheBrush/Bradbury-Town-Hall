import {
  Bell,
  BellRing,
  CheckCheck,
  ExternalLink,
  LogIn,
  LogOut,
  Plus,
  Radio,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCreator } from '../context/CreatorContext';
import type { NotificationKind, TownHallNotification } from '../types';
import { filterNotifications, formatRelativeTimestamp } from '../utils/formatters';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: TownHallNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  browserPushStatus: NotificationPermission | 'unsupported';
  onRequestPushPermission: () => Promise<void>;
}

export function NotificationsDrawer({
  open,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  browserPushStatus,
  onRequestPushPermission,
}: NotificationsDrawerProps) {
  const {
    user,
    isCreator,
    authError,
    signingIn,
    signInAsCreator,
    signOutCreator,
    clearAuthError,
    createAlert,
    toggleAlertLive,
    deleteAlert,
  } = useCreator();

  const [filter, setFilter] = useState<'all' | NotificationKind>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [kind, setKind] = useState<NotificationKind>('debate');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;

  const filtered = filterNotifications(notifications, filter);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 4 || message.trim().length < 6) {
      setFormError('Please enter both an alert title (4+ chars) and details (6+ chars).');
      return;
    }
    setSubmitting(true);
    try {
      await createAlert({
        kind,
        title: title.trim(),
        message: message.trim(),
        scheduledTime: scheduledTime.trim() || undefined,
        isLive: kind === 'debate',
      });
      setTitle('');
      setMessage('');
      setScheduledTime('');
      setComposerOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to publish alert.';
      setFormError(msg.startsWith('{') ? 'Permission denied: creator sign-in required.' : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#07162B]/45"
      role="dialog"
      aria-modal="true"
      aria-label="Town Hall Live Alerts"
    >
      <div className="w-full max-w-md bg-white h-full border-l border-[#DCE3EE] flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-5 border-b border-[#DCE3EE] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B2240]">
              Town Hall Alerts
            </h2>
            <p className="text-xs text-[#475569]">
              New @jack.bradbury8 videos &amp; LIVE Discord debates
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts drawer"
            className="p-2 text-[#475569] hover:text-[#0B2240] rounded-lg hover:bg-[#F6F8FB]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Browser Push Opt-in & Actions */}
        <div className="px-5 py-3 bg-[#F6F8FB] border-b border-[#DCE3EE] flex flex-wrap items-center justify-between gap-2">
          {browserPushStatus !== 'unsupported' ? (
            <button
              type="button"
              onClick={() => void onRequestPushPermission()}
              disabled={browserPushStatus === 'granted'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00539F] hover:underline disabled:text-[#334155] disabled:no-underline"
            >
              <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {browserPushStatus === 'granted'
                  ? 'Desktop Alerts Enabled'
                  : browserPushStatus === 'denied'
                    ? 'Desktop Alerts Blocked'
                    : 'Enable Desktop Alerts'}
              </span>
            </button>
          ) : (
            <span className="text-xs text-[#475569]">In-app live alerts active</span>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0B2240]"
            >
              <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark all read</span>
            </button>

            {isCreator && (
              <button
                type="button"
                onClick={() => setComposerOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-md transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{composerOpen ? 'Cancel' : 'Post Alert'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Creator Alert Composer (Creator Only) */}
        {isCreator && composerOpen && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="p-5 bg-[#EAF1FA]/60 border-b border-[#DCE3EE] space-y-3"
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setKind('debate')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md border ${
                  kind === 'debate'
                    ? 'bg-[#0B2240] text-white border-[#0B2240]'
                    : 'bg-white text-[#334155] border-[#DCE3EE]'
                }`}
              >
                LIVE Discord Debate
              </button>
              <button
                type="button"
                onClick={() => setKind('video')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md border ${
                  kind === 'video'
                    ? 'bg-[#00539F] text-white border-[#00539F]'
                    : 'bg-white text-[#334155] border-[#DCE3EE]'
                }`}
              >
                New TikTok Video
              </button>
            </div>

            <div>
              <label htmlFor="alert-title" className="block text-xs font-medium text-[#0B2240] mb-1">
                Alert Headline
              </label>
              <input
                id="alert-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === 'debate'
                    ? 'e.g. LIVE Debate: UK Tax & Growth'
                    : 'e.g. New Video: Kemi Badenoch Speech Breakdown'
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>

            {kind === 'debate' && (
              <div>
                <label htmlFor="alert-time" className="block text-xs font-medium text-[#0B2240] mb-1">
                  Stage Time (optional)
                </label>
                <input
                  id="alert-time"
                  type="text"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  placeholder="e.g. Live Now · Main Discord Stage"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
                />
              </div>
            )}

            <div>
              <label htmlFor="alert-msg" className="block text-xs font-medium text-[#0B2240] mb-1">
                Details
              </label>
              <textarea
                id="alert-msg"
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Brief summary for followers..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>

            {formError && <p className="text-xs font-medium text-[#B91C1C]">{formError}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 text-xs font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting ? 'Broadcasting...' : 'Broadcast Live Alert'}
            </button>
          </form>
        )}

        {/* Filter Tabs */}
        <div className="px-5 pt-3 pb-2 flex items-center gap-1 border-b border-[#F1F5F9]">
          {(
            [
              { id: 'all', label: 'All Alerts' },
              { id: 'debate', label: 'LIVE Debate' },
              { id: 'video', label: 'New Video' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === tab.id
                  ? 'bg-[#EAF1FA] text-[#00539F] font-semibold'
                  : 'text-[#475569] hover:text-[#0B2240]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-2 text-[#475569]">
              <Bell className="w-6 h-6 mx-auto text-[#94A3B8]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#0B2240]">No alerts in this category</p>
              <p className="text-xs">New TikTok videos and Discord debates appear here live.</p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className={`p-5 space-y-2.5 ${item.read ? 'bg-white' : 'bg-[#F6F9FE]'}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    {item.kind === 'debate' ? (
                      <>
                        <Radio className="w-3.5 h-3.5 text-[#B91C1C]" aria-hidden="true" />
                        <span className="text-[#B91C1C]">
                          {item.isLive ? 'DISCORD DEBATE (LIVE)' : 'DISCORD DEBATE'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Video className="w-3.5 h-3.5 text-[#00539F]" aria-hidden="true" />
                        <span className="text-[#00539F]">NEW TIKTOK VIDEO</span>
                      </>
                    )}
                  </span>

                  <span className="font-mono-tabular text-[#64748B]">
                    {formatRelativeTimestamp(item.createdAt)}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-[#0B2240] leading-snug">{item.title}</h3>

                {item.scheduledTime && (
                  <p className="text-xs font-medium text-[#00539F]">{item.scheduledTime}</p>
                )}

                <p className="text-xs text-[#475569] leading-relaxed">{item.message}</p>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={item.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00539F] hover:underline"
                  >
                    <span>{item.actionLabel}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>

                  <div className="flex items-center gap-3">
                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(item.id)}
                        className="text-xs font-medium text-[#475569] hover:text-[#0B2240]"
                      >
                        Mark read
                      </button>
                    )}

                    {isCreator && item.fromFirestore && (
                      <>
                        {item.kind === 'debate' && (
                          <button
                            type="button"
                            onClick={() => void toggleAlertLive(item)}
                            className="text-xs font-semibold text-[#00539F] hover:underline"
                          >
                            {item.isLive ? 'End Live' : 'Set Live'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void deleteAlert(item.id)}
                          aria-label={`Delete alert ${item.title}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Discreet Creator Sign-In Footer */}
        <div className="p-4 border-t border-[#DCE3EE] bg-[#F6F8FB] space-y-2">
          {authError && (
            <div className="flex items-start justify-between gap-2 text-xs text-[#B91C1C]">
              <span>{authError}</span>
              <button
                type="button"
                onClick={clearAuthError}
                aria-label="Dismiss sign-in error"
                className="text-[#64748B] hover:text-[#0B2240]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-xs">
            {isCreator ? (
              <>
                <span className="text-[#0B2240] font-medium truncate">
                  Creator · {user?.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutCreator()}
                  className="inline-flex items-center gap-1 font-semibold text-[#475569] hover:text-[#0B2240] whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <span className="text-[#64748B]">Channel Owner</span>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signInAsCreator()}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#00539F] hover:underline disabled:opacity-60 whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{signingIn ? 'Signing in...' : 'Creator Sign-In'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
