import { useState } from "react";
import { Coffee, Copy, Check, Download, ExternalLink, Heart } from "lucide-react";
import { AppModal } from "@/components/AppModal";
import { DONATE_QR_SRC } from "@/assets/donateQr";

const BANK_NAME = "TPBank";
const ACCOUNT_NAME = "NGUYEN NGOC NHAT QUANG";
const ACCOUNT_NO = "00002289129";
const ACCOUNT_NO_DISPLAY = "0000 2289 129";

// Đường dẫn VietQR Deeplink: mở thẳng app TPBank trên điện thoại và điền sẵn tài khoản nhận, số tiền để người ủng hộ tự nhập.
const BANK_DEEPLINK =
  "https://dl.vietqr.io/pay?app=tpb&ba=" +
  `${ACCOUNT_NO}@tpb` +
  "&bn=" +
  encodeURIComponent(ACCOUNT_NAME) +
  "&tn=" +
  encodeURIComponent("Ung ho AI Soi Cau 3 Mien");

/** Nút "Ủng hộ dự án" nằm ở thanh dưới cùng, luôn thấy và dễ bấm; bấm để mở mã QR. */
export function DonateButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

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

          <img
            src={DONATE_QR_SRC}
            alt={`Mã QR chuyển khoản ${BANK_NAME} - ${ACCOUNT_NAME}`}
            className="mx-auto w-full max-w-[15rem] rounded-2xl bg-white shadow-lg"
          />

          <div className="grid grid-cols-2 gap-2">
            <a
              href={BANK_DEEPLINK}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-2 py-2.5 text-xs font-bold text-slate-950 active:scale-95 transition"
            >
              <ExternalLink className="h-4 w-4" />
              Mở app ngân hàng
            </a>
            <a
              href={DONATE_QR_SRC}
              download="QR-ung-ho-AI-Soi-Cau.png"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2 py-2.5 text-xs font-bold text-white active:scale-95 transition"
            >
              <Download className="h-4 w-4" />
              Tải mã QR
            </a>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-2.5 space-y-1 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-slate-400">Ngân hàng</span>
              <span className="font-bold text-white">{BANK_NAME}</span>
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
            Nút "Mở app ngân hàng" mở app TPBank trên điện thoại (nếu máy không tự mở được, hãy tải mã QR rồi quét bằng app ngân
            hàng). Đóng góp hoàn toàn tự nguyện; không phải phí sử dụng, không đổi lấy dự đoán, ưu đãi hay cam kết về kết quả xổ
            số.
          </p>
        </div>
      </AppModal>
    </>
  );
}
