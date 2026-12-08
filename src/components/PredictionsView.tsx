import React from 'react';
import { PredictionDataPoint, MLPredictionModel } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';
import { TrendingUp, Cpu, CheckCircle2, Info, Sparkles, Layers } from 'lucide-react';

interface PredictionsViewProps {
  occupancyPredictions: PredictionDataPoint[];
  energyPredictions: PredictionDataPoint[];
  mlModels: MLPredictionModel[];
}

export const PredictionsView: React.FC<PredictionsViewProps> = ({
  occupancyPredictions,
  energyPredictions,
  mlModels
}) => {
  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-400 shrink-0" />
              ML Predictive Intelligence
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/60 whitespace-nowrap">
              Active ML Pipeline
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            XGBoost & Random Forest gradient-boosted ensembles evaluating 24-hour campus forecasts
          </p>
        </div>
      </div>

      {/* ML Model Performance Evaluation Table */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              Model Performance Benchmark Comparison Matrix
            </h3>
            <p className="text-xs text-slate-400">Validated on 10,000+ historical campus sensor data records</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3">Model Name</th>
                <th className="p-3">Algorithm</th>
                <th className="p-3">MAE (Lower is Better)</th>
                <th className="p-3">RMSE</th>
                <th className="p-3">R² Score (Accuracy)</th>
                <th className="p-3">Training Time</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {mlModels.map((m, idx) => (
                <tr key={idx} className={idx === 0 ? 'bg-blue-950/20 font-semibold' : ''}>
                  <td className="p-3 flex items-center gap-2 text-white font-sans font-bold">
                    {idx === 0 && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                    {m.modelName}
                  </td>
                  <td className="p-3 text-slate-400 font-sans">{m.algorithm}</td>
                  <td className="p-3 text-emerald-400">{m.mae}</td>
                  <td className="p-3 text-emerald-400">{m.rmse}</td>
                  <td className="p-3 font-bold text-blue-400">{(m.r2Score * 100).toFixed(1)}%</td>
                  <td className="p-3 text-slate-400">{m.trainingTimeMs} ms</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                      idx === 0 ? 'bg-blue-950 text-blue-400 border border-blue-800' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {idx === 0 ? 'PRODUCTION' : 'EVALUATION'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 24-Hour ML Occupancy Forecast Chart with Bounds */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white">24-Hour Campus Occupancy ML Forecast</h3>
          <p className="text-xs text-slate-400">Predicted student density with ±95% confidence intervals</p>
        </div>

        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={occupancyPredictions} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={10} minTickGap={34} tickMargin={8} />
              <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `${v}%`} width={42} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
              <Area type="monotone" dataKey="upperBound" name="Upper Confidence Bound" stroke="none" fill="#3b82f6" fillOpacity={0.15} />
              <Area type="monotone" dataKey="predictedOccupancy" name="Predicted Occupancy %" stroke="#3b82f6" strokeWidth={2.5} fill="none" />
              <Area type="monotone" dataKey="lowerBound" name="Lower Confidence Bound" stroke="none" fill="#3b82f6" fillOpacity={0.15} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 24-Hour Energy Forecast Chart */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white">24-Hour Energy Demand Forecast (kW)</h3>
          <p className="text-xs text-slate-400">Predicted electrical draw based on temperature and scheduled class load</p>
        </div>

        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={energyPredictions} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={10} minTickGap={34} tickMargin={8} />
              <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `${v}`} width={48} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
              <Area type="monotone" dataKey="predictedEnergy" name="Predicted Energy (kW)" stroke="#f59e0b" strokeWidth={2.5} fill="#f59e0b" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
