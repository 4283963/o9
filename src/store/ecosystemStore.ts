import { create } from 'zustand';
import type { EcosystemState, SimParams } from '@shared/types';

interface EcosystemStore {
  state: EcosystemState | null;
  params: SimParams;
  connected: boolean;
  history: Array<{ t: number; oxygen: number; ammonia: number; ph: number }>;
  setState: (state: EcosystemState) => void;
  setParams: (params: Partial<SimParams>) => void;
  setConnected: (connected: boolean) => void;
}

const initialParams: SimParams = {
  lightIntensity: 0.7,
  simulationSpeed: 1.0,
  shrimpCount: 12,
  loachCount: 3,
  plantDensity: 0.6,
};

function safeFinite(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !isFinite(val)) return fallback;
  return val;
}

function sanitizeState(raw: EcosystemState): EcosystemState | null {
  if (!raw || typeof raw !== 'object') return null;

  const oxygen = safeFinite(raw.oxygen, 8.0);
  const ammonia = safeFinite(raw.ammonia, 0.1);
  const co2 = safeFinite(raw.co2, 3.0);
  const ph = safeFinite(raw.ph, 7.0);
  const temperature = safeFinite(raw.temperature, 24.0);
  const lightIntensity = safeFinite(raw.lightIntensity, 0.7);
  const photosynthesisRate = safeFinite(raw.photosynthesisRate, 0);
  const timestamp = safeFinite(raw.timestamp, 0);
  const algaeLevel = safeFinite(raw.algaeLevel, 0.02);
  const turbidity = safeFinite(raw.turbidity, 0.05);

  if (!raw.creatures || typeof raw.creatures !== 'object') return null;

  const shrimpCount = safeFinite(raw.creatures.shrimp?.count, 12);
  const shrimpActivity = safeFinite(raw.creatures.shrimp?.activity, 0.8);
  const loachCount = safeFinite(raw.creatures.loach?.count, 3);
  const loachActivity = safeFinite(raw.creatures.loach?.activity, 0.7);
  const plantCount = safeFinite(raw.creatures.plants?.count, 23);
  const plantHealth = safeFinite(raw.creatures.plants?.health, 0.8);

  const sanitizePositions = (positions: Array<{ x: number; y: number; z: number }> | undefined, count: number) => {
    if (!Array.isArray(positions)) return [];
    const result: Array<{ x: number; y: number; z: number }> = [];
    const limit = Math.min(positions.length, Math.max(count, 50));
    for (let i = 0; i < limit; i++) {
      const p = positions[i];
      if (!p) continue;
      result.push({
        x: safeFinite(p.x, 0),
        y: safeFinite(p.y, 3),
        z: safeFinite(p.z, 0),
      });
    }
    return result;
  };

  return {
    timestamp,
    oxygen,
    ammonia,
    co2,
    ph,
    temperature,
    lightIntensity,
    photosynthesisRate,
    algaeLevel,
    turbidity,
    creatures: {
      shrimp: {
        count: shrimpCount,
        positions: sanitizePositions(raw.creatures.shrimp?.positions, shrimpCount),
        activity: shrimpActivity,
      },
      loach: {
        count: loachCount,
        positions: sanitizePositions(raw.creatures.loach?.positions, loachCount),
        activity: loachActivity,
      },
      plants: {
        count: plantCount,
        health: plantHealth,
      },
    },
  };
}

export const useEcosystemStore = create<EcosystemStore>((set) => ({
  state: null,
  params: initialParams,
  connected: false,
  history: [],
  setState: (state) => {
    const sanitized = sanitizeState(state);
    if (!sanitized) return;
    set((prev) => ({
      state: sanitized,
      history: [
        ...prev.history.slice(-200),
        {
          t: sanitized.timestamp,
          oxygen: sanitized.oxygen,
          ammonia: sanitized.ammonia,
          ph: sanitized.ph,
        },
      ],
    }));
  },
  setParams: (params) =>
    set((prev) => ({
      params: { ...prev.params, ...params },
    })),
  setConnected: (connected) => set({ connected }),
}));
