import React, { useState } from 'react';
import { OptimizationRecommendation } from '../types';
import { applyOptimization } from '../services/api';
import { Zap, Check, ArrowRight, TrendingDown, CheckCircle2, ShieldCheck } from 'lucide-react';

interface OptimizationViewProps {
  optimizations: OptimizationRecommendation[];
  onRefreshData: () => void;
}

export const OptimizationView: React.FC<OptimizationViewProps> = ({ optimizations, onRefreshData }) => {
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleApply = async (id: string) => {
    setLoadingId(id);
    try {
      await applyOptimization(id);
      setAppliedIds(prev => [...prev, id]);
      onRefreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            AI Optimization & Schedule Reallocation Engine
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Constraint satisfaction & mathematical scheduling algorithms optimizing room allocation, HVAC setpoints, and solar loading
          </p>
        </div>
      </div>

      {/* Recommendation Cards */}
      <div className="space-y-4">
        {optimizations.map((opt) => {
          const isApplied = appliedIds.includes(opt.id);

          return (
            <div
              key={opt.id}
              className={`p-5 rounded-2xl border transition-all ${
                isApplied
                  ? 'bg-emerald-950/20 border-emerald-500/50'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-950 px-2 py-0.5 rounded border border-amber-800">
                      {opt.category}
                    </span>
                    <h3 className="text-sm font-bold text-white">{opt.title}</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 max-w-3xl">{opt.description}</p>
                </div>

                <div className="flex items-center gap-3">
                  {isApplied ? (
                    <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-3 py-1.5 rounded-xl border border-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Applied & Synced
                    </span>
                  ) : (
                    <button
                      onClick={() => handleApply(opt.id)}
                      disabled={loadingId === opt.id}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-blue-600/20 transition-colors"
                    >
                      {loadingId === opt.id ? 'Applying...' : 'Apply Recommendation'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Impact Breakdown Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-slate-500 text-[10px] font-mono">Energy Reduction Impact</span>
                  <div className="text-base font-bold font-mono text-emerald-400 mt-0.5">
                    -{opt.impactEnergyPercent}% ({opt.details.expectedEnergyDropKw || 18.2} kW)
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-slate-500 text-[10px] font-mono">Estimated Monthly Savings</span>
                  <div className="text-base font-bold font-mono text-indigo-300 mt-0.5">
                    ₹{opt.impactCostMonthlyInr.toLocaleString()}/month
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <span className="text-slate-500 text-[10px] font-mono">Avoided CO₂ Emissions</span>
                  <div className="text-base font-bold font-mono text-emerald-400 mt-0.5">
                    -{opt.impactCo2Percent}% Carbon Reduction
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
