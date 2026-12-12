export interface QuestionTypeGuide {
  type: string;
  name: string;
  badge: string;
  description: string;
  excelSyntax: string;
  wordSyntax: string;
}

export const QUESTION_TYPE_GUIDES: QuestionTypeGuide[] = [
  {
    type: 'SINGLE_CHOICE',
    name: 'Trắc nghiệm 1 đáp án',
    badge: 'Mã Excel: TN_1',
    description:
      'Gồm 4 phương án A, B, C, D và chỉ có duy nhất 1 đáp án đúng (0.25 điểm/câu).',
    excelSyntax: 'LoaiCauHoi: TN_1 | DapAnA..D: 4 phương án | DapAnDung: A (hoặc B, C, D)',
    wordSyntax: `Câu 1: [NB] [Chương 1: Ứng dụng đạo hàm] Đạo hàm của hàm số $y = x^3 - 3x$ là:
A. $3x^2 + 3$
*B. $3x^2 - 3$   (hoặc gạch chân / tô đỏ chữ B. trong Word)
C. $x^2 - 3$
D. $3x - 3$
Lời giải: Ta có $y' = (x^3)' - (3x)' = 3x^2 - 3$. Chọn B.`,
  },
  {
    type: 'TRUE_FALSE',
    name: 'Đúng / Sai 4 mệnh đề',
    badge: 'Mã Excel: DUNG_SAI',
    description:
      'Gồm 4 ý a, b, c, d. Học sinh xác định Đúng/Sai từng ý theo thang điểm bậc thang Bộ GD&ĐT 2025.',
    excelSyntax:
      'LoaiCauHoi: DUNG_SAI | DapAnA..D: 4 ý a, b, c, d | DapAnDung: Đ, Đ, S, Đ (hoặc T, T, F, T)',
    wordSyntax: `Câu 2: [TH] [Chương 2: Cơ sở dữ liệu] Xét tính Đúng/Sai của các phát biểu về SQL sau:
a) Khóa chính (PRIMARY KEY) không được chứa giá trị NULL. [Đ]
b) Lệnh SELECT dùng để xóa dữ liệu trong bảng. [S]
c) Khóa ngoại (FOREIGN KEY) dùng để liên kết giữa các bảng. [Đ]
d) Mỗi bảng bắt buộc phải có ít nhất 2 khóa chính. [S]
Lời giải: Ý a, c đúng; ý b sai (DELETE mới xóa dữ liệu); ý d sai (mỗi bảng chỉ có 1 khóa chính).`,
  },
  {
    type: 'FILL_BLANK',
    name: 'Điền số / Trả lời ngắn',
    badge: 'Mã Excel: DIEN_SO',
    description:
      'Không có phương án gợi ý A/B/C/D. Học sinh tự điền con số hoặc kết quả ngắn chính xác.',
    excelSyntax:
      'LoaiCauHoi: DIEN_SO | DapAnA..D: để trống | DapAnDung: 4 (hỗ trợ số nguyên, thập phân, phân số)',
    wordSyntax: `Câu 3: [VD] [Python] Đoạn chương trình sau in ra giá trị bao nhiêu?
s = 0
for i in range(1, 5): s += i
print(s)
Đáp án: 10
Lời giải: Vòng lặp cộng lần lượt 1 + 2 + 3 + 4 = 10.`,
  },
];

export const VALIDATION_RULES_SUMMARY = [
  {
    title: '3 cách đánh dấu đáp án đúng trong Word (.docx)',
    content:
      'Với câu Trắc nghiệm 1 đáp án, hệ thống tự nhận diện cả 3 cách: Gạch chân (Ctrl+U vào chữ cái A./B.), Tô màu đỏ chữ cái đáp án, hoặc đặt dấu sao trước phương án (*B.). Không cần gõ thẻ HTML.',
  },
  {
    title: 'Gắn nhãn mức độ nhận thức (Bloom)',
    content:
      'Đặt [NB] (Nhận biết), [TH] (Thông hiểu), [VD] (Vận dụng) hoặc [VDC] (Vận dụng cao) ngay sau "Câu X:" trong Word, hoặc điền vào cột MucDo trong Excel. Nếu để trống sẽ mặc định là Thông hiểu (TH).',
  },
  {
    title: 'Công thức Toán học (KaTeX) & Code Tin học',
    content:
      'Công thức toán bọc trong cặp dấu đô la $...$, ví dụ: $y = \\frac{2x+1}{x-1}$ hoặc $\\int_0^1 x^2 dx$. File Word dùng MathType hoặc Equation gốc của Word cũng được hệ thống tự động giải mã.',
  },
  {
    title: 'Thang điểm câu Đúng / Sai 4 mệnh đề (Chuẩn Bộ GD&ĐT 2025)',
    content:
      'Tổng 1.0 điểm/câu theo bậc thang chính thức: Đúng 1 ý = 0.1đ • Đúng 2 ý = 0.25đ • Đúng 3 ý = 0.5đ • Đúng cả 4 ý = 1.0đ.',
  },
];
