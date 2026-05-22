import { Aquarium } from '@/components/Aquarium/Aquarium';
import { DataPanel } from '@/components/DataPanel/DataPanel';
import { ControlPanel } from '@/components/ControlPanel/ControlPanel';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function Home() {
  useWebSocket();

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#050a12] relative">
      <div className="absolute inset-0">
        <Aquarium />
      </div>

      <div className="absolute top-4 right-4 z-10">
        <DataPanel />
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
        <ControlPanel />
      </div>

      <div className="absolute top-4 left-4 z-10">
        <h1 className="text-lg font-semibold text-slate-200/80 tracking-wide">
          🐠 封闭生态鱼缸
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          实时生态动力学模拟
        </p>
      </div>
    </div>
  );
}
