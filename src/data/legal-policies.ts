export type LegalPolicySlug =
  | 'bao-mat-thong-tin'
  | 'giai-quyet-khieu-nai'
  | 'chinh-sach-gia'
  | 'thanh-toan'
  | 'dieu-kien-cung-cap-dich-vu'
  | 'cham-dut-dich-vu-va-hoan-tien'
  | 'dieu-khoan-dich-vu';

export type LegalIconKey =
  | 'shield'
  | 'message-square-warning'
  | 'tag'
  | 'credit-card'
  | 'clipboard-check'
  | 'rotate-ccw'
  | 'file-text';

export interface LegalCallout {
  tone: 'info' | 'warning' | 'success';
  title: string;
  text: string;
}

export interface LegalTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface LegalStep {
  step: string;
  title: string;
  desc: string;
  sla?: string;
}

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: LegalTable;
  steps?: LegalStep[];
  callout?: LegalCallout;
}

export interface LegalPolicyDocument {
  slug: LegalPolicySlug;
  code: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  metaDescription: string;
  icon: LegalIconKey;
  effectiveDate: string;
  lastUpdated: string;
  version: string;
  legalBasis: string;
  summary: string;
  highlights: { label: string; value: string }[];
  sections: LegalSection[];
}

export const SCHOOLIFY_LEGAL_META = {
  brandName: 'Schoolify',
  operatorName: 'Nền tảng Giáo dục Trực tuyến Schoolify Việt Nam',
  website: 'https://schoolify.top',
  supportEmail: 'schoolify.edu.vn@gmail.com',
  hotline: '1900 6868',
  supportHours: '08:00 – 21:00 (Thứ Hai đến Chủ Nhật, kể cả ngày lễ)',
  address: 'Khu Công Nghệ Cao, TP. Thủ Đức, TP. Hồ Chí Minh, Việt Nam',
  effectiveDate: '02/12/2026',
  version: 'Phiên bản 1.0',
} as const;

export const LEGAL_POLICIES: LegalPolicyDocument[] = [
  // =========================================================================
  // 1. BẢO MẬT THÔNG TIN
  // =========================================================================
  {
    slug: 'bao-mat-thong-tin',
    code: 'PL-01',
    shortTitle: 'Bảo mật thông tin',
    title: 'Chính sách Bảo mật Thông tin',
    subtitle:
      'Quy định về việc thu thập, sử dụng, lưu trữ, bảo vệ dữ liệu cá nhân và quyền của người dùng trên nền tảng Schoolify.',
    metaDescription:
      'Chính sách bảo mật thông tin và bảo vệ dữ liệu cá nhân của học sinh, phụ huynh, giáo viên trên nền tảng Schoolify theo Nghị định 13/2023/NĐ-CP.',
    icon: 'shield',
    effectiveDate: '02/12/2026',
    lastUpdated: '02/12/2026',
    version: '1.0',
    legalBasis:
      'Tuân thủ Luật An toàn thông tin mạng 2015, Luật An ninh mạng 2018 và Nghị định 13/2023/NĐ-CP về Bảo vệ dữ liệu cá nhân.',
    summary:
      'Schoolify tôn trọng tuyệt đối quyền riêng tư của học sinh, phụ huynh và giáo viên. Mọi dữ liệu cá nhân chỉ được thu thập ở mức tối thiểu cần thiết để vận hành học tập, chấm thi, cá nhân hóa lộ trình và xử lý giao dịch minh bạch — tuyệt đối không mua bán hay chia sẻ trái phép cho bên thứ ba.',
    highlights: [
      { label: 'Mã hóa đường truyền', value: 'SSL/TLS 256-bit' },
      { label: 'Mật khẩu tài khoản', value: 'Băm một chiều (Bcrypt)' },
      { label: 'Thông tin thẻ/ngân hàng', value: 'Không lưu trữ trực tiếp' },
      { label: 'Phản hồi yêu cầu dữ liệu', value: 'Trong vòng 72 giờ' },
    ],
    sections: [
      {
        id: 'dieu-1',
        title: 'Điều 1. Mục đích và phạm vi thu thập dữ liệu',
        paragraphs: [
          'Chính sách này áp dụng đối với toàn bộ khách truy cập, học sinh, phụ huynh, giáo viên và quản trị viên sử dụng website https://schoolify.top cùng các dịch vụ học thuật, Gia Sư AI 24/7, Diễn đàn và Cửa Hàng Ngọc Tri Thức do Schoolify vận hành.',
          'Chúng tôi chỉ thu thập các nhóm dữ liệu tối thiểu, tương xứng với mục đích cung cấp dịch vụ mà người dùng chủ động cung cấp hoặc phát sinh trong quá trình học tập:',
        ],
        table: {
          headers: ['Nhóm dữ liệu', 'Thông tin cụ thể', 'Mục đích sử dụng chính'],
          rows: [
            [
              'Thông tin định danh tài khoản',
              'Họ và tên, địa chỉ email, ảnh đại diện (từ Google OAuth nếu chọn đăng nhập Google), số điện thoại (khi xác thực hoặc nhận quà), khối lớp, trường học, tỉnh/thành phố.',
              'Tạo và xác thực tài khoản, hiển thị hồ sơ học tập, phân loại chương trình học theo khối lớp, liên hệ hỗ trợ và giao quà đổi thưởng.',
            ],
            [
              'Dữ liệu học tập & khảo thí',
              'Lịch sử làm đề thi, câu trả lời, điểm số, thời gian làm bài, tiến độ chuyên đề, lịch sử hỏi đáp Gia Sư AI, câu hỏi/bình luận trên Diễn đàn, thành tựu và số dư Tia Sáng / Ngọc Tri Thức.',
              'Chấm điểm tự động, phân tích lỗ hổng kiến thức, gợi ý lộ trình ôn luyện cá nhân hóa, xếp hạng Bảng Vàng và trao thưởng thành tựu.',
            ],
            [
              'Dữ liệu giao dịch gói học',
              'Mã đơn hàng, tên gói đăng ký, chu kỳ sử dụng, số tiền, trạng thái thanh toán và thời gian xác nhận từ cổng PayOS.',
              'Kích hoạt quyền lợi gói học tự động, lưu chứng từ đối soát kế toán, hỗ trợ giải quyết khiếu nại và hoàn tiền khi hợp lệ.',
            ],
            [
              'Dữ liệu kỹ thuật & bảo mật',
              'Địa chỉ IP, loại trình duyệt/thiết bị, thời điểm đăng nhập, cookie phiên đăng nhập và nhật ký chống gian lận thi cử.',
              'Bảo vệ tài khoản khỏi truy cập trái phép, phòng chống tấn công hệ thống, đảm bảo công bằng phòng thi và tối ưu tốc độ tải trang.',
            ],
          ],
        },
        callout: {
          tone: 'success',
          title: 'Cam kết về dữ liệu tài chính nhạy cảm',
          text: 'Schoolify KHÔNG thu thập, xử lý hay lưu trữ số thẻ tín dụng, số thẻ ATM, mã bảo mật CVV/CVC hoặc mật khẩu ứng dụng ngân hàng của người dùng. Mọi thao tác chuyển khoản VietQR đều diễn ra trực tiếp trên ứng dụng ngân hàng của người dùng thông qua cổng thanh toán đối tác PayOS.',
        },
      },
      {
        id: 'dieu-2',
        title: 'Điều 2. Phạm vi sử dụng thông tin và xử lý dữ liệu AI',
        paragraphs: [
          'Schoolify sử dụng thông tin người dùng nghiêm ngặt trong phạm vi phục vụ trải nghiệm giáo dục và vận hành hệ thống:',
        ],
        bullets: [
          'Cung cấp, duy trì và cải thiện chất lượng ngân hàng đề thi, tính năng chấm điểm tự động và cá nhân hóa lộ trình học tập theo năng lực từng học sinh.',
          'Vận hành Gia Sư AI 24/7: nội dung câu hỏi học tập và bài làm được gửi tới hạ tầng mô hình ngôn ngữ đối tác chỉ nhằm mục đích sinh lời giải, chỉ ra bước suy luận sai và gợi ý mẹo làm bài cho chính người dùng đó. Schoolify khuyến nghị học sinh không nhập thông tin cá nhân nhạy cảm (CCCD, mật khẩu, địa chỉ nhà riêng) vào khung trò chuyện AI.',
          'Gửi thông báo hệ thống quan trọng: xác nhận kích hoạt gói học, nhắc hạn sử dụng, thông báo mở khóa thành tựu, phản hồi kiểm duyệt Diễn đàn và cập nhật thay đổi chính sách.',
          'Phát hiện, ngăn chặn hành vi gian lận điểm thi, tạo tài khoản ảo lạm dụng Tia Sáng/Ngọc Tri Thức, phát tán mã độc hoặc vi phạm quy tắc cộng đồng.',
          'Schoolify cam kết KHÔNG bán, cho thuê hoặc trao đổi danh sách dữ liệu cá nhân của học sinh cho bất kỳ bên quảng cáo hay môi giới dữ liệu nào.',
        ],
      },
      {
        id: 'dieu-3',
        title: 'Điều 3. Chia sẻ dữ liệu với bên thứ ba được ủy quyền',
        paragraphs: [
          'Để nền tảng hoạt động ổn định, Schoolify chỉ chia sẻ dữ liệu ở mức tối thiểu cần thiết với các đối tác hạ tầng kỹ thuật uy tín, tuân thủ tiêu chuẩn bảo mật nghiêm ngặt:',
        ],
        bullets: [
          'Đối tác cổng thanh toán (PayOS / hệ thống chuyển mạch NAPAS VietQR): xử lý tạo mã thanh toán và gửi tín hiệu xác nhận giao dịch thành công (webhook).',
          'Đối tác xác thực đăng nhập (Google OAuth 2.0): xác minh danh tính nhanh khi người dùng chủ động chọn đăng nhập bằng tài khoản Google.',
          'Đối tác hạ tầng máy chủ, lưu trữ tệp ảnh (Cloudinary) và dịch vụ AI: lưu trữ an toàn cơ sở dữ liệu, hình ảnh bài hỏi Diễn đàn và xử lý suy luận Gia Sư AI.',
          'Cơ quan nhà nước có thẩm quyền: chỉ khi có yêu cầu bằng văn bản hợp pháp theo đúng quy định của pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam.',
        ],
      },
      {
        id: 'dieu-4',
        title: 'Điều 4. Bảo vệ dữ liệu trẻ em và học sinh dưới 16 tuổi',
        paragraphs: [
          'Vì Schoolify hướng tới đối tượng học sinh phổ thông (từ Lớp 1 đến Lớp 12; giai đoạn Beta đang phục vụ học sinh THPT Lớp 10–12), chúng tôi đặc biệt chú trọng bảo vệ dữ liệu cá nhân của người chưa đủ 16 tuổi theo Điều 20 Nghị định 13/2023/NĐ-CP:',
        ],
        bullets: [
          'Học sinh dưới 16 tuổi khi đăng ký tài khoản hoặc thực hiện giao dịch nâng cấp gói trả phí cần có sự đồng ý và giám sát của cha, mẹ hoặc người giám hộ hợp pháp.',
          'Trên các khu vực công khai (Diễn đàn, Bảng Xếp Hạng), hệ thống chỉ hiển thị tên hiển thị, ảnh đại diện, khối lớp, danh hiệu và thành tích học tập — tuyệt đối ẩn email, số điện thoại và thông tin liên hệ riêng tư.',
          'Cha, mẹ hoặc người giám hộ hợp pháp có quyền liên hệ Schoolify bất cứ lúc nào để kiểm tra, yêu cầu chỉnh sửa hoặc yêu cầu xóa dữ liệu cá nhân của con em mình sau khi xác minh quan hệ giám hộ.',
        ],
      },
      {
        id: 'dieu-5',
        title: 'Điều 5. Thời gian lưu trữ và biện pháp bảo vệ an toàn dữ liệu',
        paragraphs: [
          'Dữ liệu cá nhân và lịch sử học tập của người dùng được lưu trữ trong suốt thời gian tài khoản còn hoạt động để đảm bảo tính liên tục của lộ trình ôn thi.',
          'Khi người dùng gửi yêu cầu xóa tài khoản, Schoolify sẽ tiến hành xóa hoặc ẩn danh hóa dữ liệu cá nhân trong vòng tối đa 15 ngày làm việc, ngoại trừ các chứng từ giao dịch/hóa đơn bắt buộc phải lưu trữ theo quy định của Luật Kế toán và pháp luật về thuế (tối thiểu 05–10 năm).',
        ],
        bullets: [
          'Mã hóa toàn bộ kết nối truyền tải dữ liệu bằng giao thức HTTPS (SSL/TLS 256-bit).',
          'Mật khẩu người dùng được mã hóa một chiều bằng thuật toán bcrypt có salt; không một nhân sự hay quản trị viên nào có thể xem được mật khẩu gốc.',
          'Cơ chế xác thực JWT (JSON Web Token) có thời hạn ngắn, phân quyền truy cập nghiêm ngặt (RBAC) giữa Học sinh và Quản trị viên.',
          'Sao lưu dữ liệu định kỳ, giám sát truy cập bất thường và vá lỗi bảo mật thường xuyên trên hạ tầng máy chủ.',
        ],
      },
      {
        id: 'dieu-6',
        title: 'Điều 6. Cookie và công nghệ lưu trữ trình duyệt',
        paragraphs: [
          'Schoolify sử dụng cookie và bộ nhớ cục bộ trình duyệt (localStorage / sessionStorage) với các mục đích minh bạch:',
        ],
        bullets: [
          'Cookie thiết yếu: duy trì trạng thái đăng nhập an toàn, bảo vệ chống giả mạo phiên truy cập và lưu tùy chọn giao diện Sáng/Tối.',
          'Bộ nhớ tạm học tập: bảo toàn bài làm đang dở khi người dùng vô tình tải lại trang hoặc mất kết nối mạng tạm thời trong phòng thi.',
          'Người dùng có thể xóa hoặc tắt cookie trong cài đặt trình duyệt bất cứ lúc nào; tuy nhiên việc tắt cookie thiết yếu có thể khiến tính năng đăng nhập và lưu bài làm không hoạt động ổn định.',
        ],
      },
      {
        id: 'dieu-7',
        title: 'Điều 7. Quyền của chủ thể dữ liệu và kênh liên hệ',
        paragraphs: [
          'Theo Nghị định 13/2023/NĐ-CP, người dùng có đầy đủ các quyền đối với dữ liệu cá nhân của mình: quyền được biết, quyền đồng ý/rút lại sự đồng ý, quyền truy cập và tự chỉnh sửa thông tin tại trang Hồ sơ cá nhân (/profile), quyền yêu cầu hạn chế xử lý, cung cấp bản sao hoặc xóa dữ liệu.',
          'Mọi yêu cầu liên quan đến bảo mật thông tin hoặc báo cáo sự cố an toàn dữ liệu, vui lòng gửi về email schoolify.edu.vn@gmail.com hoặc gọi tổng đài 1900 6868 (08:00 – 21:00). Schoolify cam kết xác nhận tiếp nhận và phản hồi ban đầu trong vòng 72 giờ.',
        ],
      },
    ],
  },

  // =========================================================================
  // 2. GIẢI QUYẾT KHIẾU NẠI
  // =========================================================================
  {
    slug: 'giai-quyet-khieu-nai',
    code: 'PL-02',
    shortTitle: 'Giải quyết khiếu nại',
    title: 'Chính sách Giải quyết Khiếu nại',
    subtitle:
      'Cơ chế tiếp nhận, xác minh minh bạch và thời hạn xử lý mọi phản ánh, khiếu nại từ học sinh, phụ huynh và đối tác.',
    metaDescription:
      'Quy trình 4 bước tiếp nhận và giải quyết khiếu nại về thanh toán, kỹ thuật, nội dung đề thi và quyền lợi học viên tại Schoolify.',
    icon: 'message-square-warning',
    effectiveDate: '02/12/2026',
    lastUpdated: '02/12/2026',
    version: '1.0',
    legalBasis:
      'Tuân thủ Luật Bảo vệ quyền lợi người tiêu dùng 2023 và Nghị định 52/2013/NĐ-CP (sửa đổi bởi Nghị định 85/2021/NĐ-CP) về Thương mại điện tử.',
    summary:
      'Schoolify coi mọi phản ánh và khiếu nại là cơ sở quan trọng để nâng cao chất lượng dịch vụ. Mọi khiếu nại hợp lệ đều được cấp mã theo dõi, đối soát dựa trên nhật ký hệ thống khách quan và giải quyết theo đúng cam kết thời hạn (SLA) công khai.',
    highlights: [
      { label: 'Xác nhận tiếp nhận', value: 'Trong 24 giờ làm việc' },
      { label: 'Sự cố thanh toán / kích hoạt', value: 'Ưu tiên xử lý 2 – 24 giờ' },
      { label: 'Khiếu nại học thuật / dịch vụ', value: '3 – 7 ngày làm việc' },
      { label: 'Vụ việc phức tạp', value: 'Tối đa 15 ngày làm việc' },
    ],
    sections: [
      {
        id: 'dieu-1',
        title: 'Điều 1. Phạm vi các vấn đề được tiếp nhận khiếu nại',
        paragraphs: [
          'Người dùng có quyền gửi khiếu nại trực tiếp tới Schoolify đối với bất kỳ vấn đề nào ảnh hưởng đến quyền lợi hợp pháp của mình trong quá trình sử dụng nền tảng:',
        ],
        bullets: [
          'Khiếu nại về thanh toán và gói dịch vụ: đã chuyển khoản thành công nhưng hệ thống chưa kích hoạt gói, bị trừ tiền trùng lặp, sai thời hạn sử dụng hoặc sai hạn mức Tia Sáng / Ngọc Tri Thức.',
          'Khiếu nại về kỹ thuật và gián đoạn dịch vụ: lỗi phòng thi làm mất bài, lỗi tính điểm hệ thống, lỗi không truy cập được Gia Sư AI 24/7 đối với gói đã thanh toán.',
          'Khiếu nại về học thuật và ngân hàng câu hỏi: sai sót đáp án, lỗi hiển thị công thức toán học (KaTeX), nội dung câu hỏi chưa chính xác theo chương trình GDPT 2018.',
          'Khiếu nại về kiểm duyệt Diễn đàn & tài khoản: bài viết/bình luận bị ẩn, khóa hoặc tài khoản bị hạn chế mà người dùng cho rằng chưa thỏa đáng.',
          'Khiếu nại về đổi thưởng Cửa Hàng Ngọc Tri Thức: quà hiện vật giao sai mẫu, hư hỏng do vận chuyển, trễ hạn giao hàng hoặc voucher không sử dụng được.',
          'Khiếu nại về quyền riêng tư và sở hữu trí tuệ: nội dung vi phạm bản quyền hoặc xâm phạm thông tin cá nhân trên nền tảng.',
        ],
      },
      {
        id: 'dieu-2',
        title: 'Điều 2. Kênh tiếp nhận và thông tin cần cung cấp',
        paragraphs: [
          'Để việc xác minh diễn ra nhanh chóng và chính xác nhất, người dùng vui lòng gửi khiếu nại qua một trong các kênh chính thức sau:',
        ],
        bullets: [
          'Email tiếp nhận chính thức: schoolify.edu.vn@gmail.com (tiêu đề ghi rõ: [KHIẾU NẠI] + Tóm tắt vấn đề + Email tài khoản).',
          'Tổng đài hỗ trợ khách hàng: 1900 6868 (hoạt động 08:00 – 21:00 hàng ngày).',
          'Tính năng báo lỗi trực tiếp trong hệ thống: nút "Báo lỗi câu hỏi" ngay trong phòng thi hoặc "Báo cáo vi phạm" trên Diễn đàn học thuật.',
          'Văn bản gửi trực tiếp tại: Khu Công Nghệ Cao, TP. Thủ Đức, TP. Hồ Chí Minh.',
        ],
        callout: {
          tone: 'info',
          title: 'Hồ sơ tối thiểu giúp rút ngắn thời gian xử lý',
          text: 'Vui lòng đính kèm: (1) Email/ID tài khoản Schoolify; (2) Thời gian xảy ra sự việc; (3) Mô tả cụ thể vấn đề và yêu cầu mong muốn; (4) Bằng chứng kèm theo như ảnh chụp màn hình, mã đơn hàng (SCH ...), ảnh biên lai chuyển khoản ngân hàng hoặc đường dẫn bài viết/câu hỏi liên quan.',
        },
      },
      {
        id: 'dieu-3',
        title: 'Điều 3. Quy trình 4 bước giải quyết khiếu nại',
        steps: [
          {
            step: 'Bước 1',
            title: 'Tiếp nhận & Phân loại hồ sơ',
            desc: 'Bộ phận Chăm sóc Học viên tiếp nhận phản ánh, gửi email/thông báo xác nhận kèm mã hồ sơ khiếu nại và phân loại mức độ ưu tiên (Khẩn cấp với giao dịch thanh toán; Tiêu chuẩn với học thuật/kiểm duyệt).',
            sla: 'Trong vòng 24 giờ làm việc',
          },
          {
            step: 'Bước 2',
            title: 'Xác minh dữ liệu & Đối soát khách quan',
            desc: 'Đội ngũ Kỹ thuật / Kế toán / Hội đồng Học thuật kiểm tra nhật ký hệ thống (exam logs, lịch sử Tia Sáng/Ngọc), đối soát sao kê cổng PayOS hoặc rà soát đề thi/bài viết liên quan. Nếu thiếu bằng chứng, Schoolify sẽ liên hệ bổ sung.',
            sla: '01 – 03 ngày làm việc',
          },
          {
            step: 'Bước 3',
            title: 'Thông báo kết quả & Phương án khắc phục',
            desc: 'Schoolify gửi kết luận xác minh và phương án giải quyết cụ thể bằng văn bản (kích hoạt bù gói, gia hạn thêm ngày sử dụng, hoàn trả Tia Sáng/Ngọc, hoàn tiền về ngân hàng nguồn, chỉnh sửa đáp án hoặc gỡ hạn chế tài khoản).',
            sla: 'Tối đa 05 – 07 ngày làm việc',
          },
          {
            step: 'Bước 4',
            title: 'Thực thi khắc phục & Đóng hồ sơ',
            desc: 'Sau khi hai bên thống nhất phương án, Schoolify thực hiện khắc phục đầy đủ và gửi thông báo hoàn tất. Trường hợp cần đối soát liên ngân hàng hoặc tranh chấp bản quyền phức tạp, tổng thời gian xử lý tối đa không quá 15 ngày làm việc.',
            sla: 'Hoàn tất & Lưu trữ hồ sơ',
          },
        ],
      },
      {
        id: 'dieu-4',
        title: 'Điều 4. Cam kết thời hạn xử lý theo từng nhóm sự cố',
        table: {
          headers: ['Nhóm khiếu nại', 'Phản hồi lần đầu', 'Thời hạn giải quyết tối đa', 'Hình thức khắc phục điển hình'],
          rows: [
            [
              'Chưa kích hoạt gói sau khi chuyển khoản / trừ tiền trùng',
              '≤ 02 giờ (trong giờ làm việc)',
              '≤ 24 giờ làm việc',
              'Kích hoạt gói tức thì, bù ngày sử dụng hoặc hoàn tiền phần thu trùng.',
            ],
            [
              'Lỗi kỹ thuật phòng thi / mất Tia Sáng do lỗi máy chủ',
              '≤ 12 giờ làm việc',
              '01 – 03 ngày làm việc',
              'Khắc phục lỗi và hoàn trả Tia Sáng / Ngọc Tri Thức bị trừ sai.',
            ],
            [
              'Sai sót đáp án, công thức câu hỏi học thuật',
              '≤ 24 giờ làm việc',
              '03 – 05 ngày làm việc',
              'Thẩm định chuyên môn, cập nhật đề chuẩn và ghi nhận đóng góp học viên.',
            ],
            [
              'Khiếu nại kiểm duyệt Diễn đàn / khóa tài khoản',
              '≤ 24 giờ làm việc',
              '03 – 07 ngày làm việc',
              'Rà soát độc lập bởi Quản trị viên cấp cao, khôi phục hoặc giải thích căn cứ cụ thể.',
            ],
            [
              'Giao nhận & chất lượng quà Cửa Hàng Ngọc Tri Thức',
              '≤ 24 giờ làm việc',
              '05 – 10 ngày làm việc',
              'Đổi mới quà miễn phí vận chuyển hoặc hoàn lại 100% Ngọc đã đổi.',
            ],
          ],
        },
      },
      {
        id: 'dieu-5',
        title: 'Điều 5. Nguyên tắc giải quyết tranh chấp và quyền khởi kiện',
        paragraphs: [
          'Thời hiệu tiếp nhận khiếu nại về giao dịch thanh toán là 30 ngày kể từ ngày phát sinh giao dịch; đối với lỗi học thuật hoặc kỹ thuật là 14 ngày kể từ thời điểm xảy ra sự cố (trừ trường hợp bất khả kháng).',
          'Schoolify tôn trọng nguyên tắc thương lượng, hòa giải thiện chí trên tinh thần bảo vệ tối đa quyền lợi chính đáng của học sinh và phụ huynh. Trường hợp hai bên không thể đạt được thỏa thuận, mỗi bên có quyền đề nghị cơ quan bảo vệ quyền lợi người tiêu dùng hoặc Tòa án nhân dân có thẩm quyền tại Việt Nam giải quyết theo quy định của pháp luật.',
        ],
      },
    ],
  },

  // =========================================================================
  // 3. CHÍNH SÁCH GIÁ
  // =========================================================================
  {
    slug: 'chinh-sach-gia',
    code: 'PL-03',
    shortTitle: 'Chính sách giá',
    title: 'Chính sách Giá',
    subtitle:
      'Niêm yết công khai, minh bạch toàn bộ mức giá gói học, chu kỳ thanh toán và cơ chế Tia Sáng – Ngọc Tri Thức tại Schoolify.',
    metaDescription:
      'Bảng giá minh bạch các gói học Schoolify: Tân Binh (Miễn Phí), Gói Bứt Phá (50.000đ/tháng) và Gói Thủ Khoa VIP (100.000đ/tháng), ưu đãi gói năm 20%.',
    icon: 'tag',
    effectiveDate: '02/12/2026',
    lastUpdated: '02/12/2026',
    version: '1.0',
    legalBasis:
      'Tuân thủ Luật Giá 2023 và quy định về niêm yết giá minh bạch trong thương mại điện tử.',
    summary:
      'Schoolify áp dụng mô hình Freemium thân thiện với học sinh Việt Nam: mọi người đều có thể học miễn phí mỗi ngày với gói Tân Binh và chỉ nâng cấp gói trả phí khi cần luyện đề cường độ cao, mở khóa Gia Sư AI 24/7 và công cụ chuyên sâu. Không phụ phí ẩn, không tự động gia hạn trừ tiền.',
    highlights: [
      { label: 'Gói Tân Binh', value: 'Miễn Phí (0đ)' },
      { label: 'Gói Bứt Phá', value: '50.000đ / tháng' },
      { label: 'Gói Thủ Khoa VIP', value: '100.000đ / tháng' },
      { label: 'Ưu đãi đóng theo Năm', value: 'Tiết kiệm ngay 20%' },
    ],
    sections: [
      {
        id: 'dieu-1',
        title: 'Điều 1. Nguyên tắc niêm yết giá',
        bullets: [
          'Toàn bộ giá gói dịch vụ trên Schoolify được niêm yết công khai bằng đồng Việt Nam (VNĐ) tại trang Bảng giá (/pricing) và hiển thị rõ ràng trước khi người dùng xác nhận thanh toán.',
          'Mức giá niêm yết là giá cuối cùng người dùng cần thanh toán cho chu kỳ đã chọn, đã bao gồm các loại thuế theo quy định pháp luật hiện hành (nếu áp dụng) và không phát sinh phụ phí ẩn.',
          'Học sinh có thể trải nghiệm đầy đủ phương pháp luyện đề ma trận miễn phí bằng gói Tân Binh trước khi quyết định đăng ký gói trả phí.',
        ],
      },
      {
        id: 'dieu-2',
        title: 'Điều 2. Bảng giá chi tiết các gói học sinh',
        paragraphs: [
          'Mọi gói trả phí đều kế thừa trọn vẹn toàn bộ quyền lợi nền tảng của gói trước đó và bổ sung thêm hạn mức Tia Sáng, Ngọc Tri Thức cùng công nghệ Gia Sư AI:',
        ],
        table: {
          headers: [
            'Tên gói',
            'Giá theo Tháng (30 ngày)',
            'Giá theo Năm (365 ngày — giảm 20%)',
            'Tia Sáng hằng ngày',
            'Ngọc Tri Thức tự động từ gói',
            'Đặc quyền AI & Luyện đề',
          ],
          rows: [
            [
              'Tân Binh (Miễn Phí)',
              '0đ',
              '0đ',
              '9 Tia Sáng / ngày (reset 00:00)',
              'Không cấp tự động (tự cày qua đề Khó, điểm danh, thành tựu)',
              'Luyện đề ma trận, lời giải chi tiết, Bảng xếp hạng & đổi quà.',
            ],
            [
              'Gói Bứt Phá',
              '50.000đ / tháng',
              '480.000đ / năm (40.000đ / tháng)',
              '18 Tia Sáng / ngày (+9 Tia Sáng thêm)',
              '+5 Ngọc / ngày (giới hạn trên 50 Ngọc)',
              'Toàn bộ Tân Binh + mở khóa Gia Sư AI 24/7 & sinh đề ma trận 2025.',
            ],
            [
              'Gói Thủ Khoa VIP',
              '100.000đ / tháng',
              '960.000đ / năm (80.000đ / tháng)',
              '29 Tia Sáng / ngày (+20 Tia Sáng thêm)',
              '+10 Ngọc / ngày (giới hạn trên 100 Ngọc)',
              'Toàn bộ Bứt Phá + AI Suy Luận Sâu (VDC & mẹo Casio) + giảm 50% chi phí Ngọc dùng AI.',
            ],
          ],
        },
      },
      {
        id: 'dieu-3',
        title: 'Điều 3. Quy chế vận hành Tia Sáng và giới hạn trên Ngọc Tri Thức',
        paragraphs: [
          'Để duy trì môi trường thi đua công bằng và chống lạm phát điểm thưởng trong Cửa Hàng Ngọc Tri Thức, hệ thống năng lượng của Schoolify vận hành theo các quy tắc minh bạch sau:',
        ],
        bullets: [
          'Tia Sáng (⚡): Là năng lượng làm đề hằng ngày, tự động reset vào lúc 00:00 (GMT+7) về đúng định mức của gói hiện tại (9 / 18 / 29 Tia Sáng), không cộng dồn sang ngày hôm sau. Chi phí tạo/làm đề: Cơ bản tốn 3 Tia Sáng, Trung bình tốn 4 Tia Sáng, Giỏi tốn 9 Tia Sáng.',
          'Cơ chế giới hạn trên Ngọc Tri Thức (💎) đối với gói trả phí: Phần cộng tự động hằng ngày từ Gói Bứt Phá (+5 Ngọc/ngày) áp dụng giới hạn trên là 50 Ngọc; Gói Thủ Khoa VIP (+10 Ngọc/ngày) áp dụng giới hạn trên là 100 Ngọc. Nếu số dư ví hiện tại cộng thêm mức hằng ngày vượt trần, hệ thống chỉ cộng phần vừa đủ để làm tròn chạm mốc 50 hoặc 100 Ngọc (ví dụ: gói 50k đang có 47 Ngọc sẽ được cộng +3 để tròn 50 Ngọc; nếu đã có ≥ 50 Ngọc sẽ không cộng thêm từ nguồn gói cho đến khi số dư giảm xuống dưới 50 Ngọc).',
          'Các nguồn Ngọc Tri Thức độc lập KHÔNG chịu giới hạn trần gói: Ngọc nhận được từ việc làm bài thi đạt điểm cao (≥ 8.5đ hoặc 10đ), điểm danh chuyên cần, mở khóa thành tựu hoặc phần thưởng Bảng xếp hạng mùa giải vẫn được cộng đầy đủ và có thể vượt qua mốc 50 / 100 Ngọc bình thường.',
          'Tia Sáng và Ngọc Tri Thức là đơn vị điểm nội bộ trên nền tảng Schoolify, không có giá trị quy đổi ra tiền mặt và không thể mua bán, chuyển nhượng giữa các tài khoản.',
        ],
      },
      {
        id: 'dieu-4',
        title: 'Điều 4. Chương trình khuyến mãi, mã giảm giá và gói tổ chức',
        bullets: [
          'Các chương trình ưu đãi theo mùa thi, mã giảm giá (voucher từ Cửa Hàng Ngọc Tri Thức hoặc sự kiện học thuật) chỉ có hiệu lực trong thời hạn công bố và không quy đổi thành tiền mặt.',
          'Trường học, trung tâm giáo dục hoặc nhóm lớp có nhu cầu đăng ký gói số lượng lớn vui lòng liên hệ email schoolify.edu.vn@gmail.com để nhận báo giá và hợp đồng cung cấp dịch vụ riêng.',
        ],
      },
      {
        id: 'dieu-5',
        title: 'Điều 5. Quy định về điều chỉnh giá dịch vụ',
        paragraphs: [
          'Schoolify có quyền điều chỉnh bảng giá phù hợp với lộ trình nâng cấp tính năng, mở rộng môn học/khối lớp mới hoặc chi phí hạ tầng AI. Mọi thay đổi về giá sẽ được thông báo công khai trên website và qua email trước ít nhất 15 ngày so với thời điểm áp dụng.',
          'Cam kết bảo vệ quyền lợi người dùng hiện hữu: Việc điều chỉnh giá tuyệt đối KHÔNG ảnh hưởng đến các gói học đã thanh toán và đang trong thời gian hiệu lực của học sinh.',
        ],
      },
    ],
  },

  // =========================================================================
  // 4. THANH TOÁN
  // =========================================================================
  {
    slug: 'thanh-toan',
    code: 'PL-04',
    shortTitle: 'Thanh toán',
    title: 'Chính sách Thanh toán',
    subtitle:
      'Hướng dẫn phương thức thanh toán trực tuyến qua VietQR / PayOS, cơ chế kích hoạt tự động và quy trình xử lý sự cố giao dịch.',
    metaDescription:
      'Chính sách và hướng dẫn thanh toán an toàn tại Schoolify qua cổng PayOS VietQR (NAPAS 24/7), tự động kích hoạt gói học tức thì.',
    icon: 'credit-card',
    effectiveDate: '02/12/2026',
    lastUpdated: '02/12/2026',
    version: '1.0',
    legalBasis:
      'Tuân thủ Luật Giao dịch điện tử 2023 và quy định về trung gian thanh toán của Ngân hàng Nhà nước Việt Nam.',
    summary:
      'Mọi giao dịch nâng cấp gói trên Schoolify được thực hiện an toàn qua cổng PayOS chuẩn VietQR (NAPAS 24/7). Hệ thống tự động nhận diện giao dịch và kích hoạt quyền lợi tức thì mà không cần gửi ảnh biên lai thủ công.',
    highlights: [
      { label: 'Phương thức hỗ trợ', value: 'VietQR / PayOS (NAPAS 24/7)' },
      { label: 'Thời gian kích hoạt', value: 'Tự động trong 5 – 60 giây' },
      { label: 'Phí giao dịch phía Schoolify', value: '0đ (Miễn phí)' },
      { label: 'Gia hạn tự động ẩn', value: 'Không (Chỉ trả khi chủ động mua)' },
    ],
    sections: [
      {
        id: 'dieu-1',
        title: 'Điều 1. Các phương thức thanh toán được chấp nhận',
        paragraphs: [
          'Hiện tại, Schoolify hỗ trợ thanh toán trực tuyến 100% không dùng tiền mặt thông qua hạ tầng cổng thanh toán PayOS đạt chuẩn bảo mật:',
        ],
        bullets: [
          'Quét mã VietQR (NAPAS 24/7): Hỗ trợ hầu hết các ứng dụng Mobile Banking của ngân hàng tại Việt Nam (MB Bank, Vietcombank, BIDV, Techcombank, VietinBank, ACB, VPBank, TPBank...) và các ví điện tử hỗ trợ quét VietQR.',
          'Chuyển khoản nhanh 24/7 theo thông tin đơn hàng: Trong trường hợp không quét được mã QR, người dùng có thể sao chép chính xác Số tài khoản thụ hưởng, Số tiền và Nội dung chuyển khoản (mã đơn dạng SCH ...) hiển thị trên hộp thoại thanh toán.',
          'Thanh toán qua trang cổng PayOS: Người dùng có thể mở trực tiếp liên kết Checkout của PayOS do hệ thống tạo riêng cho từng đơn hàng.',
        ],
      },
      {
        id: 'dieu-2',
        title: 'Điều 2. Quy trình thanh toán và kích hoạt tự động',
        steps: [
          {
            step: 'Bước 1',
            title: 'Đăng nhập và chọn gói học phù hợp',
            desc: 'Truy cập trang Bảng giá (/pricing), chọn chu kỳ thanh toán theo Tháng (30 ngày) hoặc theo Năm (365 ngày, tiết kiệm 20%), sau đó nhấn nâng cấp Gói Bứt Phá hoặc Gói Thủ Khoa VIP.',
          },
          {
            step: 'Bước 2',
            title: 'Khởi tạo mã đơn hàng & mã VietQR riêng',
            desc: 'Hệ thống kết nối PayOS để tạo một đơn hàng duy nhất kèm mã VietQR đã điền sẵn số tiền chính xác và nội dung chuyển khoản định danh đơn hàng.',
          },
          {
            step: 'Bước 3',
            title: 'Thực hiện chuyển khoản trên ứng dụng Ngân hàng',
            desc: 'Mở ứng dụng ngân hàng, quét mã VietQR và kiểm tra kỹ tên đơn vị thụ hưởng, số tiền và nội dung chuyển khoản trước khi xác nhận OTP/SmartOTP.',
          },
          {
            step: 'Bước 4',
            title: 'Gạch nợ tự động & Kích hoạt tức thì',
            desc: 'Ngay khi ngân hàng báo có, PayOS gửi webhook xác thực về máy chủ Schoolify. Tài khoản lập tức được nâng cấp gói, cộng đầy đủ 18 hoặc 29 Tia Sáng hôm đó và gửi thông báo xác nhận.',
            sla: '5 – 60 giây',
          },
        ],
      },
      {
        id: 'dieu-3',
        title: 'Điều 3. Lưu ý quan trọng để giao dịch thành công ngay lần đầu',
        callout: {
          tone: 'warning',
          title: 'Vui lòng giữ nguyên Nội dung chuyển khoản và Số tiền chính xác',
          text: 'Hệ thống đối soát tự động nhận diện đơn hàng dựa trên mã đơn (ví dụ: SCH 12345678) và đúng số tiền của đơn hàng. Việc tự ý chỉnh sửa nội dung chuyển khoản hoặc chuyển thiếu/dư tiền có thể khiến hệ thống không thể kích hoạt tự động và phải chờ đối soát thủ công.',
        },
        bullets: [
          'Mỗi mã VietQR chỉ sử dụng cho một đơn hàng duy nhất; không quét lại mã QR cũ của đơn hàng đã thanh toán hoặc đã hủy.',
          'Nếu mạng ngân hàng bị trễ sau khi đã chuyển tiền thành công, người dùng có thể bấm nút "Đã chuyển khoản xong nhưng chưa thấy cập nhật? Bấm để kiểm tra ngay" trên màn hình thanh toán để hệ thống truy vấn lại trạng thái trực tiếp từ PayOS.',
          'Trường hợp chuyển nhầm nội dung hoặc sai số tiền, hãy giữ lại ảnh biên lai giao dịch và gửi ngay về email schoolify.edu.vn@gmail.com hoặc hotline 1900 6868 để được đối soát kích hoạt thủ công hoặc hoàn phần tiền thừa trong vòng 24 giờ làm việc.',
        ],
      },
      {
        id: 'dieu-4',
        title: 'Điều 4. Bảo mật giao dịch và chứng từ thanh toán',
        bullets: [
          'Toàn bộ dữ liệu kết nối giữa Schoolify và PayOS được truyền qua giao thức HTTPS mã hóa và xác thực chữ ký điện tử (HMAC-SHA256) trên mọi webhook nhằm chống giả mạo trạng thái đơn hàng.',
          'Schoolify không lưu trữ thông tin đăng nhập ngân hàng, số thẻ hay mã OTP của khách hàng.',
          'Mọi đơn hàng đã thanh toán (trạng thái PAID) đều được lưu làm chứng từ giao dịch điện tử trong hệ thống và không bị xóa tự ý, đảm bảo khả năng đối chiếu minh bạch khi cần thiết.',
          'Nếu khách hàng tổ chức/cá nhân có nhu cầu xuất hóa đơn điện tử hoặc giấy xác nhận thanh toán, vui lòng gửi thông tin mã đơn hàng và thông tin xuất hóa đơn về email schoolify.edu.vn@gmail.com trong vòng 07 ngày kể từ ngày thanh toán.',
        ],
      },
    ],
  },

  // =========================================================================
  // 5. ĐIỀU KIỆN CUNG CẤP DỊCH VỤ
  // =========================================================================
  {
    slug: 'dieu-kien-cung-cap-dich-vu',
    code: 'PL-05',
    shortTitle: 'Điều kiện cung cấp dịch vụ',
    title: 'Điều kiện Cung cấp Dịch vụ',
    subtitle:
      'Phạm vi dịch vụ giáo dục trực tuyến, trạng thái triển khai giai đoạn Beta, tiêu chuẩn vận hành và điều kiện tiếp nhận người dùng.',
    metaDescription:
      'Điều kiện cung cấp dịch vụ luyện thi trực tuyến Schoolify: tầm nhìn K-12 mọi môn, phạm vi Beta Toán & Tin THPT, yêu cầu thiết bị và tiêu chuẩn chất lượng.',
    icon: 'clipboard-check',
    effectiveDate: '02/12/2026',
    lastUpdated: '02/12/2026',
    version: '1.0',
    legalBasis:
      'Tuân thủ quy định về điều kiện giao dịch chung theo Nghị định 52/2013/NĐ-CP và pháp luật thương mại điện tử Việt Nam.',
    summary:
      'Schoolify cung cấp dịch vụ học tập và khảo thí số 100% trực tuyến, kích hoạt ngay trên tài khoản người dùng sau khi đăng ký hoặc thanh toán thành công, không giới hạn khu vực địa lý trên toàn lãnh thổ Việt Nam.',
    highlights: [
      { label: 'Hình thức cung cấp', value: 'Dịch vụ số trực tuyến 24/7' },
      { label: 'Tầm nhìn nền tảng', value: 'Lớp 1 – 12, mọi môn học' },
      { label: 'Trọng tâm bản Beta', value: 'Toán & Tin THPT (Lớp 10–12)' },
      { label: 'Cam kết sẵn sàng', value: 'Mục tiêu Uptime ≥ 99%' },
    ],
    sections: [
      {
        id: 'dieu-1',
        title: 'Điều 1. Phạm vi nền tảng và trạng thái triển khai bản Beta',
        paragraphs: [
          'Schoolify được xây dựng với tầm nhìn trở thành nền tảng ôn tập, luyện thi và khảo thí thông minh tổng thể dành cho học sinh từ Lớp 1 đến Lớp 12 ở tất cả các môn học theo chương trình Giáo dục Phổ thông 2018.',
          'Hiện tại, nền tảng đang vận hành ở giai đoạn Beta và tập trung nguồn lực biên soạn, thẩm định chuyên sâu trước cho 02 môn Toán học & Tin học cấp THPT (Lớp 10, 11, 12) bao gồm: luyện đề chuyên đề SGK mới, cấu trúc đề Tốt nghiệp THPT 2025 (3 dạng thức trắc nghiệm), luyện thi ĐGNL / ĐGTD, Gia Sư AI 24/7, Diễn đàn học thuật và Cửa Hàng Ngọc Tri Thức. Các khối lớp (1–9) và môn học khác sẽ được mở rộng theo lộ trình công bố chính thức trên trang Tin tức (/news).',
        ],
        callout: {
          tone: 'info',
          title: 'Minh bạch phạm vi dịch vụ trước khi đăng ký',
          text: 'Người dùng có thể kiểm tra đầy đủ danh mục chuyên đề, ngân hàng đề hiện có và dùng thử miễn phí bằng gói Tân Binh trước khi quyết định nâng cấp Gói Bứt Phá hoặc Gói Thủ Khoa VIP.',
        },
      },
      {
        id: 'dieu-2',
        title: 'Điều 2. Đối tượng và điều kiện sử dụng dịch vụ',
        bullets: [
          'Mọi cá nhân tại Việt Nam hoặc người Việt ở nước ngoài có nhu cầu ôn tập, luyện thi và trao đổi học thuật đều có thể đăng ký tài khoản Schoolify.',
          'Người dùng cần có địa chỉ email hợp lệ (hoặc tài khoản Google) để tạo tài khoản, nhận thông báo xác nhận đơn hàng và khôi phục mật khẩu khi cần.',
          'Đối với học sinh dưới 16 tuổi, phụ huynh hoặc người giám hộ hợp pháp cần biết và đồng ý khi học sinh đăng ký tài khoản và thực hiện giao dịch trả phí.',
          'Tài khoản sử dụng mang tính cá nhân: mỗi tài khoản chỉ phục vụ một người học duy nhất nhằm đảm bảo dữ liệu chẩn đoán năng lực và lộ trình ôn luyện chính xác; nghiêm cấm chia sẻ tài khoản cho nhiều người dùng chung hoặc mua bán lại quyền truy cập.',
        ],
      },
      {
        id: 'dieu-3',
        title: 'Điều 3. Yêu cầu kỹ thuật tối thiểu để trải nghiệm ổn định',
        table: {
          headers: ['Hạng mục', 'Yêu cầu tối thiểu', 'Khuyến nghị trải nghiệm tốt nhất'],
          rows: [
            [
              'Thiết bị sử dụng',
              'Điện thoại thông minh, máy tính bảng, laptop hoặc máy tính bàn.',
              'Laptop / máy tính bảng màn hình ≥ 10 inch cho phòng thi và trình soạn code Tin học.',
            ],
            [
              'Trình duyệt web',
              'Chrome 100+, Edge 100+, Safari 15+, Firefox 100+ (bật JavaScript & Cookie).',
              'Phiên bản mới nhất của Google Chrome, Microsoft Edge hoặc Safari.',
            ],
            [
              'Kết nối Internet',
              'Đường truyền ổn định tối thiểu 5 Mbps.',
              'Wi-Fi hoặc 4G/5G ổn định để tránh gián đoạn khi nộp bài hoặc hỏi Gia Sư AI.',
            ],
          ],
        },
      },
      {
        id: 'dieu-4',
        title: 'Điều 4. Phương thức cung cấp, thời hạn dịch vụ và giao nhận quà đổi thưởng',
        bullets: [
          'Dịch vụ học tập số (Tài khoản, Gói Bứt Phá, Gói Thủ Khoa VIP, Gia Sư AI): Được cung cấp và kích hoạt tự động hoàn toàn trực tuyến ngay trên tài khoản học viên sau khi thanh toán thành công. Thời hạn sử dụng được tính liên tục theo số ngày của chu kỳ đã mua (30 ngày với gói Tháng, 365 ngày với gói Năm) kể từ thời điểm kích hoạt.',
          'Vật phẩm số trong Cửa Hàng Ngọc Tri Thức (Huy hiệu, Khung ảnh đại diện, Giao diện phòng thi, Voucher điện tử, Bộ đề/Tài liệu số): Được cấp tự động vào Kho đồ cá nhân (/student/inventory) ngay khi đổi Ngọc thành công.',
          'Quà tặng hiện vật (nếu có trong Cửa Hàng Ngọc Tri Thức): Sau khi học sinh đổi Ngọc và xác nhận địa chỉ nhận hàng tại Việt Nam, Schoolify tiến hành đóng gói và bàn giao đơn vị vận chuyển trong 02 – 03 ngày làm việc; thời gian giao hàng dự kiến từ 03 – 07 ngày làm việc tùy khu vực.',
        ],
      },
      {
        id: 'dieu-5',
        title: 'Điều 5. Bảo trì hệ thống và giới hạn dịch vụ Gia Sư AI',
        bullets: [
          'Schoolify nỗ lực duy trì hệ thống vận hành ổn định 24/7. Đối với các đợt bảo trì nâng cấp có kế hoạch kéo dài trên 30 phút, hệ thống sẽ thông báo trước ít nhất 12 giờ trên giao diện nền tảng và ưu tiên thực hiện vào khung giờ thấp điểm (00:00 – 05:00).',
          'Trong trường hợp sự cố bất khả kháng (sự cố đường truyền cáp quang quốc tế, nhà cung cấp đám mây, thiên tai), thời hạn gói trả phí bị gián đoạn trên 24 giờ liên tục sẽ được Schoolify tự động cộng bù số ngày tương ứng cho toàn bộ học viên bị ảnh hưởng.',
          'Gia Sư AI 24/7 là công cụ trợ giảng hỗ trợ phân tích suy luận, hướng dẫn giải và gợi ý mẹo bấm máy tính; học sinh cần chủ động kiểm chứng lại các bước tính toán quan trọng và sử dụng AI đúng mục đích học tập trung thực.',
        ],
      },
    ],
  },

  // =========================================================================
  // 6. CHẤM DỨT DỊCH VỤ VÀ HOÀN TIỀN
  // =========================================================================
  {
    slug: 'cham-dut-dich-vu-va-hoan-tien',
    code: 'PL-06',
    shortTitle: 'Chấm dứt dịch vụ & hoàn tiền',
    title: 'Chính sách Chấm dứt Dịch vụ và Hoàn tiền',
    subtitle:
      'Quy định minh bạch về việc hết hạn/hủy gói học, chấm dứt tài khoản và các điều kiện, quy trình hoàn tiền bảo vệ người học.',
    metaDescription:
      'Chính sách hủy gói, chấm dứt dịch vụ và hoàn tiền 100% trong 72 giờ hoặc khi lỗi thanh toán tại Schoolify. Thời gian hoàn tiền 3-7 ngày làm việc.',
    icon: 'rotate-ccw',
    effectiveDate: '02/12/2026',
    lastUpdated: '02/12/2026',
    version: '1.0',
    legalBasis:
      'Tuân thủ Luật Bảo vệ quyền lợi người tiêu dùng 2023 và chuẩn minh bạch giao dịch dịch vụ số.',
    summary:
      'Schoolify không tự động gia hạn trừ tiền khi hết kỳ. Người dùng có quyền dừng sử dụng bất cứ lúc nào mà không mất dữ liệu học tập, đồng thời được hoàn tiền 100% minh bạch trong các trường hợp lỗi giao dịch hoặc chưa sử dụng vượt ngưỡng trong 72 giờ đầu.',
    highlights: [
      { label: 'Tự động trừ tiền gia hạn', value: 'Không áp dụng' },
      { label: 'Hoàn tiền đổi ý sớm', value: 'Trong 72 giờ (đủ điều kiện)' },
      { label: 'Hoàn tiền lỗi thanh toán', value: '100% giá trị chênh lệch/trùng' },
      { label: 'Thời gian nhận tiền hoàn', value: '03 – 07 ngày làm việc' },
    ],
    sections: [
      {
        id: 'dieu-1',
        title: 'Điều 1. Hết hạn gói học và chủ động ngừng gia hạn',
        bullets: [
          'Các gói trả phí trên Schoolify (Gói Bứt Phá, Gói Thủ Khoa VIP) hoạt động theo cơ chế trả trước từng kỳ (Tháng hoặc Năm) và KHÔNG tự động trích nợ ngân hàng khi hết hạn.',
          'Nếu học sinh không gia hạn tiếp, ngay khi hết ngày hiệu lực, tài khoản tự động trở về Gói Tân Binh (Miễn Phí — 9 Tia Sáng/ngày). Toàn bộ lịch sử bài thi, thành tựu, danh hiệu, bài viết Diễn đàn và số dư Ngọc Tri Thức hợp lệ vẫn được bảo toàn nguyên vẹn.',
          'Người dùng có thể nâng cấp từ Gói Bứt Phá lên Gói Thủ Khoa VIP bất cứ lúc nào; thời hạn gói mới sẽ được tính theo đơn hàng mới kích hoạt.',
        ],
      },
      {
        id: 'dieu-2',
        title: 'Điều 2. Các trường hợp được áp dụng hoàn tiền 100%',
        paragraphs: [
          'Schoolify cam kết hoàn trả 100% số tiền hợp lệ trong các trường hợp sau:',
        ],
        table: {
          headers: ['Trường hợp hoàn tiền', 'Điều kiện xác minh', 'Mức hoàn trả'],
          rows: [
            [
              'Thanh toán trùng lặp / trừ tiền 2 lần cho cùng 1 đơn hàng',
              'Có chứng từ ngân hàng hoặc log PayOS xác nhận hệ thống đã nhận nhiều hơn 01 lần thanh toán cho cùng mã đơn.',
              '100% số tiền bị trừ trùng hoặc phần tiền chuyển dư.',
            ],
            [
              'Thanh toán thành công nhưng không thể cung cấp dịch vụ',
              'Hệ thống không thể kích hoạt gói học đã mua hoặc gặp sự cố kỹ thuật nghiêm trọng gián đoạn liên tục > 48 giờ mà không khắc phục được.',
              '100% giá trị gói (hoặc hoàn theo tỷ lệ ngày chưa sử dụng nếu đã dùng một phần).',
            ],
            [
              'Yêu cầu hoàn tiền sớm trong 03 ngày (72 giờ) đầu tiên',
              'Gửi yêu cầu trong vòng 72 giờ kể từ lúc kích hoạt gói VÀ chưa sử dụng vượt quá 10% quyền lợi gói (chưa vượt 03 lượt Gia Sư AI trả phí, chưa làm quá 03 đề dùng năng lượng gói và chưa đổi quà từ Ngọc phát sinh bởi gói).',
              '100% giá trị đơn hàng đã thanh toán.',
            ],
          ],
        },
      },
      {
        id: 'dieu-3',
        title: 'Điều 3. Các trường hợp không áp dụng hoàn tiền',
        bullets: [
          'Yêu cầu hoàn tiền gửi sau 72 giờ kể từ thời điểm gói học được kích hoạt thành công (trừ lỗi kỹ thuật nghiêm trọng xuất phát từ phía Schoolify).',
          'Tài khoản đã sử dụng đáng kể quyền lợi của gói trả phí (sử dụng vượt quá 03 lượt Gia Sư AI trả phí, sử dụng vượt ngưỡng Tia Sáng gói hoặc đã dùng Ngọc tích lũy từ gói để đổi quà trong Cửa Hàng Ngọc Tri Thức).',
          'Gói học được kích hoạt bằng mã quà tặng miễn phí, voucher ưu đãi 100% hoặc phần thưởng sự kiện (không phát sinh thanh toán bằng tiền thật).',
          'Tài khoản bị tạm khóa hoặc chấm dứt vĩnh viễn do vi phạm nghiêm trọng Điều khoản dịch vụ (gian lận thi cử, can thiệp hệ thống, phát tán nội dung trái pháp luật, chia sẻ tài khoản thương mại).',
          'Người dùng chuyển nhầm tiền vào tài khoản ngân hàng không thuộc hệ thống thanh toán niêm yết của Schoolify.',
        ],
      },
      {
        id: 'dieu-4',
        title: 'Điều 4. Quy trình yêu cầu và thời gian hoàn tiền',
        steps: [
          {
            step: 'Bước 1',
            title: 'Gửi yêu cầu hoàn tiền chính thức',
            desc: 'Gửi email tới schoolify.edu.vn@gmail.com với tiêu đề [YÊU CẦU HOÀN TIỀN] kèm: Email tài khoản, Mã đơn hàng (SCH ...), Lý do hoàn tiền, Ảnh biên lai chuyển khoản và Thông tin tài khoản ngân hàng nhận tiền (tên ngân hàng, số tài khoản, tên chủ tài khoản trùng với người chuyển).',
          },
          {
            step: 'Bước 2',
            title: 'Kiểm tra điều kiện & Đối soát',
            desc: 'Bộ phận Kế toán & Kỹ thuật kiểm tra lịch sử sử dụng quyền lợi gói và đối chiếu giao dịch trên cổng PayOS để xác nhận tính hợp lệ.',
            sla: '01 – 02 ngày làm việc',
          },
          {
            step: 'Bước 3',
            title: 'Thu hồi quyền lợi gói & Chuyển khoản hoàn tiền',
            desc: 'Sau khi phê duyệt, hệ thống chuyển tài khoản về gói Tân Binh (thu hồi phần Ngọc tự động chưa tiêu phát sinh từ gói đó nếu có) và thực hiện chuyển khoản hoàn tiền về đúng tài khoản ngân hàng nguồn.',
            sla: '03 – 07 ngày làm việc',
          },
        ],
        callout: {
          tone: 'success',
          title: 'Minh bạch chi phí hoàn tiền',
          text: 'Schoolify KHÔNG thu bất kỳ khoản phí xử lý hoàn tiền nào đối với các yêu cầu hợp lệ. Tiền hoàn chỉ được chuyển về đúng tài khoản ngân hàng đã thực hiện thanh toán ban đầu nhằm phòng chống rửa tiền và bảo vệ chủ tài khoản.',
        },
      },
      {
        id: 'dieu-5',
        title: 'Điều 5. Chấm dứt tài khoản theo yêu cầu hoặc do vi phạm',
        bullets: [
          'Chấm dứt theo yêu cầu người dùng: Bạn có quyền yêu cầu ngừng sử dụng và xóa vĩnh viễn tài khoản bất cứ lúc nào qua email schoolify.edu.vn@gmail.com. Trước khi xác nhận xóa, vui lòng cân nhắc vì toàn bộ lịch sử bài thi, thành tựu, kho đồ và số dư Ngọc Tri Thức sẽ không thể khôi phục sau khi xóa.',
          'Chấm dứt hoặc tạm ngưng từ phía Schoolify: Chúng tôi có quyền tạm khóa hoặc chấm dứt cung cấp dịch vụ đối với các tài khoản cố tình gian lận điểm số/BXH, khai thác lỗ hổng kỹ thuật, thu thập dữ liệu trái phép (crawl/scrape), quấy rối cộng đồng Diễn đàn hoặc đăng tải nội dung vi phạm pháp luật Việt Nam. Mọi quyết định khóa tài khoản đều gửi kèm lý do rõ ràng và người dùng có quyền khiếu nại theo Chính sách giải quyết khiếu nại.',
        ],
      },
    ],
  },

  // =========================================================================
  // 7. ĐIỀU KHOẢN DỊCH VỤ
  // =========================================================================
  {
    slug: 'dieu-khoan-dich-vu',
    code: 'PL-07',
    shortTitle: 'Điều khoản dịch vụ',
    title: 'Điều khoản Dịch vụ',
    subtitle:
      'Thỏa thuận pháp lý ràng buộc giữa Người dùng và Schoolify khi truy cập, đăng ký tài khoản và sử dụng toàn bộ hệ sinh thái học tập.',
    metaDescription:
      'Điều khoản sử dụng dịch vụ Schoolify: quyền và nghĩa vụ của học sinh, bản quyền ngân hàng đề thi, quy tắc Diễn đàn, Gia Sư AI và giới hạn trách nhiệm.',
    icon: 'file-text',
    effectiveDate: '02/12/2026',
    lastUpdated: '02/12/2026',
    version: '1.0',
    legalBasis:
      'Điều chỉnh bởi Bộ luật Dân sự 2015, Luật Sở hữu trí tuệ, Luật An ninh mạng và các văn bản hướng dẫn thi hành tại Việt Nam.',
    summary:
      'Bằng việc đăng ký tài khoản hoặc sử dụng bất kỳ tính năng nào tại https://schoolify.top, bạn xác nhận đã đọc, hiểu và đồng ý tuân thủ toàn bộ Điều khoản Dịch vụ cùng 06 chính sách liên quan của Schoolify.',
    highlights: [
      { label: 'Hiệu lực áp dụng', value: 'Từ 02/12/2026' },
      { label: 'Phạm vi điều chỉnh', value: 'Toàn bộ nền tảng schoolify.top' },
      { label: 'Luật áp dụng', value: 'Pháp luật Việt Nam' },
      { label: 'Chuẩn cộng đồng', value: 'Trung thực & Tôn trọng học thuật' },
    ],
    sections: [
      {
        id: 'dieu-1',
        title: 'Điều 1. Chấp thuận điều khoản và định nghĩa',
        paragraphs: [
          'Điều khoản Dịch vụ này ("Điều khoản") cấu thành thỏa thuận pháp lý giữa Nền tảng Giáo dục Trực tuyến Schoolify Việt Nam ("Schoolify", "Chúng tôi") và cá nhân/tổ chức truy cập hoặc sử dụng dịch vụ ("Người dùng", "Học viên").',
          'Khi tạo tài khoản, bấm nút đăng nhập hoặc thanh toán nâng cấp gói học, Người dùng xác nhận mình đủ năng lực hành vi dân sự theo quy định pháp luật (hoặc có sự đồng ý của cha, mẹ/người giám hộ hợp pháp nếu dưới 16 tuổi) và đồng ý chịu sự ràng buộc bởi Điều khoản này cùng các chính sách cấu thành: Bảo mật thông tin, Chính sách giá, Thanh toán, Điều kiện cung cấp dịch vụ, Giải quyết khiếu nại và Chấm dứt dịch vụ & Hoàn tiền.',
        ],
      },
      {
        id: 'dieu-2',
        title: 'Điều 2. Tài khoản người dùng và trách nhiệm bảo mật',
        bullets: [
          'Người dùng cam kết cung cấp thông tin đăng ký trung thực, chính xác và cập nhật kịp thời khi có thay đổi.',
          'Người dùng hoàn toàn chịu trách nhiệm bảo vệ mật khẩu đăng nhập và mọi hoạt động phát sinh dưới tài khoản của mình. Không chia sẻ mật khẩu, không cho mượn hoặc chuyển nhượng tài khoản cho người khác.',
          'Khi phát hiện tài khoản bị truy cập trái phép hoặc nghi ngờ lộ thông tin đăng nhập, Người dùng cần đổi mật khẩu ngay lập tức và thông báo cho Schoolify qua email schoolify.edu.vn@gmail.com hoặc hotline 1900 6868.',
        ],
      },
      {
        id: 'dieu-3',
        title: 'Điều 3. Quy tắc ứng xử trên Diễn đàn, Phòng thi và Gia Sư AI',
        paragraphs: [
          'Để xây dựng môi trường học tập văn minh, công bằng và lành mạnh, Người dùng cam kết KHÔNG thực hiện các hành vi sau:',
        ],
        bullets: [
          'Gian lận khảo thí và lạm dụng hệ thống: sử dụng công cụ tự động (bot/script), khai thác lỗ hổng API để gian lận điểm số, tạo nhiều tài khoản ảo để cày Tia Sáng, Ngọc Tri Thức hoặc thao túng Bảng Xếp Hạng.',
          'Vi phạm chuẩn mực Diễn đàn học thuật: đăng tải nội dung tục tĩu, công kích cá nhân, phân biệt đối xử, thông tin sai sự thật, quảng cáo/spam không liên quan đến học tập hoặc nội dung vi phạm thuần phong mỹ tục, pháp luật Việt Nam.',
          'Lạm dụng Gia Sư AI 24/7: cố tình nhập lệnh phá vỡ giới hạn an toàn (prompt injection), yêu cầu AI sinh nội dung độc hại, gian lận trong các kỳ thi chính thức ngoài nền tảng hoặc sử dụng trái mục đích giáo dục.',
          'Xâm phạm hạ tầng kỹ thuật: phát tán virus/mã độc, tấn công từ chối dịch vụ (DDoS), đảo ngược mã nguồn hoặc thu thập dữ liệu hàng loạt (crawling/scraping) từ ngân hàng câu hỏi khi chưa có văn bản đồng ý của Schoolify.',
        ],
      },
      {
        id: 'dieu-4',
        title: 'Điều 4. Quyền sở hữu trí tuệ',
        bullets: [
          'Toàn bộ mã nguồn, giao diện, thiết kế nhận diện thương hiệu (logo, mô hình origami, hình minh họa), hệ thống ma trận đề thi, ngân hàng câu hỏi, lời giải biên soạn và bài viết cẩm nang thuộc quyền sở hữu trí tuệ hợp pháp của Schoolify hoặc các đối tác cấp phép cho Schoolify.',
          'Người dùng được cấp quyền sử dụng có giới hạn, không độc quyền, không thể chuyển nhượng để học tập cá nhân. Nghiêm cấm sao chép, phân phối, đăng tải lại hoặc khai thác thương mại kho đề thi, tài liệu của Schoolify dưới bất kỳ hình thức nào nếu chưa được cho phép bằng văn bản.',
          'Đối với nội dung do Người dùng tự đăng tải trên Diễn đàn (câu hỏi, lời giải, bình luận, hình ảnh bài tập): Người dùng giữ quyền tác giả đối với nội dung của mình, đồng thời cấp cho Schoolify quyền không độc quyền, miễn phí bản quyền để hiển thị, lưu trữ và kiểm duyệt nội dung đó trên nền tảng nhằm phục vụ cộng đồng học tập.',
        ],
      },
      {
        id: 'dieu-5',
        title: 'Điều 5. Quyền và nghĩa vụ của Schoolify',
        bullets: [
          'Cung cấp đầy đủ, liên tục các tính năng học tập, luyện thi, Gia Sư AI và quyền lợi gói học đúng như công bố minh bạch trên website.',
          'Bảo vệ an toàn dữ liệu cá nhân của Người dùng theo Chính sách Bảo mật Thông tin; tiếp nhận và xử lý công tâm mọi phản ánh theo Chính sách Giải quyết Khiếu nại.',
          'Có quyền kiểm duyệt, ẩn, khóa bình luận hoặc gỡ bỏ các bài viết Diễn đàn vi phạm quy tắc cộng đồng; có quyền áp dụng biện pháp cảnh cáo, tạm khóa hoặc chấm dứt tài khoản vi phạm để bảo vệ sự công bằng chung.',
          'Liên tục cập nhật ngân hàng câu hỏi, cải tiến thuật toán chẩn đoán năng lực và mở rộng dần các môn học/khối lớp từ giai đoạn Beta sang hệ sinh thái K-12 đầy đủ.',
        ],
      },
      {
        id: 'dieu-6',
        title: 'Điều 6. Miễn trừ và giới hạn trách nhiệm',
        paragraphs: [
          'Schoolify là công cụ hỗ trợ ôn tập, luyện đề và rèn luyện tư duy học thuật. Kết quả thi thực tế của học sinh tại nhà trường hay các kỳ thi quốc gia phụ thuộc vào nỗ lực học tập cá nhân, tâm lý phòng thi và nhiều yếu tố khách quan khác; do đó Schoolify không đưa ra cam kết bảo đảm một mức điểm số cụ thể nào trong kỳ thi chính thức.',
          'Trong phạm vi tối đa pháp luật cho phép, Schoolify không chịu trách nhiệm đối với các thiệt hại gián tiếp phát sinh từ lỗi kết nối Internet phía thiết bị người dùng, việc người dùng tự làm lộ mật khẩu tài khoản hoặc các sự kiện bất khả kháng ngoài tầm kiểm soát hợp lý (thiên tai, chiến tranh, sự cố hạ tầng viễn thông diện rộng).',
        ],
      },
      {
        id: 'dieu-7',
        title: 'Điều 7. Sửa đổi điều khoản và luật áp dụng',
        paragraphs: [
          'Schoolify có thể cập nhật, bổ sung Điều khoản này nhằm phù hợp với quy định pháp luật mới hoặc tính năng mới của nền tảng. Bản cập nhật sẽ được công bố công khai kèm ngày hiệu lực mới ngay trên trang này; đối với thay đổi trọng yếu ảnh hưởng đến quyền lợi người dùng, chúng tôi sẽ thông báo trước tối thiểu 07 ngày qua email hoặc thông báo hệ thống.',
          'Điều khoản này được điều chỉnh và giải thích theo pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam. Mọi thắc mắc về Điều khoản Dịch vụ, vui lòng liên hệ schoolify.edu.vn@gmail.com hoặc tổng đài 1900 6868.',
        ],
      },
    ],
  },
];

export const LEGAL_POLICY_SLUGS: LegalPolicySlug[] = LEGAL_POLICIES.map((p) => p.slug);

export function getLegalPolicyBySlug(slug: string): LegalPolicyDocument | undefined {
  return LEGAL_POLICIES.find((p) => p.slug === slug);
}
