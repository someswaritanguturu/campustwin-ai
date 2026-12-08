import React, { useState } from 'react';
import { User, Alert, Building, CampusProfile } from '../types';
import { Search, Bell, Sparkles, Menu, Building2 } from 'lucide-react';

interface NavbarProps {
  currentUser: User;
  isFirebaseAuthenticated?: boolean;
  activeCampus?: CampusProfile | null;
  activeView: string;
  liveMode: boolean;
  onToggleLiveMode: (val: boolean) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  buildings: Building[];
  alerts: Alert[];
  onNavigate: (view: string, targetId?: string) => void;
  onOpenAuthModal: () => void;
  onOpenMobileMenu?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  isFirebaseAuthenticated = false,
  activeCampus,
  activeView,
  liveMode,
  onToggleLiveMode,
  searchQuery,
  onSearchChange,
  buildings,
  alerts,
  onNavigate,
  onOpenAuthModal,
  onOpenMobileMenu
}) => {
  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);
  const activeAlerts = alerts.filter(a => a.status === 'active');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const found = buildings.find(
        b => b.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
             b.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      if (found) {
        onNavigate('digital-twin', found.id);
      }
    }
  };

  return (
    <header className="h-14 sm:h-16 shrink-0 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-40 text-slate-100">
      {/* Mobile Menu Trigger + Brand */}
      <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2 cursor-pointer group shrink-0"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <div className="whitespace-nowrap">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-white leading-tight">
              CampusTwin <span className="text-blue-400 font-mono">AI</span>
            </h1>
            <p className="text-[11px] text-slate-400 font-medium leading-tight hidden xl:block">
              Predictive Digital Twin
            </p>
          </div>
        </div>

        {/* Active College Workspace Button */}
        <button
          type="button"
          onClick={() => onNavigate('campus-setup')}
          title="Configure or switch college campus data"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-950/70 border border-blue-800/70 hover:border-blue-500 text-xs text-blue-200 whitespace-nowrap shrink-0 transition-colors"
        >
          <Building2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="font-mono font-semibold truncate max-w-[140px]">
            {activeCampus ? activeCampus.collegeCode : 'DEMO CAMPUS'}
          </span>
        </button>

        {/* Live Mode Indicator Badge */}
        <button
          type="button"
          onClick={() => onToggleLiveMode(!liveMode)}
          title="Click to toggle between Demo Simulator and Physical ESP32 Ingestion"
          className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/80 hover:border-blue-500/50 cursor-pointer transition-colors text-xs font-mono whitespace-nowrap shrink-0"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${!liveMode ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${!liveMode ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
          </span>
          <span className="text-slate-300 font-semibold">{!liveMode ? 'DEMO SIMULATOR' : 'LIVE ESP32'}</span>
        </button>
      </div>

      {/* Global Search Bar */}
      <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center max-w-sm flex-1 min-w-[180px] relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search building or code..."
          className="w-full bg-slate-800/70 border border-slate-700/70 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
        />
      </form>

      {/* Quick Actions & Profile */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Alerts Bell Notification */}
        <div className="relative">
          <button
            onClick={() => setShowAlertsDropdown(!showAlertsDropdown)}
            aria-label="Toggle alerts"
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg bg-slate-800/80 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-700/80 relative transition-colors flex items-center justify-center"
          >
            <Bell className="w-4 h-4" />
            {activeAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white font-mono text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                {activeAlerts.length}
              </span>
            )}
          </button>

          {/* Alerts Quick Dropdown */}
          {showAlertsDropdown && (
            <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-200">Active Campus Alerts</span>
                <button
                  onClick={() => {
                    setShowAlertsDropdown(false);
                    onNavigate('alerts');
                  }}
                  className="text-[11px] text-blue-400 hover:underline"
                >
                  View All ({alerts.length})
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {activeAlerts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No active alerts. All systems nominal.</p>
                ) : (
                  activeAlerts.map((alt) => (
                    <div
                      key={alt.id}
                      onClick={() => {
                        setShowAlertsDropdown(false);
                        onNavigate('alerts');
                      }}
                      className="p-2 rounded-lg bg-slate-800/60 border border-slate-700/60 hover:bg-slate-800 cursor-pointer text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-slate-200 truncate">{alt.title}</span>
                        <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                          alt.severity === 'critical' ? 'bg-red-950 text-red-400' : 'bg-amber-950 text-amber-400'
                        }`}>
                          {alt.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{alt.cause}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Role Badge & User Profile */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
          <div className="hidden sm:block text-right">
            <div className="text-xs font-semibold text-slate-200 max-w-[140px] truncate">{currentUser.name}</div>
            <div className="text-[10px] font-mono text-blue-400 bg-blue-950/80 border border-blue-800/50 px-1.5 py-0.5 rounded inline-block">
              {isFirebaseAuthenticated ? currentUser.role : 'SIGN IN / ROLE'}
            </div>
          </div>
          <button
            onClick={onOpenAuthModal}
            title="Sign in with Google or Switch Role"
            className="relative group cursor-pointer"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-8 h-8 rounded-full border border-slate-700 group-hover:border-blue-400 transition-colors"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
