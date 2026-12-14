# HTML & CSS Rules for Editable Slides

Đọc tài liệu này ở **Bước 3** trước khi sinh `deck.html`. Mọi slide trong `deck.html` phải tuân thủ nghiêm ngặt các luật dưới đây để Playwright bóc tách chính xác sang `LayoutIR` và biên dịch sang PowerPoint / Google Slides.

## 1. Khung slide bắt buộc (`1280x720px`)

Mỗi slide là một thẻ `<section class="slide-container" data-slide-index="N">` xếp dọc liên tiếp trong `<body>`:

```css
body {
  margin: 0;
  padding: 0;
  background: #1e293b;
}

.slide-container {
  width: 1280px;
  height: 720px;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 48px 64px;
}
```

- Không thay đổi kích thước `1280px x 720px` của `.slide-container`.
- Luôn gắn `data-slide-index="1"`, `data-slide-index="2"`, ... khớp thứ tự trong `plan.json`.
- Đặt màu nền rõ ràng (`background-color`) trực tiếp trên từng `.slide-container` (hoặc class theo vai trò slide).

## 2. Thuộc tính CSS bị cấm & Cách thay thế

Các thuộc tính dưới đây **không ánh xạ được** sang đối tượng chỉnh sửa của PowerPoint và Google Slides nên bị cấm:

| Bị cấm | Lý do | Thay thế hợp lệ |
|---|---|---|
| `backdrop-filter` | Không có hiệu ứng blur nền native | Dùng nền solid `surface` + viền `1px solid #E2E8F0` |
| `clip-path` | Shape compiler chỉ hỗ trợ hình chữ nhật / bo góc | Dùng `border-radius` hoặc rasterize SVG `data-rasterize="true"` |
| `transform: rotate(...)`, `skew(...)` | `getBoundingClientRect()` trả về hộp bao đã xoay, lệch tọa độ | Giữ phần tử trục thẳng, hoặc gom vào SVG `data-rasterize="true"` |
| `linear-gradient` trên text (`background-clip: text`) | Text node chỉ hỗ trợ màu đơn sắc solid | Dùng màu solid `primary` hoặc `accent` |
| `position: fixed`, `position: sticky` | Phá vỡ tọa độ tương đối theo từng slide | Dùng Flexbox / CSS Grid hoặc `position: absolute` bên trong `.slide-container` |
| `animation`, `transition`, `@keyframes` | Trạng thái chụp DOM không xác định | Tĩnh hoàn toàn |
| `<script>` / JavaScript | Không chạy script dựng layout động | Render HTML/CSS tĩnh thuần túy |

## 3. Quy tắc SVG & Biểu đồ

1. **Biểu đồ cột / thanh ngang (`data_bar_chart`):**
   - Ưu tiên dựng bằng `<div>` Flexbox có `background-color` để biên dịch thành **Shape** có thể chỉnh sửa trực tiếp trong PowerPoint / Google Slides.
2. **Icon, sơ đồ khối, minh họa bằng `<svg>`:**
   - Gắn thuộc tính `data-rasterize="true"` lên thẻ `<svg>` (hoặc wrapper cần rasterize).
   - **CẤM dùng thẻ `<text>` bên trong `<svg>`** vì chữ bên trong ảnh raster sẽ không chỉnh sửa được. Luôn đặt nhãn chữ bằng thẻ HTML (`<span>`, `<p>`, `<div>`) nằm ngoài `<svg>`.
   - Chỉ định rõ `width` và `height` trên `<svg>` để hộp kích thước ổn định.

## 4. Cỡ chữ, Khoảng trắng & Vệ sinh DOM

- **Cỡ chữ tối thiểu:** `body` >= `18px`, chú thích nhỏ nhất >= `14px`, tiêu đề slide `36px–48px`.
- **Khoảng trắng:** Giữ tối thiểu **30% diện tích trống** trên mỗi slide; dùng `gap: 20px–28px` giữa các khối.
- **Vệ sinh DOM cho trình bóc tách (`extract-dom.ts`):**
  - Chỉ đặt `background-color` hoặc `border` lên phần tử thực sự cần vẽ thành Shape (card, badge, thanh bar, đường kẻ). Không đặt nền trắng thừa lên wrapper vô hình.
  - Bảng dữ liệu phải dùng thẻ `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` chuẩn — tránh mô phỏng bảng bằng lưới `<div>` nếu dùng layout `structured_table`.
  - Thẻ `<img>` chỉ dùng `object-fit: cover` hoặc `object-fit: contain` và luôn có `width` + `height` tường minh.
  - Không dùng pseudo-elements (`::before`, `::after`) để chèn nội dung chữ hoặc bullet quan trọng vì DOM walker chỉ đọc node thực; dùng ký tự bullet hoặc khối `<div>` thật.
