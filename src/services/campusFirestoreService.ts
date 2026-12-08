import {
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
  limit
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Building, CampusProfile, Equipment, Room, Alert } from '../types';
import { INITIAL_BUILDINGS, INITIAL_ROOMS, INITIAL_EQUIPMENT, INITIAL_ALERTS } from '../data/initialData';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

const GRID_SLOTS: [number, number][] = [
  [-16, -12],
  [16, -12],
  [-16, 12],
  [16, 12],
  [0, -14],
  [0, 14],
  [-18, 0],
  [18, 0],
  [-8, -6],
  [8, -6],
  [-8, 6],
  [8, 6]
];

export function computeAuto3DPlacement(
  existingBuildings: Building[],
  floorsCount: number
): { position: [number, number, number]; size: [number, number, number] } {
  const height = Math.max(4, Math.min(18, floorsCount * 2.1));
  const idx = existingBuildings.length % GRID_SLOTS.length;
  const ringOffset = Math.floor(existingBuildings.length / GRID_SLOTS.length) * 6;
  const [x, z] = GRID_SLOTS[idx];
  return {
    position: [x + ringOffset, height / 2, z],
    size: [7, height, 6]
  };
}

export function computeEquipmentHealth(runtimeHours: number, temperature: number, vibrationMmS: number) {
  const runtimeFactor = Math.min(1.0, runtimeHours / 30000);
  const tempFactor = Math.max(0, (temperature - 40) / 40);
  const vibrationFactor = Math.min(1.0, vibrationMmS / 8.0);
  const failureRiskPercent = Math.min(99, Math.round(runtimeFactor * 35 + tempFactor * 35 + vibrationFactor * 30));
  const healthScore = Math.max(5, 100 - failureRiskPercent);
  let status: Equipment['status'] = 'healthy';
  if (failureRiskPercent >= 80) status = 'critical';
  else if (failureRiskPercent >= 50) status = 'at_risk';
  return { healthScore, failureRiskPercent, status };
}

export async function createCampus(
  ownerId: string,
  input: Omit<CampusProfile, 'id' | 'ownerId'>
): Promise<string> {
  const campusId = makeSafeId('campus');
  const ref = doc(db, 'campuses', campusId);
  try {
    await setDoc(ref, {
      ownerId,
      collegeName: input.collegeName.trim(),
      collegeCode: input.collegeCode.trim().toUpperCase(),
      city: input.city.trim(),
      electricityTariffInr: Number(input.electricityTariffInr) || 8.5,
      co2FactorKgPerKwh: Number(input.co2FactorKgPerKwh) || 0.82,
      solarCapacityKw: Number(input.solarCapacityKw) || 0,
      studentPopulation: Number(input.studentPopulation) || 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return campusId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `campuses/${campusId}`);
  }
}

export async function updateCampus(
  campusId: string,
  input: Omit<CampusProfile, 'id' | 'ownerId'>
): Promise<void> {
  const ref = doc(db, 'campuses', campusId);
  try {
    await updateDoc(ref, {
      collegeName: input.collegeName.trim(),
      collegeCode: input.collegeCode.trim().toUpperCase(),
      city: input.city.trim(),
      electricityTariffInr: Number(input.electricityTariffInr) || 8.5,
      co2FactorKgPerKwh: Number(input.co2FactorKgPerKwh) || 0.82,
      solarCapacityKw: Number(input.solarCapacityKw) || 0,
      studentPopulation: Number(input.studentPopulation) || 0,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `campuses/${campusId}`);
  }
}

export async function deleteCampusAndData(ownerId: string, campusId: string): Promise<void> {
  try {
    const collections = ['buildings', 'rooms', 'equipment', 'alerts'] as const;
    const batch = writeBatch(db);
    for (const colName of collections) {
      const q = query(
        collection(db, colName),
        where('ownerId', '==', ownerId),
        where('campusId', '==', campusId),
        limit(200)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => batch.delete(d.ref));
    }
    batch.delete(doc(db, 'campuses', campusId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `campuses/${campusId}`);
  }
}

export async function saveBuildingDoc(
  ownerId: string,
  campusId: string,
  building: Omit<Building, 'id'> & { id?: string }
): Promise<string> {
  const id = building.id && /^[a-zA-Z0-9_-]+$/.test(building.id) ? building.id : makeSafeId('bld');
  const ref = doc(db, 'buildings', id);
  const payload = {
    campusId,
    ownerId,
    name: building.name.trim(),
    code: building.code.trim().toUpperCase(),
    type: building.type.trim(),
    floorsCount: Math.max(1, Math.round(Number(building.floorsCount) || 1)),
    totalRooms: Math.max(0, Math.round(Number(building.totalRooms) || 0)),
    capacity: Math.max(1, Math.round(Number(building.capacity) || 100)),
    currentOccupancy: Math.max(0, Math.round(Number(building.currentOccupancy) || 0)),
    energyConsumptionKwh: Math.max(0, Number(building.energyConsumptionKwh) || 0),
    temperatureCelsius: Number(building.temperatureCelsius) || 24,
    co2Ppm: Math.max(200, Math.round(Number(building.co2Ppm) || 450)),
    status: building.status || 'normal',
    position: building.position,
    size: building.size,
    color: building.color || '#3b82f6'
  };

  try {
    if (building.id) {
      await updateDoc(ref, {
        name: payload.name,
        code: payload.code,
        type: payload.type,
        floorsCount: payload.floorsCount,
        totalRooms: payload.totalRooms,
        capacity: payload.capacity,
        currentOccupancy: payload.currentOccupancy,
        energyConsumptionKwh: payload.energyConsumptionKwh,
        temperatureCelsius: payload.temperatureCelsius,
        co2Ppm: payload.co2Ppm,
        status: payload.status,
        position: payload.position,
        size: payload.size,
        color: payload.color,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, building.id ? OperationType.UPDATE : OperationType.CREATE, `buildings/${id}`);
  }
}

export async function deleteBuildingDoc(buildingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'buildings', buildingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `buildings/${buildingId}`);
  }
}

export async function saveRoomDoc(
  ownerId: string,
  campusId: string,
  room: Omit<Room, 'id'> & { id?: string }
): Promise<string> {
  const id = room.id && /^[a-zA-Z0-9_-]+$/.test(room.id) ? room.id : makeSafeId('room');
  const ref = doc(db, 'rooms', id);
  const payload = {
    campusId,
    ownerId,
    buildingId: room.buildingId,
    floor: Math.max(1, Math.round(Number(room.floor) || 1)),
    roomNumber: room.roomNumber.trim(),
    name: room.name.trim(),
    type: room.type,
    capacity: Math.max(1, Math.round(Number(room.capacity) || 30)),
    currentOccupancy: Math.max(0, Math.round(Number(room.currentOccupancy) || 0)),
    temperature: Number(room.temperature) || 23,
    humidity: Math.min(100, Math.max(0, Number(room.humidity) || 48)),
    lightLevelLux: Math.max(0, Number(room.lightLevelLux) || 350),
    co2Level: Math.max(200, Math.round(Number(room.co2Level) || 480)),
    energyUsageKw: Math.max(0, Number(room.energyUsageKw) || 0),
    equipmentStatus: room.equipmentStatus || 'optimal',
    currentActivity: (room.currentActivity || '').trim(),
    predictedOccupancyNextHour: Math.max(0, Math.round(Number(room.predictedOccupancyNextHour) || 0))
  };

  try {
    if (room.id) {
      await updateDoc(ref, {
        buildingId: payload.buildingId,
        floor: payload.floor,
        roomNumber: payload.roomNumber,
        name: payload.name,
        type: payload.type,
        capacity: payload.capacity,
        currentOccupancy: payload.currentOccupancy,
        temperature: payload.temperature,
        humidity: payload.humidity,
        lightLevelLux: payload.lightLevelLux,
        co2Level: payload.co2Level,
        energyUsageKw: payload.energyUsageKw,
        equipmentStatus: payload.equipmentStatus,
        currentActivity: payload.currentActivity,
        predictedOccupancyNextHour: payload.predictedOccupancyNextHour,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, room.id ? OperationType.UPDATE : OperationType.CREATE, `rooms/${id}`);
  }
}

export async function deleteRoomDoc(roomId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
  }
}

export async function saveEquipmentDoc(
  ownerId: string,
  campusId: string,
  eq: Omit<Equipment, 'id' | 'healthScore' | 'failureRiskPercent' | 'status'> & { id?: string }
): Promise<string> {
  const id = eq.id && /^[a-zA-Z0-9_-]+$/.test(eq.id) ? eq.id : makeSafeId('eq');
  const ref = doc(db, 'equipment', id);
  const metrics = computeEquipmentHealth(
    Number(eq.runtimeHours) || 0,
    Number(eq.temperature) || 40,
    Number(eq.vibrationMmS) || 1
  );

  const payload = {
    campusId,
    ownerId,
    name: eq.name.trim(),
    buildingId: eq.buildingId,
    location: eq.location.trim(),
    type: eq.type,
    installDate: eq.installDate || new Date().toISOString().slice(0, 10),
    runtimeHours: Math.max(0, Number(eq.runtimeHours) || 0),
    healthScore: metrics.healthScore,
    failureRiskPercent: metrics.failureRiskPercent,
    lastMaintenance: eq.lastMaintenance || new Date().toISOString().slice(0, 10),
    nextScheduledMaintenance: eq.nextScheduledMaintenance || 'Scheduled',
    temperature: Number(eq.temperature) || 40,
    vibrationMmS: Math.max(0, Number(eq.vibrationMmS) || 1),
    powerKw: Math.max(0, Number(eq.powerKw) || 0),
    status: metrics.status,
    recommendedAction: (eq.recommendedAction || 'Routine inspection').trim()
  };

  try {
    if (eq.id) {
      await updateDoc(ref, {
        name: payload.name,
        buildingId: payload.buildingId,
        location: payload.location,
        type: payload.type,
        installDate: payload.installDate,
        runtimeHours: payload.runtimeHours,
        healthScore: payload.healthScore,
        failureRiskPercent: payload.failureRiskPercent,
        lastMaintenance: payload.lastMaintenance,
        nextScheduledMaintenance: payload.nextScheduledMaintenance,
        temperature: payload.temperature,
        vibrationMmS: payload.vibrationMmS,
        powerKw: payload.powerKw,
        status: payload.status,
        recommendedAction: payload.recommendedAction,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, eq.id ? OperationType.UPDATE : OperationType.CREATE, `equipment/${id}`);
  }
}

export async function deleteEquipmentDoc(equipmentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'equipment', equipmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `equipment/${equipmentId}`);
  }
}

export async function resolveAlertDoc(alertId: string): Promise<void> {
  const ref = doc(db, 'alerts', alertId);
  try {
    await updateDoc(ref, {
      status: 'resolved',
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `alerts/${alertId}`);
  }
}

export async function createAlertDoc(
  ownerId: string,
  campusId: string,
  alert: Omit<Alert, 'id'>
): Promise<string> {
  const id = makeSafeId('alt');
  const ref = doc(db, 'alerts', id);
  try {
    await setDoc(ref, {
      campusId,
      ownerId,
      buildingId: alert.buildingId,
      roomId: alert.roomId || '',
      title: alert.title.trim(),
      severity: alert.severity,
      status: alert.status || 'active',
      timestamp: alert.timestamp || 'Just now',
      metric: alert.metric.trim(),
      observedValue: alert.observedValue.trim(),
      expectedValue: alert.expectedValue.trim(),
      cause: alert.cause.trim(),
      recommendedAction: alert.recommendedAction.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `alerts/${id}`);
  }
}

export async function loadSampleCampusTemplate(ownerId: string, campusId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const idMap: Record<string, string> = {};

    for (const b of INITIAL_BUILDINGS) {
      const newBId = `${campusId}_${b.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
      idMap[b.id] = newBId;
      batch.set(doc(db, 'buildings', newBId), {
        campusId,
        ownerId,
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
        position: b.position,
        size: b.size,
        color: b.color,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    for (const r of INITIAL_ROOMS) {
      const newRId = `${campusId}_${r.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
      batch.set(doc(db, 'rooms', newRId), {
        campusId,
        ownerId,
        buildingId: idMap[r.buildingId] || r.buildingId,
        floor: r.floor,
        roomNumber: r.roomNumber,
        name: r.name,
        type: r.type,
        capacity: r.capacity,
        currentOccupancy: r.currentOccupancy,
        temperature: r.temperature,
        humidity: r.humidity,
        lightLevelLux: r.lightLevelLux,
        co2Level: r.co2Level,
        energyUsageKw: r.energyUsageKw,
        equipmentStatus: r.equipmentStatus,
        currentActivity: r.currentActivity || '',
        predictedOccupancyNextHour: r.predictedOccupancyNextHour,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    for (const eq of INITIAL_EQUIPMENT) {
      const newEId = `${campusId}_${eq.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
      const computed = computeEquipmentHealth(eq.runtimeHours, eq.temperature, eq.vibrationMmS);
      batch.set(doc(db, 'equipment', newEId), {
        campusId,
        ownerId,
        name: eq.name,
        buildingId: idMap[eq.buildingId] || eq.buildingId,
        location: eq.location,
        type: eq.type,
        installDate: eq.installDate,
        runtimeHours: eq.runtimeHours,
        healthScore: computed.healthScore,
        failureRiskPercent: computed.failureRiskPercent,
        lastMaintenance: eq.lastMaintenance,
        nextScheduledMaintenance: eq.nextScheduledMaintenance,
        temperature: eq.temperature,
        vibrationMmS: eq.vibrationMmS,
        powerKw: eq.powerKw,
        status: computed.status,
        recommendedAction: eq.recommendedAction,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    for (const alt of INITIAL_ALERTS) {
      const newAId = `${campusId}_${alt.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
      batch.set(doc(db, 'alerts', newAId), {
        campusId,
        ownerId,
        buildingId: idMap[alt.buildingId] || alt.buildingId,
        roomId: alt.roomId || '',
        title: alt.title,
        severity: alt.severity,
        status: alt.status,
        timestamp: alt.timestamp,
        metric: alt.metric,
        observedValue: alt.observedValue,
        expectedValue: alt.expectedValue,
        cause: alt.cause,
        recommendedAction: alt.recommendedAction,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `campuses/${campusId}/template`);
  }
}
