import { useState } from "react";
import { Coffee, Copy, Check } from "lucide-react";
import { Modal } from "@/components/AppModal";
import { DONATE_QR_SRC } from "@/assets/donateQr";

const BANK_NAME = "TPBank";
const ACCOUNT_NAME = "NGUYEN NGOC NHAT QUANG";
const ACCOUNT_NO = "00002289129";
const ACCOUNT_NO_DISPLAY = "0000 2289 129";

/** Nút nổi góc phải-dưới, luôn thấy được ở mọi màn hình; bấm để mở mã QR donate. */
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
      <button
        onClick={() => setOpen(true)}
        aria-label="Mời đội ngũ phát triển một ly cà phê"
        className="fixed right-3 z-40 group"
        style={{ bottom: "max(0.9rem, env(safe-area-inset-bottom))" }}
      >
        <span className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/40 animate-ping" aria-hidden="true" />
        <span className="relative flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/40 ring-2 ring-white/30 active:scale-95 transition">
          <Coffee className="h-4 w-4" />
          <span>Mời cà phê</span>
        </span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="☕ Mời đội ngũ một ly cà phê">
        <div className="space-y-4 text-sm text-slate-200">
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5 space-y-2">
            <p className="font-bold text-amber-300">Dự án được phát triển và vận hành phi lợi nhuận.</p>
            <p className="leading-relaxed text-slate-200">
              Nếu AI-Soi cầu 3 miền hữu ích, bạn có thể mời đội ngũ phát triển một ly cà phê để tiếp thêm năng lượng
              duy trì Server và cập nhật thêm nhiều tính năng mới nhé! Cảm ơn bạn rất nhiều! ❤️
            </p>
          </div>

          <img
            src={DONATE_QR_SRC}
            alt={`Mã QR chuyển khoản ${BANK_NAME} - ${ACCOUNT_NAME}`}
            className="mx-auto w-full max-w-xs rounded-2xl bg-white shadow-lg"
          />

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 space-y-1.5 text-xs">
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

          <p className="text-[11px] leading-relaxed text-slate-400">
            Mở ứng dụng ngân hàng và quét mã QR (hoặc nhấn giữ ảnh để lưu). Đóng góp hoàn toàn tự nguyện; không phải phí sử
            dụng dịch vụ, không đổi lấy dự đoán, ưu đãi hay bất kỳ cam kết nào về kết quả xổ số.
          </p>
        </div>
      </Modal>
    </>
  );
}
