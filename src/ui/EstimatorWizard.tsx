import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";

/* ------------------------------------------------------------------ */
/*  Client project inquiry + live budget estimator                     */
/* ------------------------------------------------------------------ */

type Tier = "std" | "lux" | "ultra";

const TIERS: { id: Tier; name: string; rate: number; blurb: string }[] = [
  { id: "std", name: "Standard", rate: 185, blurb: "Quality engineered oak, quartz surfaces, matte black fixtures." },
  { id: "lux", name: "Luxury", rate: 310, blurb: "The Study N°7 spec — smoked walnut, marble, champagne brass." },
  { id: "ultra", name: "Ultra-Custom", rate: 520, blurb: "Bespoke millwork, imported stone, fully integrated automation." },
];

const ADDONS = [
  { id: "landscape", name: "Landscape + reflecting pool", cost: 68000 },
  { id: "smart", name: "Smart-home integration", cost: 24000 },
  { id: "furnish", name: "Curated furnishing package", cost: 46000 },
  { id: "solar", name: "Solar + battery envelope", cost: 31000 },
];

const fmt = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

function Stepper({ label, value, onChange, min, max }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <div className="flex items-center justify-between border border-ink/15 bg-paper px-4 py-3">
      <span className="font-tech text-[10px] tracking-[0.24em] text-ink/60 uppercase">{label}</span>
      <span className="flex items-center gap-4">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          className="grid h-7 w-7 place-items-center border border-ink/25 text-ink transition-colors hover:bg-ink hover:text-paper"
          aria-label={`decrease ${label}`}
        >
          −
        </button>
        <span className="w-6 text-center font-display text-xl text-ink">{value}</span>
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          className="grid h-7 w-7 place-items-center border border-ink/25 text-ink transition-colors hover:bg-ink hover:text-paper"
          aria-label={`increase ${label}`}
        >
          +
        </button>
      </span>
    </div>
  );
}

export function EstimatorWizard() {
  const [area, setArea] = useState(2800);
  const [beds, setBeds] = useState(4);
  const [baths, setBaths] = useState(3);
  const [tier, setTier] = useState<Tier>("lux");
  const [addons, setAddons] = useState<Record<string, boolean>>({ smart: true });
  const [modal, setModal] = useState(false);
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const rate = TIERS.find((t) => t.id === tier)!.rate;
  const base = area * rate;
  const complexity = Math.max(0, beds - 3) * 4800 + Math.max(0, baths - 2) * 6500;
  const addonTotal = ADDONS.reduce((s, a) => s + (addons[a.id] ? a.cost : 0), 0);
  const total = base + complexity + addonTotal;

  /* animated count-up */
  const countRef = useRef({ v: total });
  const [display, setDisplay] = useState(total);
  useLayoutEffect(() => {
    gsap.to(countRef.current, {
      v: total,
      duration: 0.9,
      ease: "power2.out",
      onUpdate: () => setDisplay(Math.round(countRef.current.v)),
    });
  }, [total]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      {/* ---------- left · pitch ---------- */}
      <div className="flex flex-col justify-center">
        <p data-reveal className="font-tech text-[10px] tracking-[0.34em] text-gold-2 uppercase">
          06 · Your Build
        </p>
        <h2 data-reveal className="mt-4 font-display text-5xl leading-[1.02] text-ink md:text-6xl">
          Price the dream, <em className="font-light text-gold-2 italic">to the digit.</em>
        </h2>
        <p data-reveal className="mt-6 max-w-md text-[15px] leading-relaxed text-ink/65">
          Every option you just walked through — the walnut, the marble, the morning light — maps straight into this
          estimate. Adjust the brief, watch the number breathe, then send it to our atelier for a formal proposal.
        </p>

        <dl data-reveal className="mt-10 grid grid-cols-3 gap-6 border-t border-ink/15 pt-8">
          {[
            ["14 wks", "Design development"],
            ["8.5%", "Architect fee band"],
            ["48 hrs", "Proposal turnaround"],
          ].map(([v, l]) => (
            <div key={l}>
              <dt className="font-display text-2xl text-ink md:text-3xl">{v}</dt>
              <dd className="mt-1 font-tech text-[9px] tracking-[0.2em] text-ink/50 uppercase">{l}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* ---------- right · configurator ---------- */}
      <div data-reveal className="border border-ink/15 bg-paper-2/80 p-6 shadow-[0_30px_80px_-30px_rgba(28,25,23,0.4)] md:p-8">
        {/* area */}
        <div className="flex items-baseline justify-between">
          <label htmlFor="area" className="font-tech text-[10px] tracking-[0.24em] text-ink/60 uppercase">
            Interior area
          </label>
          <span className="font-display text-3xl text-ink">
            {area.toLocaleString()} <span className="text-base text-ink/50">sq ft</span>
          </span>
        </div>
        <input id="area" className="est-slider mt-3" type="range" min={1200} max={6000} step={50} value={area} onChange={(e) => setArea(+e.target.value)} />
        <div className="mt-1 flex justify-between font-tech text-[9px] text-ink/40">
          <span>1,200</span>
          <span>6,000</span>
        </div>

        {/* rooms */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Stepper label="Bedrooms" value={beds} onChange={setBeds} min={2} max={6} />
          <Stepper label="Bathrooms" value={baths} onChange={setBaths} min={2} max={5} />
        </div>

        {/* tier */}
        <p className="mt-7 font-tech text-[10px] tracking-[0.24em] text-ink/60 uppercase">Interior finish tier</p>
        <div className="mt-3 space-y-2">
          {TIERS.map((t) => {
            const active = tier === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTier(t.id)}
                className={`flex w-full items-center gap-4 border px-4 py-3 text-left transition-all duration-300 ${
                  active ? "border-ink bg-ink text-paper" : "border-ink/20 bg-paper hover:border-ink/50"
                }`}
              >
                <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${active ? "border-gold" : "border-ink/40"}`}>
                  {active && <span className="h-2 w-2 rounded-full bg-gold" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-bold ${active ? "text-paper" : "text-ink"}`}>
                    {t.name} <span className={`font-tech text-[9px] font-normal tracking-[0.14em] ${active ? "text-gold-soft" : "text-ink/45"}`}>${t.rate}/SQFT</span>
                  </span>
                  <span className={`block truncate text-[11px] ${active ? "text-paper/60" : "text-ink/50"}`}>{t.blurb}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* addons */}
        <p className="mt-7 font-tech text-[10px] tracking-[0.24em] text-ink/60 uppercase">Optional scopes</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ADDONS.map((a) => {
            const on = !!addons[a.id];
            return (
              <button
                key={a.id}
                onClick={() => setAddons((s) => ({ ...s, [a.id]: !s[a.id] }))}
                className={`border px-3 py-2 font-tech text-[10px] tracking-[0.08em] transition-all duration-300 ${
                  on ? "border-gold-2 bg-gold-2/15 text-ink" : "border-ink/20 text-ink/55 hover:border-ink/50"
                }`}
              >
                {on ? "✓ " : "+ "}
                {a.name}
              </button>
            );
          })}
        </div>

        {/* total */}
        <div className="mt-8 border-t border-ink/15 pt-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-tech text-[9px] tracking-[0.26em] text-ink/50 uppercase">Design + build estimate</p>
              <p className="mt-1 font-display text-4xl tracking-tight text-ink md:text-[2.9rem]">{fmt(display)}</p>
            </div>
            <p className="pb-1 text-right font-tech text-[9px] leading-relaxed text-ink/40">
              BASE {fmt(base)}
              <br />
              COMPLEXITY {fmt(complexity)}
              <br />
              SCOPES {fmt(addonTotal)}
            </p>
          </div>
          <button
            onClick={() => {
              setSent(false);
              setModal(true);
            }}
            className="mt-6 w-full bg-ink py-4 font-tech text-[11px] tracking-[0.3em] text-paper uppercase transition-all duration-300 hover:bg-gold-2 hover:text-ink"
          >
            Request full proposal →
          </button>
          <p className="mt-3 text-center font-tech text-[9px] tracking-[0.1em] text-ink/40">
            ±8% accuracy · land & permits excluded · valid 30 days
          </p>
        </div>
      </div>

      {/* ---------- inquiry modal ---------- */}
      {modal && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-ink/70 p-4 backdrop-blur-sm" onClick={() => setModal(false)}>
          <div className="rise-in w-full max-w-md border border-ink/15 bg-paper p-8 text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {sent ? (
              <div className="py-6 text-center">
                <svg className="mx-auto h-14 w-14 text-gold-2" viewBox="0 0 52 52" fill="none">
                  <circle cx="26" cy="26" r="24" stroke="currentColor" strokeWidth="2.5" />
                  <path d="M15 27l8 8 15-17" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <h3 className="mt-5 font-display text-3xl">Brief received.</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/60">
                  Your {area.toLocaleString()} sq ft {TIERS.find((t) => t.id === tier)?.name.toLowerCase()} brief is with our
                  architects. Expect a formal proposal at <span className="font-semibold text-ink">{email || "your inbox"}</span> within 48 hours.
                </p>
                <button onClick={() => setModal(false)} className="mt-7 border border-ink/30 px-6 py-3 font-tech text-[10px] tracking-[0.26em] uppercase transition-colors hover:bg-ink hover:text-paper">
                  Back to the house
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-tech text-[9px] tracking-[0.3em] text-gold-2 uppercase">Project inquiry</p>
                    <h3 className="mt-1 font-display text-3xl">Tell us who's dreaming.</h3>
                  </div>
                  <button onClick={() => setModal(false)} className="text-ink/40 transition-colors hover:text-ink" aria-label="close">
                    <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
                      <path d="M5 5l14 14M19 5L5 19" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full border border-ink/20 bg-paper-2/60 px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/35 focus:border-gold-2"
                  />
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    placeholder="Email address"
                    className="w-full border border-ink/20 bg-paper-2/60 px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/35 focus:border-gold-2"
                  />
                </div>

                <div className="mt-5 border border-ink/15 bg-paper-2/70 p-4 font-tech text-[10px] leading-relaxed tracking-[0.06em] text-ink/70">
                  {area.toLocaleString()} SQ FT · {beds} BED · {baths} BATH · {TIERS.find((t) => t.id === tier)?.name.toUpperCase()}
                  <br />
                  ESTIMATE <span className="text-ink">{fmt(total)}</span>
                </div>

                <button
                  onClick={() => setSent(true)}
                  disabled={!name.trim() || !email.includes("@")}
                  className="mt-6 w-full bg-ink py-4 font-tech text-[11px] tracking-[0.3em] text-paper uppercase transition-all duration-300 enabled:hover:bg-gold-2 enabled:hover:text-ink disabled:opacity-35"
                >
                  Send to the atelier
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
