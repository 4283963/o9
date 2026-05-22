import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useEcosystemStore } from '../../store/ecosystemStore';
import type { Vec3 } from '@shared/types';
import { activityToSpeed } from '../../utils/colorUtils';

function LoachBody({ initialPos, index }: { initialPos: Vec3; index: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const posRef = useRef(new THREE.Vector3(initialPos.x, initialPos.y, initialPos.z));
  const targetPosRef = useRef(new THREE.Vector3(initialPos.x, initialPos.y, initialPos.z));

  const state = useEcosystemStore((s) => s.state);
  const activity = state?.creatures.loach.activity ?? 0.7;
  const speed = activityToSpeed(activity);

  useEffect(() => {
    if (state?.creatures.loach.positions && state.creatures.loach.positions[index]) {
      const p = state.creatures.loach.positions[index];
      targetPosRef.current.set(p.x, p.y, p.z);
    }
  }, [state?.creatures.loach.positions, index]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      const current = posRef.current;
      const target = targetPosRef.current;

      current.lerp(target, delta * speed * 0.8);

      const dir = new THREE.Vector3().subVectors(target, current);
      if (dir.length() > 0.01) {
        groupRef.current.lookAt(current.clone().add(dir));
      }

      groupRef.current.position.copy(current);

      const wiggle = Math.sin(Date.now() * 0.005 * speed + index) * 0.2;
      groupRef.current.rotation.y = wiggle;
    }
  });

  return (
    <group ref={groupRef} position={[initialPos.x, initialPos.y, initialPos.z]}>
      <mesh castShadow>
        <capsuleGeometry args={[0.08, 0.6, 4, 8]} />
        <meshStandardMaterial
          color={`hsl(${30 + activity * 10}, 40%, ${25 + activity * 15}%)`}
          roughness={0.7}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0.35, 0, 0]} rotation={[0, 0, -0.5]}>
        <coneGeometry args={[0.06, 0.2, 6]} />
        <meshStandardMaterial
          color={`hsl(${30 + activity * 10}, 40%, ${25 + activity * 15}%)`}
          roughness={0.7}
        />
      </mesh>
      <mesh position={[-0.35, 0, 0]} rotation={[0, 0, 0.5]}>
        <coneGeometry args={[0.05, 0.15, 6]} />
        <meshStandardMaterial
          color={`hsl(${30 + activity * 10}, 40%, ${25 + activity * 15}%)`}
          roughness={0.7}
        />
      </mesh>
      {[-0.15, 0, 0.15].map((x, i) => (
        <mesh key={i} position={[x, 0.06, 0]} rotation={[0.5, 0, 0]}>
          <coneGeometry args={[0.02, 0.06, 4]} />
          <meshStandardMaterial
            color={`hsl(${35 + activity * 10}, 35%, ${35 + activity * 10}%)`}
          />
        </mesh>
      ))}
    </group>
  );
}

export function Loaches() {
  const state = useEcosystemStore((s) => s.state);
  const positions = state?.creatures.loach.positions ?? [];

  return (
    <group>
      {positions.map((pos, i) => (
        <LoachBody key={`loach-${i}`} initialPos={pos} index={i} />
      ))}
    </group>
  );
}
