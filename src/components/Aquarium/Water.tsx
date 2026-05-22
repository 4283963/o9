import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useEcosystemStore } from '../../store/ecosystemStore';

function mixColors(colors: Array<{ color: THREE.Color; weight: number }>): THREE.Color {
  const totalWeight = colors.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight <= 0) return colors[0].color;

  let r = 0, g = 0, b = 0;
  for (const c of colors) {
    r += c.color.r * c.weight;
    g += c.color.g * c.weight;
    b += c.color.b * c.weight;
  }
  return new THREE.Color(r / totalWeight, g / totalWeight, b / totalWeight);
}

function ammoniaToWaterColor(ammonia: number): THREE.Color {
  const clamped = Math.max(0, Math.min(5, ammonia));
  const t = clamped / 5.0;
  const cleanColor = new THREE.Color('#0a2040');
  const dirtyColor = new THREE.Color('#4a4020');
  return cleanColor.lerp(dirtyColor, t);
}

function algaeToColor(algaeLevel: number): THREE.Color {
  const t = Math.max(0, Math.min(1, algaeLevel));
  const noAlgae = new THREE.Color('#0a2040');
  const algaeBloom = new THREE.Color('#2d5a1a');
  return noAlgae.lerp(algaeBloom, t * 0.8);
}

function turbidityToOpacity(turbidity: number): number {
  const t = Math.max(0, Math.min(1, turbidity));
  return 0.75 + t * 0.2;
}

function turbidityToRoughness(turbidity: number): number {
  const t = Math.max(0, Math.min(1, turbidity));
  return 0.1 + t * 0.5;
}

function calcEmissiveIntensity(oxygen: number, algaeLevel: number): number {
  const o2 = Math.max(2, Math.min(14, oxygen));
  const o2Factor = (o2 - 2) / 12;
  const algaeDim = 1.0 - algaeLevel * 0.6;
  return 0.2 + o2Factor * 0.4 * algaeDim;
}

export function Water() {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const state = useEcosystemStore((s) => s.state);

  const { targetColor, targetOpacity, targetRoughness, targetEmissive } = useMemo(() => {
    if (!state) {
      return {
        targetColor: new THREE.Color('#0a2040'),
        targetOpacity: 0.85,
        targetRoughness: 0.1,
        targetEmissive: 0.3,
      };
    }

    const ammoniaColor = ammoniaToWaterColor(state.ammonia);
    const algaeColor = algaeToColor(state.algaeLevel);

    const ammoniaWeight = 1.0 - state.algaeLevel * 0.6;
    const algaeWeight = state.algaeLevel * 0.9 + 0.05;

    const mixedColor = mixColors([
      { color: ammoniaColor, weight: Math.max(0.1, ammoniaWeight) },
      { color: algaeColor, weight: algaeWeight },
    ]);

    return {
      targetColor: mixedColor,
      targetOpacity: turbidityToOpacity(state.turbidity),
      targetRoughness: turbidityToRoughness(state.turbidity),
      targetEmissive: calcEmissiveIntensity(state.oxygen, state.algaeLevel),
    };
  }, [state?.ammonia, state?.algaeLevel, state?.turbidity, state?.oxygen]);

  useFrame(() => {
    if (materialRef.current) {
      materialRef.current.color.lerp(targetColor, 0.04);
      materialRef.current.emissive.lerp(targetColor, 0.04);
      materialRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        materialRef.current.emissiveIntensity,
        targetEmissive,
        0.04
      );
      materialRef.current.opacity = THREE.MathUtils.lerp(
        materialRef.current.opacity,
        targetOpacity,
        0.04
      );
      materialRef.current.roughness = THREE.MathUtils.lerp(
        materialRef.current.roughness,
        targetRoughness,
        0.04
      );
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 3, 0]}>
      <boxGeometry args={[9.8, 5.8, 5.8]} />
      <meshPhysicalMaterial
        ref={materialRef}
        color={targetColor}
        transparent
        opacity={targetOpacity}
        roughness={targetRoughness}
        metalness={0.0}
        transmission={0.85}
        thickness={0.5}
        emissive={targetColor}
        emissiveIntensity={targetEmissive}
        side={THREE.BackSide}
      />
    </mesh>
  );
}
