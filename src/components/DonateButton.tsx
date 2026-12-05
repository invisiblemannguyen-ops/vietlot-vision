import { useEffect, useState } from "react";
import { Coffee, Copy, Check, Download, Heart } from "lucide-react";
import { AppModal } from "@/components/AppModal";
import { DONATE_QR_SRC } from "@/assets/donateQr";

// Tài khoản NHẬN ủng hộ
const RECEIVER_BANK_NAME = "TPBank";
const RECEIVER_BANK_CODE = "tpb"; // mã ngân hàng theo chuẩn VietQR
const ACCOUNT_NAME = "NGUYEN NGOC NHAT QUANG";
const ACCOUNT_NO = "00002289129";
const ACCOUNT_NO_DISPLAY = "0000 2289 129";
const TRANSFER_NOTE = "Ung ho AI Soi Cau 3 Mien";

const AMOUNTS = [10000, 20000, 50000, 100000];

interface BankApp {
  id: string; // appId của VietQR Deeplink: app ngân hàng CỦA NGƯỜI ỦNG HỘ sẽ được mở
  name: string;
  logo?: string;
}

// Danh sách dự phòng khi không tải được danh sách chính thức từ VietQR
const FALLBACK_BANKS: BankApp[] = [
  { id: "mb", name: "MB Bank" },
  { id: "vcb", name: "Vietcombank" },
  { id: "icb", name: "VietinBank" },
  { id: "bidv", name: "BIDV" },
  { id: "tpb", name: "TPBank" },
  { id: "tcb", name: "Techcombank" },
  { id: "acb", name: "ACB" },
  { id: "vpb", name: "VPBank" },
  { id: "ocb", name: "OCB" },
];

/** Lấy danh sách app ngân hàng phổ biến (tự điền được thông tin chuyển khoản) từ VietQR. */
async function loadBanks(): Promise<BankApp[]> {
  try {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const url = isIOS ? "https://api.vietqr.io/v2/ios-app-deeplinks" : "https://api.vietqr.io/v2/android-app-deeplinks";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    const json: any = await res.json();
    const apps: any[] = Array.isArray(json?.apps) ? json.apps : [];
    const list = apps
      .filter((a) => a && a.appId && Number(a.autofill) === 1)
      .sort((a, b) => Number(b.monthlyInstall || 0) - Number(a.monthlyInstall || 0))
      .slice(0, 12)
      .map((a) => ({ id: String(a.appId), name: String(a.appName || a.bankName || a.appId), logo: a.appLogo ? String(a.appLogo) : undefined }));
    return list.length > 0 ? list : FALLBACK_BANKS;
  } catch {
    return FALLBACK_BANKS;
  }
}

const enc = (s: string) => encodeURIComponent(s).replace(/%20/g, "+");

/** Link mở app ngân hàng đã chọn, điền sẵn tài khoản nhận là tài khoản của dự án. */
function buildDeeplink(appId: string, amount: number): string {
  return (
    `https://dl.vietqr.io/pay?app=${enc(appId)}&am=${amount}&tn=${enc(TRANSFER_NOTE)}` +
    `&ba=${ACCOUNT_NO}@${RECEIVER_BANK_CODE}&bn=${enc(ACCOUNT_NAME)}&url=${window.location.origin}`
  );
}

/** Nút "Ủng hộ dự án" nằm ở thanh dưới cùng; bấm để mở mã QR và danh sách ngân hàng. */
export function DonateButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState<number>(20000);
  const [banks, setBanks] = useState<BankApp[] | null>(null);

  useEffect(() => {
    if (!open || banks) return;
    let cancelled = false;
    loadBanks().then((b) => {
      if (!cancelled) setBanks(b);
    });
    return () => {
      cancelled = true;
    };
  }, [open, banks]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ACCOUNT_NO);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* trình duyệt chặn clipboard: người dùng vẫn có thể quét QR */
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Ủng hộ dự án" className="relative shrink-0">
        <span className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/40 animate-ping" aria-hidden="true" />
        <span className="relative flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/40 ring-2 ring-white/30 active:scale-95 transition">
          <Coffee className="h-4 w-4" />
          <span>Ủng hộ dự án</span>
          <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
        </span>
      </button>

      <AppModal open={open} onClose={() => setOpen(false)} title="☕ Mời đội ngũ một ly cà phê">
        <div className="space-y-3 text-sm text-slate-200">
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 space-y-1.5">
            <p className="text-xs font-bold text-amber-300">Dự án được phát triển và vận hành phi lợi nhuận.</p>
            <p className="text-xs leading-relaxed text-slate-200">
              Nếu AI-Soi cầu 3 miền hữu ích, bạn có thể mời đội ngũ phát triển một ly cà phê để tiếp thêm năng lượng duy trì
              Server và cập nhật thêm nhiều tính năng mới nhé! Cảm ơn bạn rất nhiều! ❤️
            </p>
          </div>

          {/* Cách 1: chọn ngân hàng của bạn, app mở ra đã điền sẵn tài khoản nhận */}
          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/5 p-2.5 space-y-2">
            <p className="text-xs font-bold text-sky-300">Chuyển nhanh bằng app ngân hàng của bạn</p>
            <div className="flex flex-wrap gap-1.5">
              {AMOUNTS.map((a) => (
                <button
                  key={a}
                  onClick={() => setAmount(a)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    amount === a ? "border-sky-400 bg-sky-500 text-slate-950" : "border-white/15 bg-white/5 text-slate-300"
                  }`}
                >
                  {a.toLocaleString("vi-VN")}đ
                </button>
              ))}
            </div>

            {!banks ? (
              <p className="py-3 text-center text-[11px] text-slate-400">Đang tải danh sách ngân hàng...</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {banks.map((b) => (
                  <a
                    key={b.id}
                    href={buildDeeplink(b.id, amount)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-1 py-2 text-center active:scale-95 transition hover:bg-white/10"
                  >
                    {b.logo ? (
                      <img src={b.logo} alt="" className="h-8 w-8 rounded-lg bg-white object-contain" loading="lazy" />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[10px] font-black text-sky-300">
                        {b.id.toUpperCase().slice(0, 3)}
                      </span>
                    )}
                    <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-slate-200">{b.name}</span>
                  </a>
                ))}
              </div>
            )}
            <p className="text-[10px] leading-snug text-slate-400">
              Chọn ngân hàng bạn đang dùng, app sẽ mở ra với tài khoản nhận {ACCOUNT_NAME} ({RECEIVER_BANK_NAME}) đã điền sẵn.
              Bạn có thể sửa số tiền trong app trước khi xác nhận.
            </p>
          </div>

          {/* Cách 2: quét mã QR */}
          <p className="text-xs font-bold text-slate-300">Hoặc quét mã QR</p>
          <img
            src={DONATE_QR_SRC}
            alt={`Mã QR chuyển khoản ${RECEIVER_BANK_NAME} - ${ACCOUNT_NAME}`}
            className="mx-auto w-full max-w-[13rem] rounded-2xl bg-white shadow-lg"
          />
          <a
            href={DONATE_QR_SRC}
            download="QR-ung-ho-AI-Soi-Cau.png"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2 py-2.5 text-xs font-bold text-white active:scale-95 transition"
          >
            <Download className="h-4 w-4" />
            Tải mã QR
          </a>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-2.5 space-y-1 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-slate-400">Ngân hàng</span>
              <span className="font-bold text-white">{RECEIVER_BANK_NAME}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-400">Chủ tài khoản</span>
              <span className="font-bold text-white text-right">{ACCOUNT_NAME}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Số tài khoản</span>
              <button
                onClick={copy}
                className="flex items-center gap-1.5 rounded-lg bg-sky-500/20 px-2.5 py-1 font-mono font-bold text-sky-300 hover:bg-sky-500/30 transition"
              >
                {ACCOUNT_NO_DISPLAY}
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <p className="text-[10px] leading-relaxed text-slate-400">
            Đóng góp hoàn toàn tự nguyện; không phải phí sử dụng, không đổi lấy dự đoán, ưu đãi hay cam kết về kết quả xổ số. Nếu
            app không tự mở được, hãy tải mã QR rồi quét bằng app ngân hàng.
          </p>
        </div>
      </AppModal>
    </>
  );
}
