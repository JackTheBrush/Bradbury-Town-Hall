import { ExternalLink, Pin, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useCreator } from '../context/CreatorContext';
import { isSafeHttpUrl } from '../lib/defaults';
import type { HeadlineCategory, HeadlinesResponse } from '../types';
import {
  filterHeadlinesByCategory,
  formatReadableDate,
  formatRelativeTimestamp,
} from '../utils/formatters';

const CATEGORIES: Array<'All' | HeadlineCategory> = [
  'All',
  'UK Politics',
  'Markets & Economy',
  'International',
];

export function DailyNewsSection() {
  const { isCreator, newsPins, saveNewsPin, deleteNewsPin } = useCreator();

  const [data, setData] = useState<HeadlinesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<'All' | HeadlineCategory>('All');

  // Creator pin highlight composer
  const [pinComposerOpen, setPinComposerOpen] = useState(false);
  const [pinCategory, setPinCategory] = useState<HeadlineCategory>('UK Politics');
  const [pinTitle, setPinTitle] = useState('');
  const [pinSummary, setPinSummary] = useState('');
  const [pinSourceUrl, setPinSourceUrl] = useState('');
  const [pinNote, setPinNote] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [savingPin, setSavingPin] = useState(false);

  const loadHeadlines = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await fetch(`/api/headlines${forceRefresh ? '?refresh=1' : ''}`);
      const json = (await res.json()) as HeadlinesResponse & { error?: string };
      if (!res.ok) {
        const rawErr = json.error || 'Could not load daily news headlines.';
        const friendlyErr = rawErr.startsWith('{')
          ? 'Live news service temporarily unavailable. Please try refreshing in a moment.'
          : rawErr;
        throw new Error(friendlyErr);
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach daily news service.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHeadlines(false);
  }, [loadHeadlines]);

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (pinTitle.trim().length < 4 || pinSummary.trim().length < 8 || pinNote.trim().length < 6) {
      setPinError('Please fill out headline (4+ chars), summary (8+ chars), and Town Hall angle.');
      return;
    }
    if (pinSourceUrl.trim() && !isSafeHttpUrl(pinSourceUrl)) {
      setPinError('Optional source URL must start with https:// or http://.');
      return;
    }

    setSavingPin(true);
    try {
      await saveNewsPin({
        category: pinCategory,
        title: pinTitle,
        summary: pinSummary,
        sourceUrl: pinSourceUrl.trim() || undefined,
        relevanceNote: pinNote,
      });
      setPinTitle('');
      setPinSummary('');
      setPinSourceUrl('');
      setPinNote('');
      setPinComposerOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to pin highlight.';
      setPinError(msg.startsWith('{') ? 'Permission denied: creator sign-in required.' : msg);
    } finally {
      setSavingPin(false);
    }
  };

  const filteredPins =
    activeCategory === 'All'
      ? newsPins
      : newsPins.filter((pin) => pin.category === activeCategory);

  const filteredHeadlines = data
    ? filterHeadlinesByCategory(data.headlines, activeCategory)
    : [];

  return (
    <section className="space-y-8 pb-16">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE3EE] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#00539F]">
            Daily Dispatch · {data ? formatReadableDate(data.date) : 'Today’s Edition'}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0B2240]">
            Daily Major News Headlines
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Updated daily with major developments across British politics, financial markets, and
            international affairs relevant to the Town Hall audience.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isCreator && (
            <button
              type="button"
              onClick={() => {
                setPinError(null);
                setPinComposerOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0B2240] bg-white border border-[#DCE3EE] hover:bg-[#EAF1FA] rounded-lg transition-colors whitespace-nowrap"
            >
              <Pin className="w-4 h-4 text-[#00539F]" aria-hidden="true" />
              <span>{pinComposerOpen ? 'Close Pin Form' : 'Pin Featured Highlight'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadHeadlines(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{refreshing ? 'Updating Brief...' : 'Refresh Today’s Brief'}</span>
          </button>
        </div>
      </div>

      {/* Inline Creator Pin Composer */}
      {isCreator && pinComposerOpen && (
        <form
          onSubmit={(e) => void handleSavePin(e)}
          className="bg-white border border-[#00539F]/40 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#0B2240]">
            Pin Featured Town Hall Highlight
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pin-category" className="block text-xs font-medium text-[#0B2240] mb-1">
                Category
              </label>
              <select
                id="pin-category"
                value={pinCategory}
                onChange={(e) => setPinCategory(e.target.value as HeadlineCategory)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg bg-white focus:outline-2 focus:outline-[#00539F]"
              >
                <option value="UK Politics">UK Politics</option>
                <option value="Markets & Economy">Markets &amp; Economy</option>
                <option value="International">International</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="pin-title" className="block text-xs font-medium text-[#0B2240] mb-1">
                Featured Headline
              </label>
              <input
                id="pin-title"
                type="text"
                value={pinTitle}
                onChange={(e) => setPinTitle(e.target.value)}
                placeholder="e.g. Chancellor Announces Spring Fiscal Statement"
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pin-summary" className="block text-xs font-medium text-[#0B2240] mb-1">
              Summary
            </label>
            <textarea
              id="pin-summary"
              rows={2}
              value={pinSummary}
              onChange={(e) => setPinSummary(e.target.value)}
              placeholder="Key facts and developments to highlight..."
              className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pin-note" className="block text-xs font-medium text-[#0B2240] mb-1">
                Town Hall Angle
              </label>
              <input
                id="pin-note"
                type="text"
                value={pinNote}
                onChange={(e) => setPinNote(e.target.value)}
                placeholder="Why this matters for UK conservatism & free markets..."
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>

            <div>
              <label htmlFor="pin-url" className="block text-xs font-medium text-[#0B2240] mb-1">
                Source Link (optional)
              </label>
              <input
                id="pin-url"
                type="url"
                value={pinSourceUrl}
                onChange={(e) => setPinSourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>
          </div>

          {pinError && <p className="text-xs font-medium text-[#B91C1C]">{pinError}</p>}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingPin}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] disabled:opacity-60 rounded-lg"
            >
              {savingPin ? 'Pinning...' : 'Publish Highlight'}
            </button>
            <button
              type="button"
              onClick={() => setPinComposerOpen(false)}
              className="px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0B2240]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAF1FA] rounded-lg w-fit">
        {CATEGORIES.map((category) => {
          const isActive = activeCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white text-[#0B2240] shadow-sm font-semibold'
                  : 'text-[#334155] hover:text-[#0B2240]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Creator-Pinned Highlights */}
      {filteredPins.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0B2240]">
            Featured Town Hall Highlights
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPins.map((pin) => (
              <article
                key={pin.id}
                className="bg-[#F6F9FE] border border-[#00539F]/30 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#00539F]">Pinned Highlight</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#0B2240]">{pin.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {formatRelativeTimestamp(pin.createdAt)}
                      </span>
                    </div>

                    {isCreator && (
                      <button
                        type="button"
                        onClick={() => void deleteNewsPin(pin.id)}
                        aria-label={`Remove pinned highlight ${pin.title}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <h3 className="font-display text-xl font-bold text-[#0B2240] leading-snug">
                    {pin.title}
                  </h3>

                  <p className="text-sm text-[#334155] leading-relaxed">{pin.summary}</p>
                </div>

                <div className="pt-4 border-t border-[#DCE3EE] space-y-2.5">
                  <p className="text-xs text-[#475569]">
                    <span className="font-semibold text-[#0B2240]">Town Hall Angle:</span>{' '}
                    {pin.relevanceNote}
                  </p>

                  {pin.sourceUrl && isSafeHttpUrl(pin.sourceUrl) && (
                    <a
                      href={pin.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#00539F] hover:underline font-medium"
                    >
                      <span>Read Source Report</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#DCE3EE] rounded-xl p-6 space-y-3 animate-pulse"
            >
              <div className="h-3 w-36 bg-[#E2E8F0] rounded" />
              <div className="h-6 w-4/5 bg-[#E2E8F0] rounded" />
              <div className="h-4 w-full bg-[#F1F5F9] rounded" />
              <div className="h-4 w-3/4 bg-[#F1F5F9] rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="bg-white border border-[#FCA5A5] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#991B1B]">
              Daily Brief Unavailable
            </h2>
            <p className="text-sm text-[#475569]">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadHeadlines(true)}
            className="self-start sm:self-auto px-4 py-2 text-sm font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-lg transition-colors whitespace-nowrap"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Headlines Grid */}
      {!loading && !error && filteredHeadlines.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredHeadlines.map((headline) => (
            <article
              key={headline.id}
              className="bg-white border border-[#DCE3EE] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                  <span className="font-semibold text-[#00539F]">{headline.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{headline.outlet}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{headline.publishedDate}</span>
                </div>

                <h2 className="font-display text-xl font-bold text-[#0B2240] leading-snug">
                  {headline.title}
                </h2>

                <p className="text-sm text-[#334155] leading-relaxed">{headline.summary}</p>
              </div>

              <div className="pt-4 border-t border-[#F1F5F9] space-y-2.5">
                <p className="text-xs text-[#475569]">
                  <span className="font-semibold text-[#0B2240]">Town Hall Angle:</span>{' '}
                  {headline.relevanceNote}
                </p>

                {headline.sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {headline.sources.map((src, sIdx) => (
                      <a
                        key={`${headline.id}-src-${sIdx}`}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#00539F] hover:underline font-medium"
                      >
                        <span className="truncate max-w-[220px]">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Empty Filter State */}
      {!loading && !error && filteredHeadlines.length === 0 && filteredPins.length === 0 && (
        <div className="bg-white border border-[#DCE3EE] rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0B2240]">
            No headlines in {activeCategory} for today’s brief.
          </p>
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className="text-sm font-semibold text-[#00539F] hover:underline"
          >
            Show All Categories
          </button>
        </div>
      )}
    </section>
  );
}
