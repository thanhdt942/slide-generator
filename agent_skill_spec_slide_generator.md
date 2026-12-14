# CODING AGENT SPECIFICATION: `slide-generator` AGENT SKILL

> **Mục tiêu cho Coding Agent:** Xây dựng hoàn chỉnh một Agent Skill tên là `slide-generator` theo kiến trúc **Progressive Disclosure (`SKILL.md` + `references/` + `scripts/`)**. Skill này cho phép AI Agent nhận chủ đề từ người dùng, tự động lên dàn ý, tải ảnh, sinh mã HTML/CSS chuẩn 16:9 (`1280x720px`), kiểm lỗi thị giác bằng Playwright, bóc tách tọa độ DOM ra `LayoutIR`, và biên dịch sang **Google Slides** hoặc **PowerPoint (`.pptx`)** có thể chỉnh sửa từng đối tượng.

## 1. Kiến trúc thư mục mục tiêu (Target Directory Structure)

Coding Agent cần khởi tạo chính xác cấu trúc sau:

```
slide-generator/
├── SKILL.md                        # Entrypoint: hướng dẫn Agent điều phối 6 bước
├── package.json                    # Dependencies & CLI scripts
├── tsconfig.json                   # TypeScript config (ESM / tsx)
├── .env.example                    # Biến môi trường (UNSPLASH_ACCESS_KEY, GOOGLE_CREDENTIALS_PATH...)
├── references/
│   ├── design-system.md            # Luật bảng màu, Google Fonts tiếng Việt, phân bổ layout
│   ├── html-css-rules.md           # Luật cứng 1280x720, cấm CSS không map được, tách chữ khỏi SVG
│   └── schemas.md                  # Tài liệu định dạng JSON cho plan.json, assets.json, layout_ir.json
└── scripts/
    ├── lib/
    │   ├── schemas.ts              # Zod schemas dùng chung cho toàn bộ CLI
    │   └── colors.ts               # Helper chuyển đổi RGB/Hex/Float
    ├── fetch-assets.ts             # CLI Stage 2: Tìm & kiểm tra ảnh song song
    ├── qa-screenshot.ts            # CLI Stage 4: Check DOM overflow + chụp PNG từng slide
    ├── extract-dom.ts              # CLI Stage 5: Playwright bóc tách DOM -> layout_ir.json
    ├── compile-pptx.ts             # CLI Stage 6A: Dịch layout_ir.json -> .pptx (PptxGenJS, chạy offline)
    └── compile-gslides.ts          # CLI Stage 6B: Dịch layout_ir.json -> Google Slides API

```

## 2. Cấu hình dự án (`package.json` & `tsconfig.json`)

### `package.json`

```json
{
  "name": "slide-generator-skill",
  "version": "1.0.0",
  "type": "module",
  "description": "Agent Skill chuyển đổi ý tưởng -> HTML/CSS 16:9 -> Google Slides / PPTX chỉnh sửa được",
  "scripts": {
    "fetch-assets": "tsx scripts/fetch-assets.ts",
    "qa": "tsx scripts/qa-screenshot.ts",
    "extract": "tsx scripts/extract-dom.ts",
    "compile:pptx": "tsx scripts/compile-pptx.ts",
    "compile:gslides": "tsx scripts/compile-gslides.ts"
  },
  "dependencies": {
    "dotenv": "^16.4.5",
    "googleapis": "^144.0.0",
    "playwright": "^1.49.0",
    "pptxgenjs": "^3.12.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2"
  }
}
```

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist"
  },
  "include": ["scripts/**/*.ts"]
}
```

## 3. Nội dung chuẩn của `SKILL.md`

Coding Agent tạo file `SKILL.md` ở thư mục gốc với nội dung sau (tuân thủ chuẩn Agent Skills với YAML frontmatter):

````markdown
---
name: slide-generator
description: Tạo bài thuyết trình chuyên nghiệp bằng cách sinh HTML/CSS chuẩn 16:9, tự động kiểm lỗi thị giác qua Playwright và biên dịch sang PowerPoint (.pptx) hoặc Google Slides có thể chỉnh sửa từng đối tượng. Dùng khi người dùng yêu cầu làm slide, tạo deck thuyết trình, hoặc chuyển tài liệu thành slide.
---

# Slide Generator Workflow

Bạn phải thực hiện tuần tự 6 bước dưới đây. Tạo một thư mục làm việc tạm cho mỗi bài thuyết trình, ví dụ: `./workspace/<slug>/`.

## Bước 1: Lập kế hoạch & Design System (`plan.json`)
1. Đọc `references/design-system.md` để chọn bảng màu, cặp Google Fonts (hỗ trợ tiếng Việt) và danh sách layout hợp lệ.
2. Nếu chủ đề cần số liệu mới, tìm kiếm thông tin trước khi viết.
3. Tạo file `./workspace/<slug>/plan.json` tuân thủ schema trong `references/schemas.md`.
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
3. Tuyệt đối tuân thủ khung cố định `1280x720px` (`overflow: hidden`) và không đặt `<text>` bên trong `<svg>`.

## Bước 4: Vòng lặp kiểm lỗi thị giác (Visual QA)
Chạy script kiểm tra overflow và chụp ảnh từng slide:
```bash
npx tsx scripts/qa-screenshot.ts --html ./workspace/<slug>/deck.html --out ./workspace/<slug>/qa
```
1. Đọc file `./workspace/<slug>/qa/qa_report.json`.
2. Nếu có slide bị `overflow: true` hoặc khi xem các file ảnh `slide_XX.png` thấy chữ bị cắt, đè nhau hoặc quá dày chữ:
   - Sửa trực tiếp thẻ `<section data-slide-index="X">` tương ứng trong `deck.html`.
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
- **Xuất Google Slides (khi người dùng yêu cầu và đã cấu hình OAuth):**
```bash
npx tsx scripts/compile-gslides.ts --ir ./workspace/<slug>/layout_ir.json --title "<Tên bài thuyết trình>"
```
Trả về đường dẫn file `.pptx` hoặc link Google Slides kèm tóm tắt số slide đã tạo.
````

---

## 4. Nội dung các file trong `references/`

### 4.1. `references/design-system.md`
Coding Agent tạo file này với các quy chuẩn sau:
* **Bảng màu phân vai:**
  * Nền sáng chủ đạo (`ground`: `#F8FAFC` hoặc `#FFFFFF`) cho toàn bộ slide nội dung.
  * Nền tối (`dark_ground`: `#0F172A` hoặc `#111827`) **chỉ dùng cho Slide Bìa (`cover`) và Slide Kết (`closing`)**.
  * 1 màu nhấn chính (`primary`) + 1 màu nổi bật số liệu (`accent`).
* **Google Fonts hỗ trợ tiếng Việt tốt:** `Be Vietnam Pro`, `Inter`, `Plus Jakarta Sans`, `Roboto`, `Merriweather`, `JetBrains Mono`.
* **10 Layout chuẩn:** `hero_cover`, `section_divider`, `split_image_text`, `three_card_grid`, `two_col_comparison`, `big_stat_highlight`, `horizontal_timeline`, `data_bar_chart`, `structured_table`, `quote_callout`.

### 4.2. `references/html-css-rules.md`
Coding Agent tạo file này với các luật cứng cho Stage 3:
1. **Khung slide bắt buộc:**
   ```css
   body { margin: 0; padding: 0; background: #1e293b; }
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
2. **Cấm các thuộc tính CSS không ánh xạ được:** `backdrop-filter`, `clip-path`, `transform: rotate/skew`, `linear-gradient` trên text (`background-clip: text`), `position: fixed/sticky`, animation/transition, JavaScript.
3. **Quy tắc SVG & Biểu đồ:**
   * Biểu đồ cột/thanh ngang ưu tiên dựng bằng `<div>` Flexbox có màu nền để biên dịch thành Shape chỉnh sửa được.
   * Nếu dùng `<svg>` cho icon/sơ đồ: gắn `data-rasterize="true"`, **không dùng `<text>` trong SVG** (đặt nhãn chữ bằng thẻ HTML bên ngoài).
4. **Cỡ chữ & Khoảng trắng:** `body` tối thiểu `18px`, tiêu đề `36px–48px`, giữ ít nhất 30% khoảng trắng.

## 5. Đặc tả Schema & Mã nguồn CLI (`scripts/`)

### 5.1. `scripts/lib/schemas.ts` (Zod Schemas dùng chung)

```typescript
import { z } from "zod";

export const ImageNeedSchema = z.object({
  slot_id: z.string(),
  query: z.string(),
  aspect_ratio: z.enum(["16:9", "4:3", "1:1", "3:4"]).default("16:9"),
  style: z.enum(["photo", "illustration", "diagram"]).default("photo"),
});

export const DeckPlanSchema = z.object({
  meta: z.object({
    title: z.string(),
    language: z.string().default("vi"),
    total_slides: z.number().int().positive(),
  }),
  design_system: z.object({
    palette: z.object({
      ground: z.string(),
      surface: z.string(),
      dark_ground: z.string(),
      primary: z.string(),
      accent: z.string(),
      text_primary: z.string(),
      text_muted: z.string(),
    }),
    fonts: z.object({
      heading: z.string(),
      body: z.string(),
      mono: z.string().optional(),
    }),
  }),
  slides: z.array(
    z.object({
      index: z.number().int().positive(),
      role: z.enum(["cover", "divider", "content", "closing"]),
      layout_type: z.string(),
      title: z.string(),
      subtitle: z.string().optional(),
      key_points: z.array(z.string()).default([]),
      image_need: ImageNeedSchema.optional(),
      speaker_notes: z.string().default(""),
    })
  ),
});

export const BaseNodeSchema = z.object({
  id: z.string(),
  z_index: z.number().int(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
});

export const ShapeNodeSchema = BaseNodeSchema.extend({
  type: z.literal("shape"),
  fill_color: z.string().nullable(),
  border_color: z.string().nullable(),
  border_width_px: z.number(),
  border_radius_px: z.number(),
});

export const TextNodeSchema = BaseNodeSchema.extend({
  type: z.literal("text"),
  text: z.string(),
  font_family: z.string(),
  font_size_px: z.number(),
  font_weight: z.number(),
  color: z.string(),
  align: z.enum(["LEFT", "CENTER", "RIGHT", "JUSTIFY"]),
  line_height_px: z.number(),
});

export const ImageNodeSchema = BaseNodeSchema.extend({
  type: z.literal("image"),
  src: z.string(),
  object_fit: z.enum(["cover", "contain"]),
});

export const TableNodeSchema = BaseNodeSchema.extend({
  type: z.literal("table"),
  rows: z.number().int(),
  cols: z.number().int(),
  cells: z.array(
    z.object({
      row: z.number().int(),
      col: z.number().int(),
      text: z.string(),
      fill_color: z.string().nullable(),
      text_color: z.string(),
      font_size_px: z.number(),
      bold: z.boolean(),
    })
  ),
});

export const LayoutIRSchema = z.object({
  canvas: z.object({ width_px: z.literal(1280), height_px: z.literal(720) }),
  slides: z.array(
    z.object({
      index: z.number().int(),
      background_color: z.string(),
      elements: z.array(
        z.discriminatedUnion("type", [
          ShapeNodeSchema,
          TextNodeSchema,
          ImageNodeSchema,
          TableNodeSchema,
        ])
      ),
    })
  ),
});

export type DeckPlan = z.infer<typeof DeckPlanSchema>;
export type LayoutIR = z.infer<typeof LayoutIRSchema>;
```

### 5.2. `scripts/fetch-assets.ts` (CLI Stage 2)

* **Contract:** `npx tsx scripts/fetch-assets.ts --plan <path> --out <path>`
* **Logic:**
  * Đọc `plan.json`, lọc các slide có `image_need`.
  * Nếu có `process.env.UNSPLASH_ACCESS_KEY`: gọi Unsplash Search API song song bằng `Promise.all`.
  * Nếu không có key: trả về `status: "failed"` kèm cảnh báo để Agent tự chuyển layout không ảnh (không crash CLI).
  * Kiểm tra HTTP 200 cho URL ảnh trước khi ghi vào `assets.json`.

### 5.3. `scripts/qa-screenshot.ts` (CLI Stage 4)

* **Contract:** `npx tsx scripts/qa-screenshot.ts --html <path> --out <dir>`
* **Logic:**
  * Mở `deck.html` bằng Playwright (`viewport: 1280x720`, `deviceScaleFactor: 2`), đợi `document.fonts.ready` và ảnh load xong.
  * Với từng `.slide-container`:
    * Chụp ảnh `slide_01.png`, `slide_02.png`... vào thư mục `--out`.
    * Kiểm tra DOM overflow: `el.scrollHeight > el.clientHeight + 2` hoặc `el.scrollWidth > el.clientWidth + 2` trên `.slide-container` và các phần tử con trực tiếp.
  * Ghi file `<out>/qa_report.json`:
    ```json
    {
      "total_slides": 10,
      "overflow_slides": [4],
      "screenshots": ["qa/slide_01.png", "qa/slide_02.png"]
    }
    ```
  * **Exit code:** luôn trả về `0` (trừ lỗi đọc file) để Agent đọc `qa_report.json` và tự quyết định sửa.

### 5.4. `scripts/extract-dom.ts` (CLI Stage 5)

* **Contract:** `npx tsx scripts/extract-dom.ts --html <path> --out <layout_ir.json> --raster-dir <dir>`
* **Logic:**
  1. Rasterize mọi `<svg>` và `[data-rasterize="true"]` bằng `locator.screenshot({ path, omitBackground: true })` với `deviceScaleFactor: 2`, lưu đường dẫn tuyệt đối vào `data-raster-src`.
  2. Duyệt cây DOM theo thứ tự vẽ (paint order) trong từng `.slide-container`, bỏ qua phần tử `display: none`, `visibility: hidden`, `opacity: 0`, hoặc kích thước `0x0`.
  3. Phân loại theo thứ tự ưu tiên: `data-raster-src` (Image) $\rightarrow$ `TABLE` (Table) $\rightarrow$ `IMG` (Image) $\rightarrow$ phần tử có `backgroundColor`/`borderWidth` (Shape) $\rightarrow$ thẻ lá có `innerText` (Text).
  4. Validate kết quả bằng `LayoutIRSchema.parse()` rồi ghi ra `--out`.

### 5.5. `scripts/compile-pptx.ts` (CLI Stage 6A - Offline PPTX)

Đây là compiler nên ưu tiên chạy mặc định vì không cần OAuth phức tạp và hỗ trợ đọc thẳng ảnh PNG local đã rasterize.

```typescript
import fs from "fs";
import PptxGenJS from "pptxgenjs";
import { LayoutIRSchema } from "./lib/schemas.js";

// Quy đổi 1280x720px sang chuẩn 16:9 của PowerPoint (13.333 x 7.5 inches)
const PX_TO_IN = 13.3333 / 1280;
const PX_TO_PT = 0.5625;
const cleanHex = (hex: string) => hex.replace("#", "").toUpperCase();

function parseArgs() {
  const args = process.argv.slice(2);
  const get = (flag: string) => args[args.indexOf(flag) + 1];
  return { irPath: get("--ir"), outPath: get("--out") };
}

async function main() {
  const { irPath, outPath } = parseArgs();
  if (!irPath || !outPath) {
    console.error("Usage: tsx scripts/compile-pptx.ts --ir <layout_ir.json> --out <output.pptx>");
    process.exit(1);
  }

  const ir = LayoutIRSchema.parse(JSON.parse(fs.readFileSync(irPath, "utf-8")));
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 inches

  for (const s of ir.slides) {
    const slide = pptx.addSlide();
    slide.background = { color: cleanHex(s.background_color) };

    for (const el of s.elements) {
      const x = el.x * PX_TO_IN;
      const y = el.y * PX_TO_IN;
      const w = el.w * PX_TO_IN;
      const h = el.h * PX_TO_IN;

      if (el.type === "shape") {
        const shapeType = el.border_radius_px >= 8 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect;
        slide.addShape(shapeType, {
          x, y, w, h,
          fill: el.fill_color ? { color: cleanHex(el.fill_color) } : undefined,
          line: el.border_color
            ? { color: cleanHex(el.border_color), width: Math.max(0.5, el.border_width_px * PX_TO_PT) }
            : { type: "none" },
          rectRadius: el.border_radius_px >= 8 ? 0.1 : 0,
        });
      }

      if (el.type === "text") {
        const alignMap = { LEFT: "left", CENTER: "center", RIGHT: "right", JUSTIFY: "justify" } as const;
        slide.addText(el.text, {
          x, y,
          w: w * 1.04, // +4% buffer chống xuống dòng ngoài ý muốn
          h,
          fontFace: el.font_family,
          fontSize: el.font_size_px * PX_TO_PT,
          bold: el.font_weight >= 600,
          color: cleanHex(el.color),
          align: alignMap[el.align],
          valign: "top",
          margin: 0,
        });
      }

      if (el.type === "image") {
        const isUrl = el.src.startsWith("http://") || el.src.startsWith("https://");
        slide.addImage({
          ...(isUrl ? { path: el.src } : { path: el.src }),
          x, y, w, h,
          sizing: { type: el.object_fit === "cover" ? "cover" : "contain", w, h },
        });
      }

      if (el.type === "table") {
        const grid: PptxGenJS.TableRow[] = Array.from({ length: el.rows }, () => []);
        for (const c of el.cells) {
          grid[c.row][c.col] = {
            text: c.text,
            options: {
              fill: c.fill_color ? { color: cleanHex(c.fill_color) } : undefined,
              color: cleanHex(c.text_color),
              fontSize: c.font_size_px * PX_TO_PT,
              bold: c.bold,
              valign: "middle",
            },
          };
        }
        slide.addTable(grid, { x, y, w, h, border: { pt: 0.5, color: "CBD5E1" } });
      }
    }
  }

  await pptx.writeFile({ fileName: outPath });
  console.log(JSON.stringify({ status: "ok", output: outPath, slides: ir.slides.length }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

### 5.6. `scripts/compile-gslides.ts` (CLI Stage 6B - Google Slides API)

* **Contract:** `npx tsx scripts/compile-gslides.ts --ir <layout_ir.json> --title "<Title>"`
* **Yêu cầu bổ sung cho Coding Agent:**
  * Đọc Google OAuth2 / Service Account credentials từ biến môi trường `GOOGLE_CREDENTIALS_PATH`.
  * Quy đổi đơn vị: $\text{EMU} = \text{Math.round}(\text{px} \times 0.5625 \times 12700)$.
  * Với `ImageNode` có `src` là file local (ảnh PNG rasterized từ SVG): upload tạm lên Google Drive bằng `drive.files.create` + set permission `anyone/reader` để lấy URL công khai cho `createImage`, sau khi `batchUpdate` xong thì xóa file tạm.
  * Chia mảng `requests` thành các chunk tối đa `300` requests/lần gọi `presentations.batchUpdate`.
  * In ra stdout JSON: `{ "status": "ok", "presentation_id": "...", "url": "https://docs.google.com/presentation/d/.../edit" }`.

## 6. Tiêu chí nghiệm thu cho Coding Agent (Acceptance Criteria)

Coding Agent chỉ được coi là hoàn thành khi vượt qua đủ 4 bài kiểm tra sau:

1. **Cài đặt sạch:** Chạy `npm install && npx playwright install chromium` không lỗi.
2. **Smoke Test HTML** $\rightarrow$ **QA** $\rightarrow$ **IR** $\rightarrow$ **PPTX:**
   * Tạo một file `fixtures/sample_deck.html` gồm 3 slide (1 bìa nền tối, 1 slide chia 2 cột có SVG `data-rasterize="true"`, 1 slide bảng `<table>`).
   * Chạy tuần tự `qa-screenshot.ts` $\rightarrow$ `extract-dom.ts` $\rightarrow$ `compile-pptx.ts`.
   * Xác nhận tạo ra đủ 3 ảnh PNG, `layout_ir.json` hợp lệ qua `LayoutIRSchema`, và file `sample.pptx` mở được không lỗi.
3. **Kiểm tra Overflow:** Tạo 1 slide cố tình nhồi 200 từ vào khung `720px`, xác nhận `qa_report.json` bắt được `overflow_slides: [1]`.
4. **Sẵn sàng nâng cấp MCP:** Các hàm core trong `scripts/` đều được export dưới dạng pure async function (tách khỏi phần parse CLI args) để sau này có thể bọc trực tiếp vào MCP Server mà không cần viết lại logic.