---
name: slide-generator
description: Tạo bài thuyết trình chuyên nghiệp bằng cách sinh HTML/CSS chuẩn 16:9, tự động kiểm lỗi thị giác qua Playwright và biên dịch sang PowerPoint (.pptx) hoặc Google Slides có thể chỉnh sửa từng đối tượng. Dùng khi người dùng yêu cầu làm slide, tạo deck thuyết trình, hoặc chuyển tài liệu thành slide. Không dùng cho việc chỉnh sửa file .pptx có sẵn hoặc vẽ biểu đồ đơn lẻ không thuộc bài thuyết trình.
---

# Slide Generator Workflow

Bạn phải thực hiện tuần tự 6 bước dưới đây. Tạo một thư mục làm việc tạm cho mỗi bài thuyết trình, ví dụ: `./workspace/<slug>/`.

> **Lưu ý đường dẫn:** Các đường dẫn `references/`, `schemas/` và `scripts/` bên dưới tính theo thư mục chứa `SKILL.md` này (ví dụ `.agents/skills/slide-generator/scripts/...` khi cài dưới dạng workspace skill, hoặc `scripts/...` khi chạy tại thư mục gốc của repo `slide-generator`).

## Bước 1: Lập kế hoạch & Design System (`plan.json`)
1. Đọc `references/design-system.md` để chọn bảng màu, cặp Google Fonts (hỗ trợ tiếng Việt) và danh sách layout hợp lệ.
2. Nếu chủ đề cần số liệu mới, tìm kiếm thông tin trước khi viết.
3. Đọc `references/schemas.md` (và JSON Schema tương ứng trong `schemas/plan.schema.json`) rồi tạo file `./workspace/<slug>/plan.json`.
   - **Luật bắt buộc:** Không lặp lại cùng một `layout_type` trên 2 slide liền kề.
   - Mỗi slide nội dung tối đa 40–50 từ, tiêu đề dạng Action Title tối đa 10 từ.

## Bước 2: Tìm kiếm hình ảnh (`assets.json`)
Chạy lệnh CLI để tải/xác minh ảnh song song cho các slide có `image_need`:
```bash
npx tsx scripts/fetch-assets.ts --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/assets.json
```
Nếu một slot ảnh trả về `"status": "failed"`, chuyển slide đó sang layout không dùng ảnh ở Bước 3.

## Bước 3: Sinh mã HTML/CSS (`deck.html`)
1. Đọc `references/html-css-rules.md`.
2. Sinh **1 file duy nhất** `./workspace/<slug>/deck.html` kết hợp nội dung từ `plan.json` và URL ảnh từ `assets.json`.
3. Tuyệt đối tuân thủ khung cố định `1280x720px` (`overflow: hidden`), gắn `data-slide-index="<1..N>"` trên từng `.slide-container`, và không đặt `<text>` bên trong `<svg>`.

## Bước 4: Vòng lặp kiểm lỗi thị giác (Visual QA)
Chạy script kiểm tra overflow và chụp ảnh từng slide:
```bash
npx tsx scripts/qa-screenshot.ts --html ./workspace/<slug>/deck.html --out ./workspace/<slug>/qa
```
1. Đọc file `./workspace/<slug>/qa/qa_report.json`.
2. Nếu có slide bị `overflow: true` (xuất hiện trong `overflow_slides`) hoặc khi xem các file ảnh `slide_XX.png` thấy chữ bị cắt, đè nhau hoặc quá dày chữ:
   - Sửa trực tiếp thẻ `<section class="slide-container" data-slide-index="X">` tương ứng trong `deck.html`.
   - Chạy lại lệnh `qa-screenshot.ts` (tối đa 2 vòng sửa).

## Bước 5: Trích xuất DOM sang Layout IR (`layout_ir.json`)
```bash
npx tsx scripts/extract-dom.ts --html ./workspace/<slug>/deck.html --out ./workspace/<slug>/layout_ir.json --raster-dir ./workspace/<slug>/raster
```

## Bước 6: Biên dịch sang định dạng đầu ra
- **Xuất PowerPoint (`.pptx` - mặc định, chạy offline):**
```bash
npx tsx scripts/compile-pptx.ts --ir ./workspace/<slug>/layout_ir.json --out ./workspace/<slug>/presentation.pptx
```
- **Xuất Google Slides (khi người dùng yêu cầu và đã cấu hình OAuth / Service Account qua `GOOGLE_CREDENTIALS_PATH`):**
```bash
npx tsx scripts/compile-gslides.ts --ir ./workspace/<slug>/layout_ir.json --title "<Tên bài thuyết trình>"
```
Trả về đường dẫn file `.pptx` hoặc link Google Slides kèm tóm tắt số slide đã tạo.

## Tài liệu tham chiếu
- `references/design-system.md` — Đọc ở Bước 1 để chọn bảng màu, font tiếng Việt và 10 layout chuẩn.
- `references/schemas.md` — Đọc ở Bước 1, 2, 4, 5 để nắm cấu trúc JSON và schema (`schemas/*.schema.json`).
- `references/html-css-rules.md` — Đọc ở Bước 3 trước khi sinh `deck.html`.
