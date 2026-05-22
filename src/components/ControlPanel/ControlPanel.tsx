import { useEcosystemStore } from '../../store/ecosystemStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import type { ScenarioType } from '@shared/types';

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  unit,
  icon,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  unit?: string;
  icon: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 flex-1 min-w-[140px]">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 text-slate-400">
          <span>{icon}</span>
          {label}
        </span>
        <span className="font-mono text-slate-300">
          {value.toFixed(step < 1 ? 2 : 0)}
          {unit && <span className="text-slate-500 ml-0.5">{unit}</span>}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer
          bg-slate-700/80
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:w-3.5
          [&::-webkit-slider-thumb]:h-3.5
          [&::-webkit-slider-thumb]:rounded-full
          [&::-webkit-slider-thumb]:bg-cyan-400
          [&::-webkit-slider-thumb]:shadow-lg
          [&::-webkit-slider-thumb]:shadow-cyan-400/30
          [&::-webkit-slider-thumb]:cursor-pointer
          [&::-webkit-slider-thumb]:transition-all
          [&::-webkit-slider-thumb]:hover:bg-cyan-300
        "
      />
    </div>
  );
}

function ScenarioButton({
  label,
  icon,
  scenario,
  gradient,
  onClick,
}: {
  label: string;
  icon: string;
  scenario: ScenarioType;
  gradient: string;
  onClick: (scenario: ScenarioType) => void;
}) {
  return (
    <button
      onClick={() => onClick(scenario)}
      className={`px-4 py-2 rounded-xl text-sm font-medium
        ${gradient}
        border border-white/20
        transition-all duration-300
        hover:scale-[1.03] hover:shadow-lg
        active:scale-[0.97]`}
    >
      <span className="mr-1.5">{icon}</span>
      {label}
    </button>
  );
}

export function ControlPanel() {
  const params = useEcosystemStore((s) => s.params);
  const setParams = useEcosystemStore((s) => s.setParams);
  const { send } = useWebSocket();

  const handleChange = (key: keyof typeof params, value: number) => {
    setParams({ [key]: value });
    send({ type: 'set_params', payload: { [key]: value } });
  };

  const handleReset = () => {
    send({ type: 'reset' });
  };

  const handleScenario = (scenario: ScenarioType) => {
    send({ type: 'trigger_scenario', payload: { scenario } });
  };

  return (
    <div className="px-6 py-4 rounded-xl bg-slate-900/70 backdrop-blur-xl border border-slate-700/50">
      <div className="flex items-center gap-6 flex-wrap">
        <Slider
          label="光照强度"
          value={params.lightIntensity}
          min={0}
          max={1}
          step={0.01}
          onChange={(v) => handleChange('lightIntensity', v)}
          unit=""
          icon="☀️"
        />
        <Slider
          label="模拟速度"
          value={params.simulationSpeed}
          min={0.1}
          max={5}
          step={0.1}
          onChange={(v) => handleChange('simulationSpeed', v)}
          unit="x"
          icon="⏱️"
        />
        <Slider
          label="虾数量"
          value={params.shrimpCount}
          min={1}
          max={30}
          step={1}
          onChange={(v) => handleChange('shrimpCount', v)}
          unit="只"
          icon="🦐"
        />
        <Slider
          label="泥鳅数量"
          value={params.loachCount}
          min={1}
          max={8}
          step={1}
          onChange={(v) => handleChange('loachCount', v)}
          unit="只"
          icon="🐟"
        />
        <Slider
          label="水草密度"
          value={params.plantDensity}
          min={0.1}
          max={1}
          step={0.05}
          onChange={(v) => handleChange('plantDensity', v)}
          unit=""
          icon="🌿"
        />
      </div>

      <div className="flex items-center gap-3 mt-4 pt-4 border-t border-slate-700/50">
        <span className="text-xs text-slate-500 mr-2">生态事件:</span>
        <ScenarioButton
          label="连续阴天"
          icon="☁️"
          scenario="cloudy_day"
          gradient="bg-slate-700/60 text-slate-200 hover:bg-slate-600/60 hover:shadow-slate-500/20"
          onClick={handleScenario}
        />
        <ScenarioButton
          label="投喂过量"
          icon="🍽️"
          scenario="overfeeding"
          gradient="bg-amber-600/30 text-amber-200 hover:bg-amber-500/40 hover:shadow-amber-500/20"
          onClick={handleScenario}
        />
        <div className="flex-1" />
        <button
          onClick={handleReset}
          className="px-4 py-2 rounded-lg bg-rose-500/20 text-rose-400 text-sm
            border border-rose-500/30 hover:bg-rose-500/30
            transition-all duration-200 hover:shadow-lg hover:shadow-rose-500/20"
        >
          重置生态
        </button>
      </div>
    </div>
  );
}
