import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import { Building, ViewOverlay, Room } from '../../types';
import { AlertTriangle, Zap, Users, Thermometer, ShieldAlert } from 'lucide-react';

interface BuildingMeshProps {
  building: Building;
  isSelected: boolean;
  activeOverlay: ViewOverlay;
  onSelect: (building: Building) => void;
  showFloorsMode?: boolean;
  rooms?: Room[];
  onSelectRoom?: (room: Room) => void;
}

export const BuildingMesh: React.FC<BuildingMeshProps> = ({
  building,
  isSelected,
  activeOverlay,
  onSelect,
  showFloorsMode,
  rooms = [],
  onSelectRoom
}) => {
  const [hovered, setHovered] = useState(false);

  // Dynamic visual overlay color determination
  const getOverlayColor = () => {
    if (activeOverlay === 'occupancy') {
      const ratio = building.capacity > 0 ? building.currentOccupancy / building.capacity : 0;
      if (ratio > 0.8) return '#ef4444'; // Red
      if (ratio > 0.5) return '#f59e0b'; // Amber
      return '#10b981'; // Green
    }
    if (activeOverlay === 'energy') {
      if (building.energyConsumptionKwh > 300) return '#f97316'; // Orange
      if (building.energyConsumptionKwh > 200) return '#eab308'; // Yellow
      return '#3b82f6'; // Blue
    }
    if (activeOverlay === 'temperature') {
      if (building.temperatureCelsius > 24.5) return '#ef4444';
      if (building.temperatureCelsius > 23.5) return '#f59e0b';
      return '#06b6d4';
    }
    if (activeOverlay === 'equipment_health') {
      if (building.status === 'maintenance_risk' || building.status === 'energy_alert') return '#8b5cf6';
      if (building.status === 'critical') return '#dc2626';
      return '#10b981';
    }
    if (activeOverlay === 'co2') {
      if (building.co2Ppm > 750) return '#dc2626';
      if (building.co2Ppm > 600) return '#f59e0b';
      return '#10b981';
    }

    // Default status colors
    switch (building.status) {
      case 'critical': return '#ef4444';
      case 'energy_alert': return '#f97316';
      case 'high_occupancy': return '#f59e0b';
      case 'maintenance_risk': return '#a855f7';
      default: return building.color;
    }
  };

  const meshColor = getOverlayColor();
  const opacity = hovered || isSelected ? 0.95 : 0.85;

  // Selected or alert pulse scale
  const isAlert = building.status === 'critical' || building.status === 'energy_alert';

  return (
    <group position={building.position}>
      {/* Primary Building Box / Structure */}
      {!showFloorsMode ? (
        <mesh
          position={[0, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(building);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
        >
          <boxGeometry args={building.size} />
          <meshStandardMaterial
            color={meshColor}
            transparent
            opacity={opacity}
            roughness={0.2}
            metalness={0.1}
            wireframe={hovered}
          />
        </mesh>
      ) : (
        /* Exploded Floor Breakdown View */
        <group>
          {Array.from({ length: building.floorsCount }).map((_, floorIdx) => {
            const floorHeight = building.size[1] / building.floorsCount;
            const yPos = (floorIdx - (building.floorsCount - 1) / 2) * (floorHeight + 1.5);
            const floorRooms = rooms.filter(r => r.buildingId === building.id && r.floor === floorIdx + 1);

            return (
              <group key={floorIdx} position={[0, yPos, 0]}>
                <mesh
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(building);
                  }}
                >
                  <boxGeometry args={[building.size[0], floorHeight * 0.8, building.size[2]]} />
                  <meshStandardMaterial
                    color={meshColor}
                    transparent
                    opacity={0.75}
                    roughness={0.3}
                  />
                </mesh>

                {/* Floor Label */}
                <Html position={[building.size[0] / 2 + 1.2, 0, 0]} center zIndexRange={[50, 0]}>
                  <div className="bg-slate-900/95 text-white text-[11px] font-mono px-2.5 py-1 rounded-md shadow-lg border border-slate-700 whitespace-nowrap pointer-events-auto">
                    F{floorIdx + 1} · {floorRooms.length} rooms
                  </div>
                </Html>
              </group>
            );
          })}
        </group>
      )}

      {/* Building Base Shadow Pad */}
      <mesh position={[0, -building.size[1] / 2 - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[building.size[0] + 0.8, building.size[2] + 0.8]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.4} />
      </mesh>

      {/* 3D Label Badge attached to building roof (hidden during exploded floor view to prevent overlap) */}
      {!showFloorsMode && (
        <Html
          position={[0, building.size[1] / 2 + 1.2, 0]}
          center
          zIndexRange={[40, 0]}
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              onSelect(building);
            }}
            className={`cursor-pointer transition-transform duration-150 whitespace-nowrap ${
              isSelected ? 'scale-105 ring-2 ring-blue-400 rounded-lg' : 'hover:scale-105'
            }`}
          >
            <div className={`px-2.5 py-1 rounded-lg shadow-xl backdrop-blur-md border text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap ${
              isAlert
                ? 'bg-red-950/95 border-red-500/70 text-red-100'
                : isSelected
                ? 'bg-blue-900/95 border-blue-400 text-blue-100'
                : 'bg-slate-900/90 border-slate-700/90 text-slate-100'
            }`}>
              {building.status === 'critical' && <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" />}
              {building.status === 'energy_alert' && <Zap className="w-3 h-3 text-amber-400 shrink-0" />}
              {building.status === 'high_occupancy' && <Users className="w-3 h-3 text-amber-400 shrink-0" />}
              {building.status === 'maintenance_risk' && <ShieldAlert className="w-3 h-3 text-purple-400 shrink-0" />}

              <span className="font-mono font-bold">{building.code}</span>

              <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                {activeOverlay === 'occupancy' && `${building.capacity > 0 ? Math.round((building.currentOccupancy / building.capacity) * 100) : 0}%`}
                {activeOverlay === 'energy' && `${building.energyConsumptionKwh}kW`}
                {activeOverlay === 'temperature' && `${building.temperatureCelsius}°C`}
                {activeOverlay === 'equipment_health' && (
                  building.status === 'critical' ? 'CRIT' :
                  building.status === 'maintenance_risk' || building.status === 'energy_alert' ? 'RISK' : 'OK'
                )}
                {activeOverlay === 'co2' && `${building.co2Ppm}ppm`}
                {activeOverlay === 'none' && `${building.currentOccupancy}p`}
              </span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
