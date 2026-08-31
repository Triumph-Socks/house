import { useHome, SWATCHES, PART_LABEL, type PartId } from "../lib/store";

/* ------------------------------------------------------------------ */
/*  Interactive material swapper — live-retextures the 3D meshes       */
/* ------------------------------------------------------------------ */

const TABS: { id: PartId; label: string }[] = [
  { id: "cab", label: "Cabinets" },
  { id: "counter", label: "Counter" },
  { id: "floor", label: "Floor" },
];

export function MaterialSwapperUI() {
  const section = useHome((s) => s.section);
  const selected = useHome((s) => s.selected);
  const setSelected = useHome((s) => s.setSelected);
  const mats = useHome((s) => s.mats);
  const setMat = useHome((s) => s.setMat);

  if (section !== 3) return null;

  return (
    <aside className="rise-in fixed right-5 top-1/2 z-40 w-[248px] -translate-y-1/2 md:right-8">
      <div className="pointer-events-auto border border-paper/15 bg-ink/80 p-4 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <span className="font-tech text-[9px] tracking-[0.3em] text-gold uppercase">Material Lab</span>
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
        </div>

        <p className="mt-2 font-display text-lg leading-snug text-paper">{PART_LABEL[selected]}</p>

        <div className="mt-3 flex border border-paper/15">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelected(t.id)}
              className={`flex-1 py-1.5 font-tech text-[9px] tracking-[0.14em] uppercase transition-colors duration-300 ${
                selected === t.id ? "bg-paper/15 text-gold" : "text-paper/50 hover:text-paper"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <ul className="mt-3 space-y-1.5">
          {SWATCHES[selected].map((sw) => {
            const active = mats[selected] === sw.id;
            return (
              <li key={sw.id}>
                <button
                  onClick={() => setMat(selected, sw.id)}
                  className={`group flex w-full items-center gap-3 border px-2.5 py-2 text-left transition-all duration-300 ${
                    active
                      ? "border-gold/80 bg-gold/10"
                      : "border-transparent hover:border-paper/25 hover:bg-paper/5"
                  }`}
                >
                  <span
                    className="h-8 w-8 shrink-0 border border-paper/25 shadow-inner transition-transform duration-300 group-hover:scale-110"
                    style={{ background: `linear-gradient(135deg, ${sw.hex} 0%, ${sw.hex} 55%, rgba(0,0,0,0.28) 130%)` }}
                  />
                  <span className="min-w-0">
                    <span className={`block text-[13px] font-semibold ${active ? "text-gold-soft" : "text-paper"}`}>{sw.name}</span>
                    <span className="block truncate font-tech text-[9px] tracking-[0.08em] text-paper/45">{sw.note}</span>
                  </span>
                  {active && (
                    <svg className="ml-auto h-3.5 w-3.5 shrink-0 text-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M4 12.5 9.5 18 20 6.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-3 border-t border-paper/10 pt-2.5 font-tech text-[9px] leading-relaxed tracking-[0.06em] text-paper/40">
          TIP — click cabinets, counters or floor inside the scene to target them.
        </p>
      </div>
    </aside>
  );
}
