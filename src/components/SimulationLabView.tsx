import React, { useState, useEffect } from 'react';
import { SimulationParams, SimulationResult, CampusProfile } from '../types';
import { runSimulationScenario } from '../services/api';
import { FlaskConical, Play, Zap, Leaf, IndianRupee } from 'lucide-react';

interface SimulationLabViewProps {
  activeCampus?: CampusProfile | null;
}

export const SimulationLabView: React.FC<SimulationLabViewProps> = ({ activeCampus }) => {
  const [params, setParams] = useState<SimulationParams>({
    studentPopulation: activeCampus?.studentPopulation || 8000,
    operatingHoursStart: 8,
    operatingHoursEnd: 20,
    hvacSetpointCelsius: 24,
    solarCapacityKw: activeCampus?.solarCapacityKw ?? 100,
    activeClassroomsPercent: 80,
    smartLightingEnabled: true,
    weekendAccessAllowed: false,
    electricityTariffInr: activeCampus?.electricityTariffInr ?? 8.5,
    co2FactorKgPerKwh: activeCampus?.co2FactorKgPerKwh ?? 0.82
  });

  useEffect(() => {
    if (activeCampus) {
      setParams(prev => ({
        ...prev,
        studentPopulation: activeCampus.studentPopulation || prev.studentPopulation,
        solarCapacityKw: activeCampus.solarCapacityKw ?? prev.solarCapacityKw,
        electricityTariffInr: activeCampus.electricityTariffInr ?? 8.5,
        co2FactorKgPerKwh: activeCampus.co2FactorKgPerKwh ?? 0.82
      }));
    }
  }, [activeCampus?.id]);

  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<SimulationResult[]>([]);

  const handleRunSimulation = async () => {
    setLoading(true);
    try {
      const res = await runSimulationScenario(params);
      setSimulationResult(res);
      setHistory(prev => [res, ...prev]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-indigo-400" />
            Campus What-If Simulation Laboratory
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Simulate operational shifts, population expansions, HVAC temperature adjustments, and solar microgrid additions
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Simulation Parameter Controls Drawer */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono text-slate-400">
            Scenario Parameters
          </h3>

          {/* Student Population Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300">Student Population</span>
              <span className="text-blue-400 font-mono font-bold">{params.studentPopulation.toLocaleString()} students</span>
            </div>
            <input
              type="range"
              min="2000"
              max="15000"
              step="500"
              value={params.studentPopulation}
              onChange={(e) => setParams({ ...params, studentPopulation: Number(e.target.value) })}
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>

          {/* HVAC Temperature Setpoint */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300">HVAC Temperature Setpoint</span>
              <span className="text-cyan-400 font-mono font-bold">{params.hvacSetpointCelsius}°C</span>
            </div>
            <input
              type="range"
              min="20"
              max="26"
              step="0.5"
              value={params.hvacSetpointCelsius}
              onChange={(e) => setParams({ ...params, hvacSetpointCelsius: Number(e.target.value) })}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <p className="text-[10px] text-slate-400">+1°C increase saves ~6% total cooling power</p>
          </div>

          {/* Solar Capacity Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300">Rooftop Solar PV Array</span>
              <span className="text-amber-400 font-mono font-bold">{params.solarCapacityKw} kW</span>
            </div>
            <input
              type="range"
              min="0"
              max="500"
              step="25"
              value={params.solarCapacityKw}
              onChange={(e) => setParams({ ...params, solarCapacityKw: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Active Classrooms Percentage */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300">Active Classroom Utilization</span>
              <span className="text-indigo-400 font-mono font-bold">{params.activeClassroomsPercent}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="100"
              step="5"
              value={params.activeClassroomsPercent}
              onChange={(e) => setParams({ ...params, activeClassroomsPercent: Number(e.target.value) })}
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-3 border-t border-slate-800 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300 font-medium">Smart Automated Lighting Control</span>
              <input
                type="checkbox"
                checked={params.smartLightingEnabled}
                onChange={(e) => setParams({ ...params, smartLightingEnabled: e.target.checked })}
                className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
              />
            </label>
          </div>

          {/* Run Button */}
          <button
            onClick={handleRunSimulation}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            {loading ? 'Calculating Physics & Financial Model...' : 'RUN WHAT-IF SIMULATION'}
          </button>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-2 space-y-6">
          {!simulationResult ? (
            <div className="p-12 text-center bg-slate-900 rounded-2xl border border-slate-800 text-slate-400 space-y-3">
              <FlaskConical className="w-10 h-10 text-indigo-400 mx-auto animate-pulse" />
              <h3 className="text-sm font-bold text-slate-200">No Simulation Executed Yet</h3>
              <p className="text-xs max-w-sm mx-auto">
                Adjust parameters on the left and click "RUN WHAT-IF SIMULATION" to calculate predicted energy, cost savings, and CO₂ reduction.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Comparison Header */}
              <div className="p-5 rounded-2xl bg-indigo-950/40 border border-indigo-800/60 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase">Simulation Results</span>
                  <h3 className="text-base font-bold text-white">{simulationResult.scenarioName}</h3>
                </div>
                <div className="text-right font-mono">
                  <span className="text-2xl font-bold text-emerald-400">
                    -{simulationResult.energySavingsPercent}%
                  </span>
                  <p className="text-[10px] text-slate-400">Energy Reduction</p>
                </div>
              </div>

              {/* Side-by-Side Baseline vs Simulated Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Energy Comparison */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Daily Energy</span>
                    <Zap className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400 line-through font-mono">
                      Baseline: {simulationResult.baselineEnergyKwh.toLocaleString()} kWh
                    </div>
                    <div className="text-xl font-bold font-mono text-emerald-400">
                      {simulationResult.simulatedEnergyKwh.toLocaleString()} kWh
                    </div>
                  </div>
                  <p className="text-[10px] text-emerald-400 font-mono font-bold">
                    Saved: {simulationResult.energySavedKwh.toLocaleString()} kWh/day
                  </p>
                </div>

                {/* Financial Cost Comparison */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Daily Cost</span>
                    <IndianRupee className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400 line-through font-mono">
                      Baseline: ₹{simulationResult.baselineCostInr.toLocaleString()}
                    </div>
                    <div className="text-xl font-bold font-mono text-emerald-400">
                      ₹{simulationResult.simulatedCostInr.toLocaleString()}
                    </div>
                  </div>
                  <p className="text-[10px] text-emerald-400 font-mono font-bold">
                    Saved: ₹{simulationResult.costSavedInr.toLocaleString()}/day
                  </p>
                </div>

                {/* Carbon Comparison */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Daily CO₂ Emissions</span>
                    <Leaf className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400 line-through font-mono">
                      Baseline: {simulationResult.baselineCo2Kg.toLocaleString()} kg
                    </div>
                    <div className="text-xl font-bold font-mono text-emerald-400">
                      {simulationResult.simulatedCo2Kg.toLocaleString()} kg
                    </div>
                  </div>
                  <p className="text-[10px] text-emerald-400 font-mono font-bold">
                    Avoided: {simulationResult.co2SavedKg.toLocaleString()} kg CO₂
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
