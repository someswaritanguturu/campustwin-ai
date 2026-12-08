import React, { useState } from 'react';
import { Equipment } from '../types';
import { Wrench, ShieldAlert, CheckCircle2, AlertTriangle, Activity, Calendar } from 'lucide-react';

interface MaintenanceViewProps {
  equipment: Equipment[];
  onNavigate: (view: string, targetId?: string) => void;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({ equipment, onNavigate }) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filteredEquipment = equipment.filter(e => {
    if (filterStatus !== 'all' && e.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-purple-400 shrink-0" />
            <span>Predictive Equipment Maintenance</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Machine-learning vibration & thermal stress algorithms forecasting mechanical failure probability
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1 text-xs font-semibold">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${filterStatus === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
          >
            All ({equipment.length})
          </button>
          <button
            onClick={() => setFilterStatus('critical')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${filterStatus === 'critical' ? 'bg-red-600 text-white' : 'text-slate-400'}`}
          >
            Critical Risk
          </button>
          <button
            onClick={() => setFilterStatus('at_risk')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${filterStatus === 'at_risk' ? 'bg-purple-600 text-white' : 'text-slate-400'}`}
          >
            At Risk
          </button>
          <button
            onClick={() => setFilterStatus('healthy')}
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${filterStatus === 'healthy' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
          >
            Healthy
          </button>
        </div>
      </div>

      {/* Equipment Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEquipment.map((eq) => (
          <div
            key={eq.id}
            className={`p-5 rounded-2xl border space-y-4 transition-all ${
              eq.status === 'critical' ? 'bg-red-950/20 border-red-500/50 shadow-lg shadow-red-950/20' :
              eq.status === 'at_risk' ? 'bg-purple-950/20 border-purple-500/50' :
              'bg-slate-900 border-slate-800'
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-mono uppercase text-slate-400">{eq.type.replace('_', ' ')}</span>
                <h3 className="text-sm font-bold text-white truncate">{eq.name}</h3>
                <p className="text-xs text-slate-400 truncate">{eq.location}</p>
              </div>

              <span className={`text-[10px] font-mono px-2.5 py-1 rounded font-bold uppercase whitespace-nowrap shrink-0 ${
                eq.status === 'critical' ? 'bg-red-950 text-red-400 border border-red-800' :
                eq.status === 'at_risk' ? 'bg-purple-950 text-purple-400 border border-purple-800' :
                'bg-emerald-950 text-emerald-400'
              }`}>
                {eq.status.replace('_', ' ')}
              </span>
            </div>

            {/* Health Score & Failure Risk Bar */}
            <div className="space-y-1.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">ML Failure Risk:</span>
                <span className={`font-bold ${eq.failureRiskPercent > 70 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {eq.failureRiskPercent}% Risk (Health: {eq.healthScore}%)
                </span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    eq.failureRiskPercent > 70 ? 'bg-red-500' :
                    eq.failureRiskPercent > 40 ? 'bg-purple-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${eq.failureRiskPercent}%` }}
                ></div>
              </div>
            </div>

            {/* Sensor Telemetry Readings */}
            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono text-slate-300 pt-2 border-t border-slate-800">
              <div>
                <span className="text-slate-500 text-[10px]">Temp</span>
                <div>{eq.temperature}°C</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Vibration</span>
                <div className={eq.vibrationMmS > 4.0 ? 'text-red-400 font-bold' : ''}>{eq.vibrationMmS} mm/s</div>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Runtime</span>
                <div>{eq.runtimeHours.toLocaleString()} hrs</div>
              </div>
            </div>

            {/* Recommendation */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1 text-xs">
              <span className="text-[10px] font-mono text-blue-400 font-bold uppercase">Prescribed Action:</span>
              <p className="text-slate-300 line-clamp-2">{eq.recommendedAction}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
