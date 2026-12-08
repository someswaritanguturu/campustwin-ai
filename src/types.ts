export type BuildingId = string;

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';
export type AlertStatus = 'active' | 'investigating' | 'resolved';

export interface CampusProfile {
  id: string;
  ownerId: string;
  collegeName: string;
  collegeCode: string;
  city: string;
  electricityTariffInr: number;
  co2FactorKgPerKwh: number;
  solarCapacityKw: number;
  studentPopulation: number;
}

export interface Building {
  id: BuildingId;
  campusId?: string;
  ownerId?: string;
  name: string;
  code: string;
  type: string;
  floorsCount: number;
  totalRooms: number;
  capacity: number;
  currentOccupancy: number;
  energyConsumptionKwh: number; // current hourly rate (kW)
  temperatureCelsius: number;
  co2Ppm: number;
  status: 'normal' | 'high_occupancy' | 'energy_alert' | 'maintenance_risk' | 'critical';
  position: [number, number, number]; // [x, y, z] in 3D
  size: [number, number, number]; // [width, height, depth]
  color: string;
}

export interface Room {
  id: string;
  campusId?: string;
  ownerId?: string;
  buildingId: BuildingId;
  floor: number;
  roomNumber: string;
  name: string;
  type: 'classroom' | 'lab' | 'lecture_hall' | 'office' | 'cafeteria_hall' | 'study_area' | 'auditorium_hall';
  capacity: number;
  currentOccupancy: number;
  temperature: number;
  humidity: number;
  lightLevelLux: number;
  co2Level: number;
  energyUsageKw: number;
  equipmentStatus: 'optimal' | 'warning' | 'fault';
  currentActivity?: string;
  predictedOccupancyNextHour: number;
}

export interface TelemetryPoint {
  timestamp: string;
  buildingId: BuildingId;
  roomId: string;
  temperature: number;
  humidity: number;
  occupancy: number;
  energyConsumptionKw: number;
  lightLevelLux: number;
  airQualityCo2: number;
}

export interface Equipment {
  id: string;
  campusId?: string;
  ownerId?: string;
  name: string;
  buildingId: BuildingId;
  location: string;
  type: 'HVAC_Chiller' | 'Air_Handler' | 'Elevator' | 'Solar_Inverter' | 'Water_Pump' | 'Server_CRAC' | 'Backup_Generator';
  installDate: string;
  runtimeHours: number;
  healthScore: number; // 0 - 100
  failureRiskPercent: number; // 0 - 100
  lastMaintenance: string;
  nextScheduledMaintenance: string;
  temperature: number;
  vibrationMmS: number;
  powerKw: number;
  status: 'healthy' | 'at_risk' | 'critical' | 'serviced';
  recommendedAction: string;
}

export interface Alert {
  id: string;
  campusId?: string;
  ownerId?: string;
  buildingId: BuildingId;
  roomId?: string;
  title: string;
  severity: AlertSeverity;
  status: AlertStatus;
  timestamp: string;
  metric: string;
  observedValue: string;
  expectedValue: string;
  cause: string;
  recommendedAction: string;
}

export interface MLPredictionModel {
  modelName: string;
  algorithm: string;
  mae: number;
  rmse: number;
  r2Score: number;
  trainingTimeMs: number;
  lastTrained: string;
}

export interface PredictionDataPoint {
  timeLabel: string;
  actualOccupancy?: number;
  predictedOccupancy: number;
  actualEnergy?: number;
  predictedEnergy: number;
  lowerBound?: number;
  upperBound?: number;
}

export interface SimulationParams {
  studentPopulation: number;
  operatingHoursStart: number; // 8 = 08:00
  operatingHoursEnd: number; // 20 = 20:00
  hvacSetpointCelsius: number; // 22 - 26
  solarCapacityKw: number;
  activeClassroomsPercent: number;
  smartLightingEnabled: boolean;
  weekendAccessAllowed: boolean;
  electricityTariffInr?: number;
  co2FactorKgPerKwh?: number;
}

export interface SimulationResult {
  scenarioName: string;
  timestamp: string;
  baselineEnergyKwh: number;
  simulatedEnergyKwh: number;
  energySavedKwh: number;
  energySavingsPercent: number;
  baselineCostInr: number;
  simulatedCostInr: number;
  costSavedInr: number;
  baselineCo2Kg: number;
  simulatedCo2Kg: number;
  co2SavedKg: number;
  averageOccupancyPercent: number;
  peakDemandKw: number;
}

export interface OptimizationRecommendation {
  id: string;
  title: string;
  category: 'Room Reallocation' | 'HVAC Schedule' | 'Lighting Control' | 'Solar Utilization';
  description: string;
  impactEnergyPercent: number;
  impactCostMonthlyInr: number;
  impactCo2Percent: number;
  actionType: 'reschedule' | 'setpoint_adjust' | 'load_shift';
  details: {
    sourceRoom?: string;
    targetRoom?: string;
    originalTime?: string;
    optimizedTime?: string;
    expectedEnergyDropKw?: number;
  };
}

export type UserRole = 'ADMIN' | 'FACILITY_MANAGER' | 'ANALYST' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string;
}

export interface ExecutiveSummary {
  totalOccupancy: number;
  totalCapacity: number;
  capacity?: number;
  occupancyPercentage: number;
  totalEnergyKwhToday: number;
  currentEnergyRateKw: number;
  co2EmissionsKgToday: number;
  co2PpmAverage?: number;
  averageIndoorTemperature?: number;
  activeAlertsCount: number;
  criticalAlertsCount?: number;
  criticalEquipmentCount?: number;
  atRiskEquipmentCount?: number;
  estimatedCostInrToday?: number;
  electricityTariffInr?: number;
  co2FactorKgPerKwh?: number;
  solarGenerationKw?: number;
  mode?: 'DEMO' | 'LIVE_ESP32';
}

export type ViewOverlay = 'none' | 'occupancy' | 'energy' | 'temperature' | 'equipment_health' | 'co2';
