import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import ArchitecturalCanvas3D from "./three/ArchitecturalCanvas3D";
import { Overlay } from "./ui/Overlay";
import { MaterialSwapperUI } from "./ui/MaterialSwapperUI";
import { EstimatorWizard } from "./ui/EstimatorWizard";
import { scrub, useHome, lenisHolder, SECTIONS } from "./lib/store";

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  useEffect(() => {
    /* ---------- smooth scroll engine ---------- */
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({ duration: reduced ? 0 : 1.15, wheelMultiplier: 0.95 });
    lenisHolder.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const ticker = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    /* ---------- pointer parallax ---------- */
    const onPointer = (e: PointerEvent) => {
      scrub.pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      scrub.pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointer);

    const ctx = gsap.context(() => {

      /* ---------- section index tracking ---------- */
      SECTIONS.forEach((s, i) => {
        ScrollTrigger.create({
          trigger: `#${s.id}`,
          start: "top 55%",
          end: "bottom 45%",
          onToggle: (self) => {
            if (self.isActive) useHome.getState().setSection(i);
          },
        });
      });

      /* ---------- camera flight path (scrubbed per chapter) ---------- */
      const cam = scrub.cam;
      const flight = (id: string) =>
        gsap.timeline({
          scrollTrigger: { trigger: `#${id}`, start: "top bottom", end: "bottom top", scrub: 1.15 },
          defaults: { ease: "none" },
        });

      flight("s-intro").to(cam, { px: 18.5, py: 7.4, pz: 21.8, tx: -0.4, ty: 2.3, tz: 0, duration: 1 });

      flight("s-exterior").to(cam, { px: 12.5, py: 5.4, pz: 16.8, tx: -1, ty: 2.1, tz: 0, duration: 1 });

      flight("s-plan")
        .to(cam, { px: 15.5, py: 20.5, pz: 14.5, tx: 0, ty: 0, tz: 0, duration: 0.72 }, 0)
        .to(scrub, { cutaway: 1, duration: 0.55 }, 0.16);

      flight("s-kitchen")
        .to(cam, { px: -4.55, py: 1.68, pz: 1.7, tx: -5.35, ty: 1.2, tz: -3.4, duration: 0.42 }, 0)
        .to(scrub, { cutaway: 0, duration: 0.24 }, 0.56)
        .to(scrub, { kitchen: 1, duration: 0.62 }, 0.32);

      flight("s-living").to(cam, { px: 0.6, py: 1.62, pz: 2.3, tx: 1.15, ty: 1.25, tz: -3.4, duration: 1 });

      flight("s-suite").to(cam, { px: 5.1, py: 1.6, pz: 1.9, tx: 6.3, ty: 1.05, tz: -3.2, duration: 1 });

      flight("s-estimate").to(cam, { px: 0, py: 10.5, pz: 21.5, tx: 0, ty: 2, tz: 0, duration: 0.6 }, 0);

      /* ---------- scroll reveals ---------- */
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 36, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.95,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 86%", once: true },
          }
        );
      });
    });

    return () => {
      ctx.revert();
      gsap.ticker.remove(ticker);
      window.removeEventListener("pointermove", onPointer);
      lenisHolder.current?.destroy();
      lenisHolder.current = null;
    };
  }, []);

  return (
    <>
      {/* 3D stage — fixed behind everything */}
      <ArchitecturalCanvas3D />

      {/* scroll track */}
      <main className="pointer-events-none relative z-10">
        {/* ---------- 00 · prologue ---------- */}
        <section id="s-intro" className="relative flex min-h-[115vh] flex-col justify-end overflow-hidden px-5 pb-40 md:px-10">
          <span aria-hidden className="text-outline pointer-events-none absolute -right-6 top-6 select-none font-display text-[42vw] leading-none opacity-25 lg:text-[26rem]">
            7
          </span>
          <div className="relative max-w-3xl">
            <p className="font-tech text-[10px] tracking-[0.4em] text-gold uppercase">Meridian Atelier — Residential Study N°7</p>
            <h1 className="mt-5 font-display text-[13.5vw] leading-[0.98] text-paper sm:text-7xl lg:text-[6.6rem]">
              A house you can
              <br />
              <em className="font-light text-gold-soft italic">walk through</em>
              <br />
              before it exists.
            </h1>
            <p className="mt-7 max-w-md text-[15px] leading-relaxed text-paper/65">
              Scroll to glide from the street, over a sliced floor plan, and into a kitchen that assembles itself —
              layer by layer — under a sun you control.
            </p>
            <div className="mt-10 flex flex-wrap gap-x-10 gap-y-3 font-tech text-[10px] tracking-[0.22em] text-paper/50 uppercase">
              <span><b className="text-gold">320 m²</b> · pavilion plan</span>
              <span><b className="text-gold">5</b> · chapters</span>
              <span><b className="text-gold">60 fps</b> · live WebGL</span>
            </div>
          </div>
          <div className="absolute bottom-9 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3">
            <span className="font-tech text-[9px] tracking-[0.4em] text-paper/60 uppercase">Scroll to enter</span>
            <span className="cue-line relative block h-14 w-px overflow-hidden bg-paper/15" />
          </div>
        </section>

        {/* ---------- 01 · exterior ---------- */}
        <section id="s-exterior" className="relative min-h-[175vh]" />

        {/* ---------- 02 · floor plan ---------- */}
        <section id="s-plan" className="relative min-h-[280vh]" />

        {/* ---------- 03 · kitchen assembly ---------- */}
        <section id="s-kitchen" className="relative min-h-[440vh]" />

        {/* ---------- 04 · living ---------- */}
        <section id="s-living" className="relative min-h-[185vh]" />

        {/* ---------- 05 · master suite ---------- */}
        <section id="s-suite" className="relative min-h-[185vh]" />

        {/* ---------- 06 · estimator + inquiry ---------- */}
        <section id="s-estimate" className="relative border-t-2 border-gold bg-paper py-28 md:py-36">
          <div className="pointer-events-auto">
            <EstimatorWizard />
            <footer className="mx-auto mt-24 flex w-full max-w-6xl flex-col gap-3 border-t border-ink/15 px-6 pt-6 font-tech text-[9px] tracking-[0.18em] text-ink/45 uppercase md:flex-row md:items-center md:justify-between">
              <span>Meridian Atelier · Dream Home 3D · Study N°7</span>
              <span>Rendered live in your browser — WebGL · R3F · GSAP ScrollTrigger</span>
              <span>© 2026 · A fictional practice</span>
            </footer>
          </div>
        </section>
      </main>

      {/* HUD */}
      <Overlay />
      <MaterialSwapperUI />
    </>
  );
}
