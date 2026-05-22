import { useMemo } from 'react';
import * as THREE from 'three';

export function Substrate() {
  const geometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(9.6, 0.4, 5.6);
    return geo;
  }, []);

  return (
    <mesh geometry={geometry} position={[0, 0.2, 0]} receiveShadow>
      <meshStandardMaterial
        color="#2a1f15"
        roughness={0.9}
        metalness={0.05}
      />
    </mesh>
  );
}

export function Pebbles() {
  const pebbles = useMemo(() => {
    return Array.from({ length: 40 }, (_, i) => ({
      position: [
        (Math.random() - 0.5) * 8.5,
        0.45,
        (Math.random() - 0.5) * 4.5,
      ] as [number, number, number],
      scale: 0.08 + Math.random() * 0.15,
      rotation: Math.random() * Math.PI * 2,
      color: ['#4a3525', '#5a4535', '#3a2515', '#6a5545'][Math.floor(Math.random() * 4)],
      key: i,
    }));
  }, []);

  return (
    <group>
      {pebbles.map((p) => (
        <mesh
          key={p.key}
          position={p.position}
          rotation={[0, p.rotation, 0]}
          scale={[p.scale, p.scale * 0.6, p.scale]}
        >
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial
            color={p.color}
            roughness={0.7}
            metalness={0.1}
          />
        </mesh>
      ))}
    </group>
  );
}
