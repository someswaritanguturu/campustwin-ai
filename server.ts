import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { INITIAL_BUILDINGS, INITIAL_ROOMS, INITIAL_EQUIPMENT, INITIAL_ALERTS, ML_MODELS_PERFORMANCE, OPTIMIZATION_RECOMMENDATIONS, DEFAULT_USER } from './src/data/initialData';
import { Building, Room, Equipment, Alert, SimulationParams } from './src/types';
import { generatePredictions, detectAnomalies, calculateEquipmentRisk, runSimulation } from './src/server/mlEngine';
import { processCopilotQuery } from './src/server/copilotService';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mutable In-Memory Database State
  let buildingsState: Building[] = JSON.parse(JSON.stringify(INITIAL_BUILDINGS));
  let roomsState: Room[] = JSON.parse(JSON.stringify(INITIAL_ROOMS));
  let equipmentState: Equipment[] = JSON.parse(JSON.stringify(INITIAL_EQUIPMENT)).map(calculateEquipmentRisk);
  let alertsState: Alert[] = JSON.parse(JSON.stringify(INITIAL_ALERTS));
  let systemMode: 'DEMO' | 'LIVE_ESP32' = 'DEMO';
  let telemetryHistory: any[] = [];

  // Live Telemetry Simulation Engine (Updates every 3 seconds)
  setInterval(() => {
    if (systemMode === 'DEMO') {
      const nowStr = new Date().toLocaleTimeString();

      buildingsState = buildingsState.map(b => {
        // Subtle realistic fluctuations
        const occDelta = Math.floor(Math.random() * 7) - 3;
        const newOcc = Math.max(10, Math.min(b.capacity, b.currentOccupancy + occDelta));
        const tempDelta = (Math.random() * 0.4 - 0.2);
        const newTemp = Math.round((b.temperatureCelsius + tempDelta) * 10) / 10;
        const energyDelta = (Math.random() * 4 - 2);
        const newEnergy = Math.max(20, Math.round((b.energyConsumptionKwh + energyDelta) * 10) / 10);

        return {
          ...b,
          currentOccupancy: newOcc,
          temperatureCelsius: newTemp,
          energyConsumptionKwh: newEnergy
        };
      });

      roomsState = roomsState.map(r => {
        const occDelta = Math.floor(Math.random() * 5) - 2;
        const newOcc = Math.max(0, Math.min(r.capacity, r.currentOccupancy + occDelta));
        const tempDelta = (Math.random() * 0.2 - 0.1);
        const newTemp = Math.round((r.temperature + tempDelta) * 10) / 10;
        const energyDelta = (Math.random() * 1.5 - 0.75);
        const newEnergy = Math.max(2, Math.round((r.energyUsageKw + energyDelta) * 10) / 10);

        const point = {
          timestamp: nowStr,
          buildingId: r.buildingId,
          roomId: r.id,
          temperature: newTemp,
          humidity: r.humidity,
          occupancy: newOcc,
          energyConsumptionKw: newEnergy,
          lightLevelLux: r.lightLevelLux,
          airQualityCo2: r.co2Level
        };

        telemetryHistory.push(point);
        if (telemetryHistory.length > 200) telemetryHistory.shift();

        return {
          ...r,
          currentOccupancy: newOcc,
          temperature: newTemp,
          energyUsageKw: newEnergy
        };
      });
    }
  }, 3000);

  // --- API ENDPOINTS ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', mode: systemMode, timestamp: new Date().toISOString() });
  });

  // Campus Summary
  app.get('/api/campus', (req, res) => {
    const totalOccupancy = buildingsState.reduce((acc, b) => acc + b.currentOccupancy, 0);
    const totalCapacity = buildingsState.reduce((acc, b) => acc + b.capacity, 0);
    const totalEnergy = buildingsState.reduce((acc, b) => acc + b.energyConsumptionKwh, 0);
    const co2KgToday = Math.round(totalEnergy * 0.82 * 12);
    const activeAlertsCount = alertsState.filter(a => a.status === 'active').length;
    const criticalEquipmentCount = equipmentState.filter(e => e.status === 'critical' || e.status === 'at_risk').length;

    res.json({
      totalOccupancy,
      totalCapacity,
      occupancyPercentage: Math.round((totalOccupancy / totalCapacity) * 100),
      totalEnergyKwhToday: Math.round(totalEnergy * 14.2),
      currentEnergyRateKw: Math.round(totalEnergy * 10) / 10,
      co2EmissionsKgToday: co2KgToday,
      activeAlertsCount,
      criticalEquipmentCount,
      estimatedCostInrToday: Math.round(totalEnergy * 14.2 * 8.5),
      mode: systemMode
    });
  });

  // Buildings
  app.get('/api/buildings', (req, res) => {
    res.json(buildingsState);
  });

  app.get('/api/buildings/:id', (req, res) => {
    const building = buildingsState.find(b => b.id === req.params.id);
    if (!building) return res.status(404).json({ error: 'Building not found' });
    const rooms = roomsState.filter(r => r.buildingId === req.params.id);
    const equipment = equipmentState.filter(e => e.buildingId === req.params.id);
    const alerts = alertsState.filter(a => a.buildingId === req.params.id);
    res.json({ building, rooms, equipment, alerts });
  });

  // Rooms
  app.get('/api/rooms', (req, res) => {
    res.json(roomsState);
  });

  app.get('/api/rooms/:id', (req, res) => {
    const room = roomsState.find(r => r.id === req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  });

  // Telemetry
  app.get('/api/telemetry/latest', (req, res) => {
    res.json({
      timestamp: new Date().toISOString(),
      mode: systemMode,
      recentPoints: telemetryHistory.slice(-20)
    });
  });

  // Equipment & Maintenance
  app.get('/api/equipment', (req, res) => {
    res.json(equipmentState);
  });

  app.get('/api/equipment/:id', (req, res) => {
    const eq = equipmentState.find(e => e.id === req.params.id);
    if (!eq) return res.status(404).json({ error: 'Equipment not found' });
    res.json(eq);
  });

  // Alerts
  app.get('/api/alerts', (req, res) => {
    res.json(alertsState);
  });

  app.post('/api/alerts/:id/resolve', (req, res) => {
    const alert = alertsState.find(a => a.id === req.params.id);
    if (alert) {
      alert.status = 'resolved';
      return res.json({ success: true, alert });
    }
    res.status(404).json({ error: 'Alert not found' });
  });

  // Predictions & ML Models
  app.get('/api/predictions/occupancy', (req, res) => {
    const { occupancyPredictions } = generatePredictions(24);
    res.json(occupancyPredictions);
  });

  app.get('/api/predictions/energy', (req, res) => {
    const { energyPredictions } = generatePredictions(24);
    res.json(energyPredictions);
  });

  app.get('/api/predictions/models', (req, res) => {
    res.json(ML_MODELS_PERFORMANCE);
  });

  // Simulation Lab
  app.post('/api/simulation', (req, res) => {
    const params: SimulationParams = req.body;
    if (!params || typeof params.studentPopulation !== 'number') {
      return res.status(400).json({ error: 'Invalid simulation parameters' });
    }
    const result = runSimulation(params);
    res.json(result);
  });

  // Optimization Engine
  app.get('/api/optimization', (req, res) => {
    res.json(OPTIMIZATION_RECOMMENDATIONS);
  });

  app.post('/api/optimization/apply', (req, res) => {
    const { id } = req.body;
    const recommendation = OPTIMIZATION_RECOMMENDATIONS.find(r => r.id === id);
    if (!recommendation) return res.status(404).json({ error: 'Recommendation not found' });

    // Apply effect to state
    if (recommendation.details.sourceRoom) {
      const sourceRoom = roomsState.find(r => r.name.toLowerCase().includes('a102') || r.id === 'a102');
      if (sourceRoom) {
        sourceRoom.energyUsageKw = Math.max(10, sourceRoom.energyUsageKw - 18.2);
        sourceRoom.temperature = 22.5;
      }
    }

    res.json({ success: true, message: `Applied optimization "${recommendation.title}"`, recommendation });
  });

  // Copilot AI Assistant
  app.post('/api/copilot', async (req, res) => {
    const { prompt, stateContext } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    try {
      const liveContext = {
        buildings: buildingsState,
        rooms: roomsState,
        equipment: equipmentState,
        alerts: alertsState,
        ...stateContext
      };
      const response = await processCopilotQuery(prompt, liveContext);
      res.json(response);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Copilot execution error' });
    }
  });

  // Settings & ESP32 Mode Toggle
  app.post('/api/settings/mode', (req, res) => {
    const { mode } = req.body;
    if (mode === 'DEMO' || mode === 'LIVE_ESP32') {
      systemMode = mode;
      return res.json({ success: true, mode: systemMode });
    }
    res.status(400).json({ error: 'Invalid mode' });
  });

  // ESP32 Hardware / MQTT Ingestion Endpoint
  app.post('/api/telemetry/ingest', (req, res) => {
    const { buildingId, roomId, temperature, humidity, occupancy, energyConsumptionKw, co2Level } = req.body;

    if (!buildingId || !roomId) {
      return res.status(400).json({ error: 'Missing required telemetry fields' });
    }

    const room = roomsState.find(r => r.id === roomId);
    if (room) {
      if (typeof temperature === 'number') room.temperature = temperature;
      if (typeof humidity === 'number') room.humidity = humidity;
      if (typeof occupancy === 'number') room.currentOccupancy = occupancy;
      if (typeof energyConsumptionKw === 'number') room.energyUsageKw = energyConsumptionKw;
      if (typeof co2Level === 'number') room.co2Level = co2Level;
    }

    // Run live anomaly detection on ingested point
    const anomalies = detectAnomalies([req.body]);
    if (anomalies.length > 0) {
      alertsState.unshift(...anomalies);
    }

    res.json({ success: true, ingestedAt: new Date().toISOString(), anomaliesCount: anomalies.length });
  });

  // Auth Routes
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    res.json({
      token: 'jwt_campustwin_secure_session_token_2026',
      user: {
        ...DEFAULT_USER,
        email
      }
    });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json(DEFAULT_USER);
  });

  // --- VITE / STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CampusTwin AI Engine] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
