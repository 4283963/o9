import * as THREE from 'three';

export function GlassTank() {
  const glassThickness = 0.08;
  const width = 10;
  const height = 6;
  const depth = 6;

  const panelMaterial = (
    <meshPhysicalMaterial
      color="#88ccff"
      transparent
      opacity={0.08}
      roughness={0.05}
      metalness={0.1}
      transmission={0.95}
      thickness={0.1}
      side={THREE.DoubleSide}
    />
  );

  const frameMaterial = (
    <meshStandardMaterial
      color="#1a1a1a"
      roughness={0.3}
      metalness={0.8}
    />
  );

  return (
    <group>
      {/* Bottom */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[width + 0.3, 0.15, depth + 0.3]} />
        {frameMaterial}
      </mesh>

      {/* Top rim */}
      <mesh position={[0, height, 0]}>
        <boxGeometry args={[width + 0.3, 0.12, depth + 0.3]} />
        {frameMaterial}
      </mesh>

      {/* Back wall */}
      <mesh position={[0, height / 2, -depth / 2 - glassThickness / 2]}>
        <boxGeometry args={[width, height, glassThickness]} />
        {panelMaterial}
      </mesh>

      {/* Front wall */}
      <mesh position={[0, height / 2, depth / 2 + glassThickness / 2]}>
        <boxGeometry args={[width, height, glassThickness]} />
        {panelMaterial}
      </mesh>

      {/* Left wall */}
      <mesh position={[-width / 2 - glassThickness / 2, height / 2, 0]}>
        <boxGeometry args={[glassThickness, height, depth]} />
        {panelMaterial}
      </mesh>

      {/* Right wall */}
      <mesh position={[width / 2 + glassThickness / 2, height / 2, 0]}>
        <boxGeometry args={[glassThickness, height, depth]} />
        {panelMaterial}
      </mesh>

      {/* Vertical frames */}
      {[
        [-width / 2, 0, -depth / 2],
        [width / 2, 0, -depth / 2],
        [-width / 2, 0, depth / 2],
        [width / 2, 0, depth / 2],
      ].map(([x, , z], i) => (
        <mesh key={i} position={[x, height / 2, z]}>
          <boxGeometry args={[0.1, height, 0.1]} />
          {frameMaterial}
        </mesh>
      ))}
    </group>
  );
}
