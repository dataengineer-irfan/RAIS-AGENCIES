import React from 'react';
import {
  LayoutDashboard, Globe, Sparkles, MessageSquare,
  Search, Users, BarChart3, UserCheck, ShieldAlert,
  AlertTriangle, ArrowLeft, LogOut, Video, Activity,
  Bot, Package, X
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  killSwitchActive: boolean;
  googleConnected?: boolean;
  totalReelsCount?: number;
  metaUsername?: string;
  metaConnected?: boolean;
  pendingApprovalsCount?: number;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onBackToHome?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  killSwitchActive,
  googleConnected = false,
  totalReelsCount = 0,
  metaUsername = 'rais_agencies_frozen_foods',
  metaConnected = false,
  pendingApprovalsCount = 0,
  isMobileOpen = false,
  onCloseMobile,
  onBackToHome,
  onLogout,
}) => {
  const sections = [
    {
      heading: 'CORE & AUTOMATION',
      items: [
        { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
        {
          id: 'workflows',
          label: 'Workflows & Rules',
          icon: Activity,
          badge: pendingApprovalsCount > 0 ? `${pendingApprovalsCount} Gate` : undefined,
        },
        { id: 'ai_assistant', label: 'AI Assistant', icon: Bot },
      ],
    },
    {
      heading: 'SALES, CRM & INBOX',
      items: [
        { id: 'crm', label: 'CRM, Discovery & Quotes', icon: UserCheck },
        { id: 'messaging', label: 'WhatsApp & IG Desk', icon: MessageSquare },
      ],
    },
    {
      heading: 'CONTENT & VIDEO PIPELINE',
      items: [
        {
          id: 'video_pipeline',
          label: 'Video Auto-Pilot (YT · IG · FB)',
          icon: Video,
          badge: totalReelsCount > 0 ? `${totalReelsCount} Clips` : metaConnected ? `@${metaUsername.slice(0, 12)}` : undefined,
        },
        { id: 'content_calendar', label: 'Content & Calendar', icon: Sparkles },
      ],
    },
    {
      heading: 'GOOGLE, SEO & ANALYTICS',
      items: [
        {
          id: 'gbp_reviews',
          label: 'Google Profile & Reviews',
          icon: Globe,
          badge: googleConnected ? 'Connected' : 'Setup',
        },
        { id: 'seo_competitors', label: 'SEO & Competitors', icon: Search },
        { id: 'analytics', label: 'Unified Analytics', icon: BarChart3 },
      ],
    },
    {
      heading: 'CATALOGUE & GOVERNANCE',
      items: [
        { id: 'catalogue', label: '100-SKU Catalogue & Media', icon: Package },
        {
          id: 'safety_logs',
          label: 'Safety, Health & Logs',
          icon: ShieldAlert,
          badge: killSwitchActive ? 'HALTED' : undefined,
        },
      ],
    },
  ];

  const handleSelect = (id: string) => {
    setCurrentTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <aside className="w-72 bg-[#0a0f1d] border-r border-slate-800 flex flex-col h-full flex-shrink-0">
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center font-bold text-slate-950 shadow-lg shadow-amber-500/20 flex-shrink-0">
              R
            </div>
            <div>
              <div className="font-extrabold text-white text-sm tracking-wider flex items-center gap-1.5">
                RAIS <span className="text-amber-400 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">OPS</span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium">Rayachoty Wholesale Console</div>
            </div>
          </div>
          {onCloseMobile && (
            <button onClick={onCloseMobile} className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-semibold border border-slate-700 transition-all shadow"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
          )}
          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-semibold border border-rose-500/20 transition-all"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {killSwitchActive && (
          <div className="mt-2.5 bg-red-500/15 border border-red-500/40 rounded-lg px-2.5 py-1.5 flex items-center gap-2 text-red-300 text-[11px] font-bold">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 animate-pulse" />
            <span>KILL SWITCH ENGAGED</span>
          </div>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1">
            <div className="px-3 text-[9px] font-mono font-bold text-slate-500 tracking-wider uppercase">
              {section.heading}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-300 font-bold border border-amber-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded flex-shrink-0 border ${
                        item.badge === 'Connected'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : item.badge === 'HALTED'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : item.badge === 'Setup'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3.5 border-t border-slate-800 text-[10px] text-slate-400 flex flex-col gap-1 bg-[#070b14]/60">
        <div className="flex justify-between items-center">
          <span>Depot Hub:</span>
          <span className="text-slate-300 font-mono">Beside Indel Money Bank</span>
        </div>
        <div className="flex justify-between items-center">
          <span>Trade Desk:</span>
          <span className="text-amber-400 font-mono font-semibold">+91 93474 53135</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen">{navContent}</div>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
