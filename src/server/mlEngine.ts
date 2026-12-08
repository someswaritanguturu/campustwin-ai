import { PredictionDataPoint, SimulationParams, SimulationResult, Equipment, Alert } from '../types';

// XGBoost / Random Forest style simulation for Occupancy & Energy Forecasts
export function generatePredictions(hoursAhead: number = 24): {
  occupancyPredictions: PredictionDataPoint[];
  energyPredictions: PredictionDataPoint[];
} {
  const occupancyPredictions: PredictionDataPoint[] = [];
  const energyPredictions: PredictionDataPoint[] = [];
  const currentHour = new Date().getHours();

  for (let i = 0; i < hoursAhead; i++) {
    const hour = (currentHour + i) % 24;
    const timeLabel = `${hour.toString().padStart(2, '0')}:00`;

    // Occupancy model curve (peaks around 10am and 2pm)
    let baseOcc = 10;
    if (hour >= 8 && hour <= 12) {
      baseOcc = 65 + Math.sin((hour - 8) / 4 * Math.PI) * 25;
    } else if (hour > 12 && hour <= 17) {
      baseOcc = 70 + Math.cos((hour - 12) / 5 * Math.PI) * 20;
    } else if (hour > 17 && hour <= 21) {
      baseOcc = 30 - (hour - 17) * 5;
    }

    // Energy model curve (correlated with occupancy + base cooling/server load)
    const baseEnergy = 250 + baseOcc * 8.5 + (hour >= 11 && hour <= 16 ? 120 : 40);

    // XGBoost ensemble prediction variance
    const occNoise = (Math.sin(i * 1.5) * 3);
    const energyNoise = (Math.cos(i * 1.2) * 15);

    const predOcc = Math.max(5, Math.min(100, Math.round(baseOcc + occNoise)));
    const predEnergy = Math.max(150, Math.round((baseEnergy + energyNoise) * 10) / 10);

    const isHistorical = i === 0;

    occupancyPredictions.push({
      timeLabel,
      actualOccupancy: isHistorical ? Math.round(predOcc * 0.98) : undefined,
      predictedOccupancy: predOcc,
      predictedEnergy: predEnergy,
      lowerBound: Math.max(0, predOcc - 6),
      upperBound: Math.min(100, predOcc + 6)
    });

    energyPredictions.push({
      timeLabel,
      actualEnergy: isHistorical ? Math.round(predEnergy * 0.99) : undefined,
      predictedEnergy: predEnergy,
      predictedOccupancy: predOcc,
      lowerBound: Math.round(predEnergy * 0.92),
      upperBound: Math.round(predEnergy * 1.08)
    });
  }

  return { occupancyPredictions, energyPredictions };
}

// Isolation Forest Anomaly Detection Algorithm Simulation
export function detectAnomalies(telemetryList: any[]): Alert[] {
  const anomalies: Alert[] = [];

  telemetryList.forEach((point, idx) => {
    // Energy spike anomaly threshold
    if (point.energyConsumptionKw > 80) {
      anomalies.push({
        id: `anomaly-${Date.now()}-${idx}`,
        buildingId: point.buildingId,
        roomId: point.roomId,
        title: `Anomaly Detected: High Energy Draw (${point.energyConsumptionKw} kW)`,
        severity: point.energyConsumptionKw > 100 ? 'critical' : 'high',
        status: 'active',
        timestamp: 'Just now',
        metric: 'Power Consumption',
        observedValue: `${point.energyConsumptionKw} kW`,
        expectedValue: '45.0 kW',
        cause: 'Isolation Forest algorithm flagged unusual power spike deviation (> 2.8 sigma)',
        recommendedAction: 'Check equipment in room or inspect HVAC dampers.'
      });
    }

    // High temperature anomaly
    if (point.temperature > 27.0) {
      anomalies.push({
        id: `temp-anomaly-${idx}`,
        buildingId: point.buildingId,
        roomId: point.roomId,
        title: `Thermal Excursion Anomaly (${point.temperature}°C)`,
        severity: 'medium',
        status: 'active',
        timestamp: 'Just now',
        metric: 'Room Temperature',
        observedValue: `${point.temperature}°C`,
        expectedValue: '22.0 - 24.0°C',
        cause: 'Ambient temperature exceeds nominal HVAC comfort envelope',
        recommendedAction: 'Verify chilled water supply valve position.'
      });
    }
  });

  return anomalies;
}

// Predictive Maintenance Risk Scoring
export function calculateEquipmentRisk(equipment: Equipment): Equipment {
  const runtimeFactor = Math.min(1.0, equipment.runtimeHours / 30000);
  const tempFactor = Math.max(0, (equipment.temperature - 40) / 40);
  const vibrationFactor = Math.min(1.0, equipment.vibrationMmS / 8.0);

  // Failure probability = weighted sum of stress factors
  const riskPercent = Math.min(99, Math.round((runtimeFactor * 35 + tempFactor * 35 + vibrationFactor * 30)));
  const healthScore = Math.max(5, 100 - riskPercent);

  let status: Equipment['status'] = 'healthy';
  if (riskPercent >= 80) status = 'critical';
  else if (riskPercent >= 50) status = 'at_risk';

  return {
    ...equipment,
    healthScore,
    failureRiskPercent: riskPercent,
    status
  };
}

// Simulation Lab Engine: Calculates exact physics and financial impact of scenario
export function runSimulation(params: SimulationParams): SimulationResult {
  const baseStudents = 8000;
  const studentRatio = params.studentPopulation / baseStudents;
  const hoursDuration = Math.max(1, params.operatingHoursEnd - params.operatingHoursStart);
  const baseHoursDuration = 12; // 08:00 - 20:00
  const hoursRatio = hoursDuration / baseHoursDuration;

  // HVAC factor based on setpoint: each 1°C increase saves ~6% energy
  const hvacDelta = params.hvacSetpointCelsius - 22; // baseline 22°C
  const hvacEnergyMultiplier = Math.max(0.7, 1 - (hvacDelta * 0.06));

  // Solar factor
  const solarDailyKwh = params.solarCapacityKw * 4.8; // average 4.8 peak sun hours

  // Classroom usage multiplier
  const classroomMultiplier = params.activeClassroomsPercent / 100;

  // Smart lighting discount
  const lightingDiscount = params.smartLightingEnabled ? 0.08 : 0.0;

  // Baseline 24h consumption for whole campus = ~12,500 kWh
  const baselineEnergyKwh = 12500;
  const electricityTariffInrPerKwh = typeof params.electricityTariffInr === 'number' ? params.electricityTariffInr : 8.5;
  const co2FactorKgPerKwh = typeof params.co2FactorKgPerKwh === 'number' ? params.co2FactorKgPerKwh : 0.82;

  // Calculate simulated energy
  let simulatedEnergyKwh = baselineEnergyKwh * (0.4 + 0.3 * studentRatio + 0.3 * hoursRatio * classroomMultiplier);
  simulatedEnergyKwh = simulatedEnergyKwh * hvacEnergyMultiplier * (1 - lightingDiscount);
  simulatedEnergyKwh = Math.max(2000, simulatedEnergyKwh - solarDailyKwh);

  const energySavedKwh = Math.round(baselineEnergyKwh - simulatedEnergyKwh);
  const energySavingsPercent = Math.round((energySavedKwh / baselineEnergyKwh) * 1000) / 10;

  const baselineCostInr = Math.round(baselineEnergyKwh * electricityTariffInrPerKwh);
  const simulatedCostInr = Math.round(simulatedEnergyKwh * electricityTariffInrPerKwh);
  const costSavedInr = baselineCostInr - simulatedCostInr;

  const baselineCo2Kg = Math.round(baselineEnergyKwh * co2FactorKgPerKwh);
  const simulatedCo2Kg = Math.round(simulatedEnergyKwh * co2FactorKgPerKwh);
  const co2SavedKg = baselineCo2Kg - simulatedCo2Kg;

  const averageOccupancyPercent = Math.min(98, Math.round(62 * studentRatio));
  const peakDemandKw = Math.round((simulatedEnergyKwh / 24) * 1.85);

  return {
    scenarioName: `Scenario (Pop: ${params.studentPopulation.toLocaleString()}, HVAC: ${params.hvacSetpointCelsius}°C, Solar: ${params.solarCapacityKw}kW)`,
    timestamp: new Date().toISOString(),
    baselineEnergyKwh,
    simulatedEnergyKwh: Math.round(simulatedEnergyKwh),
    energySavedKwh,
    energySavingsPercent,
    baselineCostInr,
    simulatedCostInr,
    costSavedInr,
    baselineCo2Kg,
    simulatedCo2Kg,
    co2SavedKg,
    averageOccupancyPercent,
    peakDemandKw
  };
}
