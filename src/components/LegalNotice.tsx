import { AppModal } from "@/components/AppModal";
import { ShieldAlert } from "lucide-react";

/** Điền email/kênh liên hệ của chủ dự án (để trống thì mục liên hệ sẽ không hiển thị). */
const CONTACT = "";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. Bản chất của website",
    body: [
      "AI Soi Cầu 3 Miền là website THỐNG KÊ và THAM KHẢO thông tin kết quả xổ số, được xây dựng vì mục đích học hỏi, nghiên cứu số liệu và giải trí thông tin.",
      "Website KHÔNG phải là công ty/đơn vị tổ chức xổ số, đại lý bán vé số hay nhà cái; KHÔNG bán vé, KHÔNG nhận hay chuyển tiền cược; KHÔNG tổ chức, môi giới, mời gọi hoặc cổ vũ cá cược, ghi lô đề hay bất kỳ hình thức đánh bạc nào.",
      "Website không liên kết, không được ủy quyền hay bảo trợ bởi các công ty xổ số kiến thiết, Vietlott hoặc bất kỳ cơ quan nhà nước nào.",
    ],
  },
  {
    title: "2. Dữ liệu kết quả",
    body: [
      "Kết quả được tổng hợp tự động từ các nguồn công khai và có thể bị chậm, thiếu hoặc sai sót. Bảng kết quả trên website có thể chỉ hiển thị tối đa 3 số cuối của mỗi giải.",
      "Kết quả CHÍNH THỨC là kết quả do công ty xổ số kiến thiết tương ứng công bố. Người dùng cần tự đối chiếu với nguồn chính thức trước khi sử dụng cho bất kỳ mục đích nào.",
    ],
  },
  {
    title: "3. Về “dự đoán” và “ROI giả lập”",
    body: [
      "Các “dự đoán” chỉ là số liệu thống kê tần suất trên dữ liệu quá khứ. Mỗi kỳ quay xổ số là ngẫu nhiên và độc lập; kết quả quá khứ không bảo đảm kết quả tương lai.",
      "Website KHÔNG cam kết, bảo đảm hay ngụ ý khả năng trúng thưởng hoặc sinh lời. Mọi tỷ lệ trúng hiển thị chỉ là số liệu thống kê trên các kỳ đã qua.",
      "“ROI giả lập” được tính trên xu ảo (không phải tiền) theo bảng tỷ lệ trả thưởng giả định, khác nhau giữa Miền Bắc với Miền Trung/Miền Nam. Đây không phải tỷ lệ trả thưởng thực tế của bất kỳ đơn vị nào và không phải lời khuyên tài chính hay đầu tư.",
    ],
  },
  {
    title: "4. Trách nhiệm của người dùng",
    body: [
      "Nội dung dành cho người từ đủ 18 tuổi. Người dùng tự chịu trách nhiệm về mọi quyết định của mình.",
      "Chỉ mua vé xổ số kiến thiết tại các đại lý được cấp phép và theo đúng quy định pháp luật Việt Nam. Không sử dụng thông tin trên website cho hoạt động trái pháp luật, bao gồm đánh bạc, ghi lô đề và cá cược trái phép.",
      "Cờ bạc có thể gây nghiện và thiệt hại tài chính. Nếu bạn thấy khó kiểm soát việc chơi, hãy dừng lại và tìm sự giúp đỡ từ người thân hoặc chuyên gia.",
    ],
  },
  {
    title: "5. Giới hạn trách nhiệm",
    body: [
      "Dịch vụ được cung cấp “nguyên trạng”, không bảo đảm hoạt động liên tục, không lỗi hay luôn chính xác. Trong phạm vi pháp luật cho phép, chủ sở hữu và những người tham gia phát triển website không chịu trách nhiệm đối với bất kỳ thiệt hại trực tiếp hay gián tiếp nào phát sinh từ việc sử dụng hoặc không thể sử dụng website, hay từ việc dựa vào các số liệu, dự đoán, ROI giả lập trên website.",
    ],
  },
  {
    title: "6. Đóng góp (donate)",
    body: [
      "Dự án được phát triển và vận hành phi lợi nhuận. Đóng góp là hoàn toàn tự nguyện, dùng để duy trì máy chủ và phát triển tính năng.",
      "Đóng góp không phải phí sử dụng dịch vụ, không đổi lấy dự đoán, đặc quyền hay bất kỳ cam kết nào về kết quả xổ số, và không được hoàn lại.",
    ],
  },
  {
    title: "7. Quyền sở hữu và nhãn hiệu",
    body: [
      "Tên, nhãn hiệu của các đài xổ số, ngân hàng và đơn vị thanh toán được nhắc đến thuộc quyền sở hữu của chủ sở hữu tương ứng và chỉ dùng để nhận diện thông tin.",
    ],
  },
  {
    title: "8. Quyền riêng tư",
    body: [
      "Website không yêu cầu đăng ký tài khoản và không chủ động thu thập thông tin cá nhân. Nhà cung cấp hạ tầng (ví dụ dịch vụ lưu trữ và cơ sở dữ liệu) có thể ghi nhật ký kỹ thuật theo chính sách riêng của họ. Lựa chọn đồng ý điều khoản được lưu trong bộ nhớ trình duyệt của bạn.",
    ],
  },
  {
    title: "9. Thay đổi và luật áp dụng",
    body: [
      "Nội dung này có thể được cập nhật bất cứ lúc nào; việc tiếp tục sử dụng website đồng nghĩa với việc chấp nhận bản cập nhật. Tuyên bố này được hiểu và điều chỉnh theo pháp luật Việt Nam.",
    ],
  },
];

function LegalBody() {
  return (
    <div className="space-y-4 text-xs leading-relaxed text-slate-300">
      <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 font-semibold text-amber-200">
        Đây là website thống kê, chỉ mang tính tham khảo. Không bán vé, không nhận cược, không cam kết trúng thưởng.
      </p>
      {SECTIONS.map((s) => (
        <section key={s.title} className="space-y-1.5">
          <h3 className="text-sm font-bold text-white">{s.title}</h3>
          {s.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      ))}
      {CONTACT && (
        <section className="space-y-1.5">
          <h3 className="text-sm font-bold text-white">10. Liên hệ</h3>
          <p>{CONTACT}</p>
        </section>
      )}
    </div>
  );
}

export function LegalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AppModal open={open} onClose={onClose} title="Tuyên bố miễn trừ trách nhiệm & Điều khoản sử dụng">
      <LegalBody />
    </AppModal>
  );
}

/** Màn hình xác nhận hiện ở lần truy cập đầu tiên. */
export function ConsentGate({ onAccept, onReadMore }: { onAccept: () => void; onReadMore: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-5 shadow-2xl space-y-4">
        <div className="flex items-center gap-2 text-amber-300">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="text-base font-extrabold">Trước khi sử dụng</h2>
        </div>
        <ul className="list-disc pl-5 space-y-1.5 text-xs leading-relaxed text-slate-300">
          <li>Đây là website thống kê, chỉ để tham khảo và giải trí thông tin.</li>
          <li>Không bán vé, không nhận cược, không tổ chức hay khuyến khích đánh bạc.</li>
          <li>Dự đoán dựa trên thống kê quá khứ, không bảo đảm kết quả; xổ số là ngẫu nhiên.</li>
          <li>ROI hiển thị là mô phỏng bằng xu ảo, không phải tiền thật.</li>
          <li>Kết quả chính thức là kết quả do công ty xổ số kiến thiết công bố.</li>
          <li>Nội dung dành cho người từ đủ 18 tuổi.</li>
        </ul>
        <button onClick={onReadMore} className="text-xs font-semibold text-sky-400 underline underline-offset-2">
          Đọc đầy đủ tuyên bố miễn trừ trách nhiệm
        </button>
        <button
          onClick={onAccept}
          className="w-full rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400 active:scale-95 transition"
        >
          Tôi từ đủ 18 tuổi, đã đọc và đồng ý
        </button>
        <button
          onClick={() => window.location.replace("https://www.google.com")}
          className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/10 active:scale-95 transition"
        >
          Tôi chưa đủ 18 tuổi (thoát trang)
        </button>
      </div>
    </div>
  );
}

/** Dòng nhắc gọn ở thanh dưới cùng (hai dòng chữ nhỏ, bấm để mở tuyên bố đầy đủ). */
export function LegalFooter({ onOpen }: { onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="min-w-0 flex-1 text-left text-[10px] leading-tight text-slate-500">
      <span className="block truncate">Website thống kê, chỉ tham khảo. Không bán vé, không nhận cược.</span>
      <span className="font-semibold text-sky-400 underline underline-offset-2">Tuyên bố miễn trừ trách nhiệm</span>
    </button>
  );
}
