import React from 'react';
import {
  LayoutDashboard,
  Box,
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Wrench,
  FlaskConical,
  Zap,
  Bot,
  FileText,
  Settings,
  Building2,
  X
} from 'lucide-react';

interface SidebarProps {
  activeView: string;
  onNavigate: (view: string) => void;
  activeAlertsCount: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  activeAlertsCount,
  mobileOpen = false,
  onCloseMobile
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'campus-setup', label: 'Campus Data Studio', icon: Building2 },
    { id: 'digital-twin', label: '3D Digital Twin', icon: Box, highlight: true },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'predictions', label: 'ML Predictions', icon: TrendingUp },
    { id: 'alerts', label: 'Alert Center', icon: AlertTriangle, badge: activeAlertsCount },
    { id: 'maintenance', label: 'Maintenance Risk', icon: Wrench },
    { id: 'simulation', label: 'Simulation Lab', icon: FlaskConical },
    { id: 'optimization', label: 'Optimization Engine', icon: Zap },
    { id: 'copilot', label: 'Campus Copilot AI', icon: Bot },
    { id: 'reports', label: 'Reports & Export', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (id: string) => {
    onNavigate(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <>
      <nav className="space-y-1.5 overflow-y-auto flex-1">
        <div className="px-3 py-1.5 flex items-center justify-between">
          <span className="text-[11px] font-mono tracking-wider text-slate-500 uppercase">
            Navigation
          </span>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden p-2 -mr-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[42px] rounded-lg text-[13px] font-medium transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-sm'
                  : item.highlight
                  ? 'bg-slate-800/80 text-slate-200 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </div>

              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="bg-red-500 text-white font-mono text-[11px] px-2 py-0.5 rounded-full shrink-0">
                  {item.badge}
                </span>
              )}

              {item.highlight && !isActive && (
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse shrink-0"></span>
              )}
            </button>
          );
        })}
      </nav>

      {/* System Status Footer */}
      <div className="mt-4 px-3 py-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs space-y-1.5 shrink-0">
        <div className="flex items-center justify-between font-mono text-slate-400">
          <span>Engine Status</span>
          <span className="text-emerald-400 font-semibold">ONLINE</span>
        </div>
        <p className="text-slate-500 text-[11px] leading-relaxed">
          XGBoost & Isolation Forest pipelines active
        </p>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-slate-900 border-r border-slate-800 flex-col justify-between py-4 px-3 text-slate-300">
        {navContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-slate-900 border-r border-slate-800 flex flex-col justify-between py-4 px-3 text-slate-300 h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
