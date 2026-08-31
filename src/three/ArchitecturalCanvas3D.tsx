import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  PerformanceMonitor,
  Stars,
  Grid,
  Html,
} from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { scrub, useHome, lenisHolder, seg } from "../lib/store";
import { syncMaterials, matState } from "./Materials";
import { House } from "./House";
import { LayeredKitchenAssembly } from "./LayeredKitchenAssembly";

/* ------------------------------------------------------------------ */
/*  Sky palette — piecewise color ramp across the day                  */
/* ------------------------------------------------------------------ */
const SKY_STOPS: [number, string][] = [
  [0, "#0d141d"],
  [4.5, "#101a26"],
  [6, "#33303f"],
  [7.5, "#f0c48f"],
  [10, "#e7e3d9"],
  [15, "#e4dfd2"],
  [17.5, "#f0c48f"],
  [19, "#4a3f52"],
  [20.5, "#16202c"],
  [24, "#0d141d"],
];

function skyColorAt(h: number, target: THREE.Color) {
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const [t0, c0] = SKY_STOPS[i];
    const [t1, c1] = SKY_STOPS[i + 1];
    if (h >= t0 && h <= t1) {
      const f = (h - t0) / (t1 - t0);
      target.set(c0).lerp(new THREE.Color(c1), f);
      return target;
    }
  }
  return target.set("#0d141d");
}

const sunColorA = new THREE.Color("#ffd9a0");
const sunColorB = new THREE.Color("#fff3e0");
const moonColor = new THREE.Color("#8fa3c8");
const bpNavy = new THREE.Color("#0e2a47");
const tmpSky = new THREE.Color();
const tmpTarget = new THREE.Vector3();

/* ------------------------------------------------------------------ */
/*  Lighting rig + material sync                                       */
/* ------------------------------------------------------------------ */
function LightingRig() {
  const sun = useRef<THREE.DirectionalLight>(null!);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const amb = useRef<THREE.AmbientLight>(null!);
  const starsRef = useRef<THREE.Group>(null!);
  const { scene } = useThree();

  useEffect(() => {
    scene.fog = new THREE.Fog("#e7e3d9", 36, 120);
    scene.background = new THREE.Color("#e7e3d9");
  }, [scene]);

  useFrame((state, dt) => {
    const st = useHome.getState();
    const h = st.timeOfDay * 24;
    const alt = h >= 6 && h <= 18 ? Math.sin(((h - 6) / 12) * Math.PI) : h < 6 ? -Math.sin(((6 - h) / 6) * Math.PI * 0.5) : -Math.sin(((h - 18) / 6) * Math.PI * 0.5);
    const day = THREE.MathUtils.smoothstep(alt, -0.02, 0.4);
    const night = 1 - THREE.MathUtils.smoothstep(alt, -0.14, 0.1);

    // sun arc
    const az = THREE.MathUtils.lerp(-1.15, 1.15, THREE.MathUtils.clamp((h - 6) / 12, 0, 1));
    const el = Math.max(alt, 0.03) * 1.05;
    sun.current.position.set(Math.sin(az) * 27, Math.sin(el) * 25 + 2.5, Math.cos(az) * 19);
    const warm = 1 - THREE.MathUtils.smoothstep(alt, 0.02, 0.55);
    sun.current.color.copy(sunColorB).lerp(sunColorA, warm).lerp(moonColor, night);
    const targetInt = day * 2.9 + night * 0.4;
    sun.current.intensity += (targetInt - sun.current.intensity) * Math.min(1, dt * 4);

    hemi.current.intensity = 0.3 + day * 0.5;
    amb.current.intensity = 0.16 + day * 0.14;

    // sky + fog (blueprint mode crossfades the sky to drafting navy)
    skyColorAt(h, tmpSky);
    tmpSky.lerp(bpNavy, matState.bp);
    (scene.background as THREE.Color).lerp(tmpSky, Math.min(1, dt * 3.5));
    (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);

    if (starsRef.current) {
      starsRef.current.visible = night > 0.04;
      starsRef.current.rotation.y += dt * 0.004;
    }

    // kitchen pendants: on once assembled, warmer at night
    const pendant = Math.min(1, seg(scrub.kitchen, 0.82, 0.97) + night * 0.25);

    syncMaterials({
      sel: st.mats,
      selected: st.selected,
      t: state.clock.elapsedTime,
      night,
      pendant,
      blueprint: st.blueprint,
    });
  });

  return (
    <>
      <ambientLight ref={amb} intensity={0.2} color="#efe8dc" />
      <hemisphereLight ref={hemi} args={["#e9e4d8", "#6b6152", 0.5]} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={2.6}
        position={[18, 22, 14]}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={2}
        shadow-camera-far={70}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <group ref={starsRef} visible={false}>
        <Stars radius={95} depth={40} count={1400} factor={3.2} saturation={0} fade speed={0.6} />
      </group>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Scroll-driven camera with damped parallax                          */
/* ------------------------------------------------------------------ */
const camCurrent = new THREE.Vector3(21, 8.5, 25);
const lookCurrent = new THREE.Vector3(0, 2.4, 0);

function CameraRig() {
  const { camera, size } = useThree();
  const smooth = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = size.width < 768 ? 63 : 50;
    cam.updateProjectionMatrix();
  }, [camera, size]);

  useFrame((_, dt) => {
    const c = scrub.cam;
    const p = scrub.pointer;
    smooth.current.x += (p.x - smooth.current.x) * Math.min(1, dt * 3);
    smooth.current.y += (p.y - smooth.current.y) * Math.min(1, dt * 3);

    const d = 1 - Math.exp(-dt * 3.4);
    camCurrent.x += (c.px + smooth.current.x * 0.6 - camCurrent.x) * d;
    camCurrent.y += (c.py - smooth.current.y * 0.35 - camCurrent.y) * d;
    camCurrent.z += (c.pz - camCurrent.z) * d;
    camera.position.copy(camCurrent);

    tmpTarget.set(
      c.tx + smooth.current.x * 0.25,
      c.ty - smooth.current.y * 0.18,
      c.tz
    );
    lookCurrent.lerp(tmpTarget, d);
    camera.lookAt(lookCurrent);
  });
  return null;
}

/* ------------------------------------------------------------------ */
/*  Adaptive resolution — holds 60fps on weaker GPUs                   */
/* ------------------------------------------------------------------ */
function AdaptiveDpr() {
  const gl = useThree((s) => s.gl);
  return (
    <PerformanceMonitor
      onDecline={() => gl.setPixelRatio(Math.max(1, gl.getPixelRatio() - 0.25))}
      onIncline={() => gl.setPixelRatio(Math.min(2, gl.getPixelRatio() + 0.25))}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Dust motes drifting in the light                                   */
/* ------------------------------------------------------------------ */
function Dust() {
  const ref = useRef<THREE.Points>(null!);
  const count = 170;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 15;
      arr[i * 3 + 1] = 0.4 + Math.random() * 2.7;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 9;
    }
    return arr;
  }, []);

  useFrame((state, dt) => {
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = pos.getY(i) + dt * 0.09;
      if (y > 3.2) y = 0.35;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(state.clock.elapsedTime * 0.4 + i) * dt * 0.02);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.022}
        color="#fff3d8"
        transparent
        opacity={0.5}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/*  Room hotspots — shown over the sliced plan                         */
/* ------------------------------------------------------------------ */
const HOTSPOTS: { pos: [number, number, number]; label: string; target: string; code: string }[] = [
  { pos: [-5, 1.5, -1.2], label: "Chef's Kitchen", target: "#s-kitchen", code: "K-01" },
  { pos: [1, 1.5, -0.6], label: "Sunlit Living Room", target: "#s-living", code: "L-02" },
  { pos: [6.2, 1.5, -0.8], label: "Master Suite", target: "#s-suite", code: "M-03" },
];

function Hotspots() {
  const section = useHome((s) => s.section);
  const blueprint = useHome((s) => s.blueprint);
  if (section !== 2 || blueprint) return null;
  return (
    <>
      {HOTSPOTS.map((h) => (
        <Html key={h.code} position={h.pos} center zIndexRange={[30, 10]} style={{ pointerEvents: "auto" }}>
          <button
            className="hs-marker group flex flex-col items-center"
            onClick={() => {
              lenisHolder.current?.scrollTo(h.target, { duration: 1500 });
            }}
          >
            <span className="relative block h-9 w-9">
              <span className="hotspot-ring absolute inset-0 rounded-full border border-gold" />
              <span className="absolute inset-0 m-auto h-3 w-3 rounded-full bg-gold shadow-[0_0_14px_rgba(198,164,107,0.9)] transition-transform duration-300 group-hover:scale-125" />
            </span>
            <span className="mt-2 whitespace-nowrap border border-paper/25 bg-ink/80 px-2.5 py-1 font-tech text-[10px] tracking-[0.18em] text-paper backdrop-blur-sm transition-colors duration-300 group-hover:border-gold group-hover:text-gold-soft">
              {h.code} · {h.label.toUpperCase()}
            </span>
          </button>
        </Html>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Blueprint ground grid                                              */
/* ------------------------------------------------------------------ */
function BlueprintGrid() {
  const bp = useHome((s) => s.blueprint);
  if (!bp) return null;
  return (
    <Grid
      position={[0, 0.04, 0]}
      args={[90, 90]}
      cellSize={0.5}
      cellThickness={0.55}
      cellColor="#2b5f8f"
      sectionSize={2.5}
      sectionThickness={1.1}
      sectionColor="#5d8fc4"
      fadeDistance={60}
      fadeStrength={1.2}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Main canvas                                                        */
/* ------------------------------------------------------------------ */
export default function ArchitecturalCanvas3D() {
  return (
    <div className="fixed inset-0 z-0">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 50, near: 0.1, far: 260, position: [21, 8.5, 25] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <AdaptiveDpr />
        <LightingRig />
        <CameraRig />

        <group position={[0, 0, 0]}>
          <House />
          <LayeredKitchenAssembly />
          <Dust />
          <Hotspots />
          <BlueprintGrid />
        </group>

        <Environment resolution={256} frames={1}>
          <Lightformer intensity={2.2} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} color="#fff6e6" />
          <Lightformer intensity={1.1} position={[-9, 3, 4]} rotation-y={Math.PI / 2} scale={[9, 4, 1]} color="#ffe8c8" />
          <Lightformer intensity={0.7} position={[9, 2, -4]} rotation-y={-Math.PI / 2} scale={[7, 3, 1]} color="#dfe8ea" />
          <Lightformer form="ring" intensity={0.5} position={[0, 4, -10]} scale={[5, 5, 1]} color="#c6a46b" />
        </Environment>

        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.85} luminanceSmoothing={0.2} levels={7} />
          <Vignette eskil={false} offset={0.32} darkness={0.34} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
