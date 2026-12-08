import { Building, Room, Equipment, Alert, PredictionDataPoint, MLPredictionModel, SimulationParams, SimulationResult, OptimizationRecommendation, User } from '../types';

const API_BASE = '/api';

export async function fetchCampusSummary() {
  const res = await fetch(`${API_BASE}/campus`);
  if (!res.ok) throw new Error('Failed to fetch campus summary');
  return res.json();
}

export async function fetchBuildings(): Promise<Building[]> {
  const res = await fetch(`${API_BASE}/buildings`);
  if (!res.ok) throw new Error('Failed to fetch buildings');
  return res.json();
}

export async function fetchBuildingDetails(id: string) {
  const res = await fetch(`${API_BASE}/buildings/${id}`);
  if (!res.ok) throw new Error('Failed to fetch building details');
  return res.json();
}

export async function fetchRooms(): Promise<Room[]> {
  const res = await fetch(`${API_BASE}/rooms`);
  if (!res.ok) throw new Error('Failed to fetch rooms');
  return res.json();
}

export async function fetchEquipment(): Promise<Equipment[]> {
  const res = await fetch(`${API_BASE}/equipment`);
  if (!res.ok) throw new Error('Failed to fetch equipment');
  return res.json();
}

export async function fetchAlerts(): Promise<Alert[]> {
  const res = await fetch(`${API_BASE}/alerts`);
  if (!res.ok) throw new Error('Failed to fetch alerts');
  return res.json();
}

export async function resolveAlert(id: string) {
  const res = await fetch(`${API_BASE}/alerts/${id}/resolve`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to resolve alert');
  return res.json();
}

export async function fetchOccupancyPredictions(): Promise<PredictionDataPoint[]> {
  const res = await fetch(`${API_BASE}/predictions/occupancy`);
  if (!res.ok) throw new Error('Failed to fetch occupancy predictions');
  return res.json();
}

export async function fetchEnergyPredictions(): Promise<PredictionDataPoint[]> {
  const res = await fetch(`${API_BASE}/predictions/energy`);
  if (!res.ok) throw new Error('Failed to fetch energy predictions');
  return res.json();
}

export async function fetchMLModels(): Promise<MLPredictionModel[]> {
  const res = await fetch(`${API_BASE}/predictions/models`);
  if (!res.ok) throw new Error('Failed to fetch ML models');
  return res.json();
}

export async function runSimulationScenario(params: SimulationParams): Promise<SimulationResult> {
  const res = await fetch(`${API_BASE}/simulation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  if (!res.ok) throw new Error('Failed to run simulation');
  return res.json();
}

export async function fetchOptimizations(): Promise<OptimizationRecommendation[]> {
  const res = await fetch(`${API_BASE}/optimization`);
  if (!res.ok) throw new Error('Failed to fetch optimizations');
  return res.json();
}

export async function applyOptimization(id: string) {
  const res = await fetch(`${API_BASE}/optimization/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  if (!res.ok) throw new Error('Failed to apply optimization');
  return res.json();
}

export async function queryCopilot(prompt: string, stateContext?: any) {
  const res = await fetch(`${API_BASE}/copilot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, stateContext })
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to send query to Copilot');
  }
  return res.json();
}

export async function updateSystemMode(mode: 'DEMO' | 'LIVE_ESP32') {
  const res = await fetch(`${API_BASE}/settings/mode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode })
  });
  if (!res.ok) throw new Error('Failed to update system mode');
  return res.json();
}

export async function ingestTelemetryPoint(data: any) {
  const res = await fetch(`${API_BASE}/telemetry/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error('Failed to ingest telemetry');
  return res.json();
}

export async function fetchCampusData() {
  try {
    const [buildings, rooms, equipment, alerts, occupancyPredictions, energyPredictions, mlModels, optimizations] = await Promise.all([
      fetchBuildings().catch(() => null),
      fetchRooms().catch(() => null),
      fetchEquipment().catch(() => null),
      fetchAlerts().catch(() => null),
      fetchOccupancyPredictions().catch(() => null),
      fetchEnergyPredictions().catch(() => null),
      fetchMLModels().catch(() => null),
      fetchOptimizations().catch(() => null)
    ]);

    return {
      buildings,
      rooms,
      equipment,
      alerts,
      occupancyPredictions,
      energyPredictions,
      mlModels,
      optimizations
    };
  } catch (err) {
    return null;
  }
}

export async function fetchExecutiveSummary() {
  try {
    const summary = await fetchCampusSummary();
    return summary;
  } catch (err) {
    return null;
  }
}
