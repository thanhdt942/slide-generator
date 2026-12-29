import { z } from "zod";

export const SlideRoleSchema = z.enum([
  "cover",
  "divider",
  "sub_divider",
  "content",
  "interstitial",
  "closing",
]);

export const CanvasPatternSchema = z.enum(["solid", "dot_grid", "ruled_grid"]);

export const PaletteSchema = z.object({
  // 7 core semantic roles required for backward compatibility across all templates
  ground: z.string(),
  surface: z.string(),
  dark_ground: z.string(),
  primary: z.string(),
  accent: z.string(),
  text_primary: z.string(),
  text_muted: z.string(),
  // Optional extended roles derived deterministically when omitted
  ink: z.string().optional(),
  dark_surface: z.string().optional(),
  dark_text: z.string().optional(),
  dark_muted: z.string().optional(),
  tint_primary: z.string().optional(),
  tint_accent: z.string().optional(),
  tint_accent_strong: z.string().optional(),
  grid_dot: z.string().optional(),
  border_subtle: z.string().optional(),
  semantic_ok: z.string().optional(),
  semantic_ok_bg: z.string().optional(),
  semantic_warn: z.string().optional(),
  semantic_warn_bg: z.string().optional(),
  semantic_danger: z.string().optional(),
  semantic_danger_bg: z.string().optional(),
});

export const PaletteOverrideSchema = PaletteSchema.partial();

export const DeckChromeOverrideSchema = z.object({
  brand_label: z.string().optional(),
  sections: z.array(z.string().min(1)).optional(),
  show_progress: z.boolean().optional(),
  show_slide_number: z.boolean().default(true),
  canvas_pattern: CanvasPatternSchema.optional(),
});

export const ImageNeedSchema = z
  .object({
    slot_id: z.string(),
    query: z.string().default(""),
    local_path: z.string().min(1).optional(),
    aspect_ratio: z.enum(["16:9", "4:3", "1:1", "3:4"]).default("16:9"),
    style: z.enum(["photo", "illustration", "diagram"]).default("photo"),
  })
  .superRefine((need, ctx) => {
    if (!need.query.trim() && !need.local_path?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["query"],
        message: "image_need must specify either a non-empty query or local_path",
      });
    }
  });

export const DeckPlanSchema = z.object({
  meta: z.object({
    title: z.string().min(1),
    language: z.string().default("en"),
    total_slides: z.number().int().positive(),
  }),
  design_system: z
    .object({
      template: z.string().min(1).default("clean-minimal"),
      palette_preset: z.string().min(1).optional(),
      palette: PaletteOverrideSchema.optional(),
      fonts: z.object({
        heading: z.string(),
        body: z.string(),
        mono: z.string().optional(),
      }),
      chrome: DeckChromeOverrideSchema.optional(),
    })
    .superRefine((ds, ctx) => {
      if (!ds.palette_preset) {
        const parsed = PaletteSchema.safeParse(ds.palette);
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            ctx.addIssue({ ...issue, path: ["palette", ...issue.path] });
          }
        }
      }
    }),
  slides: z
    .array(
      z.object({
        index: z.number().int().positive(),
        role: SlideRoleSchema,
        layout_type: z.string(),
        title: z.string(),
        subtitle: z.string().optional(),
        eyebrow: z.string().optional(),
        section: z.string().optional(),
        reveal_group: z.string().optional(),
        takeaway: z.string().optional(),
        citation: z.string().optional(),
        key_points: z.array(z.string()).default([]),
        image_need: ImageNeedSchema.optional(),
        speaker_notes: z.string().default(""),
      })
    )
    .min(1),
});

export const PalettePresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  palette: PaletteSchema,
});

export const SnakeCaseIdSchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/, "Expected lowercase snake_case identifier");

export const KNOWN_CARD_STYLES = [
  "flat_hairline",
  "hard_offset",
  "borderless_rule",
  "tonal_block",
  "pastel_panel",
] as const;

export const KNOWN_ALTERNATING_RHYTHMS = [
  "none",
  "shadow_only",
  "fill_and_shadow",
] as const;

export const KNOWN_HEADER_STYLES = [
  "inline_eyebrow",
  "pill_eyebrow_brand",
  "editorial_bar",
  "bare_title",
  "underlined_kicker",
] as const;

export const KNOWN_TITLE_STYLES = [
  "action_statement",
  "question_led",
  "editorial_headline",
] as const;

export const KNOWN_FOOTER_STYLES = [
  "none",
  "segmented_progress_pills",
  "minimal_counter",
] as const;

export const KNOWN_BRAND_SLOTS = ["none", "top_right", "bottom_left"] as const;

export const KNOWN_DECORATIVE_MOTIFS = [
  "accent_rule",
  "geometric_circles_and_dots",
  "highlighter_tape",
  "radial_gauge",
  "pastel_pills",
  "none",
] as const;

export const KNOWN_SUB_SECTION_NAVS = ["none", "top_pill_tabs"] as const;
export const KNOWN_TAKEAWAY_BANNERS = ["none", "bottom_full_width"] as const;

export const KNOWN_LAYOUT_CATEGORIES = [
  "opener",
  "navigation",
  "comparison",
  "grid",
  "diagram",
  "data",
  "process",
  "statement",
  "media",
  "reference",
] as const;

export const SurfaceGrammarSchema = z.object({
  canvas_pattern: CanvasPatternSchema,
  card_style: SnakeCaseIdSchema,
  border_width_px: z.number().nonnegative(),
  shadow_offset_px: z.object({
    x: z.number(),
    y: z.number(),
  }),
  alternating_rhythm: SnakeCaseIdSchema,
  radius: z.object({
    card_px: z.number().nonnegative(),
    badge_px: z.number().nonnegative(),
    pill_px: z.number().nonnegative(),
  }),
});

export const ChromeConfigSchema = z.object({
  header_style: SnakeCaseIdSchema,
  title_style: SnakeCaseIdSchema,
  footer_style: SnakeCaseIdSchema,
  brand_slot: SnakeCaseIdSchema,
  dark_roles: z.array(SlideRoleSchema),
  decorative_motif: SnakeCaseIdSchema,
  sub_section_nav: SnakeCaseIdSchema,
  takeaway_banner: SnakeCaseIdSchema,
});

export const TemplateComponentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  css_class: z.string().min(1),
});

export const TemplateLayoutSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  roles: z.array(SlideRoleSchema).min(1),
  category: SnakeCaseIdSchema,
  composition: z.string().min(1),
  summary: z.string().min(1),
  components: z.array(z.string().min(1)).min(1),
  supports_dark: z.boolean().default(false),
  progressive_reveal: z.boolean().default(false),
});

export const TemplateMetaSchema = z.object({
  author: z.string().min(1).optional(),
  version: z.string().min(1).optional(),
  source_origin: z.string().min(1).optional(),
  locked_palette: z.boolean().optional(),
});

export const TemplateManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1),
  description: z.string().min(1),
  default_palette_id: z.string().min(1),
  palettes: z.array(PalettePresetSchema).min(1),
  default_fonts: z.object({
    heading: z.string().min(1),
    body: z.string().min(1),
    mono: z.string().min(1),
  }),
  grammar: SurfaceGrammarSchema,
  chrome: ChromeConfigSchema,
  density: z.object({
    title_max_words: z.number().int().positive(),
    content_max_words: z.number().int().positive(),
    min_whitespace_pct: z.number().int().min(10).max(70),
    allow_consecutive_layout_for_reveal: z.boolean().default(false),
  }),
  components: z.array(TemplateComponentSchema).min(1),
  layouts: z.array(TemplateLayoutSchema).min(1),
  meta: TemplateMetaSchema.optional(),
});

export const AssetOkSchema = z.object({
  slot_id: z.string(),
  slide_index: z.number().int().positive(),
  query: z.string(),
  status: z.literal("ok"),
  url: z.string().url(),
  local_path: z.string().min(1).optional(),
  provider: z.string().min(1).optional(),
  alt: z.string().optional(),
  credit: z.string().optional(),
});

export const AssetFailedSchema = z.object({
  slot_id: z.string(),
  slide_index: z.number().int().positive(),
  query: z.string(),
  status: z.literal("failed"),
  reason: z.string(),
});

export const AssetEntrySchema = z.discriminatedUnion("status", [
  AssetOkSchema,
  AssetFailedSchema,
]);

export const AssetsManifestSchema = z.object({
  generated_at: z.string(),
  provider: z.string(),
  assets: z.array(AssetEntrySchema),
});

export const QaIssueSchema = z.object({
  severity: z.enum(["error", "warning"]),
  slide_index: z.number().int().positive().optional(),
  code: z.string().min(1),
  message: z.string().min(1),
});

export const QaSlideDetailSchema = z.object({
  slide_index: z.number().int().positive(),
  overflow: z.boolean(),
  scroll_width: z.number(),
  client_width: z.number(),
  scroll_height: z.number(),
  client_height: z.number(),
  overflowing_children: z.number().int().nonnegative(),
  overflow_details: z.array(z.string()).optional(),
  broken_images: z.array(z.string()).optional(),
  svg_text_count: z.number().int().nonnegative().optional(),
  chrome_overlaps: z.array(z.string()).optional(),
  estimated_whitespace_pct: z.number().min(0).max(100).optional(),
  css_warnings: z.array(z.string()).optional(),
});

export const QaReportSchema = z.object({
  total_slides: z.number().int().nonnegative(),
  checked_slides: z.array(z.number().int().positive()).optional(),
  overflow_slides: z.array(z.number().int().positive()),
  screenshots: z.array(z.string()),
  details: z.array(QaSlideDetailSchema).optional(),
  issues: z.array(QaIssueSchema).optional(),
  warnings: z.array(QaIssueSchema).optional(),
  failed_fonts: z.array(z.string()).optional(),
});

export const BaseNodeSchema = z.object({
  id: z.string(),
  z_index: z.number().int(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
});

export const BorderStyleSchema = z.enum(["solid", "dashed", "dotted"]);

export const ArrowHeadTypeSchema = z.enum([
  "none",
  "triangle",
  "arrow",
  "stealth",
  "diamond",
  "oval",
]);

export const LinePointSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});

export const AlphaRatioSchema = z.number().finite().gt(0).lt(1);

export const HorizontalAlignSchema = z.enum(["LEFT", "CENTER", "RIGHT", "JUSTIFY"]);

export const LineNodeSchema = BaseNodeSchema.extend({
  type: z.literal("line"),
  x1: z.number().finite(),
  y1: z.number().finite(),
  x2: z.number().finite(),
  y2: z.number().finite(),
  points: z.array(LinePointSchema).min(2).optional(),
  stroke_color: z.string(),
  stroke_alpha: AlphaRatioSchema.optional(),
  stroke_width_px: z.number().finite().positive(),
  dash_style: BorderStyleSchema.optional(),
  begin_arrow: ArrowHeadTypeSchema.optional(),
  end_arrow: ArrowHeadTypeSchema.optional(),
});

export const ShapeNodeSchema = BaseNodeSchema.extend({
  type: z.literal("shape"),
  fill_color: z.string().nullable(),
  fill_alpha: AlphaRatioSchema.optional(),
  border_color: z.string().nullable(),
  border_alpha: AlphaRatioSchema.optional(),
  border_width_px: z.number(),
  border_radius_px: z.number(),
  border_style: BorderStyleSchema.optional(),
  rotation_deg: z.number().finite().min(-180).max(180).optional(),
});

export const TextRunSchema = z.object({
  text: z.string(),
  color: z.string().optional(),
  alpha: AlphaRatioSchema.optional(),
  background_color: z.string().optional(),
  font_weight: z.number().optional(),
  italic: z.boolean().optional(),
  font_family: z.string().optional(),
  href: z.string().min(1).optional(),
});

export const TextNodeSchema = BaseNodeSchema.extend({
  type: z.literal("text"),
  text: z.string(),
  font_family: z.string(),
  font_size_px: z.number(),
  font_weight: z.number(),
  color: z.string(),
  alpha: AlphaRatioSchema.optional(),
  align: HorizontalAlignSchema,
  line_height_px: z.number(),
  italic: z.boolean().optional(),
  rotation_deg: z.number().finite().min(-180).max(180).optional(),
  href: z.string().min(1).optional(),
  runs: z.array(TextRunSchema).min(1).optional(),
});

export const ImageNodeSchema = BaseNodeSchema.extend({
  type: z.literal("image"),
  src: z.string(),
  object_fit: z.enum(["cover", "contain"]),
});

export const TableCellSchema = z.object({
  row: z.number().int().nonnegative(),
  col: z.number().int().nonnegative(),
  text: z.string(),
  fill_color: z.string().nullable(),
  fill_alpha: AlphaRatioSchema.optional(),
  text_color: z.string(),
  font_size_px: z.number(),
  bold: z.boolean(),
  font_family: z.string().min(1).optional(),
  col_span: z.number().int().min(2).optional(),
  row_span: z.number().int().min(2).optional(),
  align: HorizontalAlignSchema.optional(),
});

const TableNodeObjectSchema = BaseNodeSchema.extend({
  type: z.literal("table"),
  rows: z.number().int().positive(),
  cols: z.number().int().positive(),
  cells: z.array(TableCellSchema),
  col_widths_px: z.array(z.number().finite().positive()).optional(),
  row_heights_px: z.array(z.number().finite().positive()).optional(),
  border_color: z.string().nullable().optional(),
  border_width_px: z.number().finite().nonnegative().optional(),
  cell_padding_x_px: z.number().finite().nonnegative().optional(),
  cell_padding_y_px: z.number().finite().nonnegative().optional(),
});

function refineTableDimensions(
  node: z.infer<typeof TableNodeObjectSchema>,
  ctx: z.RefinementCtx
): void {
  if (node.col_widths_px && node.col_widths_px.length !== node.cols) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["col_widths_px"],
      message: `col_widths_px length (${node.col_widths_px.length}) must match cols (${node.cols})`,
    });
  }
  if (node.row_heights_px && node.row_heights_px.length !== node.rows) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["row_heights_px"],
      message: `row_heights_px length (${node.row_heights_px.length}) must match rows (${node.rows})`,
    });
  }
}

export const TableNodeSchema = TableNodeObjectSchema.superRefine(refineTableDimensions);

export const LayoutNodeSchema = z
  .discriminatedUnion("type", [
    ShapeNodeSchema,
    TextNodeSchema,
    ImageNodeSchema,
    TableNodeObjectSchema,
    LineNodeSchema,
  ])
  .superRefine((node, ctx) => {
    if (node.type === "table") {
      refineTableDimensions(node, ctx);
    }
  });

export const LayoutIRMetaSchema = z.object({
  title: z.string().min(1).optional(),
  author: z.string().min(1).optional(),
  language: z.string().min(1).optional(),
});

export const SlideIRSchema = z.object({
  index: z.number().int().positive(),
  background_color: z.string(),
  background_image: z.string().optional(),
  speaker_notes: z.string().optional(),
  elements: z.array(LayoutNodeSchema),
});

export const LayoutIRSchema = z.object({
  canvas: z.object({ width_px: z.literal(1280), height_px: z.literal(720) }),
  meta: LayoutIRMetaSchema.optional(),
  slides: z.array(SlideIRSchema),
});

export type SlideRole = z.infer<typeof SlideRoleSchema>;
export type CanvasPattern = z.infer<typeof CanvasPatternSchema>;
export type Palette = z.infer<typeof PaletteSchema>;
export type PaletteOverride = z.infer<typeof PaletteOverrideSchema>;
export type DeckChromeOverride = z.infer<typeof DeckChromeOverrideSchema>;
export type ImageNeed = z.infer<typeof ImageNeedSchema>;
export type DeckPlan = z.infer<typeof DeckPlanSchema>;
export type PalettePreset = z.infer<typeof PalettePresetSchema>;
export type TemplateComponent = z.infer<typeof TemplateComponentSchema>;
export type TemplateLayout = z.infer<typeof TemplateLayoutSchema>;
export type TemplateMeta = z.infer<typeof TemplateMetaSchema>;
export type TemplateManifest = z.infer<typeof TemplateManifestSchema>;
export type AssetEntry = z.infer<typeof AssetEntrySchema>;
export type AssetsManifest = z.infer<typeof AssetsManifestSchema>;
export type QaIssue = z.infer<typeof QaIssueSchema>;
export type QaSlideDetail = z.infer<typeof QaSlideDetailSchema>;
export type QaReport = z.infer<typeof QaReportSchema>;
export type LayoutIRMeta = z.infer<typeof LayoutIRMetaSchema>;
export type BorderStyle = z.infer<typeof BorderStyleSchema>;
export type ArrowHeadType = z.infer<typeof ArrowHeadTypeSchema>;
export type LinePoint = z.infer<typeof LinePointSchema>;
export type LineNode = z.infer<typeof LineNodeSchema>;
export type ShapeNode = z.infer<typeof ShapeNodeSchema>;
export type TextRun = z.infer<typeof TextRunSchema>;
export type TextNode = z.infer<typeof TextNodeSchema>;
export type ImageNode = z.infer<typeof ImageNodeSchema>;
export type TableCell = z.infer<typeof TableCellSchema>;
export type TableNode = z.infer<typeof TableNodeSchema>;
export type LayoutNode = z.infer<typeof LayoutNodeSchema>;
export type SlideIR = z.infer<typeof SlideIRSchema>;
export type LayoutIR = z.infer<typeof LayoutIRSchema>;
