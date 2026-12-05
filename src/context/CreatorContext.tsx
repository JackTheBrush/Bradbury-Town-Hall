import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_ALERTS,
  DEFAULT_DEBATES,
  DEFAULT_SITE_CONFIG,
  isSafeHttpUrl,
} from '../lib/defaults';
import {
  CREATOR_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAuthorizedCreator,
} from '../lib/firebase';
import type {
  DebateMotion,
  DebateStatus,
  HeadlineCategory,
  NewsPin,
  NotificationKind,
  SiteConfigData,
  TownHallNotification,
} from '../types';

const READ_ALERTS_STORAGE_KEY = 'bradbury_read_alerts_v1';

function loadReadAlertIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_ALERTS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadAlertIds(ids: Set<string>): void {
  try {
    localStorage.setItem(READ_ALERTS_STORAGE_KEY, JSON.stringify([...ids].slice(-100)));
  } catch {
    // Ignore storage unavailability
  }
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

interface CreatorContextValue {
  user: User | null;
  authReady: boolean;
  isCreator: boolean;
  authError: string | null;
  signingIn: boolean;
  signInAsCreator: () => Promise<void>;
  signOutCreator: () => Promise<void>;
  clearAuthError: () => void;

  alerts: TownHallNotification[];
  debates: DebateMotion[];
  newsPins: NewsPin[];
  siteConfig: SiteConfigData;
  latestIncomingAlert: TownHallNotification | null;
  dismissIncomingToast: () => void;

  markAlertRead: (id: string) => void;
  markAllAlertsRead: () => void;

  createAlert: (input: {
    kind: NotificationKind;
    title: string;
    message: string;
    scheduledTime?: string;
    isLive?: boolean;
  }) => Promise<void>;
  toggleAlertLive: (alert: TownHallNotification) => Promise<void>;
  deleteAlert: (id: string) => Promise<void>;

  saveDebateMotion: (input: {
    id?: string;
    topic: string;
    schedule: string;
    status: DebateStatus;
    summary: string;
    order?: number;
  }) => Promise<void>;
  deleteDebateMotion: (id: string) => Promise<void>;

  saveNewsPin: (input: {
    category: HeadlineCategory;
    title: string;
    summary: string;
    sourceUrl?: string;
    relevanceNote: string;
  }) => Promise<void>;
  deleteNewsPin: (id: string) => Promise<void>;

  saveSiteConfig: (nextConfig: SiteConfigData) => Promise<void>;
  hasCloudSiteConfig: boolean;
  seedDefaultsToCloud: () => Promise<void>;
}

const CreatorContext = createContext<CreatorContextValue | null>(null);

export function CreatorProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [cloudAlerts, setCloudAlerts] = useState<TownHallNotification[] | null>(null);
  const [cloudDebates, setCloudDebates] = useState<DebateMotion[] | null>(null);
  const [newsPins, setNewsPins] = useState<NewsPin[]>([]);
  const [cloudSiteConfig, setCloudSiteConfig] = useState<SiteConfigData | null>(null);

  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadAlertIds());
  const [latestIncomingAlert, setLatestIncomingAlert] = useState<TownHallNotification | null>(
    null
  );
  const initialAlertsLoadedRef = useRef(false);
  const seenCloudAlertIdsRef = useRef<Set<string>>(new Set());

  const isCreator = isAuthorizedCreator(user);
  const siteConfig = cloudSiteConfig ?? DEFAULT_SITE_CONFIG;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isAuthorizedCreator(nextUser)) {
        const attemptedEmail = nextUser.email ?? 'Unknown account';
        await signOut(auth);
        setUser(null);
        setAuthError(
          `Access restricted: "${attemptedEmail}" is not authorized. Please sign in with ${CREATOR_EMAIL}.`
        );
      } else {
        setUser(nextUser);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to Firestore public collections once auth state initializes
  useEffect(() => {
    if (!authReady) return;

    const alertsQuery = query(
      collection(db, 'alerts'),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const unsubAlerts = onSnapshot(
      alertsQuery,
      (snapshot) => {
        if (snapshot.empty) {
          setCloudAlerts(null);
          initialAlertsLoadedRef.current = true;
          return;
        }
        const items: TownHallNotification[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const kind: NotificationKind = d.kind === 'debate' ? 'debate' : 'video';
          return {
            id: docSnap.id,
            kind,
            title: String(d.title ?? ''),
            message: String(d.message ?? ''),
            createdAt: timestampToIso(d.createdAt),
            scheduledTime: typeof d.scheduledTime === 'string' ? d.scheduledTime : undefined,
            isLive: Boolean(d.isLive),
            actionLabel: String(
              d.actionLabel ?? (kind === 'debate' ? 'Join Discord Stage' : 'Watch on TikTok')
            ),
            actionUrl: String(
              d.actionUrl ??
                (kind === 'debate' ? DEFAULT_SITE_CONFIG.discordUrl : DEFAULT_SITE_CONFIG.tiktokUrl)
            ),
            read: false,
            fromFirestore: true,
          };
        });

        if (initialAlertsLoadedRef.current) {
          const brandNew = items.find((item) => !seenCloudAlertIdsRef.current.has(item.id));
          if (brandNew) {
            setLatestIncomingAlert(brandNew);
            if (
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              new Notification(brandNew.title, { body: brandNew.message });
            }
          }
        }
        seenCloudAlertIdsRef.current = new Set(items.map((i) => i.id));
        initialAlertsLoadedRef.current = true;
        setCloudAlerts(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'alerts');
      }
    );

    const debatesQuery = query(
      collection(db, 'debates'),
      orderBy('order', 'asc'),
      limit(20)
    );
    const unsubDebates = onSnapshot(
      debatesQuery,
      (snapshot) => {
        if (snapshot.empty) {
          setCloudDebates(null);
          return;
        }
        const items: DebateMotion[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const status: DebateStatus =
            d.status === 'LIVE STAGE SCHEDULED' ? 'LIVE STAGE SCHEDULED' : 'OPEN SIGNUP';
          return {
            id: docSnap.id,
            topic: String(d.topic ?? ''),
            schedule: String(d.schedule ?? ''),
            status,
            summary: String(d.summary ?? ''),
            order: typeof d.order === 'number' ? d.order : 1,
            fromFirestore: true,
          };
        });
        setCloudDebates(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'debates');
      }
    );

    const pinsQuery = query(
      collection(db, 'newsPins'),
      orderBy('createdAt', 'desc'),
      limit(12)
    );
    const unsubPins = onSnapshot(
      pinsQuery,
      (snapshot) => {
        const items: NewsPin[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const rawCat = String(d.category ?? 'UK Politics');
          const category: HeadlineCategory =
            rawCat === 'Markets & Economy' || rawCat === 'International'
              ? rawCat
              : 'UK Politics';
          return {
            id: docSnap.id,
            category,
            title: String(d.title ?? ''),
            summary: String(d.summary ?? ''),
            sourceUrl: typeof d.sourceUrl === 'string' ? d.sourceUrl : undefined,
            relevanceNote: String(d.relevanceNote ?? ''),
            createdAt: timestampToIso(d.createdAt),
          };
        });
        setNewsPins(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'newsPins');
      }
    );

    const unsubConfig = onSnapshot(
      doc(db, 'siteConfig', 'main'),
      (docSnap) => {
        if (!docSnap.exists()) {
          setCloudSiteConfig(null);
          return;
        }
        const d = docSnap.data();
        setCloudSiteConfig({
          creatorName: String(d.creatorName ?? DEFAULT_SITE_CONFIG.creatorName),
          handle: String(d.handle ?? DEFAULT_SITE_CONFIG.handle),
          stanceLine: String(d.stanceLine ?? DEFAULT_SITE_CONFIG.stanceLine),
          bioSummary: String(d.bioSummary ?? DEFAULT_SITE_CONFIG.bioSummary),
          tiktokUrl: String(d.tiktokUrl ?? DEFAULT_SITE_CONFIG.tiktokUrl),
          debateFormUrl: String(d.debateFormUrl ?? DEFAULT_SITE_CONFIG.debateFormUrl),
          discordUrl: String(d.discordUrl ?? DEFAULT_SITE_CONFIG.discordUrl),
          timeline: Array.isArray(d.timeline) ? d.timeline : DEFAULT_SITE_CONFIG.timeline,
          commentators: Array.isArray(d.commentators)
            ? d.commentators
            : DEFAULT_SITE_CONFIG.commentators,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'siteConfig/main');
      }
    );

    return () => {
      unsubAlerts();
      unsubDebates();
      unsubPins();
      unsubConfig();
    };
  }, [authReady]);

  useEffect(() => {
    if (!latestIncomingAlert) return;
    const timer = setTimeout(() => setLatestIncomingAlert(null), 6500);
    return () => clearTimeout(timer);
  }, [latestIncomingAlert]);

  const signInAsCreator = useCallback(async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedCreator(result.user)) {
        const email = result.user.email ?? 'Signed-in account';
        await signOut(auth);
        setAuthError(
          `Access restricted: "${email}" is not authorized. Please sign in with ${CREATOR_EMAIL}.`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Google Sign-In could not be completed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutCreator = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const dismissIncomingToast = useCallback(() => setLatestIncomingAlert(null), []);

  const alerts = useMemo(() => {
    const source = cloudAlerts ?? DEFAULT_ALERTS;
    return source.map((item) => ({
      ...item,
      read: readIds.has(item.id),
    }));
  }, [cloudAlerts, readIds]);

  const debates = useMemo(() => cloudDebates ?? DEFAULT_DEBATES, [cloudDebates]);

  const markAlertRead = useCallback((id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveReadAlertIds(next);
      return next;
    });
  }, []);

  const markAllAlertsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const item of alerts) {
        next.add(item.id);
      }
      saveReadAlertIds(next);
      return next;
    });
  }, [alerts]);

  const createAlert = useCallback(
    async (input: {
      kind: NotificationKind;
      title: string;
      message: string;
      scheduledTime?: string;
      isLive?: boolean;
    }) => {
      if (!isCreator) throw new Error('Creator sign-in is required.');
      const title = input.title.trim().slice(0, 160);
      const message = input.message.trim().slice(0, 600);
      if (title.length < 4 || message.length < 6) {
        throw new Error('Title must be at least 4 characters and details at least 6 characters.');
      }

      const kind = input.kind === 'debate' ? 'debate' : 'video';
      const actionUrl = kind === 'debate' ? siteConfig.discordUrl : siteConfig.tiktokUrl;
      const actionLabel = kind === 'debate' ? 'Join Discord Stage' : 'Watch on TikTok';
      const alertId = makeDocId('alert');
      const payload: Record<string, unknown> = {
        kind,
        title,
        message,
        isLive: kind === 'debate' ? Boolean(input.isLive ?? true) : false,
        actionLabel,
        actionUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const trimmedSchedule = input.scheduledTime?.trim().slice(0, 80);
      if (trimmedSchedule) {
        payload.scheduledTime = trimmedSchedule;
      }

      try {
        await setDoc(doc(db, 'alerts', alertId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `alerts/${alertId}`);
      }
    },
    [isCreator, siteConfig.discordUrl, siteConfig.tiktokUrl]
  );

  const toggleAlertLive = useCallback(
    async (alert: TownHallNotification) => {
      if (!isCreator || !alert.fromFirestore) return;
      try {
        await updateDoc(doc(db, 'alerts', alert.id), {
          isLive: !alert.isLive,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `alerts/${alert.id}`);
      }
    },
    [isCreator]
  );

  const deleteAlert = useCallback(
    async (id: string) => {
      if (!isCreator) return;
      try {
        await deleteDoc(doc(db, 'alerts', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `alerts/${id}`);
      }
    },
    [isCreator]
  );

  const saveDebateMotion = useCallback(
    async (input: {
      id?: string;
      topic: string;
      schedule: string;
      status: DebateStatus;
      summary: string;
      order?: number;
    }) => {
      if (!isCreator) throw new Error('Creator sign-in is required.');
      const topic = input.topic.trim().slice(0, 180);
      const schedule = input.schedule.trim().slice(0, 100);
      const summary = input.summary.trim().slice(0, 500);
      if (topic.length < 4 || schedule.length < 4 || summary.length < 10) {
        throw new Error('Please fill out a valid motion topic, schedule, and summary (10+ chars).');
      }

      const isEdit = Boolean(input.id && !input.id.startsWith('default-'));
      const docId = isEdit ? (input.id as string) : makeDocId('debate');
      const orderVal =
        typeof input.order === 'number' && Number.isFinite(input.order)
          ? Math.max(0, Math.min(1000, Math.round(input.order)))
          : debates.length + 1;

      try {
        if (isEdit) {
          await updateDoc(doc(db, 'debates', docId), {
            topic,
            schedule,
            status: input.status,
            summary,
            order: orderVal,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'debates', docId), {
            topic,
            schedule,
            status: input.status,
            summary,
            order: orderVal,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, `debates/${docId}`);
      }
    },
    [debates.length, isCreator]
  );

  const deleteDebateMotion = useCallback(
    async (id: string) => {
      if (!isCreator || id.startsWith('default-')) return;
      try {
        await deleteDoc(doc(db, 'debates', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `debates/${id}`);
      }
    },
    [isCreator]
  );

  const saveNewsPin = useCallback(
    async (input: {
      category: HeadlineCategory;
      title: string;
      summary: string;
      sourceUrl?: string;
      relevanceNote: string;
    }) => {
      if (!isCreator) throw new Error('Creator sign-in is required.');
      const title = input.title.trim().slice(0, 180);
      const summary = input.summary.trim().slice(0, 600);
      const relevanceNote = input.relevanceNote.trim().slice(0, 400);
      const rawUrl = input.sourceUrl?.trim() ?? '';

      if (title.length < 4 || summary.length < 8 || relevanceNote.length < 6) {
        throw new Error('Please enter a headline, summary, and Town Hall commentary note.');
      }
      if (rawUrl && !isSafeHttpUrl(rawUrl)) {
        throw new Error('Source URL must start with https:// or http://.');
      }

      const pinId = makeDocId('pin');
      const payload: Record<string, unknown> = {
        category: input.category,
        title,
        summary,
        relevanceNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (rawUrl) {
        payload.sourceUrl = rawUrl;
      }

      try {
        await setDoc(doc(db, 'newsPins', pinId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `newsPins/${pinId}`);
      }
    },
    [isCreator]
  );

  const deleteNewsPin = useCallback(
    async (id: string) => {
      if (!isCreator) return;
      try {
        await deleteDoc(doc(db, 'newsPins', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `newsPins/${id}`);
      }
    },
    [isCreator]
  );

  const saveSiteConfig = useCallback(
    async (nextConfig: SiteConfigData) => {
      if (!isCreator) throw new Error('Creator sign-in is required.');
      if (
        !isSafeHttpUrl(nextConfig.tiktokUrl) ||
        !isSafeHttpUrl(nextConfig.debateFormUrl) ||
        !isSafeHttpUrl(nextConfig.discordUrl)
      ) {
        throw new Error('All social/form URLs must start with https:// or http://.');
      }

      const sanitizedTimeline = nextConfig.timeline
        .slice(0, 12)
        .map((t) => ({
          year: t.year.trim().slice(0, 20),
          party: t.party.trim().slice(0, 80),
          detail: t.detail.trim().slice(0, 350),
        }))
        .filter((t) => t.year.length >= 2 && t.party.length >= 2 && t.detail.length >= 4);

      const sanitizedCommentators = nextConfig.commentators
        .slice(0, 12)
        .map((c) => ({
          region: c.region.trim().slice(0, 60),
          names: c.names.trim().slice(0, 140),
          focus: c.focus.trim().slice(0, 350),
        }))
        .filter((c) => c.region.length >= 2 && c.names.length >= 2 && c.focus.length >= 4);

      if (sanitizedTimeline.length === 0 || sanitizedCommentators.length === 0) {
        throw new Error('At least one timeline stage and one commentary group are required.');
      }

      const payload = {
        creatorName: nextConfig.creatorName.trim().slice(0, 80),
        handle: nextConfig.handle.trim().slice(0, 60),
        stanceLine: nextConfig.stanceLine.trim().slice(0, 160),
        bioSummary: nextConfig.bioSummary.trim().slice(0, 800),
        tiktokUrl: nextConfig.tiktokUrl.trim().slice(0, 500),
        debateFormUrl: nextConfig.debateFormUrl.trim().slice(0, 500),
        discordUrl: nextConfig.discordUrl.trim().slice(0, 500),
        timeline: sanitizedTimeline,
        commentators: sanitizedCommentators,
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'siteConfig', 'main'), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/main');
      }
    },
    [isCreator]
  );

  const seedDefaultsToCloud = useCallback(async () => {
    if (!isCreator) return;
    if (!cloudSiteConfig) {
      await saveSiteConfig(DEFAULT_SITE_CONFIG);
    }
    if (!cloudDebates) {
      for (const motion of DEFAULT_DEBATES) {
        await saveDebateMotion({
          topic: motion.topic,
          schedule: motion.schedule,
          status: motion.status,
          summary: motion.summary,
          order: motion.order,
        });
      }
    }
    if (!cloudAlerts) {
      for (const item of DEFAULT_ALERTS) {
        await createAlert({
          kind: item.kind,
          title: item.title,
          message: item.message,
          scheduledTime: item.scheduledTime,
          isLive: item.isLive,
        });
      }
    }
  }, [
    cloudAlerts,
    cloudDebates,
    cloudSiteConfig,
    createAlert,
    isCreator,
    saveDebateMotion,
    saveSiteConfig,
  ]);

  const value: CreatorContextValue = {
    user,
    authReady,
    isCreator,
    authError,
    signingIn,
    signInAsCreator,
    signOutCreator,
    clearAuthError,
    alerts,
    debates,
    newsPins,
    siteConfig,
    latestIncomingAlert,
    dismissIncomingToast,
    markAlertRead,
    markAllAlertsRead,
    createAlert,
    toggleAlertLive,
    deleteAlert,
    saveDebateMotion,
    deleteDebateMotion,
    saveNewsPin,
    deleteNewsPin,
    saveSiteConfig,
    hasCloudSiteConfig: Boolean(cloudSiteConfig),
    seedDefaultsToCloud,
  };

  return <CreatorContext.Provider value={value}>{children}</CreatorContext.Provider>;
}

export function useCreator(): CreatorContextValue {
  const ctx = useContext(CreatorContext);
  if (!ctx) {
    throw new Error('useCreator must be used inside CreatorProvider');
  }
  return ctx;
}
