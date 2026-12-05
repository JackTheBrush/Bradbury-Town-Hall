import { ArrowRight, ExternalLink, Gamepad2, MessageSquare, Newspaper, Radio, User } from 'lucide-react';
import { useCreator } from '../context/CreatorContext';
import type { AppSection, TownHallNotification } from '../types';

interface OverviewSectionProps {
  onNavigate: (section: AppSection) => void;
  latestLiveDebate?: TownHallNotification;
  latestVideo?: TownHallNotification;
  onOpenAlerts: () => void;
}

export function OverviewSection({
  onNavigate,
  latestLiveDebate,
  latestVideo,
  onOpenAlerts,
}: OverviewSectionProps) {
  const { siteConfig } = useCreator();

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Banner */}
      <section className="relative rounded-xl overflow-hidden bg-[#0B2240] border border-[#1E3A5F]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8 text-white">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-wide text-[#93C5FD]">
                {siteConfig.stanceLine}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-tight text-balance">
                British Conservatism, Free Markets &amp; Open Debate
              </h1>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-xl">
                Welcome to Bradbury Town Hall—the dedicated hub for {siteConfig.creatorName}’s UK
                and international political commentary, daily news briefings, live Discord town
                halls, and the 2D arcade challenge.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('game')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#00539F] hover:bg-[#0264BE] text-white rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                <span>Play Jack’s Route</span>
              </button>

              <a
                href={siteConfig.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-white border border-white/25 hover:border-white/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>Follow {siteConfig.handle}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[400px] bg-[#0F2D54]">
            <img
              src="/src/assets/images/hero_westminster_conservative_1796473351697.jpg"
              alt="Palace of Westminster and Big Ben under a deep conservative blue twilight sky"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0B2240]/85 via-[#0B2240]/20 to-transparent lg:bg-gradient-to-r lg:from-[#0B2240]/60 lg:via-transparent lg:to-transparent"
            />
            <p className="absolute bottom-4 left-5 right-5 text-xs text-[#E2E8F0]">
              Westminster · British Parliamentary Sovereignty &amp; Conservative Heritage
            </p>
          </div>
        </div>
      </section>

      {/* Live Alerts Summary Strip */}
      {(latestLiveDebate || latestVideo) && (
        <section
          aria-label="Latest channel notifications"
          className="bg-white border border-[#DCE3EE] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00539F]">
              <Radio className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
              <span>
                {latestLiveDebate?.isLive
                  ? 'LIVE DISCORD DEBATE SCHEDULED'
                  : 'LATEST CHANNEL UPDATE'}
              </span>
              {latestLiveDebate?.scheduledTime && (
                <>
                  <span aria-hidden="true" className="text-[#94A3B8]">
                    ·
                  </span>
                  <span className="text-[#475569] font-normal">
                    {latestLiveDebate.scheduledTime}
                  </span>
                </>
              )}
            </div>
            <p className="text-sm sm:text-base font-semibold text-[#0B2240]">
              {latestLiveDebate?.title ?? latestVideo?.title}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAlerts}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#00539F] border border-[#00539F]/30 hover:bg-[#EAF1FA] rounded-lg transition-colors whitespace-nowrap"
            >
              View All Alerts
            </button>
            <a
              href={siteConfig.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B2240] hover:bg-[#00539F] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Join Discord</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      )}

      {/* Section Directory */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#DCE3EE] pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2240]">
              Explore Each Wing of the Hall
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              Every feature lives in its own dedicated section for focused reading, play, and debate.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#DCE3EE] rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#00539F]">
                01 · Interactive 2D Arcade
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B2240]">
                Jack’s Route to The Right Wing
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Dodge Labour, Green, SNP, and Lib Dem obstacles across cobblestone Westminster while
                collecting Free Market, Heritage, and Sovereignty shields from 2017 to 2026.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('game')}
              className="self-start inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-lg transition-colors"
            >
              <Gamepad2 className="w-4 h-4" aria-hidden="true" />
              <span>Open 2D Game</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-white border border-[#DCE3EE] rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#00539F]">
                02 · Daily Briefing
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B2240]">
                Daily Major News Headlines
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Refreshed every day with major developments across UK politics, Conservative affairs,
                US commentators, and global stock markets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('news')}
              className="self-start inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#00539F] bg-[#EAF1FA] hover:bg-[#DCE7F7] rounded-lg transition-colors"
            >
              <Newspaper className="w-4 h-4" aria-hidden="true" />
              <span>Read Today’s Headlines</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-white border border-[#DCE3EE] rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#00539F]">
                03 · Town Hall Community
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B2240]">
                Debate Signups &amp; Discord Stage
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Apply to debate Jack directly via the official Google Form or jump into the live
                Discord community server for open political and economic discussion.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('debate')}
              className="self-start inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#00539F] bg-[#EAF1FA] hover:bg-[#DCE7F7] rounded-lg transition-colors"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Enter Debate Hall</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-white border border-[#DCE3EE] rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#00539F]">
                04 · Creator Dossier
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B2240]">
                Jack Bradbury &amp; 2017–2026 Timeline
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Explore Jack’s Catholic conservative stance, the Falklands conviction, his party
                journey from SNP to Restore Britain, and core UK/US figures covered on TikTok.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="self-start inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#00539F] bg-[#EAF1FA] hover:bg-[#DCE7F7] rounded-lg transition-colors"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span>View Profile &amp; Timeline</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Conservative Heritage Gallery */}
      <section className="space-y-6">
        <div className="border-b border-[#DCE3EE] pb-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2240]">
            Pillars of Commentary
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            British parliamentary tradition, free-market enterprise, and sovereign resolve.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-white border border-[#DCE3EE] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-[#0B2240] overflow-hidden">
              <img
                src="/src/assets/images/conservative_town_hall_1796473351787.jpg"
                alt="Conservative debate chamber with oak lectern and royal blue drapery"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-1.5">
              <p className="text-xs font-medium text-[#00539F]">UK Conservatism · Westminster</p>
              <h3 className="font-display text-lg font-bold text-[#0B2240]">
                Parliamentary Debate &amp; Reform
              </h3>
              <p className="text-sm text-[#475569]">
                Tracking Conservative leadership including Kemi Badenoch and Britain’s centre-right
                renewal.
              </p>
            </div>
          </article>

          <article className="bg-white border border-[#DCE3EE] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-[#0B2240] overflow-hidden">
              <img
                src="/src/assets/images/markets_london_city_1796473352103.jpg"
                alt="City of London financial district skyline at dawn"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-1.5">
              <p className="text-xs font-medium text-[#00539F]">Economics · Stocks &amp; Business</p>
              <h3 className="font-display text-lg font-bold text-[#0B2240]">
                Let the Economy Run Its Course
              </h3>
              <p className="text-sm text-[#475569]">
                Commentary on free enterprise, capital markets, lower bureaucracy, and business
                growth.
              </p>
            </div>
          </article>

          <article className="bg-white border border-[#DCE3EE] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-[#0B2240] overflow-hidden">
              <img
                src="/src/assets/images/falklands_heritage_coast_1796473353324.jpg"
                alt="Rugged coastline of the Falkland Islands in the South Atlantic"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-1.5">
              <p className="text-xs font-medium text-[#00539F]">Sovereignty · Faith &amp; Nation</p>
              <h3 className="font-display text-lg font-bold text-[#0B2240]">
                “The Falklands Are British”
              </h3>
              <p className="text-sm text-[#475569]">
                Rooted in Catholic faith, national sovereignty, and transatlantic conservative
                dialogue.
              </p>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
