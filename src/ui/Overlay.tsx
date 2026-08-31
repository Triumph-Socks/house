import { useHome, SECTIONS, lenisHolder } from "../lib/store";

/* ------------------------------------------------------------------ */
/*  Fixed HUD layered over the 3D canvas                               */
/* ------------------------------------------------------------------ */

function BrandMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="6" fill="#1C1917" stroke="#C6A46B" strokeWidth="1" />
      <path d="M8 22V13l8-6 8 6v9h-6v-6h-4v6z" fill="#C6A46B" />
    </svg>
  );
}

function SunIcon({ t }: { t: number }) {
  const night = t < 0.21 || t > 0.86;
  return (
    <span
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/50 text-gold transition-colors"
      style={{ transform: `rotate(${t * 360}deg)` }}
    >
      {night ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}

function phaseName(h: number) {
  if (h < 5 || h >= 21) return "Deep Night";
  if (h < 8) return "Golden Morning";
  if (h < 11) return "Late Morning";
  if (h < 15) return "High Noon";
  if (h < 17.5) return "Afternoon";
  if (h < 19.5) return "Golden Hour";
  return "Evening Twilight";
}

function formatClock(t: number) {
  const h = Math.floor(t * 24);
  const m = Math.floor((t * 24 - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

const goTo = (id: string) => lenisHolder.current?.scrollTo(`#${id}`, { duration: 1300 });

export function Overlay() {
  const section = useHome((s) => s.section);
  const blueprint = useHome((s) => s.blueprint);
  const setBlueprint = useHome((s) => s.setBlueprint);
  const timeOfDay = useHome((s) => s.timeOfDay);
  const setTimeOfDay = useHome((s) => s.setTimeOfDay);
  const meta = SECTIONS[section];
  const hours = timeOfDay * 24;

  return (
    <>
      {/* ---------- top bar ---------- */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-4 md:px-8">
        <button className="pointer-events-auto flex items-center gap-3 text-left" onClick={() => goTo("s-intro")}>
          <BrandMark />
          <span className="leading-none">
            <span className="block font-display text-lg tracking-wide text-paper">Meridian Atelier</span>
            <span className="mt-1 block font-tech text-[9px] tracking-[0.32em] text-gold">DREAM HOME · STUDY N°7</span>
          </span>
        </button>

        <nav className="pointer-events-auto hidden items-center gap-6 md:flex">
          {SECTIONS.slice(1).map((s, i) => (
            <button
              key={s.id}
              onClick={() => goTo(s.id)}
              className={`font-tech text-[10px] tracking-[0.22em] uppercase transition-colors duration-300 ${
                section === i + 1 ? "text-gold" : "text-paper/55 hover:text-paper"
              }`}
            >
              {s.nav}
            </button>
          ))}
          <button
            onClick={() => goTo("s-estimate")}
            className="border border-gold/70 px-4 py-2 font-tech text-[10px] tracking-[0.22em] text-gold uppercase transition-all duration-300 hover:bg-gold hover:text-ink"
          >
            Get Estimate
          </button>
        </nav>
      </header>

      {/* ---------- progress rail ---------- */}
      {section !== 3 && (
        <aside className="fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-4 lg:flex">
          {SECTIONS.map((s, i) => (
            <button key={s.id} onClick={() => goTo(s.id)} className="group flex items-center gap-3">
              <span
                className={`font-tech text-[9px] tracking-[0.25em] uppercase transition-all duration-300 ${
                  section === i ? "text-gold opacity-100" : "text-paper/0 group-hover:text-paper/70"
                }`}
              >
                {s.nav}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  section === i ? "h-2.5 w-2.5 bg-gold shadow-[0_0_10px_rgba(198,164,107,0.8)]" : "h-1.5 w-1.5 bg-paper/35 group-hover:bg-paper/70"
                }`}
              />
            </button>
          ))}
        </aside>
      )}

      {/* ---------- cinematic caption ---------- */}
      <div
        className={`pointer-events-none fixed bottom-28 left-5 z-40 max-w-md transition-opacity duration-500 md:bottom-24 md:left-10 ${
          section === 0 || section === 6 ? "opacity-0" : "opacity-100"
        }`}
      >
        <div key={section}>
          <p className="rise-in font-tech text-[10px] tracking-[0.34em] text-gold uppercase" style={{ animationDelay: "0ms" }}>
            {meta.kicker}
          </p>
          <h2 className="rise-in mt-3 font-display text-4xl leading-[1.04] text-paper md:text-[3.4rem]" style={{ animationDelay: "90ms" }}>
            {meta.title}{" "}
            <em className="font-light text-gold-soft italic">{meta.accent}</em>
          </h2>
          <p className="rise-in mt-4 hidden max-w-sm text-sm leading-relaxed text-paper/65 md:block" style={{ animationDelay: "180ms" }}>
            {meta.body}
          </p>
        </div>
      </div>

      {/* ---------- blueprint / cutaway switcher ---------- */}
      {section === 2 && (
        <div className="rise-in fixed bottom-[104px] left-1/2 z-40 -translate-x-1/2">
          <div className="pointer-events-auto flex border border-paper/20 bg-ink/75 p-1 backdrop-blur-md">
            <button
              onClick={() => setBlueprint(true)}
              className={`px-4 py-2 font-tech text-[10px] tracking-[0.22em] uppercase transition-all duration-300 ${
                blueprint ? "bg-gold text-ink" : "text-paper/70 hover:text-paper"
              }`}
            >
              2D Blueprint
            </button>
            <button
              onClick={() => setBlueprint(false)}
              className={`px-4 py-2 font-tech text-[10px] tracking-[0.22em] uppercase transition-all duration-300 ${
                !blueprint ? "bg-gold text-ink" : "text-paper/70 hover:text-paper"
              }`}
            >
              3D Cutaway
            </button>
          </div>
        </div>
      )}

      {/* ---------- day → night slider ---------- */}
      <div className="fixed bottom-5 left-1/2 z-40 w-[min(430px,88vw)] -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-3 border border-paper/15 bg-ink/75 px-4 py-3 backdrop-blur-md">
          <SunIcon t={timeOfDay} />
          <div className="min-w-0 flex-1">
            <input
              aria-label="Time of day"
              className="tod-slider"
              type="range"
              min={0}
              max={1}
              step={0.002}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
            />
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="font-tech text-[10px] tracking-[0.2em] text-paper/85">{formatClock(timeOfDay)}</span>
              <span className="font-tech text-[9px] tracking-[0.24em] text-gold uppercase">{phaseName(hours)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- atmosphere ---------- */}
      <div className="noise-overlay" />
      <div className="vignette-overlay" />
    </>
  );
}
