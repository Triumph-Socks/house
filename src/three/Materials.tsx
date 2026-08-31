import { forwardRef } from "react";
import * as THREE from "three";
import { Edges } from "@react-three/drei";
import { useHome, SWATCHES, type PartId } from "../lib/store";

/* ------------------------------------------------------------------ */
/*  Shared material system — singletons so every mesh restyles at once */
/* ------------------------------------------------------------------ */
interface MatDef {
  c: string; // base color
  r: number; // roughness
  m?: number; // metalness
  bp: string; // blueprint tone
  dyn?: PartId; // driven by user swatch selection
  glass?: boolean;
  emissive?: string;
}

const DEFS: Record<string, MatDef> = {
  wall:     { c: "#f0ede6", r: 0.92, bp: "#1d4e79" },
  wallIn:   { c: "#eae6dc", r: 0.95, bp: "#1a4468" },
  ceil:     { c: "#e7e3d8", r: 0.95, bp: "#173d5e" },
  roof:     { c: "#26221e", r: 0.7, bp: "#0f2f4e" },
  slat:     { c: "#b98d5f", r: 0.6, bp: "#1f4a73" },
  floor:    { c: "#c7a87e", r: 0.5, bp: "#12365a", dyn: "floor" },
  glass:    { c: "#cfe0e4", r: 0.05, m: 0.1, bp: "#2b5f8f", glass: true },
  frame:    { c: "#26221e", r: 0.45, m: 0.55, bp: "#0e2a47" },
  cab:      { c: "#c9a876", r: 0.55, bp: "#1f4a73", dyn: "cab" },
  counter:  { c: "#e9e6de", r: 0.16, bp: "#27598a", dyn: "counter" },
  stone:    { c: "#b9b4a8", r: 0.85, bp: "#14385a" },
  path:     { c: "#cbc6ba", r: 0.9, bp: "#14385a" },
  grass:    { c: "#8a9478", r: 0.95, bp: "#0f2f4e" },
  water:    { c: "#7d9aa0", r: 0.08, m: 0.75, bp: "#1d4e79" },
  dark:     { c: "#2c2824", r: 0.6, bp: "#0e2a47" },
  fabric:   { c: "#d8d2c4", r: 0.95, bp: "#1a4468" },
  rug:      { c: "#c4b8a2", r: 1, bp: "#163a5c" },
  bed:      { c: "#e3ddd0", r: 0.95, bp: "#1a4468" },
  linen:    { c: "#cfc6b4", r: 1, bp: "#173d5e" },
  green:    { c: "#6f7d5c", r: 0.9, bp: "#12365a" },
  green2:   { c: "#8a9478", r: 0.9, bp: "#14385a" },
  trunk:    { c: "#6b5844", r: 0.9, bp: "#0f2f4e" },
  gold:     { c: "#c6a46b", r: 0.28, m: 0.85, bp: "#27598a" },
  appliance:{ c: "#d9d9d6", r: 0.2, m: 0.75, bp: "#20507d" },
  glow:     { c: "#4a3a24", r: 0.9, bp: "#1d4e79", emissive: "#ffb46b" },
  bulb:     { c: "#f5e6c8", r: 0.4, bp: "#1d4e79", emissive: "#ffd9a3" },
  flame:    { c: "#2a1206", r: 0.9, bp: "#0e2a47", emissive: "#ff7a2a" },
  art1:     { c: "#b8a98c", r: 0.9, bp: "#1a4468" },
  art2:     { c: "#77806b", r: 0.9, bp: "#173d5e" },
};

function makeMats() {
  const out: Record<string, THREE.MeshStandardMaterial> = {};
  for (const key of Object.keys(DEFS)) {
    const d = DEFS[key];
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(d.c),
      roughness: d.r,
      metalness: d.m ?? 0,
      transparent: !!d.glass,
      opacity: d.glass ? 0.17 : 1,
      envMapIntensity: key === "counter" || key === "gold" || key === "appliance" ? 1.2 : 0.55,
    });
    if (d.emissive) {
      mat.emissive = new THREE.Color(d.emissive);
      mat.emissiveIntensity = 0;
    }
    out[key] = mat;
  }
  return out;
}

export const MATS = makeMats();

/* mutable snapshot readable inside useFrame without re-renders */
export const matState = { bp: 0, night: 0, pendant: 0 };

const tmpC = new THREE.Color();
const tmpBp = new THREE.Color();
const GOLD = new THREE.Color("#c6a46b");

export function syncMaterials(opts: {
  sel: Record<PartId, string>;
  selected: PartId;
  t: number;
  night: number;
  pendant: number;
  blueprint: boolean;
}) {
  // smooth blueprint crossfade
  matState.bp += ((opts.blueprint ? 1 : 0) - matState.bp) * 0.09;
  matState.night = opts.night;
  matState.pendant = opts.pendant;
  const bp = matState.bp;
  const k = 0.12;

  for (const key of Object.keys(DEFS)) {
    const d = DEFS[key];
    const mat = MATS[key];
    let baseHex = d.c;
    const dyn = d.dyn;
    if (dyn) {
      const list = SWATCHES[dyn];
      const chosen = opts.sel[dyn];
      const sw = list.find((s) => s.id === chosen) ?? list[0];
      baseHex = sw.hex;
      const targetR = bp > 0.5 ? 0.9 : sw.rough;
      mat.roughness += (targetR - mat.roughness) * k;
    }
    tmpC.set(baseHex);
    tmpBp.set(d.bp);
    tmpC.lerp(tmpBp, bp);
    mat.color.lerp(tmpC, k);

    if (key === "glow") {
      mat.emissiveIntensity += ((opts.night * 1.5 * (1 - bp)) - mat.emissiveIntensity) * 0.08;
    } else if (key === "bulb") {
      mat.emissiveIntensity += ((opts.pendant * 2.6 * (1 - bp)) - mat.emissiveIntensity) * 0.1;
    } else if (key === "flame") {
      // flicker handled in House; blueprint dampens
    } else if (d.dyn === opts.selected && bp < 0.4) {
      mat.emissive.copy(GOLD);
      mat.emissiveIntensity += (0.16 + 0.1 * Math.sin(opts.t * 5.2) - mat.emissiveIntensity) * 0.2;
    } else if (mat.emissiveIntensity > 0.001) {
      mat.emissiveIntensity += (0 - mat.emissiveIntensity) * 0.15;
    }

    if (d.glass) mat.opacity = 0.17 + bp * 0.25;
  }
}

/* ------------------------------------------------------------------ */
/*  Tiny box primitive bound to the shared system                      */
/* ------------------------------------------------------------------ */
type V3 = [number, number, number];

export function BpEdges() {
  const bp = useHome((s) => s.blueprint);
  if (!bp) return null;
  return <Edges threshold={24} color="#d7e9ff" />;
}

interface BProps {
  p?: V3;
  s?: V3;
  r?: V3;
  m?: string;
  cast?: boolean;
  recv?: boolean;
  bp?: boolean; // show blueprint edges
  part?: PartId; // clickable → selects this material group
  vis?: boolean;
}

export const B = forwardRef<THREE.Mesh, BProps>(function B(
  { p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], m = "wall", cast = true, recv = true, bp = false, part, vis = true },
  ref
) {
  const interactive = !!part;
  return (
    <mesh
      ref={ref}
      position={p}
      rotation={r}
      castShadow={cast && !matState.bp}
      receiveShadow={recv}
      visible={vis}
      material={MATS[m]}
      onClick={
        interactive
          ? (e) => {
              e.stopPropagation();
              useHome.setState({ selected: part! });
            }
          : undefined
      }
      onPointerOver={
        interactive
          ? (e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }
          : undefined
      }
      onPointerOut={interactive ? () => (document.body.style.cursor = "default") : undefined}
    >
      <boxGeometry args={s} />
      {bp && <BpEdges />}
    </mesh>
  );
});
