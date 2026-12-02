import { PrizeTable } from "@/components/PrizeTable";
import { formatPrediction, type EvaluationRow, type PredictionSet, type PrizeBoard } from "@/lib/resultsApi";
import { ALL_CATS, CAT_LABEL, formatPct, type Settlement } from "@/lib/simRoi";
import { formatVi } from "@/lib/vnClock";

export interface StationResult {
  id: string;
  name: string;
  dateIso: string;
  board: PrizeBoard | null;
  loadError: string | null;
  evaluation: EvaluationRow | null;
  fallbackPrediction: PredictionSet | null;
  settlement: Settlement | null;
  history: { draws: number; roiPct: number | null } | null;
}

const roiTone = (x: number) => (x > 0 ? "text-emerald-400" : x < 0 ? "text-rose-400" : "text-slate-300");

/** Khung 1: bảng kết quả xổ số của một đài (có ghi ngày). */
export function ResultTablePanel({ result, isMB, debug }: { result: StationResult; isMB: boolean; debug: boolean }) {
  return (
    <div className="space-y-1.5">
      <div className="text-center">
        <h3 className="text-sm font-bold text-sky-300 uppercase tracking-wide">{result.name}</h3>
        <p className="text-[11px] text-slate-400">
          Ngày mở thưởng: <span className="text-amber-300 font-bold">{formatVi(result.dateIso)}</span>
          {!result.board && <span className="ml-1 text-slate-500">(chưa có dữ liệu)</span>}
        </p>
      </div>
      <PrizeTable board={result.board} isMB={isMB} />
      <p className="text-center text-[9px] text-slate-500">Hiển thị 3 số cuối của mỗi giải</p>
      {debug && result.loadError && <p className="text-[10px] text-rose-400">Lỗi đọc dữ liệu: {result.loadError}</p>}
    </div>
  );
}

/** Khung 2: dự đoán AI của kỳ đó đối chiếu kết quả thật, kèm ROI giả lập 100 điểm. */
export function PredictionPanel({ result }: { result: StationResult }) {
  const predicted = result.evaluation?.predicted ?? result.fallbackPrediction;
  const hits = result.evaluation?.hits ?? {};
  const s = result.settlement;

  if (!predicted) {
    return (
      <div className="py-6 text-center text-[11px] text-slate-500">
        Chưa có dữ liệu dự đoán cho kỳ ngày {formatVi(result.dateIso)}.
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-white">Dự đoán AI & ROI giả lập (100 điểm ảo)</h4>
        {s ? (
          <span className={`text-sm font-black ${roiTone(s.roiPct)}`}>{formatPct(s.roiPct)}</span>
        ) : (
          <span className="text-[10px] text-slate-500">Chờ kiểm chứng</span>
        )}
      </div>

      <table className="w-full text-[10px] text-center">
        <thead>
          <tr className="text-slate-500">
            <th className="text-left font-semibold py-0.5">Hạng mục</th>
            <th className="font-semibold py-0.5">Dự đoán</th>
            <th className="font-semibold py-0.5">KQ</th>
            {s && <th className="font-semibold py-0.5">Cược</th>}
            {s && <th className="text-right font-semibold py-0.5">Thu về</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {ALL_CATS.map((c) => {
            const h = hits[c];
            return (
              <tr key={c}>
                <td className="text-left text-slate-300 py-1">{CAT_LABEL[c]}</td>
                <td className="font-mono font-bold text-sky-300">{formatPrediction(c, predicted)}</td>
                <td className={`font-bold ${h === true ? "text-emerald-400" : h === false ? "text-rose-400" : "text-slate-500"}`}>
                  {h === true ? "✓" : h === false ? "✗" : "…"}
                </td>
                {s && <td className="font-mono text-slate-200">{s.stakes[c].toFixed(1)}</td>}
                {s && (
                  <td className={`text-right font-mono ${s.returns[c] > s.stakes[c] ? "text-emerald-400 font-bold" : "text-slate-300"}`}>
                    {s.returns[c].toFixed(1)}
                  </td>
                )}
              </tr>
            );
          })}
          {s && (
            <tr className="font-bold text-white">
              <td className="text-left py-1">Tổng</td>
              <td />
              <td>
                {s.hit}/{s.evaluated}
              </td>
              <td className="font-mono">100.0</td>
              <td className="text-right font-mono">{s.total.toFixed(1)}</td>
            </tr>
          )}
        </tbody>
      </table>

      {result.history && result.history.roiPct !== null && (
        <p className="text-[10px] text-slate-400">
          ROI trung bình {result.history.draws} kỳ gần nhất:{" "}
          <span className={`font-bold ${roiTone(result.history.roiPct)}`}>{formatPct(result.history.roiPct)}</span>
        </p>
      )}
      <p className="text-[9px] leading-snug text-slate-500">
        Điểm ảo, không phải tiền. Xiên trượt 50 điểm, trúng thu về 100 (hòa vốn); 50 điểm còn lại chia theo tỷ lệ trúng từng hạng
        mục. Tỷ lệ trả thưởng giả định theo xác suất đoán ngẫu nhiên, khác nhau giữa Miền Bắc và Miền Trung/Miền Nam.
      </p>
    </div>
  );
}
