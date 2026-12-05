import { Edit3, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCreator } from '../context/CreatorContext';
import { isSafeHttpUrl } from '../lib/defaults';
import type { CommentatorEntry, TimelineEntry } from '../types';

export function ProfileSection() {
  const { siteConfig, isCreator, saveSiteConfig } = useCreator();

  const [editorOpen, setEditorOpen] = useState(false);
  const [creatorName, setCreatorName] = useState(siteConfig.creatorName);
  const [handle, setHandle] = useState(siteConfig.handle);
  const [stanceLine, setStanceLine] = useState(siteConfig.stanceLine);
  const [bioSummary, setBioSummary] = useState(siteConfig.bioSummary);
  const [tiktokUrl, setTiktokUrl] = useState(siteConfig.tiktokUrl);
  const [timeline, setTimeline] = useState<TimelineEntry[]>(siteConfig.timeline);
  const [commentators, setCommentators] = useState<CommentatorEntry[]>(siteConfig.commentators);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openEditor = () => {
    setCreatorName(siteConfig.creatorName);
    setHandle(siteConfig.handle);
    setStanceLine(siteConfig.stanceLine);
    setBioSummary(siteConfig.bioSummary);
    setTiktokUrl(siteConfig.tiktokUrl);
    setTimeline(siteConfig.timeline.map((item) => ({ ...item })));
    setCommentators(siteConfig.commentators.map((item) => ({ ...item })));
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (creatorName.trim().length < 2 || handle.trim().length < 2) {
      setFormError('Creator name and handle must each be at least 2 characters.');
      return;
    }
    if (stanceLine.trim().length < 4 || bioSummary.trim().length < 10) {
      setFormError('Please provide a stance headline (4+ chars) and biography (10+ chars).');
      return;
    }
    if (!isSafeHttpUrl(tiktokUrl)) {
      setFormError('TikTok URL must start with https:// or http://.');
      return;
    }

    const validTimeline = timeline.filter(
      (t) => t.year.trim().length >= 2 && t.party.trim().length >= 2 && t.detail.trim().length >= 4
    );
    const validCommentators = commentators.filter(
      (c) => c.region.trim().length >= 2 && c.names.trim().length >= 2 && c.focus.trim().length >= 4
    );

    if (validTimeline.length === 0 || validCommentators.length === 0) {
      setFormError('Include at least one complete timeline stage and one commentary group.');
      return;
    }

    setSaving(true);
    try {
      await saveSiteConfig({
        ...siteConfig,
        creatorName: creatorName.trim(),
        handle: handle.trim(),
        stanceLine: stanceLine.trim(),
        bioSummary: bioSummary.trim(),
        tiktokUrl: tiktokUrl.trim(),
        timeline: validTimeline,
        commentators: validCommentators,
      });
      setEditorOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save profile changes.';
      setFormError(msg.startsWith('{') ? 'Permission denied: creator sign-in required.' : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-12 pb-16">
      {/* Creator Header */}
      <div className="bg-white border border-[#DCE3EE] rounded-xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium text-[#00539F]">{siteConfig.stanceLine}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2240]">
            {siteConfig.creatorName}
          </h1>
          <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
            {siteConfig.bioSummary}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
          <a
            href={siteConfig.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Watch {siteConfig.handle} on TikTok</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>

          {isCreator && (
            <button
              type="button"
              onClick={() => (editorOpen ? setEditorOpen(false) : openEditor())}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B2240] bg-[#F6F8FB] border border-[#DCE3EE] hover:bg-[#EAF1FA] rounded-lg transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editorOpen ? 'Close Profile Editor' : 'Edit Profile & Timeline'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Creator Profile, Timeline & Commentators Editor */}
      {isCreator && editorOpen && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="bg-white border border-[#00539F]/40 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#F1F5F9] pb-3">
            <h2 className="font-display text-xl font-bold text-[#0B2240]">
              Edit Profile, 2017–2026 Timeline &amp; Core Figures
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="text-xs font-medium text-[#475569] hover:text-[#0B2240]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-[#0B2240] mb-1">
                Creator Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>

            <div>
              <label htmlFor="profile-handle" className="block text-xs font-medium text-[#0B2240] mb-1">
                TikTok Handle
              </label>
              <input
                id="profile-handle"
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="profile-stance" className="block text-xs font-medium text-[#0B2240] mb-1">
                Stance Subtitle
              </label>
              <input
                id="profile-stance"
                type="text"
                value={stanceLine}
                onChange={(e) => setStanceLine(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="profile-tiktok" className="block text-xs font-medium text-[#0B2240] mb-1">
                TikTok Profile URL
              </label>
              <input
                id="profile-tiktok"
                type="url"
                value={tiktokUrl}
                onChange={(e) => setTiktokUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="profile-bio" className="block text-xs font-medium text-[#0B2240] mb-1">
                Biography Summary
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={bioSummary}
                onChange={(e) => setBioSummary(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>
          </div>

          {/* Timeline Stages Editor */}
          <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B2240]">Party Alignment Timeline</h3>
              {timeline.length < 12 && (
                <button
                  type="button"
                  onClick={() =>
                    setTimeline((prev) => [...prev, { year: '', party: '', detail: '' }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00539F] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Stage</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {timeline.map((entry, idx) => (
                <div
                  key={`edit-timeline-${idx}`}
                  className="p-3 bg-[#F6F8FB] border border-[#DCE3EE] rounded-lg grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
                >
                  <div className="md:col-span-2">
                    <input
                      type="text"
                      aria-label={`Timeline stage ${idx + 1} year`}
                      placeholder="Year"
                      value={entry.year}
                      onChange={(e) =>
                        setTimeline((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, year: e.target.value } : item))
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DCE3EE] rounded-md"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <input
                      type="text"
                      aria-label={`Timeline stage ${idx + 1} party`}
                      placeholder="Party or movement"
                      value={entry.party}
                      onChange={(e) =>
                        setTimeline((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, party: e.target.value } : item))
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DCE3EE] rounded-md"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <input
                      type="text"
                      aria-label={`Timeline stage ${idx + 1} details`}
                      placeholder="Summary note"
                      value={entry.detail}
                      onChange={(e) =>
                        setTimeline((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, detail: e.target.value } : item))
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DCE3EE] rounded-md"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    {timeline.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setTimeline((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove timeline stage ${idx + 1}`}
                        className="p-1.5 text-[#B91C1C] hover:bg-white rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Core Commentators Editor */}
          <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B2240]">Core Topics &amp; Commentators</h3>
              {commentators.length < 12 && (
                <button
                  type="button"
                  onClick={() =>
                    setCommentators((prev) => [...prev, { region: '', names: '', focus: '' }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00539F] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Group</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {commentators.map((entry, idx) => (
                <div
                  key={`edit-commentator-${idx}`}
                  className="p-3 bg-[#F6F8FB] border border-[#DCE3EE] rounded-lg grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
                >
                  <div className="md:col-span-3">
                    <input
                      type="text"
                      aria-label={`Topic group ${idx + 1} category`}
                      placeholder="Region / Topic"
                      value={entry.region}
                      onChange={(e) =>
                        setCommentators((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, region: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DCE3EE] rounded-md"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <input
                      type="text"
                      aria-label={`Topic group ${idx + 1} figures`}
                      placeholder="Key figures covered"
                      value={entry.names}
                      onChange={(e) =>
                        setCommentators((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, names: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DCE3EE] rounded-md"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <input
                      type="text"
                      aria-label={`Topic group ${idx + 1} focus`}
                      placeholder="Commentary focus"
                      value={entry.focus}
                      onChange={(e) =>
                        setCommentators((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, focus: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#DCE3EE] rounded-md"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    {commentators.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCommentators((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove topic group ${idx + 1}`}
                        className="p-1.5 text-[#B91C1C] hover:bg-white rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {formError && <p className="text-xs font-medium text-[#B91C1C]">{formError}</p>}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] disabled:opacity-60 rounded-lg"
            >
              {saving ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0B2240]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* 2017-2026 Political Alignment Timeline */}
      <div className="space-y-5">
        <div className="border-b border-[#DCE3EE] pb-3">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2240]">
            UK Party Alignment Timeline (2017–2026)
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            As shared in Jack’s October 2026 post tracing his political shift across nearly a decade.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {siteConfig.timeline.map((step, index) => (
            <div
              key={`${step.year}-${index}`}
              className="bg-white border border-[#DCE3EE] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-tabular font-bold text-[#00539F]">
                    {step.year}
                  </span>
                  <span className="text-[#64748B]">
                    Stage {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0B2240]">
                  {step.party}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Topics, Figures & Visual Essays */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#0B2240]">
            Core Topics &amp; Commentators Covered
          </h2>
          <div className="space-y-4">
            {siteConfig.commentators.map((item, idx) => (
              <div
                key={`${item.region}-${idx}`}
                className="bg-white border border-[#DCE3EE] rounded-xl p-5 space-y-1.5"
              >
                <div className="text-xs font-semibold text-[#00539F]">{item.region}</div>
                <h3 className="font-display text-lg font-bold text-[#0B2240]">
                  {item.names}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">{item.focus}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 gap-4">
          <div className="bg-white border border-[#DCE3EE] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] bg-[#0B2240] overflow-hidden">
              <img
                src="/src/assets/images/falklands_heritage_coast_1796473353324.jpg"
                alt="Falkland Islands coastline under bright sky"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4">
              <p className="text-xs font-semibold text-[#00539F]">Sovereignty &amp; Faith</p>
              <p className="text-sm font-semibold text-[#0B2240] mt-0.5">
                Catholic Conviction · “The Falklands Are British”
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#DCE3EE] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] bg-[#0B2240] overflow-hidden">
              <img
                src="/src/assets/images/markets_london_city_1796473352103.jpg"
                alt="City of London financial district at morning light"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4">
              <p className="text-xs font-semibold text-[#00539F]">Free Market Economics</p>
              <p className="text-sm font-semibold text-[#0B2240] mt-0.5">
                Markets, Business &amp; Letting the Economy Run Its Course
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
