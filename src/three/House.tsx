import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Instance, Instances } from "@react-three/drei";
import { scrub } from "../lib/store";
import { B, MATS, matState } from "./Materials";

/* ------------------------------------------------------------------
   House shell + site context + living room + master suite.
   The kitchen lives in LayeredKitchenAssembly.tsx
------------------------------------------------------------------- */

const WALL_H = 3.2;

export function House() {
  const cutRef = useRef<THREE.Group>(null!);
  const roofRef = useRef<THREE.Group>(null!);
  const flameMat = MATS.flame;
  const treeRefs = useRef<(THREE.Group | null)[]>([]);
  const lightLiving = useRef<THREE.PointLight>(null!);
  const lightSuite = useRef<THREE.PointLight>(null!);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const c = scrub.cutaway;
    if (cutRef.current) cutRef.current.scale.y = 1 - c * 0.66;
    if (roofRef.current) {
      roofRef.current.position.y = c * 7;
      roofRef.current.visible = c < 0.985;
    }
    // hearth flicker
    flameMat.emissiveIntensity =
      (0.55 + 0.45 * Math.sin(t * 11) + 0.25 * Math.sin(t * 23 + 1.7)) *
      (0.22 + matState.night * 1.5) * (1 - matState.bp);
    // trees sway
    treeRefs.current.forEach((tr, i) => {
      if (tr) tr.rotation.z = Math.sin(t * 0.7 + i * 2.1) * 0.022;
    });
    // interior night lights
    if (lightLiving.current) lightLiving.current.intensity = matState.night * 1.5;
    if (lightSuite.current) lightSuite.current.intensity = matState.night * 1.0;
  });

  const treePos: [number, number, number][] = [
    [-12.5, 0, 7],
    [12.5, 0, -3],
    [-11, 0, -8],
    [14, 0, 8],
  ];

  return (
    <group>
      {/* ================= SITE ================= */}
      <B p={[0, -0.11, 0]} s={[120, 0.22, 120]} m="grass" cast={false} />
      {/* stepping-stone path */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <B key={i} p={[-0.95 + (i % 2) * 0.14, 0.02, 5.9 + i * 1.05]} s={[1.15, 0.07, 0.8]} m="path" cast={false} />
      ))}
      {/* terrace deck */}
      <B p={[1.5, 0.07, 6.6]} s={[9.5, 0.14, 3.4]} m="slat" cast={false} />
      {/* reflecting pool */}
      <group position={[6.2, 0, 10.2]}>
        <B p={[0, 0.08, 0]} s={[5.6, 0.18, 2.4]} m="stone" />
        <B p={[0, 0.19, 0]} s={[5.2, 0.05, 2.0]} m="water" cast={false} />
      </group>
      {/* hedges */}
      <B p={[-6, 0.45, 8.4]} s={[4.5, 0.9, 0.9]} m="green" />
      <B p={[-10.5, 0.55, 2]} s={[0.9, 1.1, 5.5]} m="green" />
      <B p={[10.8, 0.4, 3.5]} s={[0.8, 0.8, 4]} m="green2" />
      {/* trees */}
      {treePos.map((p, i) => (
        <group key={i} position={p} ref={(el) => void (treeRefs.current[i] = el)}>
          <mesh castShadow position={[0, 1.1, 0]} material={MATS.trunk}>
            <cylinderGeometry args={[0.14, 0.2, 2.2, 7]} />
          </mesh>
          <mesh castShadow position={[0, 2.7, 0]} material={MATS.green2}>
            <icosahedronGeometry args={[1.25, 1]} />
          </mesh>
          <mesh castShadow position={[0.5, 2.0, 0.3]} material={MATS.green}>
            <icosahedronGeometry args={[0.7, 1]} />
          </mesh>
        </group>
      ))}

      {/* ================= FLOOR SLAB + INTERIOR FLOOR ================= */}
      <B p={[0, 0.15, 0]} s={[16.5, 0.3, 10.5]} m="stone" bp cast={false} />
      <B p={[0, 0.33, 0]} s={[15.6, 0.06, 9.6]} m="floor" part="floor" cast={false} bp />

      {/* ================= CUT GROUP (walls, glazing, partitions) ================= */}
      <group ref={cutRef} position={[0, 0.3, 0]}>
        {/* back wall */}
        <B p={[0, WALL_H / 2, -4.88]} s={[16, WALL_H, 0.24]} m="wall" bp />
        {/* left / right walls */}
        <B p={[-7.88, WALL_H / 2, 0]} s={[0.24, WALL_H, 10]} m="wall" bp />
        <B p={[7.88, WALL_H / 2, 0]} s={[0.24, WALL_H, 10]} m="wall" bp />
        {/* front wall — solid west portion */}
        <B p={[-4.75, WALL_H / 2, 4.88]} s={[6.5, WALL_H, 0.24]} m="wall" bp />
        {/* partitions */}
        <B p={[-2, WALL_H / 2, -1.9]} s={[0.18, WALL_H, 6.2]} m="wallIn" bp />
        <B p={[-2, WALL_H / 2, 4.1]} s={[0.18, WALL_H, 1.8]} m="wallIn" />
        <B p={[4, WALL_H / 2, -1.8]} s={[0.18, WALL_H, 6.4]} m="wallIn" bp />
        <B p={[4, WALL_H / 2, 4.1]} s={[0.18, WALL_H, 1.8]} m="wallIn" />

        {/* ---- front glazing x -0.4 → 8 ---- */}
        {[1.7, 3.8, 5.9].map((x) => (
          <B key={x} p={[x, WALL_H / 2, 4.89]} s={[0.09, WALL_H, 0.16]} m="frame" />
        ))}
        <B p={[-0.4, WALL_H / 2, 4.89]} s={[0.09, WALL_H, 0.16]} m="frame" />
        <B p={[8 - 0.06, WALL_H / 2, 4.89]} s={[0.09, WALL_H, 0.16]} m="frame" />
        {[0.65, 2.75, 4.85, 6.95].map((x) => (
          <B key={x} p={[x, WALL_H / 2, 4.9]} s={[2.0, WALL_H - 0.1, 0.05]} m="glass" cast={false} />
        ))}
        {/* entry door (recessed into the inner face) */}
        <B p={[-0.95, 1.3, 4.72]} s={[1.06, 2.5, 0.1]} m="dark" />
        <B p={[-0.62, 1.3, 4.65]} s={[0.04, 0.7, 0.04]} m="gold" cast={false} />

        {/* ---- side window units (glow plane on wall face, glass proud of it) ---- */}
        {/* left wall tall window */}
        <B p={[-7.755, 1.5, -2.2]} s={[0.03, 2.2, 3.7]} m="glow" cast={false} />
        <B p={[-7.7, 1.5, -2.2]} s={[0.05, 2.3, 3.8]} m="glass" cast={false} />
        <B p={[-7.72, 2.69, -2.2]} s={[0.07, 0.06, 3.9]} m="frame" cast={false} />
        <B p={[-7.72, 0.31, -2.2]} s={[0.07, 0.06, 3.9]} m="frame" cast={false} />
        {/* suite right window */}
        <B p={[7.755, 1.5, -2.5]} s={[0.03, 1.6, 2.7]} m="glow" cast={false} />
        <B p={[7.7, 1.5, -2.5]} s={[0.05, 1.7, 2.8]} m="glass" cast={false} />
        <B p={[7.72, 2.39, -2.5]} s={[0.07, 0.06, 2.9]} m="frame" cast={false} />
        <B p={[7.72, 0.61, -2.5]} s={[0.07, 0.06, 2.9]} m="frame" cast={false} />
      </group>

      {/* facade slat screen — instanced */}
      <Instances limit={24} castShadow>
        <boxGeometry args={[0.1, 3.15, 0.06]} />
        <primitive object={MATS.slat} attach="material" />
        {Array.from({ length: 18 }, (_, i) => (
          <Instance key={i} position={[3.35 + i * 0.26, 1.88, 5.2]} />
        ))}
      </Instances>

      {/* ================= ROOF GROUP (lifts away in cutaway) ================= */}
      <group ref={roofRef}>
        <B p={[0, 3.62, 0]} s={[17.3, 0.22, 11.3]} m="roof" bp />
        <B p={[0, 3.48, 0]} s={[17.4, 0.05, 11.4]} m="gold" cast={false} />
        <B p={[0, 3.4, 0]} s={[15.7, 0.1, 9.7]} m="ceil" cast={false} />
        {/* skylight over living */}
        <B p={[1, 3.74, -1]} s={[1.7, 0.12, 1.7]} m="frame" />
        <B p={[1, 3.72, -1]} s={[1.5, 0.1, 1.5]} m="glass" cast={false} />
        {/* roof utility box */}
        <B p={[5.5, 3.95, -3]} s={[1.3, 0.5, 1.3]} m="dark" />
      </group>

      {/* ================= LIVING ROOM (x -2 → 4) ================= */}
      <group>
        <B p={[1, 0.35, -0.4]} s={[4.5, 0.05, 3.3]} m="rug" cast={false} bp />
        {/* sofa facing the glazing */}
        <B p={[1, 0.53, -2.75]} s={[2.7, 0.42, 1.08]} m="fabric" bp />
        <B p={[1, 0.98, -3.22]} s={[2.7, 0.6, 0.22]} m="fabric" bp />
        <B p={[-0.46, 0.78, -2.75]} s={[0.22, 0.5, 1.08]} m="fabric" />
        <B p={[2.46, 0.78, -2.75]} s={[0.22, 0.5, 1.08]} m="fabric" />
        {[-0.05, 0.85, 1.75].map((x) => (
          <B key={x} p={[x + 0.2, 0.79, -2.72]} s={[0.8, 0.14, 0.95]} m="linen" />
        ))}
        {/* coffee table + books */}
        <B p={[1, 0.66, -1.15]} s={[1.35, 0.07, 0.75]} m="stone" bp />
        <B p={[1, 0.45, -1.15]} s={[1.15, 0.34, 0.55]} m="dark" cast={false} />
        <B p={[0.72, 0.735, -1.2]} s={[0.34, 0.05, 0.26]} m="gold" cast={false} />
        <B p={[1.15, 0.73, -1.05]} s={[0.28, 0.04, 0.22]} m="art2" cast={false} />
        {/* sideboard + art */}
        <B p={[1, 0.62, -4.55]} s={[2.9, 0.55, 0.48]} m="slat" bp />
        <B p={[0.35, 2.0, -4.8]} s={[1.25, 1.55, 0.06]} m="frame" />
        <B p={[0.35, 2.0, -4.76]} s={[1.08, 1.38, 0.05]} m="art1" cast={false} />
        <B p={[1.95, 1.85, -4.8]} s={[0.8, 1.15, 0.06]} m="frame" />
        <B p={[1.95, 1.85, -4.76]} s={[0.66, 1.0, 0.05]} m="art2" cast={false} />
        {/* floor lamp */}
        <group position={[3.45, 0.36, -4.1]}>
          <mesh castShadow position={[0, 0.78, 0]} material={MATS.dark}>
            <cylinderGeometry args={[0.025, 0.16, 1.55, 10]} />
          </mesh>
          <mesh position={[0, 1.6, 0]} material={MATS.bulb}>
            <sphereGeometry args={[0.12, 14, 14]} />
          </mesh>
        </group>
        {/* hearth on the kitchen partition */}
        <B p={[-1.83, 1.25, -1.7]} s={[0.16, 2.3, 1.5]} m="dark" bp />
        <B p={[-1.74, 0.75, -1.7]} s={[0.05, 0.6, 1.0]} m="flame" cast={false} />
        {/* plant */}
        <group position={[-1.3, 0.36, -4.3]}>
          <mesh castShadow position={[0, 0.18, 0]} material={MATS.dark}>
            <cylinderGeometry args={[0.22, 0.17, 0.36, 12]} />
          </mesh>
          <mesh castShadow position={[0, 0.85, 0]} material={MATS.green}>
            <icosahedronGeometry args={[0.42, 1]} />
          </mesh>
        </group>
        <pointLight ref={lightLiving} position={[1, 2.7, -1.2]} color="#ffd9a3" intensity={0} distance={9} decay={2} />
      </group>

      {/* ================= MASTER SUITE (x 4 → 8) ================= */}
      <group>
        <B p={[6.2, 0.34, -2.3]} s={[3.3, 0.05, 2.4]} m="rug" cast={false} />
        {/* bed */}
        <B p={[6.2, 0.52, -3.35]} s={[2.3, 0.34, 2.35]} m="slat" bp />
        <B p={[6.2, 0.79, -3.3]} s={[2.1, 0.22, 2.15]} m="bed" bp />
        <B p={[6.2, 0.92, -2.95]} s={[2.14, 0.12, 1.35]} m="linen" />
        <B p={[5.7, 0.95, -4.05]} s={[0.68, 0.16, 0.42]} m="bed" />
        <B p={[6.7, 0.95, -4.05]} s={[0.68, 0.16, 0.42]} m="bed" />
        <B p={[6.2, 1.25, -4.55]} s={[2.5, 1.35, 0.1]} m="cab" part="cab" />
        {/* nightstands + lamps */}
        {[4.85, 7.55].map((x) => (
          <group key={x}>
            <B p={[x, 0.55, -4.25]} s={[0.52, 0.42, 0.46]} m="dark" />
            <mesh position={[x, 0.88, -4.25]} material={MATS.gold} castShadow>
              <cylinderGeometry args={[0.05, 0.07, 0.22, 10]} />
            </mesh>
            <mesh position={[x, 1.03, -4.25]} material={MATS.bulb}>
              <sphereGeometry args={[0.07, 12, 12]} />
            </mesh>
          </group>
        ))}
        {/* wardrobe run */}
        <B p={[7.62, 1.5, 0.4]} s={[0.55, 2.4, 3.4]} m="cab" part="cab" bp />
        {/* bench */}
        <B p={[6.2, 0.55, -1.75]} s={[1.5, 0.22, 0.5]} m="linen" />
        <B p={[5.65, 0.42, -1.75]} s={[0.06, 0.26, 0.4]} m="dark" cast={false} />
        <B p={[6.75, 0.42, -1.75]} s={[0.06, 0.26, 0.4]} m="dark" cast={false} />
        {/* fluted en-suite glass */}
        <B p={[4.7, 1.6, -4.0]} s={[0.06, 2.6, 1.7]} m="glass" cast={false} />
        <B p={[4.7, 2.95, -4.0]} s={[0.1, 0.08, 1.8]} m="frame" cast={false} />
        <pointLight ref={lightSuite} position={[6.2, 2.7, -2.5]} color="#ffd9a3" intensity={0} distance={8} decay={2} />
      </group>
    </group>
  );
}
