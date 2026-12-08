import React, { useState } from 'react';
import { Building, Room, ViewOverlay, Alert, Equipment, CampusProfile } from '../types';
import { CampusScene } from './3d/CampusScene';
import {
  Layers,
  RotateCcw,
  Users,
  Zap,
  Thermometer,
  Wrench,
  Leaf,
  X,
  ChevronRight,
  Building2
} from 'lucide-react';

interface DigitalTwinViewProps {
  activeCampus?: CampusProfile | null;
  buildings: Building[];
  selectedBuilding: Building | null;
  onSelectBuilding: (building: Building | null) => void;
  rooms: Room[];
  alerts: Alert[];
  equipment: Equipment[];
  onNavigate: (view: string, targetId?: string) => void;
}

export const DigitalTwinView: React.FC<DigitalTwinViewProps> = ({
  activeCampus,
  buildings,
  selectedBuilding,
  onSelectBuilding,
  rooms,
  alerts,
  equipment,
  onNavigate
}) => {
  const tariff = activeCampus?.electricityTariffInr ?? 8.5;
  const [activeOverlay, setActiveOverlay] = useState<ViewOverlay>('occupancy');
  const [showFloorsMode, setShowFloorsMode] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'overview' | 'rooms' | 'equipment' | 'alerts'>('overview');

  const buildingRooms = selectedBuilding ? rooms.filter(r => r.buildingId === selectedBuilding.id) : [];
  const buildingEquipment = selectedBuilding ? equipment.filter(e => e.buildingId === selectedBuilding.id) : [];
  const buildingAlerts = selectedBuilding ? alerts.filter(a => a.buildingId === selectedBuilding.id) : [];

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] bg-slate-950 overflow-hidden flex flex-col">
      {/* 3D Top Control Overlay Bar */}
      <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pointer-events-none">
        {/* Visual Overlay Selector Controls (horizontally scrollable on mobile) */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-900/95 border border-slate-800/90 backdrop-blur-md shadow-2xl pointer-events-auto overflow-x-auto max-w-full">
          <span className="hidden sm:inline text-[11px] font-mono text-slate-400 px-2 uppercase font-semibold whitespace-nowrap">
            Overlay:
          </span>

          <button
            onClick={() => setActiveOverlay('occupancy')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeOverlay === 'occupancy' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-blue-300 shrink-0" />
            Occupancy
          </button>

          <button
            onClick={() => setActiveOverlay('energy')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeOverlay === 'energy' ? 'bg-amber-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            Energy
          </button>

          <button
            onClick={() => setActiveOverlay('temperature')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeOverlay === 'temperature' ? 'bg-cyan-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Thermometer className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            Temp
          </button>

          <button
            onClick={() => setActiveOverlay('equipment_health')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeOverlay === 'equipment_health' ? 'bg-purple-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-purple-300 shrink-0" />
            Equipment
          </button>

          <button
            onClick={() => setActiveOverlay('co2')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeOverlay === 'co2' ? 'bg-emerald-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Leaf className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            CO₂
          </button>
        </div>

        {/* Camera Presets & Floor Mode Toggle */}
        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          {selectedBuilding && (
            <button
              onClick={() => setShowFloorsMode(!showFloorsMode)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap backdrop-blur-md border shadow-lg transition-all ${
                showFloorsMode
                  ? 'bg-blue-600 border-blue-400 text-white'
                  : 'bg-slate-900/95 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              {showFloorsMode ? 'Collapse Floors' : 'Explode Floors 3D'}
            </button>
          )}

          <button
            onClick={() => {
              onSelectBuilding(null);
              setSelectedRoom(null);
              setShowFloorsMode(false);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/95 border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-semibold whitespace-nowrap backdrop-blur-md shadow-lg transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            Reset View
          </button>
        </div>
      </div>

      {/* Main 3D Canvas */}
      <div className="flex-1 w-full h-full relative">
        <CampusScene
          buildings={buildings}
          selectedBuilding={selectedBuilding}
          activeOverlay={activeOverlay}
          onSelectBuilding={(b) => {
            onSelectBuilding(b);
            setSelectedRoom(null);
          }}
          showFloorsMode={showFloorsMode}
          rooms={rooms}
          onSelectRoom={(r) => setSelectedRoom(r)}
        />
        {buildings.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="p-6 rounded-2xl bg-slate-900/95 border border-slate-800 max-w-sm text-center space-y-3 pointer-events-auto shadow-2xl backdrop-blur-md">
              <Building2 className="w-8 h-8 text-blue-400 mx-auto" />
              <h3 className="text-sm font-bold text-white">3D Campus Grid Ready</h3>
              <p className="text-xs text-slate-400">
                Add your college&apos;s buildings in Campus Data Studio to populate this interactive 3D digital twin.
              </p>
              <button
                onClick={() => onNavigate('campus-setup')}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Add Campus Buildings
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Color / Visual Overlay Legend */}
      <div className="hidden sm:block absolute bottom-4 left-4 z-20 pointer-events-auto max-w-[calc(100%-2rem)]">
        <div className="px-3.5 py-2.5 rounded-xl bg-slate-900/95 border border-slate-800 backdrop-blur-md shadow-2xl text-xs space-y-1.5">
          <div className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
            Status Legend ({activeOverlay.replace('_', ' ').toUpperCase()})
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono whitespace-nowrap">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
              <span className="text-slate-300">Normal</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0"></span>
              <span className="text-slate-300">High Occupancy</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0"></span>
              <span className="text-slate-300">Energy Alert</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0"></span>
              <span className="text-slate-300">Maintenance Risk</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0"></span>
              <span className="text-slate-300">Critical</span>
            </div>
          </div>
        </div>
      </div>

      {/* Building Slide-out Inspector Drawer (Bottom Sheet on Mobile, Right Drawer on Desktop) */}
      {selectedBuilding && (
        <div className="absolute inset-x-0 bottom-0 h-[56vh] sm:h-auto sm:inset-x-auto sm:top-16 sm:right-4 sm:bottom-4 sm:w-96 z-30 bg-slate-900/95 border border-slate-800/90 rounded-t-2xl sm:rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col text-slate-100 overflow-hidden">
          {/* Drawer Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/60">
                  {selectedBuilding.code}
                </span>
                <span className="text-[10px] font-mono uppercase text-slate-400">
                  {selectedBuilding.type}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-1">{selectedBuilding.name}</h3>
            </div>
            <button
              onClick={() => onSelectBuilding(null)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Navigation Tabs */}
          <div className="flex border-b border-slate-800 bg-slate-950/20 text-xs font-semibold">
            <button
              onClick={() => setInspectorTab('overview')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                inspectorTab === 'overview' ? 'border-blue-500 text-blue-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setInspectorTab('rooms')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                inspectorTab === 'rooms' ? 'border-blue-500 text-blue-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Rooms ({buildingRooms.length})
            </button>
            <button
              onClick={() => setInspectorTab('equipment')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                inspectorTab === 'equipment' ? 'border-blue-500 text-blue-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Equipment
            </button>
            <button
              onClick={() => setInspectorTab('alerts')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                inspectorTab === 'alerts' ? 'border-blue-500 text-blue-400 font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Alerts ({buildingAlerts.length})
            </button>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {inspectorTab === 'overview' && (
              <div className="space-y-4">
                {/* Real-time KPI Snapshot */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400">Current Occupancy</span>
                    <div className="text-lg font-bold font-mono text-white mt-0.5">
                      {selectedBuilding.currentOccupancy} / {selectedBuilding.capacity}
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-blue-500 h-full rounded-full"
                        style={{ width: `${selectedBuilding.capacity > 0 ? Math.min(100, (selectedBuilding.currentOccupancy / selectedBuilding.capacity) * 100) : 0}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400">Energy Draw Rate</span>
                    <div className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                      {selectedBuilding.energyConsumptionKwh} <span className="text-xs font-normal">kW</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Est. ₹{Math.round(selectedBuilding.energyConsumptionKwh * tariff).toLocaleString()}/hr
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400">Indoor Temp</span>
                    <div className="text-lg font-bold font-mono text-cyan-300 mt-0.5">
                      {selectedBuilding.temperatureCelsius}°C
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">Setpoint: 22.0°C</div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400">Air Quality CO₂</span>
                    <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
                      {selectedBuilding.co2Ppm} <span className="text-xs font-normal">ppm</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">Nominal Target &lt; 600</div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Quick AI Actions</span>
                  <button
                    onClick={() => onNavigate('copilot')}
                    className="w-full py-2 px-3 rounded-xl bg-blue-900/40 border border-blue-700/50 text-blue-300 hover:bg-blue-900/60 text-xs font-semibold flex items-center justify-between"
                  >
                    <span>Analyze {selectedBuilding.code} Energy with Copilot</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onNavigate('simulation')}
                    className="w-full py-2 px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 text-xs font-semibold flex items-center justify-between"
                  >
                    <span>Run What-If Simulation for this Facility</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {inspectorTab === 'rooms' && (
              <div className="space-y-2">
                {buildingRooms.length === 0 ? (
                  <p className="text-slate-400 py-4 text-center">No detailed room records for this building.</p>
                ) : (
                  buildingRooms.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedRoom(r)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        selectedRoom?.id === r.id
                          ? 'bg-blue-950/60 border-blue-500'
                          : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-100">{r.roomNumber} - {r.name}</span>
                        <span className="text-[10px] font-mono text-blue-400">{r.energyUsageKw}kW</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{r.currentActivity || 'Scheduled Activity'}</p>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-400">
                        <span>Occ: {r.currentOccupancy}/{r.capacity}</span>
                        <span>Temp: {r.temperature}°C</span>
                        <span>CO₂: {r.co2Level}ppm</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {inspectorTab === 'equipment' && (
              <div className="space-y-2">
                {buildingEquipment.length === 0 ? (
                  <p className="text-slate-400 py-4 text-center">No major mechanical equipment assigned.</p>
                ) : (
                  buildingEquipment.map((eq) => (
                    <div key={eq.id} className="p-3 rounded-xl bg-slate-950/40 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-slate-200">{eq.name}</span>
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded uppercase ${
                          eq.status === 'critical' ? 'bg-red-950 text-red-400' :
                          eq.status === 'at_risk' ? 'bg-purple-950 text-purple-400' :
                          'bg-emerald-950 text-emerald-400'
                        }`}>
                          Risk {eq.failureRiskPercent}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{eq.recommendedAction}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {inspectorTab === 'alerts' && (
              <div className="space-y-2">
                {buildingAlerts.length === 0 ? (
                  <p className="text-slate-400 py-4 text-center">No active alerts for this building.</p>
                ) : (
                  buildingAlerts.map((alt) => (
                    <div key={alt.id} className="p-3 rounded-xl bg-slate-950/40 border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between font-bold text-slate-200">
                        <span>{alt.title}</span>
                        <span className="text-[10px] font-mono text-red-400">{alt.severity}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">{alt.cause}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
