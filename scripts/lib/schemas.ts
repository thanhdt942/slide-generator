import { z } from "zod";

export const ImageNeedSchema = z.object({
  slot_id: z.string(),
  query: z.string(),
  aspect_ratio: z.enum(["16:9", "4:3", "1:1", "3:4"]).default("16:9"),
  style: z.enum(["photo", "illustration", "diagram"]).default("photo"),
});

export const DeckPlanSchema = z.object({
  meta: z.object({
    title: z.string().min(1),
    language: z.string().default("en"),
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
  slides: z
    .array(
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
    )
    .min(1),
});

export const AssetOkSchema = z.object({
  slot_id: z.string(),
  slide_index: z.number().int().positive(),
  query: z.string(),
  status: z.literal("ok"),
  url: z.string().url(),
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

export const QaSlideDetailSchema = z.object({
  slide_index: z.number().int().positive(),
  overflow: z.boolean(),
  scroll_width: z.number(),
  client_width: z.number(),
  scroll_height: z.number(),
  client_height: z.number(),
  overflowing_children: z.number().int().nonnegative(),
});

export const QaReportSchema = z.object({
  total_slides: z.number().int().nonnegative(),
  overflow_slides: z.array(z.number().int().positive()),
  screenshots: z.array(z.string()),
  details: z.array(QaSlideDetailSchema).optional(),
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

export const TableCellSchema = z.object({
  row: z.number().int().nonnegative(),
  col: z.number().int().nonnegative(),
  text: z.string(),
  fill_color: z.string().nullable(),
  text_color: z.string(),
  font_size_px: z.number(),
  bold: z.boolean(),
});

export const TableNodeSchema = BaseNodeSchema.extend({
  type: z.literal("table"),
  rows: z.number().int().positive(),
  cols: z.number().int().positive(),
  cells: z.array(TableCellSchema),
});

export const LayoutNodeSchema = z.discriminatedUnion("type", [
  ShapeNodeSchema,
  TextNodeSchema,
  ImageNodeSchema,
  TableNodeSchema,
]);

export const SlideIRSchema = z.object({
  index: z.number().int().positive(),
  background_color: z.string(),
  elements: z.array(LayoutNodeSchema),
});

export const LayoutIRSchema = z.object({
  canvas: z.object({ width_px: z.literal(1280), height_px: z.literal(720) }),
  slides: z.array(SlideIRSchema),
});

export type ImageNeed = z.infer<typeof ImageNeedSchema>;
export type DeckPlan = z.infer<typeof DeckPlanSchema>;
export type AssetEntry = z.infer<typeof AssetEntrySchema>;
export type AssetsManifest = z.infer<typeof AssetsManifestSchema>;
export type QaSlideDetail = z.infer<typeof QaSlideDetailSchema>;
export type QaReport = z.infer<typeof QaReportSchema>;
export type ShapeNode = z.infer<typeof ShapeNodeSchema>;
export type TextNode = z.infer<typeof TextNodeSchema>;
export type ImageNode = z.infer<typeof ImageNodeSchema>;
export type TableCell = z.infer<typeof TableCellSchema>;
export type TableNode = z.infer<typeof TableNodeSchema>;
export type LayoutNode = z.infer<typeof LayoutNodeSchema>;
export type SlideIR = z.infer<typeof SlideIRSchema>;
export type LayoutIR = z.infer<typeof LayoutIRSchema>;
