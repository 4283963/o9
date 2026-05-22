import { WebSocketServer, WebSocket } from 'ws';
import type { Server as HttpServer } from 'http';
import { EcosystemSimulator } from '../ecosystem/simulator.js';
import type { ClientMessage, ServerMessage, EcosystemState } from '../../shared/types.js';

const SIM_INTERVAL_MS = 50;
const BROADCAST_INTERVAL_MS = 100;
const MAX_SAFE_FRAMES = 5;

function validateEcosystemState(state: unknown): state is EcosystemState {
  if (!state || typeof state !== 'object') return false;
  const s = state as Record<string, unknown>;

  const requiredNumbers = [
    'timestamp', 'oxygen', 'ammonia', 'co2', 'ph',
    'temperature', 'lightIntensity', 'photosynthesisRate',
    'algaeLevel', 'turbidity',
  ];
  for (const key of requiredNumbers) {
    const v = s[key];
    if (typeof v !== 'number' || !isFinite(v)) return false;
  }

  const creatures = s.creatures as Record<string, unknown> | undefined;
  if (!creatures || typeof creatures !== 'object') return false;

  const shrimp = creatures.shrimp as Record<string, unknown> | undefined;
  const loach = creatures.loach as Record<string, unknown> | undefined;
  const plants = creatures.plants as Record<string, unknown> | undefined;

  if (!shrimp || !loach || !plants) return false;

  if (typeof shrimp.count !== 'number' || typeof shrimp.activity !== 'number') return false;
  if (!isFinite(shrimp.count) || !isFinite(shrimp.activity)) return false;
  if (typeof loach.count !== 'number' || typeof loach.activity !== 'number') return false;
  if (!isFinite(loach.count) || !isFinite(loach.activity)) return false;
  if (typeof plants.count !== 'number' || typeof plants.health !== 'number') return false;
  if (!isFinite(plants.count) || !isFinite(plants.health)) return false;

  const shrimpPositions = shrimp.positions;
  if (Array.isArray(shrimpPositions)) {
    for (const p of shrimpPositions) {
      const pos = p as Record<string, unknown>;
      if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number' || typeof pos.z !== 'number') return false;
      if (!isFinite(pos.x) || !isFinite(pos.y) || !isFinite(pos.z)) return false;
    }
  }

  const loachPositions = loach.positions;
  if (Array.isArray(loachPositions)) {
    for (const p of loachPositions) {
      const pos = p as Record<string, unknown>;
      if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number' || typeof pos.z !== 'number') return false;
      if (!isFinite(pos.x) || !isFinite(pos.y) || !isFinite(pos.z)) return false;
    }
  }

  return true;
}

export class EcosystemWSServer {
  private wss: WebSocketServer;
  private simulator: EcosystemSimulator;
  private broadcastInterval: ReturnType<typeof setInterval> | null = null;
  private simInterval: ReturnType<typeof setInterval> | null = null;
  private lastSimTime: number = 0;
  private droppedFrames: number = 0;

  constructor(server: HttpServer) {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.simulator = new EcosystemSimulator();
    this.lastSimTime = performance.now();
    this.setup();
  }

  private setup(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      ws.on('message', (data: string) => {
        try {
          const msg: ClientMessage = JSON.parse(data.toString());
          this.handleMessage(ws, msg);
        } catch {
          this.send(ws, { type: 'error', payload: 'Invalid JSON' });
        }
      });

      this.sendState(ws);
    });

    this.simInterval = setInterval(() => {
      this.tick();
    }, SIM_INTERVAL_MS);

    this.broadcastInterval = setInterval(() => {
      this.broadcastState();
    }, BROADCAST_INTERVAL_MS);
  }

  private tick(): void {
    const now = performance.now();
    const rawDelta = (now - this.lastSimTime) / 1000;
    this.lastSimTime = now;

    if (rawDelta <= 0 || !isFinite(rawDelta)) {
      return;
    }

    const clampedDelta = Math.min(rawDelta, SIM_INTERVAL_MS / 1000 * MAX_SAFE_FRAMES);

    if (!isFinite(clampedDelta) || clampedDelta <= 0) {
      this.droppedFrames++;
      if (this.droppedFrames > 10) {
        this.simulator.reset();
        this.droppedFrames = 0;
      }
      return;
    }

    try {
      this.simulator.step(clampedDelta);
      this.droppedFrames = 0;
    } catch {
      this.droppedFrames++;
      if (this.droppedFrames > 5) {
        this.simulator.reset();
        this.droppedFrames = 0;
      }
    }
  }

  private handleMessage(ws: WebSocket, msg: ClientMessage): void {
    switch (msg.type) {
      case 'set_params':
        if (msg.payload && typeof msg.payload === 'object' && !('scenario' in msg.payload)) {
          this.simulator.setParams(msg.payload);
          this.sendState(ws);
        }
        break;
      case 'trigger_scenario':
        if (msg.payload && typeof msg.payload === 'object' && 'scenario' in msg.payload) {
          this.simulator.triggerScenario(msg.payload.scenario);
          this.broadcastState();
        }
        break;
      case 'get_state':
        this.sendState(ws);
        break;
      case 'reset':
        this.simulator.reset();
        this.broadcastState();
        break;
      case 'ping':
        this.send(ws, { type: 'pong' });
        break;
    }
  }

  private send(ws: WebSocket, msg: ServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(msg));
      } catch {
        // ignore send errors
      }
    }
  }

  private sendState(ws: WebSocket): void {
    const state = this.simulator.getState();
    if (validateEcosystemState(state)) {
      this.send(ws, {
        type: 'state_update',
        payload: state,
      });
    }
  }

  private broadcastState(): void {
    const state = this.simulator.getState();
    if (!validateEcosystemState(state)) {
      return;
    }

    const msg: ServerMessage = {
      type: 'state_update',
      payload: state,
    };
    let data: string;
    try {
      data = JSON.stringify(msg);
    } catch {
      return;
    }

    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(data);
        } catch {
          // ignore send errors
        }
      }
    });
  }

  close(): void {
    if (this.broadcastInterval) clearInterval(this.broadcastInterval);
    if (this.simInterval) clearInterval(this.simInterval);
    this.wss.close();
  }
}
