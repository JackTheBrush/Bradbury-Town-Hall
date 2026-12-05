import { Bell, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppSection } from '../types';

interface TopBarProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  unreadCount: number;
  onOpenAlerts: () => void;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'game', label: '2D Game' },
  { id: 'news', label: 'Daily News' },
  { id: 'debate', label: 'Debates' },
  { id: 'profile', label: 'Profile' },
];

export function TopBar({
  activeSection,
  onSelectSection,
  unreadCount,
  onOpenAlerts,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (section: AppSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 border-b border-[#DCE3EE]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0B2240] whitespace-nowrap shrink-0 hover:text-[#00539F] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00539F]"
        >
          Bradbury Town Hall
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00539F] ${
                  isActive
                    ? 'text-[#00539F] font-semibold'
                    : 'text-[#475569] hover:text-[#0B2240]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#00539F]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAlerts}
            aria-label={`Open live alerts${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00539F]"
          >
            <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Alerts</span>
            {unreadCount > 0 && (
              <span className="font-mono-tabular text-xs bg-white text-[#00539F] px-1.5 py-0.5 rounded">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 text-[#0B2240] border border-[#DCE3EE] rounded-lg hover:bg-[#F6F8FB] focus-visible:outline-2 focus-visible:outline-[#00539F]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile sections"
          className="md:hidden border-t border-[#DCE3EE] bg-white px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EAF1FA] text-[#00539F] font-semibold'
                    : 'text-[#334155] hover:bg-[#F6F8FB]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
