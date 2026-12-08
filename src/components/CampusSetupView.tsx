import React, { useState } from 'react';
import { Building, CampusProfile, Equipment, Room, Alert } from '../types';
import { signInWithGoogle } from '../firebase';
import {
  createCampus,
  updateCampus,
  deleteCampusAndData,
  saveBuildingDoc,
  deleteBuildingDoc,
  saveRoomDoc,
  deleteRoomDoc,
  saveEquipmentDoc,
  deleteEquipmentDoc,
  createAlertDoc,
  loadSampleCampusTemplate,
  computeAuto3DPlacement
} from '../services/campusFirestoreService';
import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  DoorOpen,
  Wrench,
  AlertTriangle,
  Sparkles,
  LogIn,
  CheckCircle2,
  Upload,
  Layers,
  X
} from 'lucide-react';

interface CampusSetupViewProps {
  isAuthenticated: boolean;
  ownerId: string | null;
  campuses: CampusProfile[];
  activeCampus: CampusProfile | null;
  onSelectCampus: (campusId: string) => void;
  buildings: Building[];
  rooms: Room[];
  equipment: Equipment[];
  alerts: Alert[];
  onNavigate: (view: string) => void;
}

const BUILDING_COLORS = ['#3b82f6', '#10b981', '#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6'];

export const CampusSetupView: React.FC<CampusSetupViewProps> = ({
  isAuthenticated,
  ownerId,
  campuses,
  activeCampus,
  onSelectCampus,
  buildings,
  rooms,
  equipment,
  alerts,
  onNavigate
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'buildings' | 'rooms' | 'equipment' | 'alerts'>('profile');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Campus Form State
  const [creatingNewCampus, setCreatingNewCampus] = useState(false);
  const [campusForm, setCampusForm] = useState({
    collegeName: activeCampus?.collegeName || '',
    collegeCode: activeCampus?.collegeCode || '',
    city: activeCampus?.city || '',
    electricityTariffInr: activeCampus?.electricityTariffInr ?? 8.5,
    co2FactorKgPerKwh: activeCampus?.co2FactorKgPerKwh ?? 0.82,
    solarCapacityKw: activeCampus?.solarCapacityKw ?? 250,
    studentPopulation: activeCampus?.studentPopulation ?? 3500
  });

  // Keep form synced when switching active campus unless actively creating new
  React.useEffect(() => {
    if (!creatingNewCampus && activeCampus) {
      setCampusForm({
        collegeName: activeCampus.collegeName,
        collegeCode: activeCampus.collegeCode,
        city: activeCampus.city,
        electricityTariffInr: activeCampus.electricityTariffInr,
        co2FactorKgPerKwh: activeCampus.co2FactorKgPerKwh,
        solarCapacityKw: activeCampus.solarCapacityKw,
        studentPopulation: activeCampus.studentPopulation
      });
    }
  }, [activeCampus, creatingNewCampus]);

  // Building Form State
  const [editingBuildingId, setEditingBuildingId] = useState<string | null>(null);
  const [buildingForm, setBuildingForm] = useState({
    name: '',
    code: '',
    type: 'Academic & Labs',
    floorsCount: 4,
    totalRooms: 20,
    capacity: 600,
    currentOccupancy: 320,
    energyConsumptionKwh: 180,
    temperatureCelsius: 23.5,
    co2Ppm: 520,
    status: 'normal' as Building['status'],
    color: '#3b82f6'
  });

  // Room Form State
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomFilterBuildingId, setRoomFilterBuildingId] = useState<string>('all');
  const [roomForm, setRoomForm] = useState({
    buildingId: buildings[0]?.id || '',
    floor: 1,
    roomNumber: '',
    name: '',
    type: 'classroom' as Room['type'],
    capacity: 60,
    currentOccupancy: 40,
    temperature: 23.2,
    humidity: 48,
    lightLevelLux: 380,
    co2Level: 510,
    energyUsageKw: 12.5,
    equipmentStatus: 'optimal' as Room['equipmentStatus'],
    currentActivity: 'Scheduled Lecture',
    predictedOccupancyNextHour: 45
  });

  React.useEffect(() => {
    if (buildings.length > 0 && !buildings.some(b => b.id === roomForm.buildingId)) {
      setRoomForm(prev => ({ ...prev, buildingId: buildings[0].id }));
    }
  }, [buildings]);

  // Equipment Form State
  const [editingEquipmentId, setEditingEquipmentId] = useState<string | null>(null);
  const [eqForm, setEqForm] = useState({
    name: '',
    buildingId: buildings[0]?.id || '',
    location: 'Utility Wing / Roof',
    type: 'HVAC_Chiller' as Equipment['type'],
    installDate: new Date().toISOString().slice(0, 10),
    runtimeHours: 8500,
    lastMaintenance: new Date().toISOString().slice(0, 10),
    nextScheduledMaintenance: 'In 90 days',
    temperature: 46,
    vibrationMmS: 2.1,
    powerKw: 65,
    recommendedAction: 'Routine thermal and filter inspection'
  });

  React.useEffect(() => {
    if (buildings.length > 0 && !buildings.some(b => b.id === eqForm.buildingId)) {
      setEqForm(prev => ({ ...prev, buildingId: buildings[0].id }));
    }
  }, [buildings]);

  // Alert Form State
  const [alertForm, setAlertForm] = useState({
    buildingId: buildings[0]?.id || '',
    roomId: '',
    title: '',
    severity: 'high' as Alert['severity'],
    metric: 'Power Consumption',
    observedValue: '',
    expectedValue: '',
    cause: '',
    recommendedAction: ''
  });

  React.useEffect(() => {
    if (buildings.length > 0 && !buildings.some(b => b.id === alertForm.buildingId)) {
      setAlertForm(prev => ({ ...prev, buildingId: buildings[0].id }));
    }
  }, [buildings]);

  // CSV Bulk Import Modal state
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [csvText, setCsvText] = useState(
    'name,code,type,floorsCount,capacity,currentOccupancy,energyConsumptionKwh,temperatureCelsius,co2Ppm\nMain Academic Block,BLK-A,Academic & Classrooms,4,1200,780,310,23.8,540\nComputer Science Wing,CSE,Engineering Labs,3,650,490,260,24.1,590'
  );

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  if (!isAuthenticated || !ownerId) {
    return (
      <div className="p-4 sm:p-6 bg-slate-950 text-slate-100 min-h-full flex items-center justify-center">
        <div className="max-w-xl w-full p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center mx-auto">
            <Building2 className="w-7 h-7 text-blue-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white">Configure Your College&apos;s Campus Digital Twin</h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Sign in with Google so each college can create its own isolated campus workspace, enter custom buildings, classrooms, labs, HVAC/solar assets, electricity tariff, and view real-time 3D analytics.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => signInWithGoogle().catch((e) => showNotice('err', e.message))}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google to Enter College Data
            </button>
            <button
              onClick={() => onNavigate('dashboard')}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs"
            >
              Continue in Demo Preview
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campusForm.collegeName.trim() || !campusForm.collegeCode.trim() || !campusForm.city.trim()) {
      showNotice('err', 'Please fill College Name, Code, and City.');
      return;
    }
    setBusy(true);
    try {
      if (creatingNewCampus || !activeCampus) {
        const newId = await createCampus(ownerId, campusForm);
        setCreatingNewCampus(false);
        onSelectCampus(newId);
        showNotice('ok', `Created campus workspace "${campusForm.collegeName}". Add your buildings below!`);
        setActiveTab('buildings');
      } else {
        await updateCampus(activeCampus.id, campusForm);
        showNotice('ok', `Updated profile for "${campusForm.collegeName}".`);
      }
    } catch (err: any) {
      showNotice('err', err?.message || 'Failed to save campus profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCampus = async () => {
    if (!activeCampus) return;
    setBusy(true);
    try {
      await deleteCampusAndData(ownerId, activeCampus.id);
      showNotice('ok', `Deleted campus "${activeCampus.collegeName}".`);
      setCreatingNewCampus(true);
      setCampusForm({
        collegeName: '',
        collegeCode: '',
        city: '',
        electricityTariffInr: 8.5,
        co2FactorKgPerKwh: 0.82,
        solarCapacityKw: 250,
        studentPopulation: 3500
      });
    } catch (err: any) {
      showNotice('err', err?.message || 'Failed to delete campus.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadTemplate = async () => {
    if (!activeCampus) return;
    setBusy(true);
    try {
      await loadSampleCampusTemplate(ownerId, activeCampus.id);
      showNotice('ok', 'Sample campus template (8 buildings, rooms, equipment & alerts) loaded!');
    } catch (err: any) {
      showNotice('err', err?.message || 'Failed to load sample template.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampus) {
      showNotice('err', 'Create your college campus profile first.');
      return;
    }
    if (!buildingForm.name.trim() || !buildingForm.code.trim()) {
      showNotice('err', 'Building Name and Code are required.');
      return;
    }
    setBusy(true);
    try {
      const existing = editingBuildingId ? buildings.find(b => b.id === editingBuildingId) : null;
      const placement = existing
        ? {
            position: existing.position,
            size: [existing.size[0], Math.max(4, Math.min(18, buildingForm.floorsCount * 2.1)), existing.size[2]] as [number, number, number]
          }
        : computeAuto3DPlacement(buildings, buildingForm.floorsCount);

      await saveBuildingDoc(ownerId, activeCampus.id, {
        ...(editingBuildingId ? { id: editingBuildingId } : {}),
        ...buildingForm,
        position: placement.position,
        size: placement.size
      });
      setEditingBuildingId(null);
      setBuildingForm({
        name: '',
        code: '',
        type: 'Academic & Labs',
        floorsCount: 4,
        totalRooms: 20,
        capacity: 600,
        currentOccupancy: 320,
        energyConsumptionKwh: 180,
        temperatureCelsius: 23.5,
        co2Ppm: 520,
        status: 'normal',
        color: BUILDING_COLORS[(buildings.length + 1) % BUILDING_COLORS.length]
      });
      showNotice('ok', editingBuildingId ? 'Building updated in 3D Twin & Firestore.' : 'Building added to your campus!');
    } catch (err: any) {
      showNotice('err', err?.message || 'Failed to save building.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportCsvBuildings = async () => {
    if (!activeCampus) return;
    const lines = csvText.trim().split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      showNotice('err', 'Provide header + at least one building row.');
      return;
    }
    setBusy(true);
    try {
      const headers = lines[0].split(',').map(h => h.trim());
      let added = 0;
      let runningList = [...buildings];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim());
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => { row[h] = cols[idx] ?? ''; });
        if (!row.name || !row.code) continue;
        const floors = Math.max(1, Number(row.floorsCount) || 3);
        const placement = computeAuto3DPlacement(runningList, floors);
        const id = await saveBuildingDoc(ownerId, activeCampus.id, {
          name: row.name,
          code: row.code,
          type: row.type || 'Academic Block',
          floorsCount: floors,
          totalRooms: Math.max(1, Number(row.totalRooms) || floors * 6),
          capacity: Math.max(10, Number(row.capacity) || 400),
          currentOccupancy: Math.max(0, Number(row.currentOccupancy) || 200),
          energyConsumptionKwh: Math.max(0, Number(row.energyConsumptionKwh) || 120),
          temperatureCelsius: Number(row.temperatureCelsius) || 23.5,
          co2Ppm: Math.max(300, Number(row.co2Ppm) || 500),
          status: 'normal',
          position: placement.position,
          size: placement.size,
          color: BUILDING_COLORS[runningList.length % BUILDING_COLORS.length]
        });
        runningList.push({
          id,
          name: row.name,
          code: row.code,
          type: row.type || 'Academic Block',
          floorsCount: floors,
          totalRooms: 10,
          capacity: 400,
          currentOccupancy: 200,
          energyConsumptionKwh: 120,
          temperatureCelsius: 23.5,
          co2Ppm: 500,
          status: 'normal',
          position: placement.position,
          size: placement.size,
          color: '#3b82f6'
        });
        added++;
      }
      setShowCsvImport(false);
      showNotice('ok', `Imported ${added} buildings into ${activeCampus.collegeName}.`);
    } catch (err: any) {
      showNotice('err', err?.message || 'CSV import failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampus || !roomForm.buildingId) {
      showNotice('err', 'Please select a building first.');
      return;
    }
    if (!roomForm.roomNumber.trim() || !roomForm.name.trim()) {
      showNotice('err', 'Room Number and Name are required.');
      return;
    }
    setBusy(true);
    try {
      await saveRoomDoc(ownerId, activeCampus.id, {
        ...(editingRoomId ? { id: editingRoomId } : {}),
        ...roomForm
      });
      setEditingRoomId(null);
      setRoomForm(prev => ({
        ...prev,
        roomNumber: '',
        name: '',
        currentActivity: 'Scheduled Lecture'
      }));
      showNotice('ok', editingRoomId ? 'Room updated.' : 'Room saved to campus.');
    } catch (err: any) {
      showNotice('err', err?.message || 'Failed to save room.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampus || !eqForm.buildingId) {
      showNotice('err', 'Please add and select a building first.');
      return;
    }
    if (!eqForm.name.trim()) {
      showNotice('err', 'Equipment Name is required.');
      return;
    }
    setBusy(true);
    try {
      await saveEquipmentDoc(ownerId, activeCampus.id, {
        ...(editingEquipmentId ? { id: editingEquipmentId } : {}),
        ...eqForm
      });
      setEditingEquipmentId(null);
      setEqForm(prev => ({ ...prev, name: '', location: 'Utility Wing / Roof' }));
      showNotice('ok', editingEquipmentId ? 'Equipment updated with recalculated risk.' : 'Equipment asset added!');
    } catch (err: any) {
      showNotice('err', err?.message || 'Failed to save equipment.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampus || !alertForm.buildingId || !alertForm.title.trim()) {
      showNotice('err', 'Select a building and enter an alert title.');
      return;
    }
    setBusy(true);
    try {
      await createAlertDoc(ownerId, activeCampus.id, {
        buildingId: alertForm.buildingId,
        roomId: alertForm.roomId,
        title: alertForm.title,
        severity: alertForm.severity,
        status: 'active',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        metric: alertForm.metric,
        observedValue: alertForm.observedValue || 'Exceeded threshold',
        expectedValue: alertForm.expectedValue || 'Nominal range',
        cause: alertForm.cause || 'Operator / telemetry logged anomaly',
        recommendedAction: alertForm.recommendedAction || 'Inspect facility systems'
      });
      setAlertForm(prev => ({ ...prev, title: '', observedValue: '', expectedValue: '', cause: '', recommendedAction: '' }));
      showNotice('ok', 'Alert logged to Alert Center.');
    } catch (err: any) {
      showNotice('err', err?.message || 'Failed to log alert.');
    } finally {
      setBusy(false);
    }
  };

  const filteredRooms = roomFilterBuildingId === 'all' ? rooms : rooms.filter(r => r.buildingId === roomFilterBuildingId);

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 min-h-full max-w-6xl mx-auto">
      {/* Header + Campus Switcher */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-400 shrink-0" />
            <span>College Campus Data Studio</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Every college can create and customize its own campus buildings, rooms, equipment, and tariff parameters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {campuses.length > 0 && (
            <select
              value={creatingNewCampus ? '__new__' : (activeCampus?.id || '')}
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  setCreatingNewCampus(true);
                  setActiveTab('profile');
                  setCampusForm({
                    collegeName: '',
                    collegeCode: '',
                    city: '',
                    electricityTariffInr: 8.5,
                    co2FactorKgPerKwh: 0.82,
                    solarCapacityKw: 200,
                    studentPopulation: 3000
                  });
                } else {
                  setCreatingNewCampus(false);
                  onSelectCampus(e.target.value);
                }
              }}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              {campuses.map(c => (
                <option key={c.id} value={c.id}>
                  {c.collegeName} ({c.collegeCode})
                </option>
              ))}
              <option value="__new__">+ Add Another College Campus</option>
            </select>
          )}

          <button
            onClick={() => {
              setCreatingNewCampus(true);
              setActiveTab('profile');
              setCampusForm({
                collegeName: '',
                collegeCode: '',
                city: '',
                electricityTariffInr: 8.5,
                co2FactorKgPerKwh: 0.82,
                solarCapacityKw: 250,
                studentPopulation: 3500
              });
            }}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New College Campus
          </button>

          {activeCampus && (
            <button
              onClick={() => onNavigate('digital-twin')}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              View 3D Twin
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
              : 'bg-red-950/60 border-red-700/60 text-red-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            {feedback.text}
          </span>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'profile', label: '1. College Profile', icon: Building2 },
          { id: 'buildings', label: `2. Buildings (${buildings.length})`, icon: Layers },
          { id: 'rooms', label: `3. Rooms & Labs (${rooms.length})`, icon: DoorOpen },
          { id: 'equipment', label: `4. Equipment (${equipment.length})`, icon: Wrench },
          { id: 'alerts', label: `5. Alerts (${alerts.length})`, icon: AlertTriangle }
        ].map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap border transition-colors ${
                active
                  ? 'bg-blue-600 text-white border-blue-500 shadow'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: COLLEGE PROFILE */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveCampus} className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                {creatingNewCampus || !activeCampus ? 'Register New College Campus' : `Editing: ${activeCampus.collegeName}`}
              </h3>
              {activeCampus && !creatingNewCampus && (
                <button
                  type="button"
                  onClick={handleDeleteCampus}
                  disabled={busy}
                  className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Campus
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1.5">
                <span className="text-slate-400 font-medium">College / University Name *</span>
                <input
                  type="text"
                  required
                  value={campusForm.collegeName}
                  onChange={e => setCampusForm({ ...campusForm, collegeName: e.target.value })}
                  placeholder="e.g., SRM Institute of Science & Tech"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-slate-400 font-medium">Short Campus Code *</span>
                <input
                  type="text"
                  required
                  value={campusForm.collegeCode}
                  onChange={e => setCampusForm({ ...campusForm, collegeCode: e.target.value })}
                  placeholder="e.g., SRM-KTR"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono uppercase focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-slate-400 font-medium">City / Campus Location *</span>
                <input
                  type="text"
                  required
                  value={campusForm.city}
                  onChange={e => setCampusForm({ ...campusForm, city: e.target.value })}
                  placeholder="e.g., Chennai, Tamil Nadu"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-slate-400 font-medium">Total Student Population</span>
                <input
                  type="number"
                  min={0}
                  value={campusForm.studentPopulation}
                  onChange={e => setCampusForm({ ...campusForm, studentPopulation: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-slate-400 font-medium">Electricity Tariff (₹/kWh)</span>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={campusForm.electricityTariffInr}
                  onChange={e => setCampusForm({ ...campusForm, electricityTariffInr: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-slate-400 font-medium">Grid CO₂ Factor (kg/kWh)</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={5}
                  value={campusForm.co2FactorKgPerKwh}
                  onChange={e => setCampusForm({ ...campusForm, co2FactorKgPerKwh: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </label>

              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-slate-400 font-medium">Installed Solar Capacity (kW)</span>
                <input
                  type="number"
                  min={0}
                  value={campusForm.solarCapacityKw}
                  onChange={e => setCampusForm({ ...campusForm, solarCapacityKw: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs disabled:opacity-50"
              >
                {busy ? 'Saving...' : creatingNewCampus || !activeCampus ? 'Create College Campus' : 'Save Campus Profile'}
              </button>
              {creatingNewCampus && campuses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCreatingNewCampus(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Quick Starter Options */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              Fast Onboarding
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Enter your exact college blocks manually in the <strong className="text-slate-200">Buildings</strong> tab, bulk-import via CSV, or populate this campus with an editable 8-building engineering college starter template.
            </p>
            <button
              type="button"
              disabled={busy || !activeCampus || buildings.length > 0}
              onClick={handleLoadTemplate}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-900/70 hover:bg-indigo-800 border border-indigo-700/60 text-indigo-100 text-xs font-semibold disabled:opacity-40"
            >
              {buildings.length > 0 ? 'Campus Already Has Buildings' : 'Load Sample 8-Building Template'}
            </button>
            <button
              type="button"
              disabled={!activeCampus}
              onClick={() => {
                setActiveTab('buildings');
                setShowCsvImport(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Upload className="w-3.5 h-3.5" />
              Bulk Import Buildings (CSV)
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: BUILDINGS */}
      {activeTab === 'buildings' && (
        <div className="space-y-5">
          {showCsvImport && (
            <div className="p-5 rounded-2xl bg-slate-900 border border-blue-800/60 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Bulk CSV Import Buildings</h3>
                <button onClick={() => setShowCsvImport(false)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={5}
                value={csvText}
                onChange={e => setCsvText(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleImportCsvBuildings}
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-50"
              >
                Import Rows
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleSaveBuilding} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  {editingBuildingId ? 'Edit Building' : 'Add Campus Building'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCsvImport(!showCsvImport)}
                  className="text-[11px] text-blue-400 hover:underline"
                >
                  CSV Import
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2 space-y-1">
                  <span className="text-slate-400">Building Name *</span>
                  <input
                    type="text"
                    required
                    value={buildingForm.name}
                    onChange={e => setBuildingForm({ ...buildingForm, name: e.target.value })}
                    placeholder="e.g., Turing Block (CSE)"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Code *</span>
                  <input
                    type="text"
                    required
                    value={buildingForm.code}
                    onChange={e => setBuildingForm({ ...buildingForm, code: e.target.value })}
                    placeholder="BLK-A"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono uppercase"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Facility Type</span>
                  <input
                    type="text"
                    value={buildingForm.type}
                    onChange={e => setBuildingForm({ ...buildingForm, type: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Floors</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={buildingForm.floorsCount}
                    onChange={e => setBuildingForm({ ...buildingForm, floorsCount: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Total Rooms</span>
                  <input
                    type="number"
                    min={0}
                    value={buildingForm.totalRooms}
                    onChange={e => setBuildingForm({ ...buildingForm, totalRooms: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Seating Capacity</span>
                  <input
                    type="number"
                    min={1}
                    value={buildingForm.capacity}
                    onChange={e => setBuildingForm({ ...buildingForm, capacity: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Current Occupancy</span>
                  <input
                    type="number"
                    min={0}
                    value={buildingForm.currentOccupancy}
                    onChange={e => setBuildingForm({ ...buildingForm, currentOccupancy: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Power Draw (kW)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={buildingForm.energyConsumptionKwh}
                    onChange={e => setBuildingForm({ ...buildingForm, energyConsumptionKwh: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Temp (°C)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={buildingForm.temperatureCelsius}
                    onChange={e => setBuildingForm({ ...buildingForm, temperatureCelsius: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">CO₂ (ppm)</span>
                  <input
                    type="number"
                    min={200}
                    value={buildingForm.co2Ppm}
                    onChange={e => setBuildingForm({ ...buildingForm, co2Ppm: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Status</span>
                  <select
                    value={buildingForm.status}
                    onChange={e => setBuildingForm({ ...buildingForm, status: e.target.value as Building['status'] })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="normal">Normal</option>
                    <option value="high_occupancy">High Occupancy</option>
                    <option value="energy_alert">Energy Alert</option>
                    <option value="maintenance_risk">Maintenance Risk</option>
                    <option value="critical">Critical</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={busy || !activeCampus}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50"
                >
                  {editingBuildingId ? 'Update Building' : 'Add Building'}
                </button>
                {editingBuildingId && (
                  <button
                    type="button"
                    onClick={() => setEditingBuildingId(null)}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-300"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            {/* Buildings List */}
            <div className="lg:col-span-2 space-y-3">
              {buildings.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">No buildings entered for this college yet</p>
                  <p className="text-xs text-slate-400">Add your first academic block, hostel, or lab on the left — it will appear immediately in your 3D Digital Twin.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {buildings.map(b => (
                    <div key={b.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-blue-400">{b.code}</span>
                            <span className="text-[10px] text-slate-400 uppercase font-mono">{b.floorsCount}F · {b.totalRooms} rooms</span>
                          </div>
                          <h4 className="text-sm font-bold text-white truncate">{b.name}</h4>
                          <p className="text-[11px] text-slate-400 truncate">{b.type}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => {
                              setEditingBuildingId(b.id);
                              setBuildingForm({
                                name: b.name,
                                code: b.code,
                                type: b.type,
                                floorsCount: b.floorsCount,
                                totalRooms: b.totalRooms,
                                capacity: b.capacity,
                                currentOccupancy: b.currentOccupancy,
                                energyConsumptionKwh: b.energyConsumptionKwh,
                                temperatureCelsius: b.temperatureCelsius,
                                co2Ppm: b.co2Ppm,
                                status: b.status,
                                color: b.color
                              });
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteBuildingDoc(b.id).then(() => showNotice('ok', `Deleted ${b.name}`))}
                            className="p-1.5 rounded-lg hover:bg-red-950 text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px] font-mono tabular-nums">
                        <div>
                          <span className="text-slate-500 block text-[10px]">Occ</span>
                          <span>{b.currentOccupancy}/{b.capacity}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Power</span>
                          <span className="text-amber-400">{b.energyConsumptionKwh} kW</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Temp</span>
                          <span>{b.temperatureCelsius}°C</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ROOMS */}
      {activeTab === 'rooms' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveRoom} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">{editingRoomId ? 'Edit Room' : 'Add Room / Lab'}</h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="col-span-2 space-y-1">
                <span className="text-slate-400">Building *</span>
                <select
                  value={roomForm.buildingId}
                  onChange={e => setRoomForm({ ...roomForm, buildingId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  {buildings.length === 0 && <option value="">Add a building first</option>}
                  {buildings.map(b => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Room No. *</span>
                <input
                  type="text"
                  required
                  value={roomForm.roomNumber}
                  onChange={e => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                  placeholder="A-101"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Floor</span>
                <input
                  type="number"
                  min={1}
                  value={roomForm.floor}
                  onChange={e => setRoomForm({ ...roomForm, floor: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="col-span-2 space-y-1">
                <span className="text-slate-400">Room Name *</span>
                <input
                  type="text"
                  required
                  value={roomForm.name}
                  onChange={e => setRoomForm({ ...roomForm, name: e.target.value })}
                  placeholder="AI & Robotics Lab"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Type</span>
                <select
                  value={roomForm.type}
                  onChange={e => setRoomForm({ ...roomForm, type: e.target.value as Room['type'] })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  <option value="classroom">Classroom</option>
                  <option value="lab">Lab</option>
                  <option value="lecture_hall">Lecture Hall</option>
                  <option value="office">Office</option>
                  <option value="study_area">Study Area</option>
                  <option value="cafeteria_hall">Cafeteria</option>
                  <option value="auditorium_hall">Auditorium</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Capacity</span>
                <input
                  type="number"
                  min={1}
                  value={roomForm.capacity}
                  onChange={e => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Occupancy</span>
                <input
                  type="number"
                  min={0}
                  value={roomForm.currentOccupancy}
                  onChange={e => setRoomForm({ ...roomForm, currentOccupancy: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Energy (kW)</span>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={roomForm.energyUsageKw}
                  onChange={e => setRoomForm({ ...roomForm, energyUsageKw: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Temp (°C)</span>
                <input
                  type="number"
                  step="0.1"
                  value={roomForm.temperature}
                  onChange={e => setRoomForm({ ...roomForm, temperature: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">CO₂ (ppm)</span>
                <input
                  type="number"
                  min={200}
                  value={roomForm.co2Level}
                  onChange={e => setRoomForm({ ...roomForm, co2Level: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={busy || buildings.length === 0}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50"
            >
              {editingRoomId ? 'Update Room' : 'Add Room'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">Campus Rooms ({filteredRooms.length})</span>
              <select
                value={roomFilterBuildingId}
                onChange={e => setRoomFilterBuildingId(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200"
              >
                <option value="all">All Buildings</option>
                {buildings.map(b => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
              </select>
            </div>

            {filteredRooms.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
                No rooms logged yet. Add classrooms, labs, or lecture halls using the form.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredRooms.map(r => (
                  <div key={r.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-blue-400">{r.roomNumber}</span>
                        <span className="text-slate-500 ml-2">F{r.floor}</span>
                        <h4 className="font-semibold text-white truncate">{r.name}</h4>
                      </div>
                      <button
                        onClick={() => deleteRoomDoc(r.id).then(() => showNotice('ok', `Deleted room ${r.roomNumber}`))}
                        className="p-1.5 rounded-lg hover:bg-red-950 text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-slate-400 pt-2 border-t border-slate-800">
                      <span>Occ: {r.currentOccupancy}/{r.capacity}</span>
                      <span className="text-amber-400">{r.energyUsageKw} kW</span>
                      <span>{r.temperature}°C</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: EQUIPMENT */}
      {activeTab === 'equipment' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveEquipment} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">{editingEquipmentId ? 'Edit Asset' : 'Add Campus Equipment'}</h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="col-span-2 space-y-1">
                <span className="text-slate-400">Equipment Name *</span>
                <input
                  type="text"
                  required
                  value={eqForm.name}
                  onChange={e => setEqForm({ ...eqForm, name: e.target.value })}
                  placeholder="Chiller Unit #1"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </label>
              <label className="col-span-2 space-y-1">
                <span className="text-slate-400">Building *</span>
                <select
                  value={eqForm.buildingId}
                  onChange={e => setEqForm({ ...eqForm, buildingId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  {buildings.length === 0 && <option value="">Add a building first</option>}
                  {buildings.map(b => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Asset Type</span>
                <select
                  value={eqForm.type}
                  onChange={e => setEqForm({ ...eqForm, type: e.target.value as Equipment['type'] })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  <option value="HVAC_Chiller">HVAC Chiller</option>
                  <option value="Air_Handler">Air Handler</option>
                  <option value="Solar_Inverter">Solar Inverter</option>
                  <option value="Server_CRAC">Server CRAC</option>
                  <option value="Elevator">Elevator</option>
                  <option value="Water_Pump">Water Pump</option>
                  <option value="Backup_Generator">Backup Generator</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Runtime (hrs)</span>
                <input
                  type="number"
                  min={0}
                  value={eqForm.runtimeHours}
                  onChange={e => setEqForm({ ...eqForm, runtimeHours: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Motor Temp (°C)</span>
                <input
                  type="number"
                  step="0.1"
                  value={eqForm.temperature}
                  onChange={e => setEqForm({ ...eqForm, temperature: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Vibration (mm/s)</span>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={eqForm.vibrationMmS}
                  onChange={e => setEqForm({ ...eqForm, vibrationMmS: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </label>
              <label className="col-span-2 space-y-1">
                <span className="text-slate-400">Recommended Action</span>
                <input
                  type="text"
                  value={eqForm.recommendedAction}
                  onChange={e => setEqForm({ ...eqForm, recommendedAction: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={busy || buildings.length === 0}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50"
            >
              {editingEquipmentId ? 'Update Equipment' : 'Add Equipment'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {equipment.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
                No mechanical or electrical assets added yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {equipment.map(eq => (
                  <div key={eq.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-bold text-white truncate">{eq.name}</h4>
                        <p className="text-[11px] text-slate-400">{eq.type.replace('_', ' ')} · Risk {eq.failureRiskPercent}%</p>
                      </div>
                      <button
                        onClick={() => deleteEquipmentDoc(eq.id).then(() => showNotice('ok', `Deleted ${eq.name}`))}
                        className="p-1.5 rounded-lg hover:bg-red-950 text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800 font-mono text-[11px] text-slate-400">
                      <span>{eq.runtimeHours.toLocaleString()} hrs</span>
                      <span>{eq.temperature}°C</span>
                      <span>{eq.vibrationMmS} mm/s</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ALERTS */}
      {activeTab === 'alerts' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleCreateAlert} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">Log Facility Anomaly / Alert</h3>
            <label className="block space-y-1">
              <span className="text-slate-400">Building *</span>
              <select
                value={alertForm.buildingId}
                onChange={e => setAlertForm({ ...alertForm, buildingId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              >
                {buildings.map(b => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-slate-400">Alert Title *</span>
              <input
                type="text"
                required
                value={alertForm.title}
                onChange={e => setAlertForm({ ...alertForm, title: e.target.value })}
                placeholder="HVAC Chiller Peak Load Spike"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-slate-400">Severity</span>
                <select
                  value={alertForm.severity}
                  onChange={e => setAlertForm({ ...alertForm, severity: e.target.value as Alert['severity'] })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Metric</span>
                <input
                  type="text"
                  value={alertForm.metric}
                  onChange={e => setAlertForm({ ...alertForm, metric: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-slate-400">Cause</span>
              <input
                type="text"
                value={alertForm.cause}
                onChange={e => setAlertForm({ ...alertForm, cause: e.target.value })}
                placeholder="Unscheduled lab equipment load"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              />
            </label>
            <button
              type="submit"
              disabled={busy || buildings.length === 0}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50"
            >
              Log Alert
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {alerts.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
                No alerts recorded for this campus.
              </div>
            ) : (
              alerts.map(a => (
                <div key={a.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{a.title}</div>
                    <p className="text-slate-400 truncate">{a.cause}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase shrink-0 ${
                    a.status === 'resolved' ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'
                  }`}>
                    {a.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
