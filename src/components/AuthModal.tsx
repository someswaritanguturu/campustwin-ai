import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { signInWithGoogle, signOutUser } from '../firebase';
import { ShieldCheck, X, Check, LogIn, LogOut, Building2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  isFirebaseAuthenticated: boolean;
  onUpdateUser: (updatedUser: User) => void;
  onNavigateToSetup: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  isFirebaseAuthenticated,
  onUpdateUser,
  onNavigateToSetup
}) => {
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const roles: { role: UserRole; title: string; desc: string; badgeColor: string }[] = [
    {
      role: 'FACILITY_MANAGER',
      title: 'College Facility Manager',
      desc: 'Create & manage college campuses, buildings, rooms, HVAC setpoints, equipment maintenance, and alerts.',
      badgeColor: 'bg-blue-950 text-blue-400 border-blue-800'
    },
    {
      role: 'ADMIN',
      title: 'Campus Administrator',
      desc: 'Full workspace control, AI optimization overrides, simulation parameters, and IoT hardware settings.',
      badgeColor: 'bg-red-950 text-red-400 border-red-800'
    },
    {
      role: 'ANALYST',
      title: 'Sustainability Analyst',
      desc: 'ML predictions, carbon footprint analytics, report generation, and forecast charts.',
      badgeColor: 'bg-purple-950 text-purple-400 border-purple-800'
    },
    {
      role: 'VIEWER',
      title: 'Campus Viewer',
      desc: 'Read-only access to 3D Digital Twin and live occupancy/energy dashboards.',
      badgeColor: 'bg-slate-800 text-slate-400 border-slate-700'
    }
  ];

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: any) {
      setAuthError(err?.message || 'Google Sign-In failed or was cancelled.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setAuthError(null);
    setLoading(true);
    try {
      await signOutUser();
      onClose();
    } catch (err: any) {
      setAuthError(err?.message || 'Sign-out failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRole = (r: UserRole) => {
    onUpdateUser({ ...currentUser, role: r });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-5 shadow-2xl relative text-slate-100 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">College Account & Workspace Access</h3>
            <p className="text-xs text-slate-400">Sign in with Google to save and manage your college&apos;s campus data</p>
          </div>
        </div>

        {/* Google Auth Card */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
          {isFirebaseAuthenticated ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-10 h-10 rounded-full border border-slate-700 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{currentUser.name}</div>
                  <div className="text-xs text-slate-400 truncate">{currentUser.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToSetup();
                  }}
                  className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  My Campuses
                </button>
                <button
                  onClick={handleLogout}
                  disabled={loading}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                Currently viewing the <span className="text-amber-400 font-semibold">Demo Campus</span>. Sign in with Google to create your own college workspace and persist buildings, rooms, and equipment in the cloud.
              </p>
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition-colors disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                {loading ? 'Signing in...' : 'Sign in with Google'}
              </button>
            </div>
          )}

          {authError && (
            <p className="text-xs text-red-400 bg-red-950/60 border border-red-800/60 rounded-lg px-3 py-2">
              {authError}
            </p>
          )}
        </div>

        {/* Role Selector (preview permissions in UI) */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Workspace View Role
          </div>
          {roles.map((r) => {
            const isSelected = currentUser.role === r.role;
            return (
              <div
                key={r.role}
                onClick={() => handleSelectRole(r.role)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-950/50 border-blue-500 shadow-md'
                    : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-xs text-white">{r.title}</span>
                    <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${r.badgeColor}`}>
                      {r.role}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-blue-400 shrink-0" />}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{r.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
