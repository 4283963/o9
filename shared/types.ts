export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Creature {
  count: number;
  positions: Vec3[];
  activity: number;
}

export interface PlantState {
  count: number;
  health: number;
}

export interface EcosystemState {
  timestamp: number;
  oxygen: number;
  ammonia: number;
  co2: number;
  ph: number;
  temperature: number;
  lightIntensity: number;
  photosynthesisRate: number;
  algaeLevel: number;
  turbidity: number;
  creatures: {
    shrimp: Creature;
    loach: Creature;
    plants: PlantState;
  };
}

export interface SimParams {
  lightIntensity: number;
  simulationSpeed: number;
  shrimpCount: number;
  loachCount: number;
  plantDensity: number;
}

export type ClientMessageType =
  | 'set_params'
  | 'get_state'
  | 'reset'
  | 'ping'
  | 'trigger_scenario';

export type ScenarioType = 'cloudy_day' | 'overfeeding';

export interface ClientMessage {
  type: ClientMessageType;
  payload?: Partial<SimParams> | { scenario: ScenarioType };
}

export type ServerMessageType = 'state_update' | 'pong' | 'error';

export interface ServerMessage {
  type: ServerMessageType;
  payload?: EcosystemState | string;
}
