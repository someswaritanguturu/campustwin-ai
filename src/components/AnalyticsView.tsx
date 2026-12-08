import React, { useState } from 'react';
import { Building, Room } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Filter, Download, Calendar, BarChart2, Zap, Users, Leaf, Thermometer } from 'lucide-react';

interface AnalyticsViewProps {
  buildings: Building[];
  rooms: Room[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ buildings, rooms }) => {
  const [timeRange, setTimeRange] = useState<'1d' | '7d' | '30d'>('7d');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('all');

  // Filtered buildings
  const filteredBuildings = selectedBuildingId === 'all'
    ? buildings
    : buildings.filter(b => b.id === selectedBuildingId);

  // Energy distribution data for Pie Chart
  const pieData = filteredBuildings.map(b => ({
    name: b.code,
    value: Math.round(b.energyConsumptionKwh)
  }));

  const COLORS = ['#3b82f6', '#10b981', '#6366f1', '#06b6d4', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  // Historical trend simulation data for 7-day or 30-day view
  const trendData = Array.from({ length: timeRange === '1d' ? 12 : timeRange === '7d' ? 7 : 30 }).map((_, idx) => {
    const label = timeRange === '1d' ? `${idx * 2}:00` : timeRange === '7d' ? `Day ${idx + 1}` : `Day ${idx + 1}`;
    const baseEnergy = 14000 + Math.sin(idx) * 2000 + (idx % 2 === 0 ? 1200 : -800);
    const baseOccupancy = 68 + Math.cos(idx) * 15;
    return {
      time: label,
      energyKwh: Math.round(baseEnergy),
      occupancyPercent: Math.min(95, Math.max(20, Math.round(baseOccupancy))),
      co2EmissionsKg: Math.round(baseEnergy * 0.82)
    };
  });

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-blue-400 shrink-0" />
            <span className="truncate">Campus Intelligence & Analytics</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Multi-metric energy, occupancy, carbon intensity, and thermal efficiency trends
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Building Filter Dropdown */}
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl text-xs min-w-0 flex-1 sm:flex-initial">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedBuildingId}
              onChange={(e) => setSelectedBuildingId(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none cursor-pointer w-full sm:w-auto truncate"
            >
              <option value="all" className="bg-slate-900">All Buildings (Campus)</option>
              {buildings.map(b => (
                <option key={b.id} value={b.id} className="bg-slate-900">{b.name}</option>
              ))}
            </select>
          </div>

          {/* Time Range Selector */}
          <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 text-xs font-semibold shrink-0">
            <button
              onClick={() => setTimeRange('1d')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${timeRange === '1d' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              24h
            </button>
            <button
              onClick={() => setTimeRange('7d')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${timeRange === '7d' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              7D
            </button>
            <button
              onClick={() => setTimeRange('30d')}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${timeRange === '30d' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              30D
            </button>
          </div>
        </div>
      </div>

      {/* Main Analytical Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Historical Energy Consumption Line Chart */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                Energy Consumption Trend (kWh)
              </h3>
              <p className="text-xs text-slate-400">Total electricity usage aggregated across facilities</p>
            </div>
          </div>

          <div className="h-60 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} minTickGap={32} tickMargin={8} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} width={42} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Line type="monotone" dataKey="energyKwh" name="Energy (kWh)" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Building Energy Share Donut Chart + Clean Legend */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white">Facility Energy Breakdown</h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={44} outerRadius={68} paddingAngle={2}>
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            {pieData.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                  <span className="text-slate-300 font-mono truncate">{entry.name}</span>
                </div>
                <span className="text-slate-400 font-mono tabular-nums shrink-0">{entry.value}kW</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Occupancy & Carbon Intensity Side-by-Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-400 shrink-0" />
            Historical Occupancy Rate (% Capacity)
          </h3>
          <div className="h-56 sm:h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} minTickGap={32} tickMargin={8} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `${v}%`} domain={[0, 100]} width={42} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Line type="monotone" dataKey="occupancyPercent" name="Occupancy %" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-400 shrink-0" />
            Carbon Footprint Emissions (kg CO₂)
          </h3>
          <div className="h-56 sm:h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} minTickGap={32} tickMargin={8} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} width={42} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="co2EmissionsKg" name="CO₂ Emissions (kg)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
