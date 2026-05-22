import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useEcosystemStore } from '../../store/ecosystemStore';
import type { Vec3 } from '@shared/types';
import { activityToSpeed } from '../../utils/colorUtils';

function ShrimpBody({ initialPos }: { initialPos: Vec3 }) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const posRef = useRef(new THREE.Vector3(initialPos.x, initialPos.y, initialPos.z));
  const targetPosRef = useRef(new THREE.Vector3(initialPos.x, initialPos.y, initialPos.z));
  const velRef = useRef(new THREE.Vector3(0, 0, 0));

  const state = useEcosystemStore((s) => s.state);
  const activity = state?.creatures.shrimp.activity ?? 0.8;
  const speed = activityToSpeed(activity);

  useEffect(() => {
    if (state?.creatures.shrimp.positions) {
      const idx = state.creatures.shrimp.positions.findIndex(
        (p) => Math.abs(p.x - initialPos.x) < 0.1 && Math.abs(p.z - initialPos.z) < 0.1
      );
      if (idx >= 0) {
        const p = state.creatures.shrimp.positions[idx];
        targetPosRef.current.set(p.x, p.y, p.z);
      }
    }
  }, [state?.creatures.shrimp.positions, initialPos.x, initialPos.z]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      const current = posRef.current;
      const target = targetPosRef.current;

      current.lerp(target, delta * speed * 2);

      const dir = new THREE.Vector3().subVectors(target, current);
      if (dir.length() > 0.01) {
        groupRef.current.lookAt(current.clone().add(dir));
      }

      groupRef.current.position.copy(current);

      const wiggle = Math.sin(Date.now() * 0.01 * speed) * 0.1;
      groupRef.current.rotation.z = wiggle;

      if (bodyRef.current) {
        bodyRef.current.rotation.y = Math.sin(Date.now() * 0.008 * speed) * 0.15;
      }
    }
  });

  const shrimpColor = `hsl(${20 + activity * 15}, 50%, ${45 + activity * 15}%)`;

  return (
    <group ref={groupRef} position={[initialPos.x, initialPos.y, initialPos.z]}>
      <mesh ref={bodyRef} castShadow>
        <sphereGeometry args={[0.12, 8, 6]} />
        <meshStandardMaterial color={shrimpColor} roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0.15, 0, 0]} rotation={[0, 0, -0.3]}>
        <coneGeometry args={[0.04, 0.2, 4]} />
        <meshStandardMaterial color={shrimpColor} roughness={0.5} />
      </mesh>
      {[-0.15, -0.05, 0.05].map((x, i) => (
        <mesh key={i} position={[x, -0.08, 0]} rotation={[0.3, 0, 0]}>
          <coneGeometry args={[0.015, 0.08, 3]} />
          <meshStandardMaterial color={shrimpColor} />
        </mesh>
      ))}
    </group>
  );
}

export function Shrimps() {
  const state = useEcosystemStore((s) => s.state);
  const positions = state?.creatures.shrimp.positions ?? [];

  return (
    <group>
      {positions.map((pos, i) => (
        <ShrimpBody key={`shrimp-${i}`} initialPos={pos} />
      ))}
    </group>
  );
}
