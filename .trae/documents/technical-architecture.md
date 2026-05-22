## 1. 架构设计

```mermaid
flowchart TD
    subgraph "前端 (React + Three.js)"
        "3D 渲染层 (Three.js)" --> "状态管理层 (Zustand)"
        "状态管理层 (Zustand)" --> "UI 组件层 (React + Tailwind)"
        "WebSocket 客户端" --> "状态管理层 (Zustand)"
    end
    subgraph "后端 (Express + ws)"
        "生态动力学计算引擎" --> "WebSocket 服务端"
        "Express HTTP 服务" --> "静态资源托管"
    end
    "WebSocket 服务端" -- "实时数据流" --> "WebSocket 客户端"
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + Vite + Tailwind CSS + Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing + zustand
- **初始化工具**：vite-init（模板：react-express-ts）
- **后端**：Express@4 + ws（WebSocket）
- **数据存储**：无需数据库，实时计算 + 内存状态

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 主页面，包含 3D 鱼缸场景、数据面板、控制面板 |

## 4. API 定义（WebSocket 协议）

### 4.1 消息格式

```typescript
// 客户端 → 服务端
interface ClientMessage {
  type: 'set_params' | 'get_state' | 'reset';
  payload?: {
    lightIntensity?: number;       // 0-1
    simulationSpeed?: number;      // 0.1-5
    shrimpCount?: number;          // 虾的数量
    loachCount?: number;           // 泥鳅数量
    plantDensity?: number;         // 水草密度 0-1
  };
}

// 服务端 → 客户端
interface ServerMessage {
  type: 'state_update';
  payload: EcosystemState;
}

interface EcosystemState {
  timestamp: number;
  oxygen: number;            // 氧气浓度 (mg/L)
  ammonia: number;           // 氨氮浓度 (mg/L)
  co2: number;              // 二氧化碳 (mg/L)
  ph: number;               // pH 值
  temperature: number;      // 水温 (°C)
  lightIntensity: number;   // 光照强度 (0-1)
  photosynthesisRate: number; // 光合作用速率
  creatures: {
    shrimp: {
      count: number;
      positions: Array<{ x: number; y: number; z: number }>;
      activity: number;    // 活跃度 (0-1)
    };
    loach: {
      count: number;
      positions: Array<{ x: number; y: number; z: number }>;
      activity: number;
    };
    plants: {
      count: number;
      health: number;      // 健康度 (0-1)
    };
  };
}
```

### 4.2 生态动力学模型

```typescript
// 微分方程系统（简化版 Lotka-Volterra 扩展）
// dO2/dt = P_max * light * plants - R_shrimp * shrimp - R_loach * loach
// dNH3/dt = W_shrimp * shrimp + W_loach * loach - U_plants * plants * NH3
// dCO2/dt = R_shrimp * shrimp + R_loach * loach - P_max * light * plants
// pH = f(O2, CO2, NH3)  // 经验公式
```

## 5. 服务端架构图

```mermaid
flowchart TD
    "EcosystemSimulator (核心计算)" --> "SimulationEngine (时间循环)"
    "SimulationEngine (时间循环)" --> "WebSocketBroadcaster (推送数据)"
    "WebSocketBroadcaster (推送数据)" --> "客户端"
    "参数控制器" --> "EcosystemSimulator (核心计算)"
```

## 6. 项目结构

```
src/
  components/
    Aquarium/
      Aquarium.tsx          # 3D 鱼缸主组件
      Water.tsx             # 水体渲染
      Plants.tsx            # 水草群
      Shrimp.tsx            # 虾个体
      Loach.tsx             # 泥鳅个体
      Lighting.tsx          # 光照系统
    DataPanel/
      DataPanel.tsx         # 实时数据面板
      GaugeChart.tsx        # 仪表盘组件
      TrendChart.tsx        # 趋势折线图
    ControlPanel/
      ControlPanel.tsx      # 控制面板
      Slider.tsx            # 参数滑块
  hooks/
    useWebSocket.ts         # WebSocket 连接管理
    useEcosystem.ts         # 生态数据处理
  store/
    ecosystemStore.ts       # Zustand 状态管理
  utils/
    colorUtils.ts           # 颜色映射工具
    ecoMath.ts              # 生态数学公式
  pages/
    Home.tsx                # 主页面
  App.tsx
  main.tsx
api/
  index.ts                  # Express 入口
  ecosystem/
    simulator.ts            # 生态动力学核心
    types.ts                # 类型定义
    formulas.ts             # 数学公式
  websocket/
    server.ts               # WebSocket 服务
shared/
  types.ts                  # 前后端共享类型
```
