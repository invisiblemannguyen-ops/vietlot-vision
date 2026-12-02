import { MapPin } from "lucide-react";
import type { RegionId } from "@/lib/regions";

interface SidebarProps {
  selectedRegion: RegionId;
  onSelectRegion: (region: RegionId) => void;
}

const REGIONS: { id: RegionId; line1: string; line2: string }[] = [
  { id: "MB", line1: "XỔ SỐ", line2: "MIỀN BẮC" },
  { id: "MT", line1: "XỔ SỐ", line2: "MIỀN TRUNG" },
  { id: "MN", line1: "XỔ SỐ", line2: "MIỀN NAM" },
];

export function Sidebar({ selectedRegion, onSelectRegion }: SidebarProps) {
  return (
    <aside className="flex w-[68px] shrink-0 flex-col items-center gap-2 overflow-hidden border-r border-white/5 bg-ink-900/70 px-1.5 py-2 backdrop-blur-xl">
      <div className="flex flex-col items-center gap-0.5 pb-1 text-center">
        <span className="rounded-lg bg-gradient-to-br from-rose-500 to-amber-400 px-2 py-0.5 text-[11px] font-black text-white shadow">
          AI
        </span>
        <span className="text-[8px] font-bold leading-tight text-slate-300">Soi Cầu 3 Miền</span>
      </div>

      {REGIONS.map((r) => {
        const active = r.id === selectedRegion;
        return (
          <button
            key={r.id}
            onClick={() => onSelectRegion(r.id)}
            className={`flex w-full flex-col items-center gap-1 rounded-xl border px-0.5 py-2 text-center transition ${
              active
                ? "border-sky-400/60 bg-sky-500/15 text-sky-300 shadow-md shadow-sky-500/20"
                : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full ${
                active ? "bg-sky-400 text-slate-950" : "bg-white/10 text-slate-300"
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <span className="text-[8px] font-bold leading-tight">
              {r.line1}
              <br />
              {r.line2}
            </span>
          </button>
        );
      })}
    </aside>
  );
}
