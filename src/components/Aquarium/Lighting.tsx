import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useEcosystemStore } from '../../store/ecosystemStore';
import { lightToIntensity } from '../../utils/colorUtils';

export function Lighting() {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const pointLightRef = useRef<THREE.PointLight>(null);
  const state = useEcosystemStore((s) => s.state);

  const targetIntensity = useMemo(() => {
    if (!state) return 0.7;
    return lightToIntensity(state.lightIntensity);
  }, [state?.lightIntensity]);

  useFrame(() => {
    if (lightRef.current) {
      lightRef.current.intensity = THREE.MathUtils.lerp(
        lightRef.current.intensity,
        targetIntensity * 2.5,
        0.05
      );
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        0.2 + targetIntensity * 0.3,
        0.05
      );
    }
    if (pointLightRef.current) {
      pointLightRef.current.intensity = THREE.MathUtils.lerp(
        pointLightRef.current.intensity,
        targetIntensity * 1.5,
        0.05
      );
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.4} color="#aaccff" />
      <directionalLight
        ref={lightRef}
        position={[3, 8, 4]}
        intensity={1.5}
        color="#fff5e6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight
        ref={pointLightRef}
        position={[0, 5.5, 0]}
        intensity={0.8}
        color="#ffffee"
        distance={12}
        decay={2}
      />
    </>
  );
}
