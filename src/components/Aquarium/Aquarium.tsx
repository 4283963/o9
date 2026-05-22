import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, DepthOfField } from '@react-three/postprocessing';
import { Water } from './Water';
import { GlassTank } from './GlassTank';
import { Substrate, Pebbles } from './Substrate';
import { Plants } from './Plants';
import { Shrimps } from './Shrimp';
import { Loaches } from './Loach';
import { Lighting } from './Lighting';

export function Aquarium() {
  return (
    <div className="w-full h-full">
      <Canvas
        shadows
        camera={{ position: [8, 6, 10], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
        style={{ background: '#050a12' }}
      >
        <fog attach="fog" args={['#050a12', 12, 25]} />
        <Lighting />
        <GlassTank />
        <Water />
        <Substrate />
        <Pebbles />
        <Plants />
        <Shrimps />
        <Loaches />
        <OrbitControls
          enablePan={false}
          minDistance={6}
          maxDistance={18}
          minPolarAngle={0.3}
          maxPolarAngle={Math.PI / 2 - 0.1}
          target={[0, 3, 0]}
          autoRotate
          autoRotateSpeed={0.3}
        />
        <Environment preset="sunset" environmentIntensity={0.3} />
        <EffectComposer>
          <Bloom
            intensity={0.4}
            luminanceThreshold={0.6}
            luminanceSmoothing={0.2}
            mipmapBlur
          />
          <DepthOfField
            focusDistance={0}
            focalLength={0.05}
            bokehScale={2}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
