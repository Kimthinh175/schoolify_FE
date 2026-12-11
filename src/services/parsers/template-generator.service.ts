import * as XLSX from 'xlsx';
import JSZip from 'jszip';

/** 6 câu hỏi mẫu chuẩn THPT 2025 (Toán học & Tin học) phủ đủ 3 dạng thức: TN_1, DUNG_SAI, DIEN_SO */
export const SAMPLE_EXCEL_ROWS = [
  {
    STT: 1,
    LoaiCauHoi: 'TN_1',
    Chuong: 'Chương 1: Ứng dụng đạo hàm',
    MucDo: 'NB',
    NoiDung: 'Cho hàm số $y = x^3 - 3x + 2$. Điểm cực đại của đồ thị hàm số là:',
    DapAnA: '(-1; 4)',
    DapAnB: '(1; 0)',
    DapAnC: '(0; 2)',
    DapAnD: '(2; 4)',
    DapAnDung: 'A',
    Diem: 0.25,
    LoiGiai: "Ta có $y' = 3x^2 - 3 = 0 \\Leftrightarrow x = -1$ hoặc $x = 1$. Với $x = -1$ thì $y = 4$ (điểm cực đại).",
  },
  {
    STT: 2,
    LoaiCauHoi: 'TN_1',
    Chuong: 'Chương 2: Cơ sở dữ liệu quan hệ',
    MucDo: 'TH',
    NoiDung: 'Trong SQL, câu lệnh nào dùng để lọc các bản ghi thỏa mãn điều kiện cụ thể?',
    DapAnA: 'ORDER BY',
    DapAnB: 'WHERE',
    DapAnC: 'GROUP BY',
    DapAnD: 'INSERT INTO',
    DapAnDung: 'B',
    Diem: 0.25,
    LoiGiai: 'Mệnh đề WHERE dùng để lọc bản ghi theo điều kiện; ORDER BY dùng để sắp xếp; GROUP BY dùng để gom nhóm.',
  },
  {
    STT: 3,
    LoaiCauHoi: 'DUNG_SAI',
    Chuong: 'Chương 2: Mũ và Logarit',
    MucDo: 'TH',
    NoiDung: 'Cho phương trình $2^{x+1} = 16$. Xét tính Đúng/Sai của các mệnh đề sau:',
    DapAnA: 'Phương trình tương đương với $2^{x+1} = 2^4$',
    DapAnB: 'Nghiệm của phương trình là $x = 3$',
    DapAnC: 'Phương trình vô nghiệm trên tập số thực $\\mathbb{R}$',
    DapAnD: 'Giá trị biểu thức $x^2 - 1 = 8$',
    DapAnDung: 'Đ, Đ, S, Đ',
    Diem: 1.0,
    LoiGiai: '$2^{x+1} = 16 \\Leftrightarrow x + 1 = 4 \\Leftrightarrow x = 3$. Do đó a, b, d Đúng; c Sai.',
  },
  {
    STT: 4,
    LoaiCauHoi: 'DUNG_SAI',
    Chuong: 'Chương 3: Mạng máy tính & Internet',
    MucDo: 'TH',
    NoiDung: 'Xét tính Đúng/Sai của các phát biểu về giao thức mạng và khóa cơ sở dữ liệu:',
    DapAnA: 'Giao thức HTTPS mã hóa dữ liệu truyền tải giữa trình duyệt và máy chủ',
    DapAnB: 'Khóa chính (PRIMARY KEY) được phép nhận giá trị NULL',
    DapAnC: 'Khóa ngoại (FOREIGN KEY) tạo liên kết toàn vẹn tham chiếu giữa hai bảng',
    DapAnD: 'Địa chỉ IPv4 gồm 4 nhóm số phân tách bằng dấu chấm',
    DapAnDung: 'Đ, S, Đ, Đ',
    Diem: 1.0,
    LoiGiai: 'Ý a, c, d đúng. Ý b sai vì khóa chính bắt buộc NOT NULL và UNIQUE.',
  },
  {
    STT: 5,
    LoaiCauHoi: 'DIEN_SO',
    Chuong: 'Chương 1: Giá trị lớn nhất & nhỏ nhất',
    MucDo: 'VD',
    NoiDung: 'Tìm giá trị nhỏ nhất của hàm số $f(x) = x + \\frac{4}{x}$ trên đoạn $[1; 3]$.',
    DapAnA: '',
    DapAnB: '',
    DapAnC: '',
    DapAnD: '',
    DapAnDung: '4',
    Diem: 0.5,
    LoiGiai: 'Áp dụng BĐT AM-GM: $x + \\frac{4}{x} \\ge 2\\sqrt{4} = 4$. Dấu bằng xảy ra khi $x = 2 \\in [1; 3]$.',
  },
  {
    STT: 6,
    LoaiCauHoi: 'DIEN_SO',
    Chuong: 'Chương 4: Lập trình Python',
    MucDo: 'VD',
    NoiDung: 'Đoạn chương trình Python sau in ra kết quả bao nhiêu? s = 0; for i in range(1, 5): s += i; print(s)',
    DapAnA: '',
    DapAnB: '',
    DapAnC: '',
    DapAnD: '',
    DapAnDung: '10',
    Diem: 0.5,
    LoiGiai: 'range(1, 5) duyệt qua các số 1, 2, 3, 4 nên tổng s = 1 + 2 + 3 + 4 = 10.',
  },
];

/** Bảng hướng dẫn chi tiết 3 dạng thức chuẩn THPT 2025 */
export const EXCEL_GUIDE_ROWS = [
  {
    STT: 1,
    TenDang: 'Trắc nghiệm 1 đáp án',
    MaLoai: 'TN_1',
    CotDapAnA_D: 'Nhập 4 phương án vào DapAnA, DapAnB, DapAnC, DapAnD',
    CotDapAnDung: 'Nhập 1 chữ cái đúng: A hoặc B hoặc C hoặc D',
    ViDuDapAnDung: 'A',
    GhiChu: 'Điểm chuẩn 0.25đ/câu. Tối thiểu 2 phương án.',
  },
  {
    STT: 2,
    TenDang: 'Đúng / Sai 4 mệnh đề',
    MaLoai: 'DUNG_SAI',
    CotDapAnA_D: 'DapAnA = ý a, DapAnB = ý b, DapAnC = ý c, DapAnD = ý d',
    CotDapAnDung: 'Nhập 4 trạng thái cách nhau dấu phẩy: Đ, S, Đ, S (hoặc T, F, T, F)',
    ViDuDapAnDung: 'Đ, Đ, S, Đ',
    GhiChu: 'Chuẩn Bộ GD&ĐT 2025: 1 ý = 0.1đ, 2 ý = 0.25đ, 3 ý = 0.5đ, 4 ý = 1.0đ.',
  },
  {
    STT: 3,
    TenDang: 'Điền số / Trả lời ngắn',
    MaLoai: 'DIEN_SO',
    CotDapAnA_D: 'Để trống cả 4 cột DapAnA, B, C, D',
    CotDapAnDung: 'Nhập kết quả số hoặc chuỗi ngắn chính xác',
    ViDuDapAnDung: '4 (hoặc -2.5 hoặc 3/4)',
    GhiChu: 'Điểm chuẩn 0.5đ/câu. Hỗ trợ số nguyên, thập phân, phân số.',
  },
];

/** Bảng quy ước mức độ nhận thức và điểm chuẩn */
export const EXCEL_DIFFICULTY_RULES = [
  {
    MaMucDo: 'NB',
    TenMucDo: 'Nhận biết',
    MoTa: 'Nhận biết khái niệm, công thức, định nghĩa cơ bản trong SGK',
    DiemKhuyenNghi: '0.25 điểm',
  },
  {
    MaMucDo: 'TH',
    TenMucDo: 'Thông hiểu',
    MoTa: 'Hiểu bản chất, vận dụng trực tiếp công thức vào bài toán đơn giản',
    DiemKhuyenNghi: '0.25 - 0.50 điểm',
  },
  {
    MaMucDo: 'VD',
    TenMucDo: 'Vận dụng',
    MoTa: 'Vận dụng kiến thức giải bài toán liên hệ, tính toán đa bước',
    DiemKhuyenNghi: '0.50 - 1.00 điểm',
  },
  {
    MaMucDo: 'VDC',
    TenMucDo: 'Vận dụng cao',
    MoTa: 'Bài toán phân loại học sinh khá giỏi, tích hợp nhiều chuyên đề',
    DiemKhuyenNghi: '1.00 điểm',
  },
];

/** Tải xuống file Excel mẫu chuẩn 3 dạng thức THPT 2025 */
export function downloadExcelTemplate() {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Mẫu 6 câu hỏi 3 dạng (Toán + Tin)
  const ws1 = XLSX.utils.json_to_sheet(SAMPLE_EXCEL_ROWS);
  ws1['!cols'] = [
    { wch: 6 },  // STT
    { wch: 14 }, // LoaiCauHoi
    { wch: 32 }, // Chuong
    { wch: 10 }, // MucDo
    { wch: 65 }, // NoiDung
    { wch: 35 }, // DapAnA
    { wch: 35 }, // DapAnB
    { wch: 35 }, // DapAnC
    { wch: 35 }, // DapAnD
    { wch: 16 }, // DapAnDung
    { wch: 8 },  // Diem
    { wch: 55 }, // LoiGiai
  ];
  XLSX.utils.book_append_sheet(workbook, ws1, 'Mau_Cau_Hoi_3_Dang');

  // Sheet 2: Hướng dẫn 3 dạng
  const ws2 = XLSX.utils.json_to_sheet(EXCEL_GUIDE_ROWS);
  ws2['!cols'] = [
    { wch: 6 },
    { wch: 26 },
    { wch: 14 },
    { wch: 48 },
    { wch: 48 },
    { wch: 26 },
    { wch: 50 },
  ];
  XLSX.utils.book_append_sheet(workbook, ws2, 'Huong_Dan_3_Dang');

  // Sheet 3: Quy ước mức độ & điểm
  const ws3 = XLSX.utils.json_to_sheet(EXCEL_DIFFICULTY_RULES);
  ws3['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 55 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(workbook, ws3, 'Quy_Uoc_Muc_Do_Diem');

  XLSX.writeFile(workbook, 'schoolify_mau_cau_hoi_thpt_2025.xlsx');
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface DocxRun {
  text: string;
  bold?: boolean;
  underline?: boolean;
  color?: string;
  size?: number;
}

function makeParagraph(runs: DocxRun[]): string {
  const runXml = runs
    .map((r) => {
      const rPrParts: string[] = ['<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>'];
      if (r.bold) rPrParts.push('<w:b/>');
      if (r.underline) rPrParts.push('<w:u w:val="single"/>');
      if (r.color) rPrParts.push(`<w:color w:val="${r.color}"/>`);
      if (r.size) rPrParts.push(`<w:sz w:val="${r.size}"/>`);
      return `<w:r><w:rPr>${rPrParts.join('')}</w:rPr><w:t xml:space="preserve">${escapeXml(r.text)}</w:t></w:r>`;
    })
    .join('');
  return `<w:p>${runXml}</w:p>`;
}

/** Tải xuống file Word (.docx) thật chuẩn OOXML có sẵn gạch chân / bôi đỏ để mở bằng Word và import trực tiếp */
export async function downloadWordTemplate() {
  const paragraphs: string[] = [
    makeParagraph([
      {
        text: 'MẪU ĐỀ THI CHUẨN THPT 2025 - SCHOOLIFY (TOÁN HỌC & TIN HỌC)',
        bold: true,
        color: '007D99',
        size: 28,
      },
    ]),
    makeParagraph([
      {
        text: 'Quy ước nhanh: Đáp án đúng của câu Trắc nghiệm 1 đáp án có thể GẠCH CHÂN chữ cái (B.), TÔ MÀU ĐỎ (A.), hoặc đặt dấu sao (*C.).',
        color: '475569',
        size: 20,
      },
    ]),
    makeParagraph([{ text: '' }]),

    // Câu 1: TN_1 Toán (gạch chân chữ B.)
    makeParagraph([
      { text: 'Câu 1: ', bold: true },
      { text: '[NB] [Chương 1: Ứng dụng đạo hàm] Đạo hàm của hàm số $y = x^3 - 3x$ là:' },
    ]),
    makeParagraph([{ text: 'A. $3x^2 + 3$' }]),
    makeParagraph([{ text: 'B.', bold: true, underline: true }, { text: ' $3x^2 - 3$' }]),
    makeParagraph([{ text: 'C. $x^2 - 3$' }]),
    makeParagraph([{ text: 'D. $3x - 3$' }]),
    makeParagraph([{ text: 'Lời giải: ', bold: true }, { text: "Ta có $y' = 3x^2 - 3$. Chọn B." }]),
    makeParagraph([{ text: '' }]),

    // Câu 2: TN_1 Tin học (tô đỏ chữ B.)
    makeParagraph([
      { text: 'Câu 2: ', bold: true },
      { text: '[TH] [Chương 2: Cơ sở dữ liệu quan hệ] Trong SQL, mệnh đề nào dùng để lọc các bản ghi thỏa mãn điều kiện?' },
    ]),
    makeParagraph([{ text: 'A. ORDER BY' }]),
    makeParagraph([{ text: 'B.', bold: true, color: 'DC2626' }, { text: ' WHERE' }]),
    makeParagraph([{ text: 'C. GROUP BY' }]),
    makeParagraph([{ text: 'D. INSERT INTO' }]),
    makeParagraph([{ text: 'Lời giải: ', bold: true }, { text: 'Mệnh đề WHERE dùng để lọc dữ liệu theo điều kiện. Chọn B.' }]),
    makeParagraph([{ text: '' }]),

    // Câu 3: DUNG_SAI Toán
    makeParagraph([
      { text: 'Câu 3: ', bold: true },
      { text: '[TH] [Chương 2: Mũ và Logarit] Cho phương trình $2^{x+1} = 16$. Xét tính Đúng/Sai của các mệnh đề sau:' },
    ]),
    makeParagraph([{ text: 'a) Phương trình tương đương với $2^{x+1} = 2^4$. [Đ]' }]),
    makeParagraph([{ text: 'b) Nghiệm của phương trình là $x = 3$. [Đ]' }]),
    makeParagraph([{ text: 'c) Phương trình vô nghiệm trên tập số thực $\\mathbb{R}$. [S]' }]),
    makeParagraph([{ text: 'd) Giá trị biểu thức $x^2 - 1 = 8$. [Đ]' }]),
    makeParagraph([{ text: 'Lời giải: ', bold: true }, { text: '$2^{x+1} = 16 \\Leftrightarrow x = 3$. Suy ra a, b, d Đúng; c Sai.' }]),
    makeParagraph([{ text: '' }]),

    // Câu 4: DUNG_SAI Tin học
    makeParagraph([
      { text: 'Câu 4: ', bold: true },
      { text: '[TH] [Chương 3: Cơ sở dữ liệu] Xét tính Đúng/Sai của các phát biểu sau:' },
    ]),
    makeParagraph([{ text: 'a) Khóa chính (PRIMARY KEY) không được nhận giá trị NULL. [Đ]' }]),
    makeParagraph([{ text: 'b) Lệnh SELECT dùng để xóa toàn bộ dữ liệu trong bảng. [S]' }]),
    makeParagraph([{ text: 'c) Khóa ngoại (FOREIGN KEY) dùng để liên kết giữa hai bảng. [Đ]' }]),
    makeParagraph([{ text: 'd) Giao thức HTTPS giúp mã hóa dữ liệu truyền tải trên mạng. [Đ]' }]),
    makeParagraph([{ text: 'Lời giải: ', bold: true }, { text: 'Ý a, c, d đúng; ý b sai vì lệnh DELETE mới dùng để xóa dữ liệu.' }]),
    makeParagraph([{ text: '' }]),

    // Câu 5: DIEN_SO Toán
    makeParagraph([
      { text: 'Câu 5: ', bold: true },
      { text: '[VD] [Chương 1: Giá trị lớn nhất & nhỏ nhất] Tìm giá trị nhỏ nhất của hàm số $f(x) = x + \\frac{4}{x}$ trên đoạn $[1; 3]$.' },
    ]),
    makeParagraph([{ text: 'Đáp án: ', bold: true }, { text: '4' }]),
    makeParagraph([{ text: 'Lời giải: ', bold: true }, { text: 'Theo BĐT AM-GM: $x + \\frac{4}{x} \\ge 4$, đạt tại $x = 2 \\in [1; 3]$.' }]),
    makeParagraph([{ text: '' }]),

    // Câu 6: DIEN_SO Tin học
    makeParagraph([
      { text: 'Câu 6: ', bold: true },
      { text: '[VD] [Chương 4: Lập trình Python] Đoạn chương trình sau in ra giá trị bao nhiêu? s = 0; for i in range(1, 5): s += i; print(s)' },
    ]),
    makeParagraph([{ text: 'Đáp án: ', bold: true }, { text: '10' }]),
    makeParagraph([{ text: 'Lời giải: ', bold: true }, { text: 'Vòng lặp cộng lần lượt 1 + 2 + 3 + 4 = 10.' }]),
  ];

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr/>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('word/document.xml', documentXml);

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'schoolify_mau_de_thi_thpt_2025.docx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
