import React, { useState } from 'react';
import { Alert, AlertSeverity, AlertStatus } from '../types';
import { AlertTriangle, ShieldAlert, CheckCircle2, Filter, Check, ArrowRight } from 'lucide-react';

interface AlertsViewProps {
  alerts: Alert[];
  onResolveAlert: (id: string) => void;
  onNavigate: (view: string, targetId?: string) => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  alerts,
  onResolveAlert,
  onNavigate
}) => {
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filteredAlerts = alerts.filter(a => {
    if (filterSeverity !== 'all' && a.severity !== filterSeverity) return false;
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <span>Campus Alert Command Center</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Isolation Forest telemetry anomaly detection & HVAC/occupancy excursion management
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none cursor-pointer font-mono"
            >
              <option value="all" className="bg-slate-900">All Severities</option>
              <option value="critical" className="bg-slate-900">Critical Only</option>
              <option value="high" className="bg-slate-900">High Only</option>
              <option value="medium" className="bg-slate-900">Medium Only</option>
              <option value="low" className="bg-slate-900">Low Only</option>
            </select>
          </div>

          <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 text-xs font-semibold">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${filterStatus === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilterStatus('active')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${filterStatus === 'active' ? 'bg-red-600 text-white' : 'text-slate-400'}`}
            >
              Active
            </button>
            <button
              onClick={() => setFilterStatus('resolved')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${filterStatus === 'resolved' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
            >
              Resolved
            </button>
          </div>
        </div>
      </div>

      {/* Alert List */}
      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 rounded-2xl border border-slate-800 text-slate-400 space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-200">No matching alerts found</p>
            <p className="text-xs">All campus telemetry parameters are within nominal safety envelopes.</p>
          </div>
        ) : (
          filteredAlerts.map((alt) => (
            <div
              key={alt.id}
              className={`p-5 rounded-2xl border transition-all ${
                alt.status === 'resolved'
                  ? 'bg-slate-900/40 border-slate-800/80 opacity-75'
                  : alt.severity === 'critical'
                  ? 'bg-red-950/20 border-red-500/50 shadow-lg shadow-red-950/20'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <span className={`p-2 rounded-xl ${
                    alt.severity === 'critical' ? 'bg-red-950 text-red-400 border border-red-800' :
                    alt.severity === 'high' ? 'bg-amber-950 text-amber-400 border border-amber-800' :
                    'bg-blue-950 text-blue-400 border border-blue-800'
                  }`}>
                    <AlertTriangle className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{alt.title}</h3>
                      <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                        alt.severity === 'critical' ? 'bg-red-950 text-red-400' : 'bg-amber-950 text-amber-400'
                      }`}>
                        {alt.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Location: <span className="text-blue-400 font-bold">{alt.buildingId.toUpperCase()}</span> • {alt.timestamp}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {alt.status === 'active' ? (
                    <button
                      onClick={() => onResolveAlert(alt.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      Mark Resolved
                    </button>
                  ) : (
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-800">
                      RESOLVED
                    </span>
                  )}

                  <button
                    onClick={() => onNavigate('digital-twin', alt.buildingId)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    View in 3D <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 text-xs">
                <div>
                  <span className="text-slate-500 font-mono text-[10px] uppercase">Telemetry Metric</span>
                  <p className="text-slate-200 font-medium">{alt.metric}: <span className="font-mono text-red-400 font-bold">{alt.observedValue}</span> (Target: {alt.expectedValue})</p>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[10px] uppercase">Root Cause Analysis</span>
                  <p className="text-slate-300">{alt.cause}</p>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[10px] uppercase">Recommended Action</span>
                  <p className="text-blue-300 font-medium">{alt.recommendedAction}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
