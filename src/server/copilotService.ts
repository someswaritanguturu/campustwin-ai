import { GoogleGenAI } from '@google/genai';
import { INITIAL_BUILDINGS, INITIAL_ROOMS, INITIAL_EQUIPMENT, INITIAL_ALERTS } from '../data/initialData';

let aiClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY missing in environment variables');
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

export async function processCopilotQuery(prompt: string, stateContext?: any): Promise<{
  text: string;
  suggestedActions?: { label: string; action: string; targetId?: string }[];
  dataSummary?: Record<string, any>;
}> {
  const ai = getGenAI();

  const buildings = stateContext?.buildings || INITIAL_BUILDINGS;
  const rooms = stateContext?.rooms || INITIAL_ROOMS;
  const alerts = stateContext?.alerts || INITIAL_ALERTS;
  const equipment = stateContext?.equipment || INITIAL_EQUIPMENT;
  const campusProfile = stateContext?.campusProfile || null;

  // Aggregate current live context from campus data
  const totalOccupancy = buildings.reduce((sum: number, b: any) => sum + (Number(b.currentOccupancy) || 0), 0);
  const totalCapacity = buildings.reduce((sum: number, b: any) => sum + (Number(b.capacity) || 0), 0);
  const totalEnergy = buildings.reduce((sum: number, b: any) => sum + (Number(b.energyConsumptionKwh) || 0), 0);
  const activeAlertsCount = alerts.filter((a: any) => a.status === 'active').length;
  const criticalEquipmentCount = equipment.filter((e: any) => e.status === 'critical' || e.status === 'at_risk').length;
  const occupancyPct = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;

  const contextData = {
    collegeCampus: campusProfile ? {
      collegeName: campusProfile.collegeName,
      collegeCode: campusProfile.collegeCode,
      city: campusProfile.city,
      studentPopulation: campusProfile.studentPopulation,
      electricityTariffInrPerKwh: campusProfile.electricityTariffInr,
      co2FactorKgPerKwh: campusProfile.co2FactorKgPerKwh,
      solarCapacityKw: campusProfile.solarCapacityKw
    } : { collegeName: 'Demo Engineering Campus', collegeCode: 'DEMO' },
    campusOverview: {
      totalOccupancy,
      totalCapacity,
      occupancyPercentage: `${occupancyPct}%`,
      totalEnergyKw: Math.round(totalEnergy * 10) / 10,
      totalRoomsLogged: rooms.length,
      activeAlerts: activeAlertsCount,
      criticalEquipmentAtRisk: criticalEquipmentCount,
    },
    buildings: buildings.map((b: any) => ({
      name: b.name,
      code: b.code,
      id: b.id,
      occupancy: `${b.currentOccupancy}/${b.capacity}`,
      energyKw: b.energyConsumptionKwh,
      temp: `${b.temperatureCelsius}°C`,
      status: b.status
    })),
    activeAlerts: alerts.filter((a: any) => a.status === 'active').slice(0, 5).map((a: any) => ({
      title: a.title,
      severity: a.severity,
      location: a.buildingId,
      cause: a.cause
    })),
    equipmentAtRisk: equipment.filter((e: any) => e.status === 'at_risk' || e.status === 'critical').map((e: any) => ({
      name: e.name,
      risk: `${e.failureRiskPercent}%`,
      recommendedAction: e.recommendedAction
    }))
  };

  const systemInstruction = `You are "CampusTwin Copilot", an expert AI assistant embedded inside CampusTwin AI — a real-time smart campus digital twin system.
You answer user queries concisely, professionally, and accurately based ONLY on the current real-time campus data context provided below for ${contextData.collegeCampus.collegeName}.

CRITICAL RULES:
1. Ground every statement in the provided context data. Do not make up figures or fake stats.
2. If the answer cannot be answered with provided campus data (for instance, if buildings or rooms have not been entered yet), clearly state what information is unavailable and suggest adding it in Campus Data Studio.
3. Structure your response with clean bullet points and clear sections when explaining telemetry or recommendations.
4. Keep the tone helpful, technical, analytical, and professional.

CURRENT LIVE CAMPUS DATA CONTEXT:
${JSON.stringify(contextData, null, 2)}`;

  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction
      }
    });

    const responseText = response.text || 'No response received from model.';

    const topEnergyBuilding = [...buildings].sort((a: any, b: any) => b.energyConsumptionKwh - a.energyConsumptionKwh)[0];
    const firstBuilding = buildings[0];

    const suggestedActions = [];
    if (prompt.toLowerCase().includes('energy') || prompt.toLowerCase().includes('power') || prompt.toLowerCase().includes('lab')) {
      if (topEnergyBuilding) {
        suggestedActions.push({ label: `Focus ${topEnergyBuilding.code || topEnergyBuilding.name} 3D`, action: 'focus_building', targetId: topEnergyBuilding.id });
      }
      suggestedActions.push({ label: 'Open Simulation Lab', action: 'open_view', targetId: 'simulation' });
    }
    if (prompt.toLowerCase().includes('alert') || prompt.toLowerCase().includes('risk') || prompt.toLowerCase().includes('critical')) {
      suggestedActions.push({ label: 'Inspect Equipment Risk', action: 'open_view', targetId: 'maintenance' });
      suggestedActions.push({ label: 'View Active Alerts', action: 'open_view', targetId: 'alerts' });
    }
    if (suggestedActions.length === 0) {
      if (firstBuilding) {
        suggestedActions.push({ label: `View ${firstBuilding.code || firstBuilding.name} 3D`, action: 'focus_building', targetId: firstBuilding.id });
      } else {
        suggestedActions.push({ label: 'Open Campus Data Studio', action: 'open_view', targetId: 'campus-setup' });
      }
      suggestedActions.push({ label: 'Open Predictions', action: 'open_view', targetId: 'predictions' });
    }

    return {
      text: responseText,
      suggestedActions,
      dataSummary: contextData.campusOverview
    };
  } catch (err: any) {
    console.error('Gemini Copilot API error:', err);
    throw new Error(err.message || 'Failed to generate response from Gemini API');
  }
}
