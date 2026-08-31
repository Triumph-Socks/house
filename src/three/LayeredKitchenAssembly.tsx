import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { scrub, seg, easeIO, type PartId } from "../lib/store";
import { B, MATS, matState } from "./Materials";

/* ------------------------------------------------------------------
   LayeredKitchenAssembly — scroll-scrubbed construction sequence
   Phase 1  0.00–0.30  architectural frame: floor, wall panels, spots
   Phase 2  0.22–0.56  finishes: backsplash, reveal, shelf + objects
   Phase 3  0.42–0.82  cabinetry: runs, island, waterfall, uppers
   Phase 4  0.74–1.00  appliances, faucet, pendants, stools → light on
------------------------------------------------------------------- */

type V3 = [number, number, number];
type Anim = "rise" | "drop" | "slideZ" | "slideX" | "pop" | "growXZ";

interface Cfg {
  k: string;
  p: V3;
  s?: V3;
  m: string;
  anim: Anim;
  a: number;
  b: number;
  d?: number;
  part?: PartId;
  bp?: boolean;
  cast?: boolean;
  shape?: "cyl" | "sphere";
  r?: number;
  r2?: number;
  h?: number;
}

const CFGS: Cfg[] = [
  /* ---------- Phase 1 · frame ---------- */
  { k: "kfloor", p: [-5, 0.372, -2.6], s: [5.4, 0.024, 4.5], m: "stone", anim: "growXZ", a: 0.0, b: 0.16, cast: false },
  { k: "feature", p: [-3.98, 1.86, -4.72], s: [3.3, 3.0, 0.05], m: "slat", anim: "rise", a: 0.04, b: 0.2, bp: true },
  { k: "leftPanel", p: [-7.68, 1.86, 1.9], s: [0.05, 3.0, 2.9], m: "wallIn", anim: "rise", a: 0.08, b: 0.24 },
  { k: "spot1", p: [-6.6, 3.33, -3.4], m: "bulb", anim: "pop", a: 0.16, b: 0.28, shape: "cyl", r: 0.07, h: 0.04, cast: false },
  { k: "spot2", p: [-6.6, 3.33, -0.2], m: "bulb", anim: "pop", a: 0.19, b: 0.31, shape: "cyl", r: 0.07, h: 0.04, cast: false },
  { k: "spot3", p: [-3.0, 3.33, -3.4], m: "bulb", anim: "pop", a: 0.22, b: 0.34, shape: "cyl", r: 0.07, h: 0.04, cast: false },
  { k: "spot4", p: [-3.0, 3.33, -0.2], m: "bulb", anim: "pop", a: 0.25, b: 0.37, shape: "cyl", r: 0.07, h: 0.04, cast: false },

  /* ---------- Phase 2 · finishes ---------- */
  { k: "splash", p: [-3.98, 1.78, -4.69], s: [3.3, 0.92, 0.04], m: "counter", anim: "rise", a: 0.22, b: 0.36, part: "counter", bp: true },
  { k: "reveal", p: [-3.98, 2.27, -4.68], s: [3.3, 0.03, 0.05], m: "gold", anim: "pop", a: 0.3, b: 0.4, cast: false },
  { k: "shelf", p: [-7.58, 1.7, -2.2], s: [0.4, 0.05, 2.3], m: "slat", anim: "slideX", a: 0.34, b: 0.46, d: -0.35 },
  { k: "jar1", p: [-7.55, 1.84, -2.85], m: "dark", anim: "pop", a: 0.42, b: 0.52, shape: "cyl", r: 0.07, h: 0.22 },
  { k: "bowl", p: [-7.55, 1.8, -2.2], m: "gold", anim: "pop", a: 0.44, b: 0.54, shape: "sphere", r: 0.1 },
  { k: "jar2", p: [-7.55, 1.83, -1.55], m: "art2", anim: "pop", a: 0.46, b: 0.56, shape: "cyl", r: 0.06, h: 0.18 },

  /* ---------- Phase 3 · cabinetry ---------- */
  { k: "pantry", p: [-7.05, 1.56, -4.44], s: [0.75, 2.4, 0.66], m: "cab", anim: "rise", a: 0.5, b: 0.66, part: "cab", bp: true },
  { k: "lowerA", p: [-4.8, 0.81, -4.45], s: [1.6, 0.9, 0.62], m: "cab", anim: "slideZ", a: 0.42, b: 0.56, d: 0.75, part: "cab", bp: true },
  { k: "lowerB", p: [-3.2, 0.81, -4.45], s: [1.6, 0.9, 0.62], m: "cab", anim: "slideZ", a: 0.46, b: 0.6, d: 0.75, part: "cab" },
  { k: "ctop", p: [-3.98, 1.285, -4.43], s: [3.28, 0.05, 0.68], m: "counter", anim: "drop", a: 0.52, b: 0.64, d: 0.7, part: "counter", bp: true },
  { k: "upL", p: [-4.9, 2.15, -4.58], s: [1.4, 0.85, 0.36], m: "cab", anim: "drop", a: 0.58, b: 0.7, d: 0.85, part: "cab" },
  { k: "upR", p: [-3.1, 2.15, -4.58], s: [1.5, 0.85, 0.36], m: "cab", anim: "drop", a: 0.62, b: 0.74, d: 0.85, part: "cab" },
  { k: "stripL", p: [-4.9, 1.71, -4.42], s: [1.3, 0.015, 0.06], m: "bulb", anim: "pop", a: 0.72, b: 0.8, cast: false },
  { k: "stripR", p: [-3.1, 1.71, -4.42], s: [1.4, 0.015, 0.06], m: "bulb", anim: "pop", a: 0.74, b: 0.82, cast: false },
  { k: "islBase", p: [-5.0, 0.82, -1.5], s: [2.5, 0.92, 1.15], m: "cab", anim: "rise", a: 0.56, b: 0.72, part: "cab", bp: true },
  { k: "islTop", p: [-5.0, 1.31, -1.5], s: [2.74, 0.06, 1.32], m: "counter", anim: "drop", a: 0.66, b: 0.78, d: 0.6, part: "counter", bp: true },
  { k: "watL", p: [-6.34, 0.83, -1.5], s: [0.05, 0.94, 1.3], m: "counter", anim: "rise", a: 0.7, b: 0.82, part: "counter" },
  { k: "watR", p: [-3.66, 0.83, -1.5], s: [0.05, 0.94, 1.3], m: "counter", anim: "rise", a: 0.7, b: 0.82, part: "counter" },

  /* ---------- Phase 4 · appliances & light ---------- */
  { k: "fridge", p: [-6.15, 1.41, -4.42], s: [1.05, 2.1, 0.7], m: "appliance", anim: "rise", a: 0.74, b: 0.86, bp: true },
  { k: "fridgeHandle", p: [-5.7, 1.45, -4.05], s: [0.04, 1.0, 0.04], m: "gold", anim: "pop", a: 0.84, b: 0.92, cast: false },
  { k: "oven", p: [-4.8, 1.0, -4.11], s: [0.66, 0.62, 0.07], m: "appliance", anim: "pop", a: 0.78, b: 0.88 },
  { k: "hob", p: [-4.8, 1.32, -4.45], s: [0.78, 0.025, 0.52], m: "dark", anim: "pop", a: 0.8, b: 0.9, cast: false },
  { k: "hood", p: [-4.8, 2.4, -4.5], s: [0.95, 0.55, 0.55], m: "appliance", anim: "drop", a: 0.82, b: 0.92, d: 0.9, bp: true },
  { k: "hoodTrim", p: [-4.8, 2.14, -4.5], s: [0.97, 0.035, 0.57], m: "gold", anim: "drop", a: 0.82, b: 0.92, d: 0.9, cast: false },
  { k: "plantPot", p: [-2.55, 0.56, -4.25], m: "dark", anim: "pop", a: 0.9, b: 0.98, shape: "cyl", r: 0.19, r2: 0.15, h: 0.4 },
  { k: "plantLeaf", p: [-2.55, 1.05, -4.25], m: "green", anim: "pop", a: 0.92, b: 1.0, shape: "sphere", r: 0.34 },
];

export function LayeredKitchenAssembly() {
  const parts = useRef<Record<string, THREE.Object3D | null>>({});
  const bases = useRef<Record<string, V3>>({});
  const pendants = useRef<(THREE.Group | null)[]>([]);
  const stools = useRef<(THREE.Group | null)[]>([]);
  const faucet = useRef<THREE.Group>(null!);
  const islandLight = useRef<THREE.PointLight>(null!);

  useFrame(() => {
    const p = scrub.kitchen;

    for (const cfg of CFGS) {
      const node = parts.current[cfg.k];
      if (!node) continue;
      if (!bases.current[cfg.k]) {
        bases.current[cfg.k] = [node.position.x, node.position.y, node.position.z];
      }
      const base = bases.current[cfg.k];
      const e = easeIO(seg(p, cfg.a, cfg.b));
      const ee = Math.max(e, 0.0001);
      const s = cfg.s;
      switch (cfg.anim) {
        case "rise":
          node.scale.y = ee;
          if (s) node.position.y = base[1] - (s[1] / 2) * (1 - e);
          break;
        case "drop":
          node.position.y = base[1] + (cfg.d ?? 0.8) * (1 - e);
          break;
        case "slideZ":
          node.position.z = base[2] + (cfg.d ?? 0.6) * (1 - e);
          break;
        case "slideX":
          node.position.x = base[0] + (cfg.d ?? 0.5) * (1 - e);
          break;
        case "pop":
          node.scale.setScalar(ee);
          break;
        case "growXZ":
          node.scale.x = ee;
          node.scale.z = ee;
          break;
      }
    }

    // pendant trio descends, then light blooms on
    pendants.current.forEach((g, i) => {
      if (!g) return;
      const e = easeIO(seg(p, 0.86 + i * 0.035, 0.96 + i * 0.035));
      g.position.y = 1.15 * (1 - e);
      g.visible = e > 0.001;
    });

    stools.current.forEach((g, i) => {
      if (!g) return;
      const e = easeIO(seg(p, 0.88 + i * 0.03, 0.98 + i * 0.03));
      g.scale.y = Math.max(e, 0.0001);
      g.visible = e > 0.001;
    });

    if (faucet.current) {
      const e = easeIO(seg(p, 0.84, 0.94));
      faucet.current.scale.y = Math.max(e, 0.0001);
      faucet.current.visible = e > 0.001;
    }

    if (islandLight.current) {
      const on = seg(p, 0.88, 1);
      islandLight.current.intensity = (on * 2.0 + matState.night * 0.5) * (1 - matState.bp);
    }
  });

  const setRef = (k: string) => (el: THREE.Object3D | null) => {
    parts.current[k] = el;
  };

  return (
    <group>
      {CFGS.map((cfg) =>
        cfg.shape === "cyl" ? (
          <mesh key={cfg.k} ref={setRef(cfg.k)} position={cfg.p} castShadow={cfg.cast ?? true} material={MATS[cfg.m]}>
            <cylinderGeometry args={[cfg.r!, cfg.r2 ?? cfg.r!, cfg.h!, 16]} />
          </mesh>
        ) : cfg.shape === "sphere" ? (
          <mesh key={cfg.k} ref={setRef(cfg.k)} position={cfg.p} castShadow={cfg.cast ?? true} material={MATS[cfg.m]}>
            <sphereGeometry args={[cfg.r!, 14, 14]} />
          </mesh>
        ) : (
          <B
            key={cfg.k}
            ref={setRef(cfg.k) as React.Ref<THREE.Mesh>}
            p={cfg.p}
            s={cfg.s}
            m={cfg.m}
            part={cfg.part}
            bp={cfg.bp}
            cast={cfg.cast ?? true}
          />
        )
      )}

      {/* faucet — grows from the counter */}
      <group ref={faucet} position={[-3.2, 1.31, -4.58]} visible={false}>
        <mesh castShadow position={[0, 0.16, 0]} material={MATS.gold}>
          <cylinderGeometry args={[0.022, 0.028, 0.32, 10]} />
        </mesh>
        <mesh position={[0, 0.31, 0.1]} material={MATS.gold}>
          <boxGeometry args={[0.024, 0.024, 0.22]} />
        </mesh>
      </group>

      {/* island pendants */}
      {[-5.8, -5.0, -4.2].map((x, i) => (
        <group key={x} ref={(el) => void (pendants.current[i] = el)} position={[x, 0, -1.5]} visible={false}>
          <mesh position={[0, 2.92, 0]} material={MATS.dark}>
            <cylinderGeometry args={[0.008, 0.008, 0.78, 6]} />
          </mesh>
          <mesh castShadow position={[0, 2.45, 0]} material={MATS.dark}>
            <cylinderGeometry args={[0.15, 0.21, 0.18, 18]} />
          </mesh>
          <mesh position={[0, 2.36, 0]} material={MATS.bulb}>
            <sphereGeometry args={[0.055, 12, 12]} />
          </mesh>
        </group>
      ))}

      {/* island stools */}
      {[-5.8, -5.0, -4.2].map((x, i) => (
        <group key={x} ref={(el) => void (stools.current[i] = el)} position={[x, 0.36, -0.5]} visible={false}>
          <mesh position={[0, 0.02, 0]} material={MATS.dark}>
            <cylinderGeometry args={[0.16, 0.18, 0.03, 14]} />
          </mesh>
          <mesh position={[0, 0.34, 0]} material={MATS.dark}>
            <cylinderGeometry args={[0.024, 0.024, 0.62, 8]} />
          </mesh>
          <mesh castShadow position={[0, 0.67, 0]} material={MATS.slat}>
            <cylinderGeometry args={[0.2, 0.19, 0.06, 16]} />
          </mesh>
        </group>
      ))}

      <pointLight ref={islandLight} position={[-5.0, 2.2, -1.5]} color="#ffd9a3" intensity={0} distance={7.5} decay={2} />

      {/* ---- static dining nook (present on the plan from the start) ---- */}
      <group>
        <B p={[-5, 1.09, 3.0]} s={[1.9, 0.05, 0.95]} m="slat" bp />
        {[
          [-5.85, 2.62],
          [-4.15, 2.62],
          [-5.85, 3.38],
          [-4.15, 3.38],
        ].map(([x, z], i) => (
          <B key={i} p={[x, 0.72, z]} s={[0.06, 0.72, 0.06]} m="dark" cast={false} />
        ))}
        <B p={[-5, 0.8, 2.3]} s={[1.5, 0.07, 0.34]} m="linen" />
        <B p={[-5, 0.8, 3.7]} s={[1.5, 0.07, 0.34]} m="linen" />
        <mesh position={[-5, 2.85, 3.0]} material={MATS.dark}>
          <cylinderGeometry args={[0.008, 0.008, 0.9, 6]} />
        </mesh>
        <mesh castShadow position={[-5, 2.42, 3.0]} material={MATS.dark}>
          <cylinderGeometry args={[0.13, 0.18, 0.16, 16]} />
        </mesh>
        <mesh position={[-5, 2.34, 3.0]} material={MATS.bulb}>
          <sphereGeometry args={[0.05, 12, 12]} />
        </mesh>
      </group>
    </group>
  );
}
