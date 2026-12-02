import type { PrizeBoard } from "@/lib/resultsApi";

const dash = (v?: string) => (v && v.length > 0 ? v : "-");
const LABEL = "w-[72px] bg-white/5 px-1.5 py-1.5 text-slate-300 border-r border-white/10 font-bold text-[11px]";

function Grid({ items, cols, tone = "text-white" }: { items: string[]; cols: number; tone?: string }) {
  const style = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };
  return (
    <div className={`grid gap-x-1 gap-y-0.5 font-bold ${tone}`} style={style}>
      {items.map((v, i) => (
        <span key={i}>{dash(v)}</span>
      ))}
    </div>
  );
}

/** Bảng kết quả gọn: Miền Bắc 27 giải, Miền Trung/Miền Nam 18 giải. Chưa có dữ liệu thì hiển thị dấu "-". */
export function PrizeTable({ board, isMB }: { board: PrizeBoard | null; isMB: boolean }) {
  const pad = (a: string[] | undefined, n: number) => Array.from({ length: n }, (_, i) => (a && a[i]) || "");
  const b = board;

  const rows: { label: string; node: any; special?: boolean }[] = isMB
    ? [
        { label: "Đặc biệt", special: true, node: dash(b?.special) },
        { label: "Giải nhất", node: dash(b?.g1[0]) },
        { label: "Giải nhì", node: <Grid items={pad(b?.g2, 2)} cols={2} /> },
        { label: "Giải ba", node: <Grid items={pad(b?.g3, 6)} cols={3} /> },
        { label: "Giải tư", node: <Grid items={pad(b?.g4, 4)} cols={4} /> },
        { label: "Giải năm", node: <Grid items={pad(b?.g5, 6)} cols={3} /> },
        { label: "Giải sáu", node: <Grid items={pad(b?.g6, 3)} cols={3} /> },
        { label: "Giải bảy", node: <Grid items={pad(b?.g7, 4)} cols={4} tone="text-sky-300" /> },
      ]
    : [
        { label: "Giải tám", node: <span className="text-sky-300">{dash(b?.g8[0])}</span> },
        { label: "Giải bảy", node: dash(b?.g7[0]) },
        { label: "Giải sáu", node: <Grid items={pad(b?.g6, 3)} cols={3} /> },
        { label: "Giải năm", node: dash(b?.g5[0]) },
        { label: "Giải tư", node: <Grid items={pad(b?.g4, 7)} cols={4} /> },
        { label: "Giải ba", node: <Grid items={pad(b?.g3, 2)} cols={2} /> },
        { label: "Giải nhì", node: dash(b?.g2[0]) },
        { label: "Giải nhất", node: dash(b?.g1[0]) },
        { label: "Đặc biệt", special: true, node: dash(b?.special) },
      ];

  return (
    <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 text-slate-100 text-xs font-semibold">
      <table className="w-full border-collapse text-center">
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.label} className={i < rows.length - 1 ? "border-b border-white/10" : ""}>
              <td className={LABEL}>{r.label}</td>
              <td
                className={`px-1.5 py-1.5 ${
                  r.special ? "text-base font-extrabold text-rose-400 tracking-wider" : "font-bold text-white"
                }`}
              >
                {r.node}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
