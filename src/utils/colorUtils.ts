export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function ammoniaToTint(ammonia: number): [number, number, number] {
  const t = clamp(ammonia / 2.0, 0, 1);
  const r = lerp(0.05, 0.3, t);
  const g = lerp(0.15, 0.25, t);
  const b = lerp(0.25, 0.15, 1 - t);
  return [r, g, b];
}

export function oxygenToOpacity(oxygen: number): number {
  const t = clamp((oxygen - 2.0) / 10.0, 0, 1);
  return lerp(0.85, 0.55, 1 - t);
}

export function phToHue(ph: number): number {
  const t = clamp((ph - 6.0) / 3.0, 0, 1);
  return lerp(200, 120, t);
}

export function lightToIntensity(light: number): number {
  return clamp(light, 0, 1);
}

export function activityToSpeed(activity: number): number {
  return clamp(0.2 + activity * 0.8, 0.2, 1.0);
}

export function ammoniaToWaterColor(ammonia: number): string {
  const t = clamp(ammonia / 2.0, 0, 1);
  const hue = lerp(200, 45, t);
  const sat = lerp(40, 55, t);
  const light = lerp(12, 22, t);
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

export function oxygenToGlowIntensity(oxygen: number): number {
  return clamp((oxygen - 3.0) / 10.0, 0, 1) * 0.6;
}
