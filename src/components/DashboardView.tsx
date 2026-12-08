import React from 'react';
import { Building, Alert, Equipment, PredictionDataPoint, CampusProfile } from '../types';
import {
  Users,
  Zap,
  Leaf,
  AlertTriangle,
  Wrench,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Layers,
  Activity,
  Building2
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell
} from 'recharts';

interface DashboardViewProps {
  summary: any;
  activeCampus?: CampusProfile | null;
  buildings: Building[];
  totalRooms?: number;
  alerts: Alert[];
  equipment: Equipment[];
  occupancyPredictions: PredictionDataPoint[];
  energyPredictions: PredictionDataPoint[];
  onNavigate: (view: string, targetId?: string) => void;
  onSelectBuilding: (building: Building) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  summary,
  activeCampus,
  buildings,
  totalRooms = 0,
  alerts,
  equipment,
  occupancyPredictions,
  energyPredictions,
  onNavigate,
  onSelectBuilding
}) => {
  const activeAlerts = alerts.filter(a => a.status === 'active');
  const criticalEquipment = equipment.filter(e => e.status === 'critical' || e.status === 'at_risk');
  const tariff = activeCampus?.electricityTariffInr ?? summary?.electricityTariffInr ?? 8.5;
  const totalRoomSum = totalRooms > 0 ? totalRooms : buildings.reduce((acc, b) => acc + (b.totalRooms || 0), 0);

  // Chart data for energy by building
  const buildingEnergyData = buildings.map(b => ({
    name: b.code,
    fullName: b.name,
    energy: b.energyConsumptionKwh,
    capacity: b.capacity,
    occupancy: b.currentOccupancy,
    building: b
  }));

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {activeCampus ? `${activeCampus.collegeName} — Operations Center` : 'Campus Digital Twin Operations Center'}
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/60 whitespace-nowrap">
              {activeCampus ? `${activeCampus.collegeCode} · ${activeCampus.city}` : 'Live Real-Time'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Monitoring {buildings.length} {buildings.length === 1 ? 'facility' : 'facilities'}, {totalRoomSum} rooms, and ML-powered energy optimization models.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            onClick={() => onNavigate('digital-twin')}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs whitespace-nowrap transition-colors shadow-lg shadow-blue-600/20 flex-1 sm:flex-initial"
          >
            <Layers className="w-4 h-4 shrink-0" />
            Launch 3D Twin
          </button>
          <button
            onClick={() => onNavigate('copilot')}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-900/80 hover:bg-indigo-800 text-indigo-200 border border-indigo-700/60 font-semibold text-xs whitespace-nowrap transition-colors flex-1 sm:flex-initial"
          >
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
            Ask Copilot AI
          </button>
        </div>
      </div>

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Campus Occupancy */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Campus Occupancy</span>
            <Users className="w-4 h-4 text-blue-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-white whitespace-nowrap">
              {summary?.occupancyPercentage ?? 0}%
            </span>
            <span className="text-xs text-emerald-400 flex items-center gap-0.5 font-mono whitespace-nowrap shrink-0">
              <ArrowUpRight className="w-3.5 h-3.5" /> Live
            </span>
          </div>
          <p className="text-xs text-slate-400 truncate tabular-nums">
            {(summary?.totalOccupancy ?? 0).toLocaleString()} / {(summary?.totalCapacity ?? 0).toLocaleString()} seats
          </p>
        </div>

        {/* Today Energy */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Energy Consumption</span>
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-white whitespace-nowrap">
              {summary?.currentEnergyRateKw ?? 0} <span className="text-xs font-normal text-slate-400">kW</span>
            </span>
            <span className="text-xs text-emerald-400 flex items-center gap-0.5 font-mono whitespace-nowrap shrink-0">
              <ArrowDownRight className="w-3.5 h-3.5" /> Active
            </span>
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            Today: {(summary?.totalEnergyKwhToday ?? 0).toLocaleString()} kWh
          </p>
        </div>

        {/* CO2 Footprint */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Est. CO₂ Footprint</span>
            <Leaf className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-white whitespace-nowrap">
              {(summary?.co2EmissionsKgToday ?? 0).toLocaleString()} <span className="text-xs font-normal text-slate-400">kg</span>
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {activeCampus?.co2FactorKgPerKwh ?? summary?.co2FactorKgPerKwh ?? 0.82} kg CO₂/kWh factor
          </p>
        </div>

        {/* Active Alerts */}
        <div
          onClick={() => onNavigate('alerts')}
          className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5 cursor-pointer hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Active Alerts</span>
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-red-400">
              {activeAlerts.length}
            </span>
            <span className="text-xs font-mono text-red-400 whitespace-nowrap shrink-0">
              High Severity
            </span>
          </div>
          <p className="text-xs text-slate-400 truncate">
            {activeAlerts[0]?.title || 'No active critical alerts'}
          </p>
        </div>

        {/* Equipment Risk */}
        <div
          onClick={() => onNavigate('maintenance')}
          className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5 cursor-pointer hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Equipment At Risk</span>
            <Wrench className="w-4 h-4 text-purple-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-purple-400">
              {criticalEquipment.length}
            </span>
            <span className="text-xs text-purple-300 font-mono whitespace-nowrap shrink-0">
              Action Required
            </span>
          </div>
          <p className="text-xs text-slate-400 truncate">
            {criticalEquipment[0]?.name || 'All equipment healthy'}
          </p>
        </div>

        {/* Estimated Cost Today */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Energy Cost Today</span>
            <TrendingUp className="w-4 h-4 text-indigo-400 shrink-0" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-white whitespace-nowrap">
              ₹{(summary?.estimatedCostInrToday ?? 0).toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-slate-400">@ ₹{Number(tariff).toFixed(2)}/kWh campus tariff</p>
        </div>
      </div>

      {/* Main Charts & Live Building Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-time Energy & Occupancy Trend Chart */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-400" />
                Hourly Occupancy & Energy Demand Curve (24h)
              </h3>
              <p className="text-xs text-slate-400">XGBoost ML predicted curve vs historical baseline</p>
            </div>
            <button
              onClick={() => onNavigate('predictions')}
              className="text-xs text-blue-400 hover:underline"
            >
              View ML Pipeline →
            </button>
          </div>

          <div className="h-56 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={occupancyPredictions} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={10} minTickGap={36} tickMargin={8} />
                <YAxis yAxisId="left" stroke="#3b82f6" fontSize={10} tickFormatter={(v) => `${v}%`} width={38} />
                <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" fontSize={10} tickFormatter={(v) => `${v}`} width={44} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Area yAxisId="left" type="monotone" dataKey="predictedOccupancy" name="Predicted Occupancy %" stroke="#3b82f6" fillOpacity={1} fill="url(#colorOcc)" />
                <Area yAxisId="right" type="monotone" dataKey="predictedEnergy" name="Predicted Energy (kW)" stroke="#f59e0b" fillOpacity={1} fill="url(#colorEnergy)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Energy Consumption by Building Bar Chart */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">Energy Draw by Building</h3>
            <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">Rate (kW)</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buildingEnergyData} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                <XAxis type="number" stroke="#64748b" fontSize={10} />
                <YAxis type="category" dataKey="name" stroke="#cbd5e1" fontSize={10} width={84} interval={0} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="energy" name="Rate (kW)" radius={[0, 4, 4, 0]}>
                  {buildingEnergyData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.energy > 350 ? '#ef4444' : entry.energy > 200 ? '#f59e0b' : '#3b82f6'}
                      onClick={() => {
                        onSelectBuilding(entry.building);
                        onNavigate('digital-twin');
                      }}
                      className="cursor-pointer hover:opacity-80 transition-opacity"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Buildings Live Status Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Live Campus Facilities Matrix</h3>
          <button
            onClick={() => onNavigate('digital-twin')}
            className="text-xs text-blue-400 hover:underline"
          >
            Explore in 3D →
          </button>
        </div>

        {buildings.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
            <Building2 className="w-9 h-9 text-blue-400 mx-auto" />
            <h4 className="text-sm font-bold text-white">No Campus Buildings Added Yet</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Enter your college&apos;s academic blocks, labs, hostels, or import them from CSV in Campus Data Studio to visualize live telemetry and 3D analytics.
            </p>
            <button
              onClick={() => onNavigate('campus-setup')}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
            >
              Add College Buildings
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {buildings.map((b) => (
              <div
                key={b.id}
                onClick={() => {
                  onSelectBuilding(b);
                  onNavigate('digital-twin');
                }}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-blue-500/50 cursor-pointer transition-all space-y-3 group min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-blue-400 group-hover:text-blue-300 whitespace-nowrap">
                    {b.code}
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase whitespace-nowrap shrink-0 ${
                    b.status === 'critical' ? 'bg-red-950 text-red-400 border border-red-800' :
                    b.status === 'energy_alert' ? 'bg-amber-950 text-amber-400 border border-amber-800' :
                    b.status === 'high_occupancy' ? 'bg-amber-950 text-amber-300' :
                    'bg-emerald-950 text-emerald-400'
                  }`}>
                    {b.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-slate-100 truncate">{b.name}</h4>
                  <p className="text-[11px] text-slate-400 truncate">{b.type}</p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-800/80 text-[11px] font-mono tabular-nums">
                  <div className="min-w-0">
                    <div className="text-slate-500 text-[10px]">Occ.</div>
                    <div className="text-slate-200 truncate">{b.currentOccupancy}/{b.capacity}</div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-slate-500 text-[10px]">Energy</div>
                    <div className="text-amber-400 truncate">{b.energyConsumptionKwh}kW</div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-slate-500 text-[10px]">Temp</div>
                    <div className="text-slate-200 truncate">{b.temperatureCelsius}°C</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
