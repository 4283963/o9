import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useEcosystemStore } from '../../store/ecosystemStore';
import { activityToSpeed } from '../../utils/colorUtils';

function PlantStem({ position, height, health }: {
  position: [number, number, number];
  height: number;
  health: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const leavesRef = useRef<THREE.Group>(null);
  const timeRef = useRef(Math.random() * 100);

  const plantColor = useMemo(() => {
    const hue = 120 + health * 30;
    return `hsl(${hue}, 60%, ${25 + health * 20}%)`;
  }, [health]);

  useFrame((_, delta) => {
    timeRef.current += delta;
    if (groupRef.current) {
      const sway = Math.sin(timeRef.current * 1.2 + position[0] * 2) * 0.08;
      groupRef.current.rotation.z = sway;
    }
    if (leavesRef.current) {
      leavesRef.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.03, height, 4]} />
        <meshStandardMaterial color={plantColor} roughness={0.8} />
      </mesh>
      {Array.from({ length: Math.floor(height * 3) }, (_, i) => {
        const y = (i + 1) * (height / (Math.floor(height * 3) + 1));
        const angle = (i % 2 === 0 ? 1 : -1) * (Math.PI / 4);
        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * 0.1,
              y,
              Math.sin(angle) * 0.1,
            ]}
            rotation={[0, angle, Math.PI / 6 * (i % 2 === 0 ? 1 : -1)]}
          >
            <sphereGeometry args={[0.12, 6, 4]} />
            <meshStandardMaterial color={plantColor} roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
}

export function Plants() {
  const state = useEcosystemStore((s) => s.state);
  const activity = state?.creatures.plants.health ?? 0.8;
  const speed = activityToSpeed(activity);

  const plants = useMemo(() => {
    const count = state?.creatures.plants.count ?? 20;
    return Array.from({ length: count }, (_, i) => ({
      position: [
        (Math.random() - 0.5) * 8.5,
        0.4,
        (Math.random() - 0.5) * 4.5,
      ] as [number, number, number],
      height: 1.2 + Math.random() * 2.5,
      key: i,
    }));
  }, [state?.creatures.plants.count]);

  const groupRef = useRef<THREE.Group>(null);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta * speed;
  });

  return (
    <group ref={groupRef}>
      {plants.map((p) => (
        <PlantStem
          key={p.key}
          position={p.position}
          height={p.height}
          health={activity}
        />
      ))}
    </group>
  );
}
