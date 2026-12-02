import { useState, useEffect, useMemo } from "react";
import { Sidebar } from "@/components/Sidebar";
import { useStations } from "@/hooks/useStations";
import { FullPageLoader, ErrorState } from "@/components/Feedback";
import { DonateButton } from "@/components/DonateButton";
import { ConsentGate, LegalFooter, LegalModal } from "@/components/LegalNotice";
import { PredictionPanel, ResultTablePanel, type StationResult } from "@/components/StationResultCard";
import { DRAW_TIME, REGION_TITLE, type RegionId } from "@/lib/regions";
import { stationsOnWeekday, type StationRow } from "@/lib/stations";
import {
  fetchEvaluations,
  fetchPrediction,
  fetchPrizeBoard,
  formatPrediction,
  type PredictionSet,
} from "@/lib/resultsApi";
import { formatClock, formatVi, getResultDate, getVnNow, PUBLISH_TIME, weekdayOf, WEEKDAYS } from "@/lib/vnClock";
import { formatPct, regionGroup, settle, simulateHistory, statsFrom, type Cat, type Settlement } from "@/lib/simRoi";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  Home,
  Award,
  Sparkles,
  Clock,
  Star,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";

// 7 hạng mục dự đoán (do database tính bằng thuật toán decay + tự học, web chỉ hiển thị)
const PREDICTION_TYPES: { id: string; cat: Cat; title: string }[] = [
  { id: "bao_2", cat: "bao_lo_2d", title: "Bao Lô 2 Số" },
  { id: "bao_3", cat: "bao_lo_3d", title: "Bao Lô 3 Số" },
  { id: "xien_2", cat: "xien_2", title: "Xiên 2" },
  { id: "xien_3", cat: "xien_3", title: "Xiên 3" },
  { id: "xien_truot", cat: "xien_truot", title: "Xiên Trượt" },
  { id: "dau_duoi", cat: "dau_duoi", title: "Đầu Đuôi" },
  { id: "doc_dac", cat: "doc_dac", title: "Giải Đặc Biệt (Độc Đắc)" },
];

// Giờ (theo giờ Việt Nam) bắt đầu hiển thị dự đoán của ngày hôm nay
const CALC_HOUR: Record<RegionId, number> = { MN: 13, MT: 14, MB: 15 };

// Thêm ?debug=1 vào địa chỉ web để xem lỗi đọc dữ liệu (ví dụ thiếu quyền đọc ở Supabase)
const DEBUG = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug");

const CONSENT_KEY = "ai_soicau_consent_v1";
const readConsent = (): boolean => {
  try {
    return localStorage.getItem(CONSENT_KEY) === "1";
  } catch {
    return false;
  }
};

const roiTone = (x: number) => (x > 0 ? "text-emerald-400" : x < 0 ? "text-rose-400" : "text-sky-300");

export default function App() {
  // Cập nhật mỗi 30 giây để tự chuyển kỳ kết quả đúng giờ chốt mà không cần tải lại trang
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);
  const vn = useMemo(() => getVnNow(), [tick]);
  const todayName = WEEKDAYS[vn.weekday];

  const [selectedRegion, setSelectedRegion] = useState<RegionId>("MN");
  const [selectedStation, setSelectedStation] = useState<StationRow | null>(null);
  const [activeTab, setActiveTab] = useState<"home" | "results">("home");
  const [unlockedItems, setUnlockedItems] = useState<Record<string, boolean>>({});

  const [consented, setConsented] = useState<boolean>(readConsent);
  const [legalOpen, setLegalOpen] = useState(false);

  const [results, setResults] = useState<StationResult[]>([]);
  const [loadingResults, setLoadingResults] = useState<boolean>(false);
  const [selResultId, setSelResultId] = useState<string | null>(null);
  const [resultView, setResultView] = useState<"table" | "predict">("table");

  const [dbPrediction, setDbPrediction] = useState<PredictionSet | null>(null);
  const [predLoading, setPredLoading] = useState<boolean>(false);

  const { stations, loading, error, reload } = useStations();

  const isMB = selectedRegion === "MB";

  // Đài mở thưởng hôm nay (lịch quay lấy từ cột stations.draw_days của database)
  const stationsToday = stationsOnWeekday(stations, selectedRegion, vn.weekday);

  // Kỳ quay hiển thị ở tab Kết Quả: đổi sang kỳ mới đúng giờ chốt của từng miền
  const resultDate = useMemo(() => getResultDate(selectedRegion, vn), [selectedRegion, vn]);
  const resultDayIdx = weekdayOf(resultDate);
  const resultDayName = WEEKDAYS[resultDayIdx];
  const resultStations = stationsOnWeekday(stations, selectedRegion, resultDayIdx);
  const stationKey = resultStations.map((s) => s.id).join(",");

  // Nạp dự đoán của hôm nay khi chọn đài
  const selectedId = selectedStation ? selectedStation.id : null;
  useEffect(() => {
    if (!selectedId) {
      setDbPrediction(null);
      return;
    }
    let cancelled = false;
    setPredLoading(true);
    fetchPrediction(selectedId, vn.iso).then((p) => {
      if (!cancelled) {
        setDbPrediction(p);
        setPredLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedId, vn.iso]);

  // Nạp kết quả + đối chiếu dự đoán + ROI giả lập cho các đài của kỳ quay hiển thị
  useEffect(() => {
    if (activeTab !== "results") return;
    let cancelled = false;
    setLoadingResults(true);
    (async () => {
      const mb = selectedRegion === "MB";
      const g = regionGroup(selectedRegion);
      const list = await Promise.all(
        resultStations.map(async (st): Promise<StationResult> => {
          const [boardRes, evals] = await Promise.all([
            fetchPrizeBoard(st.id, resultDate, mb),
            fetchEvaluations(st.id, 120),
          ]);
          const evaluation = evals.find((e) => e.draw_date === resultDate) ?? null;
          const fallbackPrediction = evaluation ? null : await fetchPrediction(st.id, resultDate);
          const settlement = evaluation
            ? settle(g, statsFrom(evals.filter((e) => e.draw_date < resultDate)), evaluation.hits)
            : null;
          const history = evaluation ? simulateHistory(g, evals.filter((e) => e.draw_date <= resultDate), 30) : null;
          return {
            id: st.id,
            name: st.name,
            dateIso: resultDate,
            board: boardRes.board,
            loadError: boardRes.error,
            evaluation,
            fallbackPrediction,
            settlement,
            history,
          };
        })
      );
      if (!cancelled) {
        setResults(list);
        setLoadingResults(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, selectedRegion, resultDate, stationKey]);

  // Giữ đài đang xem hợp lệ khi danh sách kết quả đổi
  useEffect(() => {
    if (results.length > 0 && !results.some((r) => r.id === selResultId)) {
      setSelResultId(results[0].id);
    }
  }, [results, selResultId]);
  const activeResult = results.find((r) => r.id === selResultId) ?? results[0] ?? null;

  const targetHour = CALC_HOUR[selectedRegion];
  const waiting = vn.hour < targetHour;
  const getPredictionValue = (cat: Cat) => {
    if (waiting) return `Đang cập nhật (Dự đoán sẽ có lúc ${targetHour}h)`;
    if (predLoading) return "Đang tải...";
    if (!dbPrediction) return "-";
    return formatPrediction(cat, dbPrediction);
  };

  // Tổng hợp ROI giả lập của các đài đã được kiểm chứng trong ngày
  const settled = results.filter((r) => r.settlement) as (StationResult & { settlement: Settlement })[];
  const avgRoi = settled.length ? settled.reduce((a, r) => a + r.settlement.roiPct, 0) / settled.length : null;
  const hitSum = settled.reduce((a, r) => a + r.settlement.hit, 0);
  const evalSum = settled.reduce((a, r) => a + r.settlement.evaluated, 0);

  const handleSelectRegion = (reg: RegionId) => {
    setSelectedRegion(reg);
    setSelectedStation(null);
    setSelResultId(null);
    setResultView("table");
  };

  const handleUnlock = (typeId: string) => {
    if (!selectedStation) return;
    const itemKey = `${selectedStation.id}_${typeId}`;
    setUnlockedItems((prev) => ({ ...prev, [itemKey]: true }));
  };

  const acceptConsent = () => {
    try {
      localStorage.setItem(CONSENT_KEY, "1");
    } catch {
      /* bỏ qua nếu trình duyệt chặn lưu trữ */
    }
    setConsented(true);
  };

  if (loading) return <FullPageLoader label="Đang kết nối cơ sở dữ liệu..." />;

  if (error) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-ink-950 p-4">
        <div className="w-full max-w-md">
          <ErrorState message={error} onRetry={reload} />
        </div>
      </div>
    );
  }

  const tabBtn = (active: boolean) =>
    `flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
      active ? "bg-sky-500 text-slate-950 shadow-sm shadow-sky-500/30" : "text-slate-300 hover:text-white"
    }`;

  const infoLine =
    activeTab === "home"
      ? `Hôm nay: ${todayName} - ${formatVi(vn.iso)} • ${stationsToday.length} đài mở thưởng`
      : `Kết quả ngày ${formatVi(resultDate)} (${resultDayName}) • ${resultStations.length} đài • cập nhật từ ${formatClock(
          PUBLISH_TIME[selectedRegion]
        )}`;

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-ink-950 text-slate-100">
      <Sidebar selectedRegion={selectedRegion} onSelectRegion={handleSelectRegion} />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header: tab Trang Chủ / Kết Quả ở bên trái, nhãn miền ở bên phải */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/5 bg-ink-900/40 px-2.5 py-1.5 backdrop-blur-xl">
          <div className="flex items-center gap-0.5 rounded-xl border border-white/10 bg-white/5 p-0.5">
            <button onClick={() => setActiveTab("home")} className={tabBtn(activeTab === "home")}>
              <Home className="h-3.5 w-3.5" />
              <span>Trang Chủ</span>
            </button>
            <button onClick={() => setActiveTab("results")} className={tabBtn(activeTab === "results")}>
              <Award className="h-3.5 w-3.5" />
              <span>Kết Quả</span>
            </button>
          </div>
          <span className="whitespace-nowrap text-[11px] font-bold uppercase text-sky-400">[{REGION_TITLE[selectedRegion]}]</span>
        </header>

        <div className="shrink-0 truncate px-3 pt-1.5 text-[10px] text-slate-400">{infoLine}</div>

        {/* Nội dung chiếm đúng phần màn hình còn lại, không cuộn cả trang */}
        <section className="min-h-0 flex-1 px-2.5 pb-2 pt-1.5">
          {/* TAB 1: TRANG CHỦ */}
          {activeTab === "home" && !selectedStation && (
            <div className="flex h-full flex-col gap-2 overflow-y-auto">
              {stationsToday.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">Hôm nay không có đài nào mở thưởng ở khu vực này.</div>
              )}
              {stationsToday.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setSelectedStation(st)}
                  className="group flex shrink-0 items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-r from-slate-900/90 to-slate-900/50 p-2.5 text-left transition-all hover:border-sky-400/50 hover:bg-sky-500/10"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-500/15 text-sky-300">
                      <Star className="h-4 w-4 fill-sky-400/30 text-sky-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-white group-hover:text-sky-300">{st.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        <span>Giờ quay: {DRAW_TIME[st.region]}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-sky-400/20 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-bold text-sky-400 transition group-hover:bg-sky-500 group-hover:text-slate-950">
                    <span>Dự đoán</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeTab === "home" && selectedStation && (
            <div className="flex h-full flex-col gap-2">
              <div className="flex shrink-0 items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedStation(null)}
                  className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Chọn đài khác</span>
                </button>
                <div className="min-w-0 text-right">
                  <h2 className="truncate text-sm font-bold text-white">{selectedStation.name}</h2>
                  <p className="text-[10px] text-sky-400">{REGION_TITLE[selectedStation.region]}</p>
                </div>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-4 gap-2">
                {PREDICTION_TYPES.map((item, i) => {
                  const itemKey = `${selectedStation.id}_${item.id}`;
                  const isUnlocked = unlockedItems[itemKey];
                  const displayNums = getPredictionValue(item.cat);
                  const isNote = waiting;
                  return (
                    <div
                      key={item.id}
                      className={`flex min-h-0 flex-col rounded-xl border border-white/10 bg-slate-900/90 p-2 ${
                        i === PREDICTION_TYPES.length - 1 ? "col-span-2" : ""
                      }`}
                    >
                      <div className="mb-1 flex shrink-0 items-center justify-between">
                        <h3 className="flex items-center gap-1 text-[11px] font-bold text-white">
                          <Sparkles className="h-3 w-3 text-sky-400" />
                          {item.title}
                        </h3>
                        {isUnlocked && <span className="text-[10px] font-semibold text-emerald-400">✓</span>}
                      </div>

                      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg border border-white/5 bg-ink-950/90 px-1.5 py-1">
                        <div
                          className={`text-center transition-all duration-300 ${
                            isNote ? "text-[10px] leading-snug" : "font-mono text-sm font-bold tracking-wide"
                          } ${isUnlocked ? "text-sky-300 select-text" : "text-slate-600 blur-md select-none pointer-events-none"}`}
                        >
                          {displayNums}
                        </div>

                        {!isUnlocked && (
                          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-950/45 backdrop-blur-[3px]">
                            <button
                              onClick={() => handleUnlock(item.id)}
                              className="flex items-center gap-1 rounded-lg bg-sky-500 px-3.5 py-1 text-[11px] font-bold text-slate-950 shadow-md shadow-sky-500/30 active:scale-95 transition hover:bg-sky-400"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Xem</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: KẾT QUẢ XỔ SỐ + ĐỐI CHIẾU DỰ ĐOÁN + ROI GIẢ LẬP */}
          {activeTab === "results" && (
            <div className="flex h-full flex-col gap-2">
              {/* Thẻ ROI giả lập (100 điểm ảo) */}
              <div className="flex shrink-0 items-center justify-between gap-2 rounded-xl border border-sky-500/20 bg-gradient-to-r from-sky-950/60 to-slate-900/90 px-2.5 py-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-500/20 text-sky-400">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="truncate text-[11px] font-bold text-slate-200">ROI giả lập (100 điểm ảo/đài)</h4>
                    <p className="truncate text-[10px] text-slate-400">
                      {settled.length > 0 ? `Khớp ${hitSum}/${evalSum} hạng mục • ${settled.length} đài` : "Chưa có kỳ nào được kiểm chứng"}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className={`text-base font-black ${avgRoi === null ? "text-slate-500" : roiTone(avgRoi)}`}>
                    {avgRoi === null ? "—" : formatPct(avgRoi)}
                  </span>
                  <span className="block text-[9px] font-semibold text-emerald-400">
                    <CheckCircle2 className="mr-0.5 inline h-2.5 w-2.5" />
                    {settled.length > 0 ? "Đã kiểm chứng" : "Chờ kiểm chứng"}
                  </span>
                </div>
              </div>

              {loadingResults && <div className="py-8 text-center text-xs text-sky-400">Đang tải kết quả...</div>}

              {!loadingResults && results.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">Chưa có đài mở thưởng trong ngày này.</div>
              )}

              {!loadingResults && activeResult && (
                <>
                  {results.length > 1 && (
                    <div className="flex shrink-0 gap-1.5 overflow-x-auto">
                      {results.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => setSelResultId(r.id)}
                          className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                            r.id === activeResult.id
                              ? "border-sky-400/60 bg-sky-500 text-slate-950"
                              : "border-white/10 bg-white/5 text-slate-300"
                          }`}
                        >
                          {r.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex shrink-0 rounded-lg border border-white/10 bg-white/5 p-0.5">
                    <button
                      onClick={() => setResultView("table")}
                      className={`flex-1 rounded-md py-1 text-[11px] font-bold transition ${
                        resultView === "table" ? "bg-sky-500 text-slate-950" : "text-slate-300"
                      }`}
                    >
                      Kết quả xổ số
                    </button>
                    <button
                      onClick={() => setResultView("predict")}
                      className={`flex-1 rounded-md py-1 text-[11px] font-bold transition ${
                        resultView === "predict" ? "bg-sky-500 text-slate-950" : "text-slate-300"
                      }`}
                    >
                      Dự đoán & ROI
                    </button>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-white/10 bg-slate-900/90 p-2">
                    {resultView === "table" ? (
                      <ResultTablePanel result={activeResult} isMB={isMB} debug={DEBUG} />
                    ) : (
                      <PredictionPanel result={activeResult} />
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </section>

        {/* Thanh dưới cùng: pháp lý bên trái, nút Ủng hộ bên phải */}
        <footer
          className="flex shrink-0 items-center justify-between gap-2 border-t border-white/5 bg-ink-900/60 px-2.5 pt-1.5"
          style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
        >
          <LegalFooter onOpen={() => setLegalOpen(true)} />
          <DonateButton />
        </footer>
      </main>

      <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} />
      {!consented && <ConsentGate onAccept={acceptConsent} onReadMore={() => setLegalOpen(true)} />}
    </div>
  );
}
