import { EcosystemSimulator } from './api/ecosystem/simulator.js';

function runStressTest() {
  const sim = new EcosystemSimulator();
  let nanCount = 0;
  let totalSteps = 0;

  const extremeConfigs = [
    { simulationSpeed: 5.0, lightIntensity: 1.0, shrimpCount: 30, loachCount: 8, plantDensity: 0.1 },
    { simulationSpeed: 0.1, lightIntensity: 0.0, shrimpCount: 1, loachCount: 1, plantDensity: 1.0 },
    { simulationSpeed: 5.0, lightIntensity: 0.0, shrimpCount: 30, loachCount: 8, plantDensity: 0.1 },
    { simulationSpeed: 5.0, lightIntensity: 1.0, shrimpCount: 30, loachCount: 8, plantDensity: 1.0 },
  ];

  for (const cfg of extremeConfigs) {
    sim.setParams(cfg);
    for (let i = 0; i < 200; i++) {
      const state = sim.step(0.05);
      totalSteps++;

      const vals = [
        state.oxygen, state.ammonia, state.co2, state.ph,
        state.temperature, state.lightIntensity, state.photosynthesisRate,
        state.creatures.shrimp.activity, state.creatures.loach.activity,
        state.creatures.plants.health,
      ];
      for (const v of vals) {
        if (typeof v !== 'number' || !isFinite(v)) {
          nanCount++;
        }
      }
      for (const p of state.creatures.shrimp.positions) {
        if (!isFinite(p.x) || !isFinite(p.y) || !isFinite(p.z)) nanCount++;
      }
      for (const p of state.creatures.loach.positions) {
        if (!isFinite(p.x) || !isFinite(p.y) || !isFinite(p.z)) nanCount++;
      }
    }
  }

  console.log(`Total steps: ${totalSteps}`);
  console.log(`NaN count: ${nanCount}`);
  console.log(`Pass: ${nanCount === 0}`);

  process.exit(nanCount === 0 ? 0 : 1);
}

runStressTest();
