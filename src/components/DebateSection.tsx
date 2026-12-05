import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  MessageSquare,
  Plus,
  Radio,
  Trash2,
  Users,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCreator } from '../context/CreatorContext';
import { isSafeHttpUrl } from '../lib/defaults';
import type { DebateMotion, DebateStatus } from '../types';

interface DebateSectionProps {
  onOpenAlerts: () => void;
}

export function DebateSection({ onOpenAlerts }: DebateSectionProps) {
  const {
    isCreator,
    debates,
    siteConfig,
    saveDebateMotion,
    deleteDebateMotion,
    saveSiteConfig,
  } = useCreator();

  const [copiedTarget, setCopiedTarget] = useState<'form' | 'discord' | null>(null);

  // Creator motion editor state
  const [motionEditorOpen, setMotionEditorOpen] = useState(false);
  const [editingMotionId, setEditingMotionId] = useState<string | undefined>(undefined);
  const [topic, setTopic] = useState('');
  const [schedule, setSchedule] = useState('');
  const [status, setStatus] = useState<DebateStatus>('OPEN SIGNUP');
  const [summary, setSummary] = useState('');
  const [motionError, setMotionError] = useState<string | null>(null);
  const [savingMotion, setSavingMotion] = useState(false);

  // Creator links editor state
  const [linksEditorOpen, setLinksEditorOpen] = useState(false);
  const [debateFormUrl, setDebateFormUrl] = useState(siteConfig.debateFormUrl);
  const [discordUrl, setDiscordUrl] = useState(siteConfig.discordUrl);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [savingLinks, setSavingLinks] = useState(false);

  const handleCopy = async (url: string, target: 'form' | 'discord') => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(null), 2200);
    } catch {
      setCopiedTarget(null);
    }
  };

  const openNewMotionForm = () => {
    setEditingMotionId(undefined);
    setTopic('');
    setSchedule('');
    setStatus('OPEN SIGNUP');
    setSummary('');
    setMotionError(null);
    setMotionEditorOpen(true);
  };

  const openEditMotionForm = (motion: DebateMotion) => {
    setEditingMotionId(motion.id);
    setTopic(motion.topic);
    setSchedule(motion.schedule);
    setStatus(motion.status);
    setSummary(motion.summary);
    setMotionError(null);
    setMotionEditorOpen(true);
  };

  const handleSaveMotion = async (e: FormEvent) => {
    e.preventDefault();
    setMotionError(null);
    setSavingMotion(true);
    try {
      await saveDebateMotion({
        id: editingMotionId,
        topic,
        schedule,
        status,
        summary,
      });
      setMotionEditorOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save debate motion.';
      setMotionError(msg.startsWith('{') ? 'Permission denied: creator sign-in required.' : msg);
    } finally {
      setSavingMotion(false);
    }
  };

  const openLinksForm = () => {
    setDebateFormUrl(siteConfig.debateFormUrl);
    setDiscordUrl(siteConfig.discordUrl);
    setLinksError(null);
    setLinksEditorOpen((prev) => !prev);
  };

  const handleSaveLinks = async (e: FormEvent) => {
    e.preventDefault();
    setLinksError(null);
    if (!isSafeHttpUrl(debateFormUrl) || !isSafeHttpUrl(discordUrl)) {
      setLinksError('Both Debate Form and Discord URLs must start with https:// or http://.');
      return;
    }
    setSavingLinks(true);
    try {
      await saveSiteConfig({
        ...siteConfig,
        debateFormUrl: debateFormUrl.trim(),
        discordUrl: discordUrl.trim(),
      });
      setLinksEditorOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update links.';
      setLinksError(msg.startsWith('{') ? 'Permission denied: creator sign-in required.' : msg);
    } finally {
      setSavingLinks(false);
    }
  };

  return (
    <section className="space-y-10 pb-16">
      <div className="border-b border-[#DCE3EE] pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#00539F]">
            Bradbury Town Hall · Community &amp; Live Debates
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0B2240]">
            Debate Signups &amp; Discord Community
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Interested in debating UK politics, economics, or conservatism directly with Jack or
            joining the community discussion? Apply via the debate form or enter the Discord server.
          </p>
        </div>

        {isCreator && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openLinksForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2240] bg-white border border-[#DCE3EE] hover:bg-[#EAF1FA] rounded-lg transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{linksEditorOpen ? 'Close Links' : 'Edit Links'}</span>
            </button>
            <button
              type="button"
              onClick={openNewMotionForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Motion</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Creator Links Editor */}
      {isCreator && linksEditorOpen && (
        <form
          onSubmit={(e) => void handleSaveLinks(e)}
          className="bg-white border border-[#00539F]/40 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#0B2240]">
            Edit Official Debate &amp; Discord URLs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="debate-form-url" className="block text-xs font-medium text-[#0B2240] mb-1">
                Google Debate Form URL
              </label>
              <input
                id="debate-form-url"
                type="url"
                value={debateFormUrl}
                onChange={(e) => setDebateFormUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>
            <div>
              <label htmlFor="discord-url" className="block text-xs font-medium text-[#0B2240] mb-1">
                Discord Server Invite URL
              </label>
              <input
                id="discord-url"
                type="url"
                value={discordUrl}
                onChange={(e) => setDiscordUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>
          </div>
          {linksError && <p className="text-xs font-medium text-[#B91C1C]">{linksError}</p>}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingLinks}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] disabled:opacity-60 rounded-lg"
            >
              {savingLinks ? 'Saving...' : 'Save URLs'}
            </button>
            <button
              type="button"
              onClick={() => setLinksEditorOpen(false)}
              className="px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0B2240]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Two Primary Action Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#DCE3EE] rounded-xl overflow-hidden flex flex-col">
          <div className="aspect-[16/9] bg-[#0B2240] overflow-hidden">
            <img
              src="/src/assets/images/conservative_town_hall_1796473351787.jpg"
              alt="Conservative debate hall oak lectern and royal blue drapery"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#00539F]">
                Official Debate Application · Google Form
              </div>
              <h2 className="font-display text-2xl font-bold text-[#0B2240]">
                Apply to Debate Jack Bradbury
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Submit your proposed motion, political perspective, and availability through the
                official debate form. Selected guests are scheduled for 1-on-1 TikTok Live or
                Discord Town Hall sessions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={siteConfig.debateFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Open Debate Form</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.debateFormUrl, 'form')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#0B2240] border border-[#DCE3EE] hover:bg-[#F6F8FB] rounded-lg transition-colors whitespace-nowrap"
              >
                {copiedTarget === 'form' ? (
                  <>
                    <Check className="w-4 h-4 text-[#00539F]" aria-hidden="true" />
                    <span>Form Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Form Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Discord Community Card */}
        <div className="lg:col-span-5 bg-[#0B2240] border border-[#1E3A5F] rounded-xl p-6 sm:p-8 text-white flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#93C5FD]">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>OFFICIAL DISCORD SERVER</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
              Join the Town Hall Discord
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Engage in daily political, economic, and philosophical discussion with members across
              the UK and abroad. Voice stages host live moderated debates and Q&amp;As.
            </p>

            <ul className="space-y-2.5 pt-2 text-sm text-[#E2E8F0] border-t border-white/15">
              <li>Live voice-stage debates &amp; audience Q&amp;A</li>
              <li>UK &amp; US conservative news discussion channels</li>
              <li>Markets, business &amp; stock commentary threads</li>
              <li>Instant pings when new videos or live stages start</li>
            </ul>
          </div>

          <div className="space-y-3">
            <a
              href={siteConfig.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#00539F] hover:bg-[#0264BE] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Join Discord Server</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy(siteConfig.discordUrl, 'discord')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#E2E8F0] border border-white/20 hover:border-white/40 rounded-lg transition-colors"
              >
                {copiedTarget === 'discord' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#93C5FD]" aria-hidden="true" />
                    <span>Invite Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Invite</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenAlerts}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#93C5FD] border border-white/20 hover:border-white/40 rounded-lg transition-colors"
              >
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Live Alerts</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Inline Creator Motion Editor */}
      {isCreator && motionEditorOpen && (
        <form
          onSubmit={(e) => void handleSaveMotion(e)}
          className="bg-white border border-[#00539F]/40 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#0B2240]">
            {editingMotionId && !editingMotionId.startsWith('default-')
              ? 'Edit Debate Motion'
              : 'Publish Debate Motion'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="motion-topic" className="block text-xs font-medium text-[#0B2240] mb-1">
                Motion Topic
              </label>
              <input
                id="motion-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. UK Energy Independence & Free Markets"
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
              />
            </div>
            <div>
              <label htmlFor="motion-status" className="block text-xs font-medium text-[#0B2240] mb-1">
                Status
              </label>
              <select
                id="motion-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DebateStatus)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg bg-white focus:outline-2 focus:outline-[#00539F]"
              >
                <option value="OPEN SIGNUP">OPEN SIGNUP</option>
                <option value="LIVE STAGE SCHEDULED">LIVE STAGE SCHEDULED</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="motion-schedule" className="block text-xs font-medium text-[#0B2240] mb-1">
              Schedule Label
            </label>
            <input
              id="motion-schedule"
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="e.g. Friday · 20:00 GMT · Discord Main Stage"
              className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
            />
          </div>

          <div>
            <label htmlFor="motion-summary" className="block text-xs font-medium text-[#0B2240] mb-1">
              Summary
            </label>
            <textarea
              id="motion-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise overview of the debate proposition..."
              className="w-full px-3 py-2 text-sm border border-[#DCE3EE] rounded-lg focus:outline-2 focus:outline-[#00539F]"
            />
          </div>

          {motionError && <p className="text-xs font-medium text-[#B91C1C]">{motionError}</p>}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingMotion}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] disabled:opacity-60 rounded-lg"
            >
              {savingMotion ? 'Saving...' : 'Save Motion'}
            </button>
            <button
              type="button"
              onClick={() => setMotionEditorOpen(false)}
              className="px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0B2240]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Upcoming Debate Motions */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#0B2240]">
          Scheduled Motions &amp; Discussion Topics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {debates.map((motion) => (
            <div
              key={motion.id}
              className="bg-white border border-[#DCE3EE] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#00539F]">
                  {motion.status === 'LIVE STAGE SCHEDULED' ? (
                    <span className="text-[#B91C1C]">{motion.status}</span>
                  ) : (
                    motion.status
                  )}{' '}
                  <span aria-hidden="true" className="text-[#94A3B8]">
                    ·
                  </span>{' '}
                  <span className="text-[#475569] font-normal">{motion.schedule}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#0B2240]">{motion.topic}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{motion.summary}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                <a
                  href={siteConfig.debateFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#00539F] hover:underline inline-flex items-center gap-1"
                >
                  <span>Request Seat via Debate Form</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>

                {isCreator && (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openEditMotionForm(motion)}
                      className="text-xs font-semibold text-[#00539F] hover:underline"
                    >
                      Edit
                    </button>
                    {motion.fromFirestore && (
                      <button
                        type="button"
                        onClick={() => void deleteDebateMotion(motion.id)}
                        aria-label={`Delete motion ${motion.topic}`}
                        className="text-xs font-medium text-[#B91C1C] hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
