import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countUnreadNotifications,
  filterHeadlinesByCategory,
  filterNotifications,
  formatRelativeTimestamp,
} from './formatters';
import { isSafeHttpUrl } from '../lib/defaults';
import type { DailyHeadline, TownHallNotification } from '../types';

const SAMPLE_HEADLINES: DailyHeadline[] = [
  {
    id: '1',
    category: 'UK Politics',
    title: 'Westminster debate',
    summary: 'Summary',
    outlet: 'Telegraph',
    publishedDate: '2026-12-05',
    relevanceNote: 'Note',
    sources: [],
  },
  {
    id: '2',
    category: 'Markets & Economy',
    title: 'FTSE 100 rises',
    summary: 'Summary',
    outlet: 'FT',
    publishedDate: '2026-12-05',
    relevanceNote: 'Note',
    sources: [],
  },
];

const SAMPLE_NOTIFICATIONS: TownHallNotification[] = [
  {
    id: 'n1',
    kind: 'video',
    title: 'New Video',
    message: 'Details',
    createdAt: '2026-12-05T10:00:00Z',
    actionLabel: 'Watch',
    actionUrl: 'https://example.com',
    read: false,
  },
  {
    id: 'n2',
    kind: 'debate',
    title: 'Live Debate',
    message: 'Details',
    createdAt: '2026-12-05T09:00:00Z',
    isLive: true,
    actionLabel: 'Join',
    actionUrl: 'https://example.com',
    read: true,
  },
];

test('filterHeadlinesByCategory filters accurately', () => {
  assert.equal(filterHeadlinesByCategory(SAMPLE_HEADLINES, 'All').length, 2);
  assert.equal(filterHeadlinesByCategory(SAMPLE_HEADLINES, 'UK Politics').length, 1);
  assert.equal(filterHeadlinesByCategory(SAMPLE_HEADLINES, 'International').length, 0);
});

test('notification filters and unread counter work properly', () => {
  assert.equal(countUnreadNotifications(SAMPLE_NOTIFICATIONS), 1);
  assert.equal(filterNotifications(SAMPLE_NOTIFICATIONS, 'all').length, 2);
  assert.equal(filterNotifications(SAMPLE_NOTIFICATIONS, 'debate').length, 1);
  assert.equal(filterNotifications(SAMPLE_NOTIFICATIONS, 'video')[0].id, 'n1');
});

test('formatRelativeTimestamp computes minutes and hours cleanly', () => {
  const now = new Date('2026-12-05T12:00:00Z').getTime();
  assert.equal(formatRelativeTimestamp('2026-12-05T11:45:00Z', now), '15m ago');
  assert.equal(formatRelativeTimestamp('2026-12-05T09:00:00Z', now), '3h ago');
});

test('isSafeHttpUrl accepts http/https URLs and rejects unsafe schemes', () => {
  assert.equal(isSafeHttpUrl('https://discord.gg/tkmvDr8WvB'), true);
  assert.equal(isSafeHttpUrl('http://example.com/news'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
  assert.equal(isSafeHttpUrl('http://x'), false);
});

