import { useEcosystemStore } from '../../store/ecosystemStore';

function Gauge({
  label,
  value,
  max,
  unit,
  color,
  icon,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
  color: string;
  icon: string;
}) {
  const percent = Math.min(100, (value / max) * 100);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 text-slate-400">
          <span>{icon}</span>
          {label}
        </span>
        <span className="font-mono text-slate-200">
          {value.toFixed(2)}
          <span className="text-slate-500 ml-0.5">{unit}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800/80 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${percent}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function DataPanel() {
  const state = useEcosystemStore((s) => s.state);
  const connected = useEcosystemStore((s) => s.connected);

  if (!state) {
    return (
      <div className="w-72 p-4 rounded-xl bg-slate-900/70 backdrop-blur-xl border border-slate-700/50">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-sm text-slate-400">连接中...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-72 p-4 rounded-xl bg-slate-900/70 backdrop-blur-xl border border-slate-700/50 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200 tracking-wide">
          生态监测
        </h3>
        <div className="flex items-center gap-1.5">
          <div
            className={`w-2 h-2 rounded-full ${
              connected ? 'bg-emerald-400' : 'bg-rose-400'
            } animate-pulse`}
          />
          <span className="text-xs text-slate-400">
            {connected ? '在线' : '离线'}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Gauge
          label="溶解氧"
          value={state.oxygen}
          max={14}
          unit="mg/L"
          color="#38bdf8"
          icon="💧"
        />
        <Gauge
          label="氨氮"
          value={state.ammonia}
          max={5}
          unit="mg/L"
          color={state.ammonia > 2 ? '#f43f5e' : '#fbbf24'}
          icon="⚠️"
        />
        <Gauge
          label="pH 值"
          value={state.ph}
          max={9}
          unit=""
          color="#a78bfa"
          icon="🧪"
        />
        <Gauge
          label="CO₂"
          value={state.co2}
          max={30}
          unit="mg/L"
          color="#94a3b8"
          icon="🌫️"
        />
        <Gauge
          label="光照"
          value={state.lightIntensity * 100}
          max={100}
          unit="%"
          color="#fcd34d"
          icon="☀️"
        />
        <Gauge
          label="光合速率"
          value={state.photosynthesisRate * 100}
          max={100}
          unit="%"
          color="#4ade80"
          icon="🌱"
        />
        <Gauge
          label="藻类浓度"
          value={state.algaeLevel * 100}
          max={100}
          unit="%"
          color={state.algaeLevel > 0.3 ? '#22c55e' : '#65a30d'}
          icon="🦠"
        />
        <Gauge
          label="水体浊度"
          value={state.turbidity * 100}
          max={100}
          unit="%"
          color={state.turbidity > 0.3 ? '#eab308' : '#d4d4d4'}
          icon="🌊"
        />
      </div>

      <div className="border-t border-slate-700/50 pt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">🦐 黑壳虾</span>
          <span className="font-mono text-slate-200">
            {state.creatures.shrimp.count} 只
            <span className="text-slate-500 ml-1">
              (活跃度 {(state.creatures.shrimp.activity * 100).toFixed(0)}%)
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">🐟 泥鳅</span>
          <span className="font-mono text-slate-200">
            {state.creatures.loach.count} 只
            <span className="text-slate-500 ml-1">
              (活跃度 {(state.creatures.loach.activity * 100).toFixed(0)}%)
            </span>
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">🌿 水草</span>
          <span className="font-mono text-slate-200">
            {state.creatures.plants.count} 株
            <span className="text-slate-500 ml-1">
              (健康度 {(state.creatures.plants.health * 100).toFixed(0)}%)
            </span>
          </span>
        </div>
      </div>

      <div className="text-xs text-slate-600 font-mono text-center">
        t = {state.timestamp.toFixed(1)}s
      </div>
    </div>
  );
}
