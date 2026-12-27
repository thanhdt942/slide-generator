import type { GeneratedDeck, GenerationRequest, StageUpdate } from "./types";

export interface GenerationHooks {
  readonly signal?: AbortSignal;
  readonly onStage?: (update: StageUpdate) => void;
}

/**
 * Clean adapter boundary separating the landing page UI from presentation generation.
 *
 * To integrate the live Slide Generator skill backend later:
 * 1. Implement `SlideGenerationProvider` calling a Next.js Route Handler (e.g. `POST /api/generate`)
 *    or MCP bridge that executes Stage 1 (`plan.json`) -> Stage 4 (`qa-screenshot.ts`) ->
 *    Stage 6 (`compile-pptx.ts` / `compile-gslides.ts`).
 * 2. Return `mode: "live"` with the compiled artifact URLs and validated slide previews.
 * 3. Pass that provider into `<InteractiveDemoSection provider={...} />` with zero UI changes.
 */
export interface SlideGenerationProvider {
  readonly mode: "simulation" | "live";
  generate(
    request: GenerationRequest,
    hooks?: GenerationHooks
  ): Promise<GeneratedDeck>;
}
