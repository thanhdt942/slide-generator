# Design System & Layout Guide

Đọc tài liệu này ở **Bước 1** trước khi tạo `plan.json`.

## 1. Bảng màu phân vai (Role-Based Color Palette)

Mỗi deck chỉ dùng **1 bộ bảng màu thống nhất** với 7 vai trò bắt buộc:

| Vai trò (`palette.*`) | Quy tắc sử dụng | Giá trị gợi ý |
|---|---|---|
| `ground` | Nền sáng chủ đạo cho **toàn bộ slide nội dung** (`content`, `divider`) | `#F8FAFC` hoặc `#FFFFFF` |
| `surface` | Nền cho card, khối nổi, header bảng trên nền sáng | `#FFFFFF` hoặc `#F1F5F9` |
| `dark_ground` | Nền tối **chỉ dùng cho Slide Bìa (`cover`) và Slide Kết (`closing`)** | `#0F172A` hoặc `#111827` |
| `primary` | 1 màu nhấn chính (tiêu đề nhỏ, badge, thanh accent, header bảng) | `#2563EB` / `#0F766E` / `#4F46E5` |
| `accent` | 1 màu nổi bật số liệu, KPI, điểm nhấn quan trọng | `#0D9488` / `#F59E0B` / `#E11D48` |
| `text_primary` | Chữ chính trên nền sáng (độ tương phản >= 7:1) | `#0F172A` hoặc `#1E293B` |
| `text_muted` | Chữ phụ, chú thích, nguồn số liệu | `#475569` hoặc `#64748B` |

### 3 Preset bảng màu khuyên dùng

| Preset | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` |
|---|---|---|---|---|---|---|---|
| **Modern Tech Blue** | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#2563EB` | `#0EA5E9` | `#0F172A` | `#475569` |
| **Executive Teal Slate** | `#FFFFFF` | `#F1F5F9` | `#111827` | `#0F766E` | `#F59E0B` | `#111827` | `#4B5563` |
| **Strategic Indigo** | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#4F46E5` | `#10B981` | `#0F172A` | `#475569` |

> Trên slide `cover` và `closing` dùng `dark_ground`, chữ chính chuyển sang `#F8FAFC` và chữ phụ sang `#CBD5E1` hoặc `#94A3B8`.

## 2. Google Fonts hỗ trợ tiếng Việt

Chỉ chọn trong 6 họ font đã kiểm chứng dấu tiếng Việt đầy đủ:

| Font | Phân loại | Dùng tốt cho |
|---|---|---|
| `Be Vietnam Pro` | Geometric Sans | Tiêu đề & nội dung tiếng Việt hiện đại (ưu tiên hàng đầu) |
| `Inter` | Neo-Grotesque Sans | Bảng số liệu, UI, body text sắc nét |
| `Plus Jakarta Sans` | Humanist Sans | Tiêu đề deck sản phẩm / startup |
| `Roboto` | Grotesque Sans | Nội dung dài, báo cáo kỹ thuật |
| `Merriweather` | Serif | Trích dẫn (`quote_callout`), deck chiến lược / biên tập |
| `JetBrains Mono` | Monospace | Mã nguồn, thông số kỹ thuật, chỉ số định lượng |

### Cặp font gợi ý
- **Mặc định tiếng Việt:** Heading `Be Vietnam Pro` + Body `Inter` + Mono `JetBrains Mono`
- **Sản phẩm / Pitch:** Heading `Plus Jakarta Sans` + Body `Be Vietnam Pro` + Mono `JetBrains Mono`
- **Báo cáo / Chiến lược:** Heading `Merriweather` + Body `Roboto` + Mono `JetBrains Mono`

## 3. 10 Layout chuẩn (`layout_type`)

**Luật bắt buộc:** Không lặp lại cùng một `layout_type` trên 2 slide liền kề.

| `layout_type` | Vai trò (`role`) | Cấu trúc & mục đích |
|---|---|---|
| `hero_cover` | `cover`, `closing` | Nền `dark_ground`, badge chủ đề, tiêu đề lớn `44–48px`, phụ đề và metadata người trình bày / ngày tháng. |
| `section_divider` | `divider` | Số thứ tự phần lớn, thanh accent `primary`, tiêu đề phần rõ ràng, tối đa 1 câu dẫn ngắn. |
| `split_image_text` | `content` | Chia 2 cột (50/50 hoặc 55/45): 1 bên ảnh hoặc SVG `data-rasterize="true"`, 1 bên 3–4 điểm chính. |
| `three_card_grid` | `content` | 3 thẻ `surface` ngang hàng có viền mảnh `#E2E8F0`, mỗi thẻ gồm chỉ số/nhãn, tiêu đề ngắn và 1–2 dòng mô tả. |
| `two_col_comparison` | `content` | 2 cột đối chiếu (Trước/Sau, Phương án A/B, Ưu/Nhược) với thanh nhấn màu khác biệt trên đầu mỗi cột. |
| `big_stat_highlight` | `content` | 1–3 con số KPI nổi bật (`48–64px`, màu `accent`/`primary`) đi kèm nhãn ngắn và diễn giải tác động. |
| `horizontal_timeline` | `content` | 3–5 mốc thời gian theo chiều ngang nối bằng thanh ngang `div`, mỗi mốc gồm nhãn thời gian + đầu việc ngắn. |
| `data_bar_chart` | `content` | Biểu đồ thanh ngang hoặc cột dựng bằng `<div>` Flexbox có màu nền để biên dịch thành Shape chỉnh sửa được. |
| `structured_table` | `content` | Bảng `<table>` tối đa 5 cột x 6 hàng, hàng tiêu đề nền `primary` chữ trắng, hàng xen kẽ `#FFFFFF` / `#F8FAFC`. |
| `quote_callout` | `content` | Khối trích dẫn có thanh nhấn bên trái (`border-left: 6px solid primary`), chữ `Merriweather` `26–32px`, ghi rõ tác giả. |

## 4. Quy tắc mật độ nội dung
- Tiêu đề dạng **Action Title** (nêu kết luận chính), tối đa **10 từ**.
- Mỗi slide `content` tối đa **40–50 từ** (không tính nhãn trục hoặc ô số liệu ngắn).
- Duy trì ít nhất **30% khoảng trắng** trên khung `1280x720px`.
