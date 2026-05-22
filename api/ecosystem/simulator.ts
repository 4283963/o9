import type { EcosystemState, SimParams, Vec3, ScenarioType } from '../../shared/types.js';
import {
  ECO_CONSTANTS,
  clamp,
  safeFinite,
  calcPhotosynthesisRate,
  calcOxygenDelta,
  calcAmmoniaDelta,
  calcCO2Delta,
  calcAlgaeDelta,
  calcTurbidityDelta,
  calcPH,
  calcPlantHealth,
  calcCreatureActivity,
} from './formulas.js';

const TANK_WIDTH = 10;
const TANK_HEIGHT = 6;
const TANK_DEPTH = 6;
const MAX_SUB_STEPS = 10;

function randomPosition(minY: number = 0.5, maxY: number = TANK_HEIGHT - 0.5): Vec3 {
  return {
    x: (Math.random() - 0.5) * (TANK_WIDTH - 1),
    y: minY + Math.random() * (maxY - minY),
    z: (Math.random() - 0.5) * (TANK_DEPTH - 1),
  };
}

function randomBottomPosition(): Vec3 {
  return {
    x: (Math.random() - 0.5) * (TANK_WIDTH - 2),
    y: 0.3 + Math.random() * 0.8,
    z: (Math.random() - 0.5) * (TANK_DEPTH - 2),
  };
}

function validateState(state: EcosystemState): boolean {
  const values = [
    state.oxygen,
    state.ammonia,
    state.co2,
    state.ph,
    state.temperature,
    state.lightIntensity,
    state.photosynthesisRate,
    state.timestamp,
    state.algaeLevel,
    state.turbidity,
    state.creatures.shrimp.activity,
    state.creatures.loach.activity,
    state.creatures.plants.health,
  ];
  for (const v of values) {
    if (typeof v !== 'number' || !isFinite(v)) return false;
  }
  for (const p of state.creatures.shrimp.positions) {
    if (!isFinite(p.x) || !isFinite(p.y) || !isFinite(p.z)) return false;
  }
  for (const p of state.creatures.loach.positions) {
    if (!isFinite(p.x) || !isFinite(p.y) || !isFinite(p.z)) return false;
  }
  return true;
}

function cloneState(state: EcosystemState): EcosystemState {
  return {
    ...state,
    creatures: {
      shrimp: {
        ...state.creatures.shrimp,
        positions: state.creatures.shrimp.positions.map((p) => ({ ...p })),
      },
      loach: {
        ...state.creatures.loach,
        positions: state.creatures.loach.positions.map((p) => ({ ...p })),
      },
      plants: { ...state.creatures.plants },
    },
  };
}

export class EcosystemSimulator {
  private state: EcosystemState;
  private lastGoodState: EcosystemState;
  private params: SimParams;
  private shrimpVelocities: Vec3[] = [];
  private loachVelocities: Vec3[] = [];
  private accumulator: number = 0;
  private readonly fixedDt: number = ECO_CONSTANTS.DT;

  private lightOverride: number = -1;
  private lightOverrideTimer: number = 0;

  private ammoniaSpike: number = 0;
  private ammoniaSpikeTimer: number = 0;

  constructor() {
    this.params = {
      lightIntensity: 0.7,
      simulationSpeed: 1.0,
      shrimpCount: 12,
      loachCount: 3,
      plantDensity: 0.6,
    };

    const shrimpPositions: Vec3[] = [];
    for (let i = 0; i < this.params.shrimpCount; i++) {
      shrimpPositions.push(randomPosition(1.5, TANK_HEIGHT - 1));
      this.shrimpVelocities.push({
        x: (Math.random() - 0.5) * 0.5,
        y: (Math.random() - 0.5) * 0.3,
        z: (Math.random() - 0.5) * 0.5,
      });
    }

    const loachPositions: Vec3[] = [];
    for (let i = 0; i < this.params.loachCount; i++) {
      loachPositions.push(randomBottomPosition());
      this.loachVelocities.push({
        x: (Math.random() - 0.5) * 0.3,
        y: 0,
        z: (Math.random() - 0.5) * 0.3,
      });
    }

    const plantCount = Math.floor(this.params.plantDensity * 30) + 5;

    this.state = {
      timestamp: 0,
      oxygen: 8.0,
      ammonia: 0.1,
      co2: 3.0,
      ph: 7.0,
      temperature: ECO_CONSTANTS.TEMP_DEFAULT,
      lightIntensity: this.params.lightIntensity,
      photosynthesisRate: 0,
      algaeLevel: 0.02,
      turbidity: 0.05,
      creatures: {
        shrimp: {
          count: this.params.shrimpCount,
          positions: shrimpPositions,
          activity: 0.8,
        },
        loach: {
          count: this.params.loachCount,
          positions: loachPositions,
          activity: 0.7,
        },
        plants: {
          count: plantCount,
          health: 0.8,
        },
      },
    };

    this.lastGoodState = cloneState(this.state);
  }

  setParams(params: Partial<SimParams>): void {
    const oldShrimpCount = this.params.shrimpCount;
    const oldLoachCount = this.params.loachCount;

    if (params.simulationSpeed !== undefined) {
      params.simulationSpeed = clamp(params.simulationSpeed, 0.1, 5.0);
    }
    if (params.lightIntensity !== undefined) {
      params.lightIntensity = clamp(params.lightIntensity, 0, 1);
    }
    if (params.shrimpCount !== undefined) {
      params.shrimpCount = Math.round(clamp(params.shrimpCount, 1, 30));
    }
    if (params.loachCount !== undefined) {
      params.loachCount = Math.round(clamp(params.loachCount, 1, 8));
    }
    if (params.plantDensity !== undefined) {
      params.plantDensity = clamp(params.plantDensity, 0.1, 1);
    }

    this.params = { ...this.params, ...params };

    if (params.shrimpCount !== undefined && params.shrimpCount !== oldShrimpCount) {
      this.updateShrimpCount(params.shrimpCount);
    }
    if (params.loachCount !== undefined && params.loachCount !== oldLoachCount) {
      this.updateLoachCount(params.loachCount);
    }
    if (params.plantDensity !== undefined) {
      const plantCount = Math.floor(this.params.plantDensity * 30) + 5;
      this.state.creatures.plants.count = plantCount;
    }
    if (params.lightIntensity !== undefined) {
      this.state.lightIntensity = params.lightIntensity;
    }

    if (validateState(this.state)) {
      this.lastGoodState = cloneState(this.state);
    }
  }

  triggerScenario(scenario: ScenarioType): void {
    switch (scenario) {
      case 'cloudy_day':
        this.lightOverride = 0.02;
        this.lightOverrideTimer = 60.0;
        break;
      case 'overfeeding':
        this.ammoniaSpike = 2.5;
        this.ammoniaSpikeTimer = 8.0;
        break;
    }
  }

  private updateShrimpCount(newCount: number): void {
    const positions = this.state.creatures.shrimp.positions;
    if (newCount > positions.length) {
      for (let i = positions.length; i < newCount; i++) {
        positions.push(randomPosition(1.5, TANK_HEIGHT - 1));
        this.shrimpVelocities.push({
          x: (Math.random() - 0.5) * 0.5,
          y: (Math.random() - 0.5) * 0.3,
          z: (Math.random() - 0.5) * 0.5,
        });
      }
    } else if (newCount < positions.length) {
      positions.length = newCount;
      this.shrimpVelocities.length = newCount;
    }
    this.state.creatures.shrimp.count = newCount;
  }

  private updateLoachCount(newCount: number): void {
    const positions = this.state.creatures.loach.positions;
    if (newCount > positions.length) {
      for (let i = positions.length; i < newCount; i++) {
        positions.push(randomBottomPosition());
        this.loachVelocities.push({
          x: (Math.random() - 0.5) * 0.3,
          y: 0,
          z: (Math.random() - 0.5) * 0.3,
        });
      }
    } else if (newCount < positions.length) {
      positions.length = newCount;
      this.loachVelocities.length = newCount;
    }
    this.state.creatures.loach.count = newCount;
  }

  reset(): void {
    const sim = new EcosystemSimulator();
    this.state = sim.getState();
    this.params = sim.getParams();
    this.shrimpVelocities = [];
    this.loachVelocities = [];
    this.accumulator = 0;
    this.lightOverride = -1;
    this.lightOverrideTimer = 0;
    this.ammoniaSpike = 0;
    this.ammoniaSpikeTimer = 0;
    for (let i = 0; i < this.params.shrimpCount; i++) {
      this.shrimpVelocities.push({
        x: (Math.random() - 0.5) * 0.5,
        y: (Math.random() - 0.5) * 0.3,
        z: (Math.random() - 0.5) * 0.5,
      });
    }
    for (let i = 0; i < this.params.loachCount; i++) {
      this.loachVelocities.push({
        x: (Math.random() - 0.5) * 0.3,
        y: 0,
        z: (Math.random() - 0.5) * 0.3,
      });
    }
    this.lastGoodState = cloneState(this.state);
  }

  step(rawDeltaTime: number = 0.05): EcosystemState {
    const safeRawDt = safeFinite(rawDeltaTime, this.fixedDt);
    const scaledDt = safeRawDt * this.params.simulationSpeed;
    const clampedDt = Math.min(scaledDt, this.fixedDt * MAX_SUB_STEPS);

    this.accumulator += clampedDt;

    let subSteps = 0;
    while (this.accumulator >= this.fixedDt && subSteps < MAX_SUB_STEPS) {
      this.singleStep(this.fixedDt);

      if (!validateState(this.state)) {
        this.state = cloneState(this.lastGoodState);
        this.accumulator = 0;
        return this.getState();
      }

      this.accumulator -= this.fixedDt;
      subSteps++;
    }

    if (subSteps > 0 && validateState(this.state)) {
      this.lastGoodState = cloneState(this.state);
    }

    return this.getState();
  }

  private applyScenarios(dt: number): void {
    if (this.lightOverrideTimer > 0) {
      this.lightOverrideTimer -= dt;
      if (this.lightOverrideTimer <= 0) {
        this.lightOverride = -1;
      }
    }
    if (this.ammoniaSpikeTimer > 0) {
      this.state.ammonia = clamp(
        this.state.ammonia + this.ammoniaSpike * dt * 0.15,
        ECO_CONSTANTS.AMMONIA_MIN,
        ECO_CONSTANTS.AMMONIA_MAX
      );
      this.ammoniaSpikeTimer -= dt;
    }
  }

  private singleStep(dt: number): void {
    const safeDt = safeFinite(dt, this.fixedDt);
    const stepDt = Math.min(safeDt, ECO_CONSTANTS.MAX_SAFE_DT);

    this.applyScenarios(stepDt);

    const effectiveLight = this.lightOverride >= 0
      ? this.lightOverride
      : this.state.lightIntensity;
    this.state.lightIntensity = effectiveLight;

    const plantHealth = calcPlantHealth(
      this.state.ammonia,
      this.state.oxygen,
      effectiveLight,
      this.state.algaeLevel
    );
    this.state.creatures.plants.health = plantHealth;

    const photoRate = calcPhotosynthesisRate(
      effectiveLight,
      plantHealth,
      this.state.co2,
      this.state.ammonia
    );
    this.state.photosynthesisRate = photoRate;

    const dAlgae = calcAlgaeDelta(
      this.state.ammonia,
      effectiveLight,
      this.state.algaeLevel
    );
    this.state.algaeLevel = clamp(this.state.algaeLevel + dAlgae * stepDt, 0, 1);

    const dTurb = calcTurbidityDelta(
      this.state.ammonia,
      this.state.algaeLevel,
      this.state.turbidity
    );
    this.state.turbidity = clamp(this.state.turbidity + dTurb * stepDt, 0, 1);

    const dO2 = calcOxygenDelta(
      photoRate,
      this.state.creatures.plants.count,
      this.state.creatures.shrimp.count,
      this.state.creatures.loach.count,
      this.state.oxygen,
      this.state.algaeLevel
    );
    this.state.oxygen = clamp(
      this.state.oxygen + dO2 * stepDt,
      ECO_CONSTANTS.OXYGEN_MIN,
      ECO_CONSTANTS.OXYGEN_MAX
    );

    const dNH3 = calcAmmoniaDelta(
      photoRate,
      this.state.creatures.plants.count,
      this.state.creatures.shrimp.count,
      this.state.creatures.loach.count,
      this.state.ammonia,
      this.state.algaeLevel
    );
    this.state.ammonia = clamp(
      this.state.ammonia + dNH3 * stepDt,
      ECO_CONSTANTS.AMMONIA_MIN,
      ECO_CONSTANTS.AMMONIA_MAX
    );

    const dCO2 = calcCO2Delta(
      photoRate,
      this.state.creatures.plants.count,
      this.state.creatures.shrimp.count,
      this.state.creatures.loach.count,
      this.state.co2,
      this.state.algaeLevel
    );
    this.state.co2 = clamp(
      this.state.co2 + dCO2 * stepDt,
      ECO_CONSTANTS.CO2_MIN,
      ECO_CONSTANTS.CO2_MAX
    );

    this.state.ph = calcPH(this.state.oxygen, this.state.co2, this.state.ammonia, this.state.algaeLevel);

    const activity = calcCreatureActivity(this.state.oxygen, this.state.ammonia, this.state.turbidity);
    this.state.creatures.shrimp.activity = activity;
    this.state.creatures.loach.activity = activity;

    this.updateCreaturePositions(stepDt, activity);
    this.state.timestamp += stepDt;
  }

  private updateCreaturePositions(dt: number, activity: number): void {
    const safeDt = safeFinite(dt, this.fixedDt);
    const speedMul = 0.5 + clamp(activity, 0, 1) * 0.5;

    for (let i = 0; i < this.state.creatures.shrimp.positions.length; i++) {
      const pos = this.state.creatures.shrimp.positions[i];
      const vel = this.shrimpVelocities[i];
      if (!vel) continue;

      vel.x += (Math.random() - 0.5) * 0.4 * safeDt * 60;
      vel.y += (Math.random() - 0.5) * 0.3 * safeDt * 60;
      vel.z += (Math.random() - 0.5) * 0.4 * safeDt * 60;

      vel.x = clamp(vel.x, -2, 2) * 0.95;
      vel.y = clamp(vel.y, -2, 2) * 0.95;
      vel.z = clamp(vel.z, -2, 2) * 0.95;

      pos.x = clamp(pos.x + vel.x * safeDt * speedMul, -TANK_WIDTH / 2 + 0.5, TANK_WIDTH / 2 - 0.5);
      pos.y = clamp(pos.y + vel.y * safeDt * speedMul, 0.8, TANK_HEIGHT - 0.8);
      pos.z = clamp(pos.z + vel.z * safeDt * speedMul, -TANK_DEPTH / 2 + 0.5, TANK_DEPTH / 2 - 0.5);

      if (pos.x >= TANK_WIDTH / 2 - 0.5) vel.x = -Math.abs(vel.x);
      if (pos.x <= -TANK_WIDTH / 2 + 0.5) vel.x = Math.abs(vel.x);
      if (pos.y >= TANK_HEIGHT - 0.8) vel.y = -Math.abs(vel.y) * 0.5;
      if (pos.y <= 0.8) vel.y = Math.abs(vel.y) * 0.5;
      if (pos.z >= TANK_DEPTH / 2 - 0.5) vel.z = -Math.abs(vel.z);
      if (pos.z <= -TANK_DEPTH / 2 + 0.5) vel.z = Math.abs(vel.z);
    }

    for (let i = 0; i < this.state.creatures.loach.positions.length; i++) {
      const pos = this.state.creatures.loach.positions[i];
      const vel = this.loachVelocities[i];
      if (!vel) continue;

      vel.x += (Math.random() - 0.5) * 0.2 * safeDt * 60;
      vel.z += (Math.random() - 0.5) * 0.2 * safeDt * 60;

      vel.x = clamp(vel.x, -1.5, 1.5) * 0.97;
      vel.z = clamp(vel.z, -1.5, 1.5) * 0.97;

      pos.x = clamp(pos.x + vel.x * safeDt * speedMul * 0.6, -TANK_WIDTH / 2 + 0.8, TANK_WIDTH / 2 - 0.8);
      pos.z = clamp(pos.z + vel.z * safeDt * speedMul * 0.6, -TANK_DEPTH / 2 + 0.8, TANK_DEPTH / 2 - 0.8);
      pos.y = clamp(
        0.3 + Math.sin(this.state.timestamp * 2 + i) * 0.15 + Math.random() * 0.05,
        0.2,
        1.5
      );

      if (pos.x >= TANK_WIDTH / 2 - 0.8) vel.x = -Math.abs(vel.x);
      if (pos.x <= -TANK_WIDTH / 2 + 0.8) vel.x = Math.abs(vel.x);
      if (pos.z >= TANK_DEPTH / 2 - 0.8) vel.z = -Math.abs(vel.z);
      if (pos.z <= -TANK_DEPTH / 2 + 0.8) vel.z = Math.abs(vel.z);
    }
  }

  getState(): EcosystemState {
    if (validateState(this.state)) {
      return cloneState(this.state);
    }
    return cloneState(this.lastGoodState);
  }

  getParams(): SimParams {
    return { ...this.params };
  }
}
