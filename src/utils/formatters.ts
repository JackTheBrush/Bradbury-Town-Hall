import type {
  DailyHeadline,
  HeadlineCategory,
  NotificationKind,
  TownHallNotification,
} from '../types';

export function filterHeadlinesByCategory(
  headlines: DailyHeadline[],
  category: 'All' | HeadlineCategory
): DailyHeadline[] {
  if (category === 'All') {
    return headlines;
  }
  return headlines.filter((item) => item.category === category);
}

export function filterNotifications(
  notifications: TownHallNotification[],
  filter: 'all' | NotificationKind
): TownHallNotification[] {
  if (filter === 'all') {
    return notifications;
  }
  return notifications.filter((item) => item.kind === filter);
}

export function countUnreadNotifications(notifications: TownHallNotification[]): number {
  return notifications.reduce((acc, item) => (item.read ? acc : acc + 1), 0);
}

export function formatReadableDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTimestamp(isoString: string, nowMs = Date.now()): string {
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) {
    return 'Just now';
  }
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
