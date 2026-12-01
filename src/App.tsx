import { useState, useEffect, useMemo } from "react";
import { Sidebar, type RegionId } from "@/components/Sidebar";
import { useAppData } from "@/hooks/useAppData";
import { FullPageLoader } from "@/components/Feedback";
import { REGION_LABELS } from "@/lib/constants";
import { SCHEDULE_BY_DAY } from "@/lib/schedule";
import { DonateButton } from "@/components/DonateButton";
import { ConsentGate, LegalFooter, LegalModal } from "@/components/LegalNotice";
import { StationResultCard, type StationResult } from "@/components/StationResultCard";
import {
  fetchEvaluations,
  fetchPrediction,
  fetchPrizeBoard,
  formatPrediction,
  resolveStationId,
  type PredictionSet,
} from "@/lib/resultsApi";
import {
  formatClock,
  formatVi,
  getResultDate,
  getVnNow,
  PUBLISH_TIME,
  weekdayOf,
  WEEKDAYS,
} from "@/lib/vnClock";
import {
  formatPct,
  regionGroup,
  settle,
  simulateHistory,
  statsFrom,
  type Cat,
  type Settlement,
} from "@/lib/simRoi";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  Home,
  Award,
  Sparkles,
  Calendar,
  Clock,
  Star,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";

// Ép kiểu lỏng để không vỡ build nếu hai hằng số này được khai báo với khóa cố định
const REGION_NAME = REGION_LABELS as unknown as Record<string, string>;
const SCHEDULE = SCHEDULE_BY_DAY as unknown as Record<
  string,
  { id: string; name: string; region: string; drawTime?: string }[]
>;

// Ánh xạ mã miền giữa Giao diện ('MB', 'MT', 'MN') và CSDL Supabase
const REGION_MAP: Record<RegionId, string[]> = {
  MB: ["MB", "BAC", "XSMB"],
  MT: ["MT", "TRUNG", "XSMT"],
  MN: ["MN", "NAM", "XSMN"],
};

// 7 hạng mục dự đoán (dữ liệu lấy từ bảng predictions do thuật toán decay + tự học ở database tạo ra)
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
const CALC_HOUR: Record<RegionId, number> = { MN: 15, MT: 16, MB: 17 };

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
  // Tick 30 giây một lần để tự chuyển sang kết quả mới đúng giờ chốt mà không cần tải lại trang
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);
  const vn = useMemo(() => getVnNow(), [tick]);
  const todayName = WEEKDAYS[vn.weekday];

  const [selectedRegion, setSelectedRegion] = useState<RegionId>("MN");
  const [selectedStation, setSelectedStation] = useState<{ id: string; name: string; region: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"home" | "results">("home");
  const [unlockedItems, setUnlockedItems] = useState<Record<string, boolean>>({});

  const [consented, setConsented] = useState<boolean>(readConsent);
  const [legalOpen, setLegalOpen] = useState(false);

  const [results, setResults] = useState<StationResult[]>([]);
  const [loadingResults, setLoadingResults] = useState<boolean>(false);

  const [dbPrediction, setDbPrediction] = useState<PredictionSet | null>(null);
  const [predLoading, setPredLoading] = useState<boolean>(false);

  const app = useAppData();
  const dbStations = ((app.stations || []) as unknown) as { id: string; name: string }[];

  const isMB = selectedRegion === "MB";
  const group = regionGroup(selectedRegion);
  const allowedRegions = REGION_MAP[selectedRegion] || [selectedRegion];

  // Đài mở thưởng hôm nay
  const scheduledForToday = (SCHEDULE[todayName] || []).filter((s) => allowedRegions.includes(s.region));

  let stationsInRegion = (app.stations || []).filter((s) => {
    const isRegionMatch = allowedRegions.includes(s.region) || allowedRegions.includes(s.region?.toUpperCase());
    const isScheduled = scheduledForToday.some(
      (sc) => sc.id.toLowerCase() === s.id.toLowerCase() || s.name.toLowerCase().includes(sc.name.toLowerCase())
    );
    return isRegionMatch && (scheduledForToday.length === 0 || isScheduled);
  });

  if (stationsInRegion.length === 0) {
    stationsInRegion = scheduledForToday.map((s) => ({
      id: s.id,
      name: s.name,
      time: s.drawTime,
      region: selectedRegion,
    })) as any;
  }

  // ----- Kỳ quay hiển thị ở tab Kết Quả (có ghi rõ ngày, đổi kỳ đúng giờ chốt của từng miền) -----
  const resultDate = useMemo(() => getResultDate(selectedRegion, vn), [selectedRegion, vn]);
  const resultDayName = WEEKDAYS[weekdayOf(resultDate)];
  const resultStations = (SCHEDULE[resultDayName] || [])
    .filter((s) => allowedRegions.includes(s.region))
    .map((s) => ({ id: s.id, name: s.name, dbId: resolveStationId(s, dbStations) }));
  const stationKey = resultStations.map((s) => s.dbId).join(",");

  const handleSelectStation = (st: any) => {
    setSelectedStation(st);
    if (app.selectStation) {
      app.selectStation(st.id);
    }
  };

  // Nạp dự đoán của hôm nay từ database khi chọn đài
  const selectedDbId = selectedStation ? resolveStationId(selectedStation, dbStations) : null;
  useEffect(() => {
    if (!selectedDbId) {
      setDbPrediction(null);
      return;
    }
    let cancelled = false;
    setPredLoading(true);
    fetchPrediction(selectedDbId, vn.iso).then((p) => {
      if (!cancelled) {
        setDbPrediction(p);
        setPredLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedDbId, vn.iso]);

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
          const [board, evals] = await Promise.all([
            fetchPrizeBoard(st.dbId, resultDate, mb),
            fetchEvaluations(st.dbId, 120),
          ]);
          const evaluation = evals.find((e) => e.draw_date === resultDate) ?? null;
          const fallbackPrediction = evaluation ? null : await fetchPrediction(st.dbId, resultDate);
          const settlement = evaluation
            ? settle(g, statsFrom(evals.filter((e) => e.draw_date < resultDate)), evaluation.hits)
            : null;
          const history = evaluation ? simulateHistory(g, evals.filter((e) => e.draw_date <= resultDate), 30) : null;
          return { id: st.dbId, name: st.name, dateIso: resultDate, board, evaluation, fallbackPrediction, settlement, history };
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

  const getPredictionValue = (cat: Cat) => {
    const targetHour = CALC_HOUR[selectedRegion];
    if (vn.hour < targetHour) {
      return `Giữ trạng thái chờ (Tính tự động lúc ${targetHour}:00)`;
    }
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

  if (app.loading) return <FullPageLoader label="Đang kết nối cơ sở dữ liệu..." />;

  return (
    <div className="flex flex-row h-screen w-screen overflow-hidden bg-ink-950 text-slate-100">
      <Sidebar selectedRegion={selectedRegion} onSelectRegion={handleSelectRegion} />

      <main className="flex flex-1 flex-col h-full min-w-0 overflow-hidden relative">
        {/* Header: tab Trang Chủ / Kết Quả ở bên trái, nhãn miền ở bên phải */}
        <header className="flex items-center justify-between gap-2 border-b border-white/5 bg-ink-900/40 px-3 sm:px-4 py-2 backdrop-blur-xl shrink-0">
          <div className="flex items-center gap-0.5 rounded-xl border border-white/10 bg-white/5 p-0.5">
            <button
              onClick={() => setActiveTab("home")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] sm:text-xs font-bold transition ${
                activeTab === "home" ? "bg-sky-500 text-slate-950 shadow-sm shadow-sky-500/30" : "text-slate-300 hover:text-white"
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              <span>Trang Chủ</span>
            </button>
            <button
              onClick={() => setActiveTab("results")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] sm:text-xs font-bold transition ${
                activeTab === "results" ? "bg-sky-500 text-slate-950 shadow-sm shadow-sky-500/30" : "text-slate-300 hover:text-white"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>Kết Quả</span>
            </button>
          </div>

          <span className="text-xs sm:text-sm font-bold text-sky-400 whitespace-nowrap">
            [{REGION_NAME[selectedRegion] || selectedRegion}]
          </span>
        </header>

        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/5 bg-ink-900/30 px-3 py-2 shrink-0">
          {WEEKDAYS.map((day) => {
            const isToday = day === todayName;
            return (
              <button
                key={day}
                disabled={!isToday}
                className={`shrink-0 rounded-xl px-3 py-1 text-xs font-semibold transition flex items-center gap-1 ${
                  isToday
                    ? "bg-sky-500 text-slate-950 font-bold shadow-sm shadow-sky-500/30 cursor-default"
                    : "bg-white/5 text-slate-600 opacity-30 cursor-not-allowed pointer-events-none"
                }`}
              >
                <span>{day}</span>
                {isToday && (
                  <span className="text-[9px] bg-rose-500 text-white px-1 rounded-md font-extrabold">Hôm nay</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 pb-24">
          <div className="mx-auto w-full max-w-2xl space-y-4">
            {/* TAB 1: TRANG CHỦ */}
            {activeTab === "home" && (
              <>
                {!selectedStation ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1">
                      <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 uppercase tracking-wide">
                        <span className="h-2 w-2 rounded-full bg-sky-400" />
                        Đài Mở Thưởng ({todayName} - {formatVi(vn.iso)})
                      </h2>
                      <span className="text-[11px] text-slate-400">Bấm đài để xem dự đoán</span>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      {stationsInRegion.map((st) => (
                        <button
                          key={st.id}
                          onClick={() => handleSelectStation(st)}
                          className="group flex items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-r from-slate-900/90 to-slate-900/50 p-3.5 text-left transition-all hover:border-sky-400/50 hover:bg-sky-500/10 shadow-sm"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300 font-bold text-xs border border-sky-400/20 shrink-0">
                              <Star className="h-4 w-4 text-sky-400 fill-sky-400/30" />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-white group-hover:text-sky-300">{st.name}</h3>
                              <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <Clock className="h-3 w-3 text-slate-400" />
                                <span>Giờ quay: {(st as any).drawTime || (st as any).time || "16:15"}</span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 text-xs text-sky-400 font-bold bg-sky-500/10 px-3 py-1.5 rounded-xl border border-sky-400/20 group-hover:bg-sky-500 group-hover:text-slate-950 transition">
                            <span>Dự đoán</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-3">
                      <button
                        onClick={() => setSelectedStation(null)}
                        className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Chọn đài khác</span>
                      </button>

                      <div className="text-right">
                        <h2 className="text-sm font-bold text-white">{selectedStation.name}</h2>
                        <p className="text-[11px] text-sky-400">
                          {REGION_NAME[selectedStation.region] || selectedStation.region}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {PREDICTION_TYPES.map((item) => {
                        const itemKey = `${selectedStation.id}_${item.id}`;
                        const isUnlocked = unlockedItems[itemKey];
                        const displayNums = getPredictionValue(item.cat);

                        return (
                          <div
                            key={item.id}
                            className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/90 p-4 backdrop-blur-md"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                                {item.title}
                              </h3>
                              {isUnlocked && <span className="text-[11px] text-emerald-400 font-semibold">✓ Đã mở</span>}
                            </div>

                            <div className="relative flex items-center justify-center rounded-xl bg-ink-950/90 py-4 px-3 border border-white/5 min-h-[56px]">
                              <div
                                className={`text-base sm:text-lg font-mono font-bold tracking-wider text-center transition-all duration-300 ${
                                  isUnlocked
                                    ? "text-sky-300 blur-none select-text"
                                    : "text-slate-600 blur-md select-none pointer-events-none"
                                }`}
                              >
                                {displayNums}
                              </div>

                              {!isUnlocked && (
                                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45 backdrop-blur-[3px] rounded-xl">
                                  <button
                                    onClick={() => handleUnlock(item.id)}
                                    className="flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 px-5 py-1.5 text-xs font-bold text-slate-950 shadow-md shadow-sky-500/30 active:scale-95 transition"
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
              </>
            )}

            {/* TAB 2: KẾT QUẢ XỔ SỐ + ĐỐI CHIẾU DỰ ĐOÁN + ROI GIẢ LẬP */}
            {activeTab === "results" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-2">
                  <h2 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-sky-400" />
                    KẾT QUẢ NGÀY {formatVi(resultDate)} ({resultDayName} - {REGION_NAME[selectedRegion]})
                  </h2>
                  <span className="shrink-0 text-[11px] text-emerald-400 font-semibold">
                    {resultStations.length} Đài mở thưởng
                  </span>
                </div>
                <p className="-mt-3 text-[10px] text-slate-500">
                  Kết quả kỳ mới được cập nhật từ {formatClock(PUBLISH_TIME[selectedRegion])} hằng ngày. Bảng hiển thị tối đa
                  3 số cuối của mỗi giải; vui lòng đối chiếu kết quả chính thức.
                </p>

                {/* Thẻ ROI giả lập (100 điểm ảo) */}
                <div className="rounded-2xl border border-sky-500/20 bg-gradient-to-r from-sky-950/60 to-slate-900/90 p-3.5 flex items-center justify-between gap-3 shadow-lg shadow-sky-500/10">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400 border border-sky-400/30">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-200">ROI giả lập (100 điểm ảo/đài)</h4>
                      <p className="text-[11px] text-slate-400">
                        {settled.length > 0
                          ? `Khớp ${hitSum}/${evalSum} hạng mục • ${settled.length} đài • ngày `
                          : "Chưa có kỳ nào được kiểm chứng • ngày "}
                        <span className="text-amber-300 font-bold">{formatVi(resultDate)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`text-lg font-black ${avgRoi === null ? "text-slate-500" : roiTone(avgRoi)}`}>
                      {avgRoi === null ? "—" : formatPct(avgRoi)}
                    </span>
                    <span className="block text-[10px] text-emerald-400 font-semibold">
                      <CheckCircle2 className="h-3 w-3 inline mr-0.5" />
                      {settled.length > 0 ? "Đã kiểm chứng" : "Chờ kiểm chứng"}
                    </span>
                  </div>
                </div>

                {loadingResults ? (
                  <div className="py-8 text-center text-xs text-sky-400">Đang tải kết quả...</div>
                ) : results.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">Chưa có đài mở thưởng trong ngày này.</div>
                ) : (
                  results.map((r) => <StationResultCard key={r.id} result={r} isMB={isMB} group={group} />)
                )}
              </div>
            )}

            <LegalFooter onOpen={() => setLegalOpen(true)} />
          </div>
        </div>
      </main>

      <DonateButton />
      <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} />
      {!consented && <ConsentGate onAccept={acceptConsent} onReadMore={() => setLegalOpen(true)} />}
    </div>
  );
}
