export const ECO_CONSTANTS = {
  OXYGEN_MAX: 14.0,
  OXYGEN_MIN: 2.0,
  OXYGEN_IDEAL: 8.0,
  AMMONIA_MAX: 5.0,
  AMMONIA_MIN: 0.0,
  CO2_MAX: 30.0,
  CO2_MIN: 0.0,
  CO2_IDEAL: 3.0,
  PH_MAX: 9.0,
  PH_MIN: 6.0,
  PH_IDEAL: 7.0,
  TEMP_DEFAULT: 24.0,

  PHOTOSYNTHESIS_MAX: 0.8,
  PLANT_OXYGEN_OUTPUT: 0.15,
  PLANT_AMMONIA_UPTAKE: 0.04,
  PLANT_CO2_CONSUMPTION: 0.12,

  SHRIMP_OXYGEN_CONSUME: 0.008,
  SHRIMP_AMMONIA_PRODUCE: 0.003,
  SHRIMP_CO2_PRODUCE: 0.006,

  LOACH_OXYGEN_CONSUME: 0.025,
  LOACH_AMMONIA_PRODUCE: 0.010,
  LOACH_CO2_PRODUCE: 0.020,

  OXYGEN_DIFFUSION_RATE: 0.02,
  AMMONIA_DECAY_RATE: 0.015,
  CO2_DIFFUSION_RATE: 0.01,

  DT: 0.05,
  MAX_SAFE_DT: 0.05,

  ALGAE_GROWTH_RATE: 0.008,
  ALGAE_DECAY_RATE: 0.005,
  TURBIDITY_SETTLE_RATE: 0.008,
} as const;

export function safeFinite(val: number, fallback: number): number {
  if (typeof val !== 'number' || !isFinite(val)) {
    return fallback;
  }
  return val;
}

export function clamp(val: number, min: number, max: number): number {
  const v = safeFinite(val, (min + max) / 2);
  return Math.max(min, Math.min(max, v));
}

export function safeDiv(numerator: number, denominator: number, fallback: number = 0): number {
  const n = safeFinite(numerator, 0);
  const d = safeFinite(denominator, 0);
  if (Math.abs(d) < 1e-10) {
    return fallback;
  }
  const result = n / d;
  return safeFinite(result, fallback);
}

export function calcPhotosynthesisRate(
  lightIntensity: number,
  plantHealth: number,
  co2Level: number,
  ammoniaLevel: number
): number {
  const lightFactor = clamp(lightIntensity, 0, 1);
  const healthFactor = clamp(plantHealth, 0, 1);
  const co2Factor = clamp(safeDiv(co2Level, 15.0, 0), 0, 1);
  const ammoniaToxic = clamp(safeDiv(ammoniaLevel, 3.0, 0), 0, 1);
  const ammoniaFactor = 1.0 - ammoniaToxic * 0.5;
  return (
    ECO_CONSTANTS.PHOTOSYNTHESIS_MAX *
    lightFactor *
    healthFactor *
    co2Factor *
    ammoniaFactor
  );
}

export function calcOxygenDelta(
  photosynthesisRate: number,
  plantCount: number,
  shrimpCount: number,
  loachCount: number,
  currentOxygen: number,
  algaeLevel: number = 0
): number {
  const o2 = safeFinite(currentOxygen, ECO_CONSTANTS.OXYGEN_IDEAL);
  const pr = safeFinite(photosynthesisRate, 0);
  const pc = safeFinite(plantCount, 20);
  const sc = safeFinite(shrimpCount, 10);
  const lc = safeFinite(loachCount, 3);
  const algae = safeFinite(algaeLevel, 0);

  const saturationFactor = clamp(1.0 - safeDiv(o2, ECO_CONSTANTS.OXYGEN_MAX, 1.0), 0, 1);
  const production = pr * ECO_CONSTANTS.PLANT_OXYGEN_OUTPUT * pc * saturationFactor;

  const shrimpConsume = ECO_CONSTANTS.SHRIMP_OXYGEN_CONSUME * sc * o2;
  const loachConsume = ECO_CONSTANTS.LOACH_OXYGEN_CONSUME * lc * o2;
  const algaeConsume = algae * 0.01 * o2;
  const diffusion = ECO_CONSTANTS.OXYGEN_DIFFUSION_RATE * (ECO_CONSTANTS.OXYGEN_MAX * 0.8 - o2);

  return production - shrimpConsume - loachConsume - algaeConsume + diffusion;
}

export function calcAmmoniaDelta(
  photosynthesisRate: number,
  plantCount: number,
  shrimpCount: number,
  loachCount: number,
  currentAmmonia: number,
  algaeLevel: number = 0
): number {
  const nh3 = safeFinite(currentAmmonia, 0.1);
  const pr = safeFinite(photosynthesisRate, 0);
  const pc = safeFinite(plantCount, 20);
  const sc = safeFinite(shrimpCount, 10);
  const lc = safeFinite(loachCount, 3);
  const algae = safeFinite(algaeLevel, 0);

  const shrimpProduce = ECO_CONSTANTS.SHRIMP_AMMONIA_PRODUCE * sc;
  const loachProduce = ECO_CONSTANTS.LOACH_AMMONIA_PRODUCE * lc;

  const uptakeFactor = safeDiv(nh3, nh3 + 0.5, 0);
  const plantUptake = pr * ECO_CONSTANTS.PLANT_AMMONIA_UPTAKE * pc * uptakeFactor;
  const algaeUptake = algae * 0.006 * nh3;

  const decay = ECO_CONSTANTS.AMMONIA_DECAY_RATE * nh3;

  return shrimpProduce + loachProduce - plantUptake - algaeUptake - decay;
}

export function calcCO2Delta(
  photosynthesisRate: number,
  plantCount: number,
  shrimpCount: number,
  loachCount: number,
  currentCO2: number,
  algaeLevel: number = 0
): number {
  const co2 = safeFinite(currentCO2, ECO_CONSTANTS.CO2_IDEAL);
  const pr = safeFinite(photosynthesisRate, 0);
  const pc = safeFinite(plantCount, 20);
  const sc = safeFinite(shrimpCount, 10);
  const lc = safeFinite(loachCount, 3);
  const algae = safeFinite(algaeLevel, 0);

  const shrimpProduce = ECO_CONSTANTS.SHRIMP_CO2_PRODUCE * sc;
  const loachProduce = ECO_CONSTANTS.LOACH_CO2_PRODUCE * lc;
  const algaeProduce = algae * 0.008;

  const consumptionFactor = safeDiv(co2, co2 + 1.0, 0);
  const consumption = pr * ECO_CONSTANTS.PLANT_CO2_CONSUMPTION * pc * consumptionFactor;

  const diffusion = ECO_CONSTANTS.CO2_DIFFUSION_RATE * (3.0 - co2);

  return shrimpProduce + loachProduce + algaeProduce - consumption + diffusion;
}

export function calcAlgaeDelta(
  ammonia: number,
  lightIntensity: number,
  currentAlgae: number
): number {
  const nh3 = safeFinite(ammonia, 0.1);
  const li = safeFinite(lightIntensity, 0.7);
  const algae = safeFinite(currentAlgae, 0);

  const nutrientFactor = clamp(safeDiv(nh3, 0.5, 0), 0, 1);
  const growth = ECO_CONSTANTS.ALGAE_GROWTH_RATE * nutrientFactor * (0.3 + li * 0.7) * algae;
  const decay = ECO_CONSTANTS.ALGAE_DECAY_RATE * algae * (1.0 - nutrientFactor);

  return growth - decay;
}

export function calcTurbidityDelta(
  ammonia: number,
  algaeLevel: number,
  currentTurbidity: number
): number {
  const nh3 = safeFinite(ammonia, 0.1);
  const algae = safeFinite(algaeLevel, 0);
  const turb = safeFinite(currentTurbidity, 0);

  const increase = nh3 * 0.02 + algae * 0.15;
  const settle = ECO_CONSTANTS.TURBIDITY_SETTLE_RATE * turb;

  return increase - settle;
}

export function calcPH(oxygen: number, co2: number, ammonia: number, algaeLevel: number = 0): number {
  const o2 = safeFinite(oxygen, ECO_CONSTANTS.OXYGEN_IDEAL);
  const c = safeFinite(co2, ECO_CONSTANTS.CO2_IDEAL);
  const nh3 = safeFinite(ammonia, 0.1);
  const algae = safeFinite(algaeLevel, 0);

  const basePH = 7.0;
  const oxygenEffect = (o2 - 8.0) * 0.05;
  const co2Effect = -(c - 3.0) * 0.03;
  const ammoniaEffect = nh3 * 0.15;
  const algaeEffect = -algae * 0.08;
  return clamp(basePH + oxygenEffect + co2Effect + ammoniaEffect + algaeEffect, ECO_CONSTANTS.PH_MIN, ECO_CONSTANTS.PH_MAX);
}

export function calcPlantHealth(
  ammonia: number,
  oxygen: number,
  lightIntensity: number,
  algaeLevel: number = 0
): number {
  const nh3 = safeFinite(ammonia, 0.1);
  const o2 = safeFinite(oxygen, ECO_CONSTANTS.OXYGEN_IDEAL);
  const li = safeFinite(lightIntensity, 0.7);
  const algae = safeFinite(algaeLevel, 0);

  const ammoniaScore = 1.0 - clamp(safeDiv(nh3, 3.0, 1), 0, 1);
  const oxygenScore = clamp(safeDiv(o2, 8.0, 0), 0, 1);
  const lightScore = clamp(li, 0.2, 1);
  const algaeCompetition = 1.0 - clamp(algae * 0.5, 0, 0.8);
  return clamp(
    (ammoniaScore * 0.3 + oxygenScore * 0.25 + lightScore * 0.25 + algaeCompetition * 0.2),
    0.1,
    1.0
  );
}

export function calcCreatureActivity(oxygen: number, ammonia: number, turbidity: number = 0): number {
  const o2 = safeFinite(oxygen, ECO_CONSTANTS.OXYGEN_IDEAL);
  const nh3 = safeFinite(ammonia, 0.1);
  const turb = safeFinite(turbidity, 0);

  const oxygenScore = clamp(safeDiv(o2 - 3.0, 5.0, 0), 0, 1);
  const ammoniaToxic = clamp(safeDiv(nh3, 2.0, 0), 0, 1);
  const turbidityPenalty = clamp(turb, 0, 1) * 0.3;
  return clamp(oxygenScore * (1.0 - ammoniaToxic * 0.7) * (1.0 - turbidityPenalty), 0.05, 1.0);
}
