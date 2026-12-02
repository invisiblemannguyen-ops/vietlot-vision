import { PrizeTable } from "@/components/PrizeTable";
import { formatPrediction, type EvaluationRow, type PredictionSet, type PrizeBoard } from "@/lib/resultsApi";
import { ALL_CATS, CAT_LABEL, formatPct, type RegionGroup, type Settlement } from "@/lib/simRoi";
import { formatVi } from "@/lib/vnClock";

export interface StationResult {
  id: string;
  name: string;
  dateIso: string;
  board: PrizeBoard | null;
  evaluation: EvaluationRow | null;
  fallbackPrediction: PredictionSet | null;
  settlement: Settlement | null;
  history: { draws: number; roiPct: number | null } | null;
}

const roiTone = (x: number) => (x > 0 ? "text-emerald-400" : x < 0 ? "text-rose-400" : "text-slate-300");

export function StationResultCard({ result, isMB, group }: { result: StationResult; isMB: boolean; group: RegionGroup }) {
  const predicted = result.evaluation?.predicted ?? result.fallbackPrediction;
  const hits = result.evaluation?.hits ?? {};
  const s = result.settlement;

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/90 p-4 space-y-3 shadow-xl backdrop-blur-md">
      <div className="text-center pb-2 border-b border-white/5">
        <h3 className="text-base font-bold text-sky-300 uppercase tracking-wide">{result.name}</h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Ngày mở thưởng: <span className="text-amber-300 font-bold">{formatVi(result.dateIso)}</span>
          {!result.board && <span className="ml-1 text-slate-500">(chưa có dữ liệu)</span>}
        </p>
      </div>

      <PrizeTable board={result.board} isMB={isMB} />

      {/* Dự đoán AI của kỳ này đối chiếu với kết quả thật */}
      <div className="rounded-xl border border-white/10 bg-slate-950/50 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-white">Dự đoán AI cho kỳ này</h4>
          <span className="text-[10px] text-slate-400">
            {s ? `Khớp ${s.hit}/${s.evaluated} hạng mục` : predicted ? "Chờ kiểm chứng" : "Chưa có dự đoán"}
          </span>
        </div>

        {predicted ? (
          <div className="divide-y divide-white/5 text-[11px] sm:text-xs">
            {ALL_CATS.map((c) => {
              const h = hits[c];
              return (
                <div key={c} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="text-slate-300 shrink-0">{CAT_LABEL[c]}</span>
                  <span className="font-mono font-bold text-sky-300 text-right">{formatPrediction(c, predicted)}</span>
                  <span
                    className={`w-14 shrink-0 text-right font-bold ${
                      h === true ? "text-emerald-400" : h === false ? "text-rose-400" : "text-slate-500"
                    }`}
                  >
                    {h === true ? "✓ Trúng" : h === false ? "✗ Trượt" : "…"}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">Chưa có dữ liệu dự đoán cho kỳ này.</p>
        )}
      </div>

      {/* ROI giả lập 100 điểm */}
      {s && (
        <div className="rounded-xl border border-sky-500/20 bg-sky-950/30 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white">ROI giả lập (100 điểm ảo)</h4>
            <span className={`text-sm font-black ${roiTone(s.roiPct)}`}>{formatPct(s.roiPct)}</span>
          </div>

          <table className="w-full text-[11px] text-center">
            <thead>
              <tr className="text-slate-400">
                <th className="text-left font-semibold py-1">Hạng mục</th>
                <th className="font-semibold py-1">Điểm cược</th>
                <th className="text-right font-semibold py-1">Thu về</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {ALL_CATS.map((c) => (
                <tr key={c}>
                  <td className="text-left text-slate-300 py-1">{CAT_LABEL[c]}</td>
                  <td className="text-slate-200 font-mono">{s.stakes[c].toFixed(1)}</td>
                  <td className={`text-right font-mono ${s.returns[c] > s.stakes[c] ? "text-emerald-400 font-bold" : "text-slate-300"}`}>
                    {s.returns[c].toFixed(1)}
                  </td>
                </tr>
              ))}
              <tr className="font-bold text-white">
                <td className="text-left py-1">Tổng</td>
                <td className="font-mono">100.0</td>
                <td className="text-right font-mono">{s.total.toFixed(1)}</td>
              </tr>
            </tbody>
          </table>

          {result.history && result.history.roiPct !== null && (
            <p className="text-[11px] text-slate-400">
              ROI giả lập trung bình {result.history.draws} kỳ gần nhất:{" "}
              <span className={`font-bold ${roiTone(result.history.roiPct)}`}>{formatPct(result.history.roiPct)}</span>
            </p>
          )}

          <p className="text-[10px] leading-relaxed text-slate-500">
            Điểm ảo, không phải tiền. Xiên trượt 50 điểm: trúng thu về 100 điểm (hòa vốn). 50 điểm còn lại chia theo tỷ lệ
            trúng của từng hạng mục. Tỷ lệ trả thưởng giả định theo xác suất đoán ngẫu nhiên của{" "}
            {group === "MB" ? "Miền Bắc (27 lô)" : "Miền Trung/Miền Nam (18 lô)"}; không phải tỷ lệ của bất kỳ đơn vị nào.
          </p>
        </div>
      )}
    </div>
  );
}
