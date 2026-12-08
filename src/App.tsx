import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, limit, onSnapshot } from 'firebase/firestore';
import {
  Building,
  Room,
  Alert,
  Equipment,
  PredictionDataPoint,
  MLPredictionModel,
  OptimizationRecommendation,
  User,
  ExecutiveSummary,
  CampusProfile
} from './types';
import {
  INITIAL_BUILDINGS,
  INITIAL_ROOMS,
  INITIAL_ALERTS,
  INITIAL_EQUIPMENT,
  ML_MODELS_PERFORMANCE,
  OPTIMIZATION_RECOMMENDATIONS,
  DEFAULT_USER
} from './data/initialData';
import {
  fetchCampusData,
  fetchExecutiveSummary,
  fetchOccupancyPredictions,
  fetchEnergyPredictions,
  fetchMLModels,
  fetchOptimizations,
  resolveAlert,
  updateSystemMode
} from './services/api';
import {
  auth,
  db,
  testConnection,
  ensureUserProfile,
  saveDefaultCampusPreference,
  handleFirestoreError,
  OperationType
} from './firebase';
import { resolveAlertDoc } from './services/campusFirestoreService';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { DigitalTwinView } from './components/DigitalTwinView';
import { AnalyticsView } from './components/AnalyticsView';
import { PredictionsView } from './components/PredictionsView';
import { AlertsView } from './components/AlertsView';
import { MaintenanceView } from './components/MaintenanceView';
import { SimulationLabView } from './components/SimulationLabView';
import { OptimizationView } from './components/OptimizationView';
import { CopilotView } from './components/CopilotView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { CampusSetupView } from './components/CampusSetupView';
import { AuthModal } from './components/AuthModal';

export default function App() {
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [liveMode, setLiveMode] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User>(DEFAULT_USER);
  const [isFirebaseAuthenticated, setIsFirebaseAuthenticated] = useState<boolean>(false);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Demo Data State (when signed out)
  const [demoBuildings, setDemoBuildings] = useState<Building[]>(INITIAL_BUILDINGS);
  const [demoRooms, setDemoRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [demoAlerts, setDemoAlerts] = useState<Alert[]>(INITIAL_ALERTS);
  const [demoEquipment, setDemoEquipment] = useState<Equipment[]>(INITIAL_EQUIPMENT);
  const [demoSummary, setDemoSummary] = useState<ExecutiveSummary | null>(null);

  // Multi-College Firestore State (when signed in)
  const [campuses, setCampuses] = useState<CampusProfile[]>([]);
  const [activeCampusId, setActiveCampusId] = useState<string | null>(null);
  const [cloudBuildings, setCloudBuildings] = useState<Building[]>([]);
  const [cloudRooms, setCloudRooms] = useState<Room[]>([]);
  const [cloudEquipment, setCloudEquipment] = useState<Equipment[]>([]);
  const [cloudAlerts, setCloudAlerts] = useState<Alert[]>([]);

  // Shared ML / Predictions / Optimization State
  const [occupancyPredictions, setOccupancyPredictions] = useState<PredictionDataPoint[]>([]);
  const [energyPredictions, setEnergyPredictions] = useState<PredictionDataPoint[]>([]);
  const [mlModels, setMlModels] = useState<MLPredictionModel[]>(ML_MODELS_PERFORMANCE);
  const [optimizations, setOptimizations] = useState<OptimizationRecommendation[]>(OPTIMIZATION_RECOMMENDATIONS);

  // Selection & search state
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Startup Firestore connection check
  useEffect(() => {
    testConnection();
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setIsFirebaseAuthenticated(true);
        setFirebaseUid(fbUser.uid);
        try {
          const profile = await ensureUserProfile(fbUser);
          setCurrentUser({
            id: fbUser.uid,
            email: fbUser.email || '',
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'College Admin',
            role: (profile.role as User['role']) || 'FACILITY_MANAGER',
            avatar:
              fbUser.photoURL ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(fbUser.displayName || 'College')}&background=2563eb&color=fff`
          });
          if (profile.defaultCampusId) {
            setActiveCampusId(profile.defaultCampusId);
          }
        } catch (err) {
          console.error('Failed to ensure user profile:', err);
        }
      } else {
        setIsFirebaseAuthenticated(false);
        setFirebaseUid(null);
        setCurrentUser(DEFAULT_USER);
        setCampuses([]);
        setActiveCampusId(null);
        setCloudBuildings([]);
        setCloudRooms([]);
        setCloudEquipment([]);
        setCloudAlerts([]);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to signed-in user's college campuses & assets in Firestore
  useEffect(() => {
    if (!firebaseUid) return;

    const qCampuses = query(collection(db, 'campuses'), where('ownerId', '==', firebaseUid), limit(50));
    const unsubCampuses = onSnapshot(
      qCampuses,
      (snap) => {
        const list: CampusProfile[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            collegeName: data.collegeName,
            collegeCode: data.collegeCode,
            city: data.city,
            electricityTariffInr: data.electricityTariffInr,
            co2FactorKgPerKwh: data.co2FactorKgPerKwh,
            solarCapacityKw: data.solarCapacityKw,
            studentPopulation: data.studentPopulation
          };
        });
        setCampuses(list);
        setActiveCampusId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id || null;
        });
        if (list.length === 0) {
          setActiveView('campus-setup');
        }
      },
      (error) => {
        if (auth.currentUser) {
          handleFirestoreError(error, OperationType.LIST, 'campuses');
        }
      }
    );

    const qBuildings = query(collection(db, 'buildings'), where('ownerId', '==', firebaseUid), limit(250));
    const unsubBuildings = onSnapshot(
      qBuildings,
      (snap) => {
        const list: Building[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            campusId: data.campusId,
            ownerId: data.ownerId,
            name: data.name,
            code: data.code,
            type: data.type,
            floorsCount: data.floorsCount,
            totalRooms: data.totalRooms,
            capacity: data.capacity,
            currentOccupancy: data.currentOccupancy,
            energyConsumptionKwh: data.energyConsumptionKwh,
            temperatureCelsius: data.temperatureCelsius,
            co2Ppm: data.co2Ppm,
            status: data.status,
            position: data.position,
            size: data.size,
            color: data.color
          };
        });
        setCloudBuildings(list);
      },
      (error) => {
        if (auth.currentUser) {
          handleFirestoreError(error, OperationType.LIST, 'buildings');
        }
      }
    );

    const qRooms = query(collection(db, 'rooms'), where('ownerId', '==', firebaseUid), limit(250));
    const unsubRooms = onSnapshot(
      qRooms,
      (snap) => {
        const list: Room[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        setCloudRooms(list);
      },
      (error) => {
        if (auth.currentUser) {
          handleFirestoreError(error, OperationType.LIST, 'rooms');
        }
      }
    );

    const qEquipment = query(collection(db, 'equipment'), where('ownerId', '==', firebaseUid), limit(250));
    const unsubEquipment = onSnapshot(
      qEquipment,
      (snap) => {
        const list: Equipment[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        setCloudEquipment(list);
      },
      (error) => {
        if (auth.currentUser) {
          handleFirestoreError(error, OperationType.LIST, 'equipment');
        }
      }
    );

    const qAlerts = query(collection(db, 'alerts'), where('ownerId', '==', firebaseUid), limit(250));
    const unsubAlerts = onSnapshot(
      qAlerts,
      (snap) => {
        const list: Alert[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        setCloudAlerts(list);
      },
      (error) => {
        if (auth.currentUser) {
          handleFirestoreError(error, OperationType.LIST, 'alerts');
        }
      }
    );

    return () => {
      unsubCampuses();
      unsubBuildings();
      unsubRooms();
      unsubEquipment();
      unsubAlerts();
    };
  }, [firebaseUid]);

  // Demo Data Fetcher & Live Polling (only active when NOT signed into a user college workspace)
  const loadDemoData = async () => {
    try {
      const data = await fetchCampusData();
      if (data) {
        if (data.buildings) setDemoBuildings(data.buildings);
        if (data.rooms) setDemoRooms(data.rooms);
        if (data.alerts) setDemoAlerts(data.alerts);
        if (data.equipment) setDemoEquipment(data.equipment);
        if (data.occupancyPredictions) setOccupancyPredictions(data.occupancyPredictions);
        if (data.energyPredictions) setEnergyPredictions(data.energyPredictions);
        if (data.optimizations) setOptimizations(data.optimizations);
        if (data.mlModels) setMlModels(data.mlModels);
      }

      const summary = await fetchExecutiveSummary();
      if (summary) {
        setDemoSummary(summary);
        if (summary.mode) {
          setLiveMode(summary.mode === 'LIVE_ESP32');
        }
      }
    } catch (err) {
      console.warn('Backend API connection falling back to local state:', err);
    }
  };

  useEffect(() => {
    if (!isFirebaseAuthenticated) {
      loadDemoData();
      const interval = setInterval(loadDemoData, 3000);
      return () => clearInterval(interval);
    } else {
      // Fetch ML forecasts & optimizations once when signed in
      Promise.all([
        fetchOccupancyPredictions().catch(() => null),
        fetchEnergyPredictions().catch(() => null),
        fetchMLModels().catch(() => null),
        fetchOptimizations().catch(() => null)
      ]).then(([occPred, enPred, models, opts]) => {
        if (occPred) setOccupancyPredictions(occPred);
        if (enPred) setEnergyPredictions(enPred);
        if (models) setMlModels(models);
        if (opts) setOptimizations(opts);
      });
    }
  }, [isFirebaseAuthenticated]);

  const activeCampus = useMemo(
    () => (isFirebaseAuthenticated && activeCampusId ? campuses.find((c) => c.id === activeCampusId) || null : null),
    [isFirebaseAuthenticated, activeCampusId, campuses]
  );

  // Choose active dataset: Cloud College Campus if signed in, else Demo Campus
  const buildings = useMemo(
    () => (isFirebaseAuthenticated ? cloudBuildings.filter((b) => b.campusId === activeCampusId) : demoBuildings),
    [isFirebaseAuthenticated, cloudBuildings, activeCampusId, demoBuildings]
  );

  const rooms = useMemo(
    () => (isFirebaseAuthenticated ? cloudRooms.filter((r) => r.campusId === activeCampusId) : demoRooms),
    [isFirebaseAuthenticated, cloudRooms, activeCampusId, demoRooms]
  );

  const equipment = useMemo(
    () => (isFirebaseAuthenticated ? cloudEquipment.filter((e) => e.campusId === activeCampusId) : demoEquipment),
    [isFirebaseAuthenticated, cloudEquipment, activeCampusId, demoEquipment]
  );

  const alerts = useMemo(
    () => (isFirebaseAuthenticated ? cloudAlerts.filter((a) => a.campusId === activeCampusId) : demoAlerts),
    [isFirebaseAuthenticated, cloudAlerts, activeCampusId, demoAlerts]
  );

  const executiveSummary: ExecutiveSummary | null = useMemo(() => {
    if (!isFirebaseAuthenticated) return demoSummary;

    const totalOccupancy = buildings.reduce((acc, b) => acc + (b.currentOccupancy || 0), 0);
    const totalCapacity = buildings.reduce((acc, b) => acc + (b.capacity || 0), 0);
    const totalEnergy = buildings.reduce((acc, b) => acc + (b.energyConsumptionKwh || 0), 0);
    const tariff = activeCampus?.electricityTariffInr ?? 8.5;
    const co2Factor = activeCampus?.co2FactorKgPerKwh ?? 0.82;
    const totalEnergyKwhToday = Math.round(totalEnergy * 14.2);

    return {
      totalOccupancy,
      totalCapacity,
      occupancyPercentage: totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0,
      totalEnergyKwhToday,
      currentEnergyRateKw: Math.round(totalEnergy * 10) / 10,
      co2EmissionsKgToday: Math.round(totalEnergy * co2Factor * 12),
      activeAlertsCount: alerts.filter((a) => a.status === 'active').length,
      criticalEquipmentCount: equipment.filter((e) => e.status === 'critical' || e.status === 'at_risk').length,
      estimatedCostInrToday: Math.round(totalEnergyKwhToday * tariff),
      electricityTariffInr: tariff,
      co2FactorKgPerKwh: co2Factor,
      solarGenerationKw: activeCampus?.solarCapacityKw ?? 0
    };
  }, [isFirebaseAuthenticated, demoSummary, buildings, alerts, equipment, activeCampus]);

  // Sync selected building when underlying list updates or campus switches
  useEffect(() => {
    if (selectedBuilding) {
      const updated = buildings.find((b) => b.id === selectedBuilding.id);
      setSelectedBuilding(updated || null);
    }
  }, [buildings]);

  const handleSelectCampus = (campusId: string) => {
    setActiveCampusId(campusId);
    setSelectedBuilding(null);
    if (firebaseUid) {
      saveDefaultCampusPreference(firebaseUid, campusId).catch(() => {});
    }
  };

  const handleNavigate = (view: string, targetId?: string) => {
    setActiveView(view);
    if (targetId) {
      const foundBuilding = buildings.find(
        (b) => b.id === targetId || b.code.toLowerCase() === targetId.toLowerCase()
      );
      if (foundBuilding) {
        setSelectedBuilding(foundBuilding);
      }
    }
  };

  const handleToggleLiveMode = async (val: boolean) => {
    setLiveMode(val);
    try {
      await updateSystemMode(val ? 'LIVE_ESP32' : 'DEMO');
      if (!isFirebaseAuthenticated) loadDemoData();
    } catch (err) {
      console.error('Failed to update system mode:', err);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    if (isFirebaseAuthenticated) {
      try {
        await resolveAlertDoc(alertId);
      } catch (err) {
        console.error('Failed to resolve alert in Firestore:', err);
      }
      return;
    }
    setDemoAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, status: 'resolved' } : a)));
    try {
      await resolveAlert(alertId);
      loadDemoData();
    } catch (err) {
      console.error('Failed to resolve alert on server:', err);
    }
  };

  const activeAlertCount = alerts.filter((a) => a.status === 'active').length;

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        activeAlertsCount={activeAlertCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Navigation Header */}
        <Navbar
          activeView={activeView}
          liveMode={liveMode}
          onToggleLiveMode={handleToggleLiveMode}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          buildings={buildings}
          alerts={alerts}
          onNavigate={handleNavigate}
          currentUser={currentUser}
          isFirebaseAuthenticated={isFirebaseAuthenticated}
          activeCampus={activeCampus}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* View Switching Router Container */}
        <main className="flex-1 overflow-y-auto relative">
          {activeView === 'dashboard' && (
            <DashboardView
              summary={executiveSummary}
              activeCampus={activeCampus}
              buildings={buildings}
              totalRooms={rooms.length}
              alerts={alerts}
              equipment={equipment}
              occupancyPredictions={occupancyPredictions}
              energyPredictions={energyPredictions}
              onNavigate={handleNavigate}
              onSelectBuilding={(b) => {
                setSelectedBuilding(b);
                setActiveView('digital-twin');
              }}
            />
          )}

          {activeView === 'campus-setup' && (
            <CampusSetupView
              isAuthenticated={isFirebaseAuthenticated}
              ownerId={firebaseUid}
              campuses={campuses}
              activeCampus={activeCampus}
              onSelectCampus={handleSelectCampus}
              buildings={buildings}
              rooms={rooms}
              equipment={equipment}
              alerts={alerts}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'digital-twin' && (
            <DigitalTwinView
              activeCampus={activeCampus}
              buildings={buildings}
              selectedBuilding={selectedBuilding}
              onSelectBuilding={setSelectedBuilding}
              rooms={rooms}
              alerts={alerts}
              equipment={equipment}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView buildings={buildings} rooms={rooms} />
          )}

          {activeView === 'predictions' && (
            <PredictionsView
              occupancyPredictions={occupancyPredictions}
              energyPredictions={energyPredictions}
              mlModels={mlModels}
            />
          )}

          {activeView === 'alerts' && (
            <AlertsView
              alerts={alerts}
              onResolveAlert={handleResolveAlert}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'maintenance' && (
            <MaintenanceView equipment={equipment} onNavigate={handleNavigate} />
          )}

          {activeView === 'simulation' && <SimulationLabView activeCampus={activeCampus} />}

          {activeView === 'optimization' && (
            <OptimizationView optimizations={optimizations} onRefreshData={loadDemoData} />
          )}

          {activeView === 'copilot' && (
            <CopilotView
              activeCampus={activeCampus}
              buildings={buildings}
              rooms={rooms}
              equipment={equipment}
              alerts={alerts}
              onNavigate={handleNavigate}
              onSelectBuildingById={(id) => {
                const b = buildings.find((item) => item.id === id);
                if (b) setSelectedBuilding(b);
              }}
            />
          )}

          {activeView === 'reports' && (
            <ReportsView
              summary={executiveSummary}
              activeCampus={activeCampus}
              buildings={buildings}
              alerts={alerts}
              equipment={equipment}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              liveMode={liveMode}
              onToggleLiveMode={handleToggleLiveMode}
              onRefreshData={loadDemoData}
            />
          )}
        </main>
      </div>

      {/* User Auth & Role Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        isFirebaseAuthenticated={isFirebaseAuthenticated}
        onUpdateUser={setCurrentUser}
        onNavigateToSetup={() => setActiveView('campus-setup')}
      />
    </div>
  );
}
