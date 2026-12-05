import type {
  DebateMotion,
  SiteConfigData,
  TownHallNotification,
} from '../types';

export const DEFAULT_TIKTOK_URL =
  'https://www.tiktok.com/@jack.bradbury8?is_from_webapp=1&sender_device=pc';
export const DEFAULT_DEBATE_FORM_URL = 'https://forms.gle/SpqyGrHEQd7TU5mW9';
export const DEFAULT_DISCORD_URL = 'https://discord.gg/tkmvDr8WvB';

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 10 || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const DEFAULT_SITE_CONFIG: SiteConfigData = {
  creatorName: 'Jack Bradbury',
  handle: '@jack.bradbury8',
  stanceLine: '@jack.bradbury8 · Right Wing Liberal · Conservative · Catholic',
  bioSummary:
    'UK-based political commentator posting on British and international conservatism, Catholicism, and economic affairs. Known on TikTok as a Right Wing Liberal and Conservative, guided by his Catholic faith and the conviction that “The Falklands are British”.',
  tiktokUrl: DEFAULT_TIKTOK_URL,
  debateFormUrl: DEFAULT_DEBATE_FORM_URL,
  discordUrl: DEFAULT_DISCORD_URL,
  timeline: [
    {
      year: '2017',
      party: 'Scottish National Party (SNP)',
      detail:
        'Starting point of Jack’s early political engagement as documented in his October 2026 retrospective timeline.',
    },
    {
      year: '2020',
      party: 'Liberal Democrats',
      detail:
        'Transitioned toward classical liberal economic instincts and constitutional scepticism of SNP centralization.',
    },
    {
      year: '2023',
      party: 'Conservative Party',
      detail:
        'Aligned with British conservatism, free enterprise, traditional institutions, and parliamentary leadership.',
    },
    {
      year: '2026',
      party: 'Restore Britain',
      detail:
        'Current 2026 alignment emphasizing national sovereignty, free markets, cultural renewal, and unvarnished right-wing critique.',
    },
  ],
  commentators: [
    {
      region: 'UK Politics',
      names: 'Kemi Badenoch & Westminster Right',
      focus:
        'Covering Conservative Party direction, opposition strategy, and the debate between establishment Toryism and insurgent reform.',
    },
    {
      region: 'US Commentary',
      names: 'Donald Trump, Charlie Kirk, Candace Owens & Ben Shapiro',
      focus:
        'Analysing American conservative arguments on culture, free speech, populism, and constitutional order.',
    },
    {
      region: 'Markets & Economics',
      names: 'Business, Stocks & Free Enterprise',
      focus:
        'Advocating for letting the economy run its course—lower regulatory drag, productive capital, and sound enterprise.',
    },
  ],
};

export const DEFAULT_DEBATES: DebateMotion[] = [
  {
    id: 'default-m1',
    topic: 'Letting the Economy Run Its Course vs. State Intervention',
    schedule: 'Tonight · 20:00 GMT · Discord Main Stage',
    status: 'LIVE STAGE SCHEDULED',
    summary:
      'Examining UK tax policy, corporate incentives, equity markets, and why lighter regulation unlocks business growth.',
    order: 1,
    fromFirestore: false,
  },
  {
    id: 'default-m2',
    topic: 'The Future of the British Right: Conservatives & Restore Britain',
    schedule: 'Sunday · 19:30 GMT · Discord Town Hall',
    status: 'OPEN SIGNUP',
    summary:
      'Discussing Kemi Badenoch’s opposition strategy, grassroots realignment, and voter shifts since 2017.',
    order: 2,
    fromFirestore: false,
  },
  {
    id: 'default-m3',
    topic: 'Catholic Faith, National Sovereignty & The Falkland Islands',
    schedule: 'Wednesday · 20:00 GMT · Discord Voice Room',
    status: 'OPEN SIGNUP',
    summary:
      'Moral foundations in public life and Britain’s enduring duty to defend British Overseas Territories.',
    order: 3,
    fromFirestore: false,
  },
];

export const DEFAULT_ALERTS: TownHallNotification[] = [
  {
    id: 'default-debate-live-1',
    kind: 'debate',
    title: 'Upcoming Discord Debate (LIVE): Markets vs. State Intervention',
    message:
      'Join Jack Bradbury and community debaters in the main Town Hall voice stage tonight at 20:00 GMT to debate letting the UK economy run its course.',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    scheduledTime: 'Tonight · 20:00 GMT',
    isLive: true,
    actionLabel: 'Join Discord Stage',
    actionUrl: DEFAULT_DISCORD_URL,
    read: false,
    fromFirestore: false,
  },
  {
    id: 'default-video-1',
    kind: 'video',
    title: 'New TikTok Video: Kemi Badenoch, Restore Britain & 2026 Conservative Outlook',
    message:
      'Fresh commentary on UK centre-right realignment, fiscal discipline, and lessons from US conservative commentators.',
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    isLive: false,
    actionLabel: 'Watch on TikTok',
    actionUrl: DEFAULT_TIKTOK_URL,
    read: false,
    fromFirestore: false,
  },
  {
    id: 'default-video-2',
    kind: 'video',
    title: 'New TikTok Video: Why Free Markets & Heritage Both Matter',
    message:
      'Breaking down stocks, business incentives, Catholic social teaching, and British sovereignty in the South Atlantic.',
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    isLive: false,
    actionLabel: 'Watch on TikTok',
    actionUrl: DEFAULT_TIKTOK_URL,
    read: false,
    fromFirestore: false,
  },
];
