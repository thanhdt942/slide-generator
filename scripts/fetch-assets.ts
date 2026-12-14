import fs from "node:fs";
import dotenv from "dotenv";
import {
  AssetsManifestSchema,
  DeckPlanSchema,
  type AssetEntry,
  type AssetsManifest,
  type DeckPlan,
  type ImageNeed,
} from "./lib/schemas.js";
import { CliUsageError, ensureParentDir, isDirectExecution, requireFlag } from "./lib/cli.js";

const USAGE = "npx tsx scripts/fetch-assets.ts --plan <plan.json> --out <assets.json>";
const DEFAULT_FETCH_TIMEOUT_MS = 10_000;

export interface FetchAssetsOptions {
  planPath: string;
  outPath: string;
  unsplashAccessKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface UnsplashPhotoResult {
  alt_description?: string | null;
  description?: string | null;
  urls?: {
    regular?: string;
    full?: string;
  };
  user?: {
    name?: string;
  };
}

interface UnsplashSearchResponse {
  results?: UnsplashPhotoResult[];
}

function mapAspectRatioToOrientation(
  aspectRatio: ImageNeed["aspect_ratio"]
): "landscape" | "portrait" | "squarish" {
  switch (aspectRatio) {
    case "16:9":
    case "4:3":
      return "landscape";
    case "1:1":
      return "squarish";
    case "3:4":
      return "portrait";
    default: {
      const _exhaustive: never = aspectRatio;
      return _exhaustive;
    }
  }
}

async function verifyImageUrlHttp200(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<boolean> {
  try {
    const headResp = await fetchImpl(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
    });
    await headResp.body?.cancel();
    if (headResp.status === 200) {
      return true;
    }
    if (headResp.status === 405 || headResp.status === 403) {
      const getResp = await fetchImpl(url, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      await getResp.body?.cancel();
      return getResp.status === 200;
    }
    return false;
  } catch {
    return false;
  }
}

async function resolveSlotFromUnsplash(
  slideIndex: number,
  need: ImageNeed,
  accessKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<AssetEntry> {
  const orientation = mapAspectRatioToOrientation(need.aspect_ratio);
  const searchUrl = new URL("https://api.unsplash.com/search/photos");
  searchUrl.searchParams.set("query", need.query);
  searchUrl.searchParams.set("per_page", "3");
  searchUrl.searchParams.set("orientation", orientation);

  try {
    const response = await fetchImpl(searchUrl.toString(), {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        "Accept-Version": "v1",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      await response.body?.cancel();
      return {
        slot_id: need.slot_id,
        slide_index: slideIndex,
        query: need.query,
        status: "failed",
        reason: `Unsplash API returned HTTP ${response.status}`,
      };
    }

    const payload = (await response.json()) as UnsplashSearchResponse;
    const candidates = payload.results ?? [];

    for (const candidate of candidates) {
      const imageUrl = candidate.urls?.regular ?? candidate.urls?.full;
      if (!imageUrl) continue;

      const reachable = await verifyImageUrlHttp200(imageUrl, fetchImpl, timeoutMs);
      if (reachable) {
        return {
          slot_id: need.slot_id,
          slide_index: slideIndex,
          query: need.query,
          status: "ok",
          url: imageUrl,
          alt: candidate.alt_description ?? candidate.description ?? need.query,
          credit: candidate.user?.name ? `Photo by ${candidate.user.name} on Unsplash` : undefined,
        };
      }
    }

    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed",
      reason:
        candidates.length === 0
          ? "No matching Unsplash images found"
          : "No candidate image URL passed HTTP 200 verification",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed",
      reason: `Network error while querying Unsplash: ${message}`,
    };
  }
}

export async function fetchAssetsForPlan(
  plan: DeckPlan,
  options: { unsplashAccessKey?: string; fetchImpl?: typeof fetch; timeoutMs?: number } = {}
): Promise<AssetsManifest> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const accessKey = (options.unsplashAccessKey ?? process.env.UNSPLASH_ACCESS_KEY ?? "").trim();

  const slots = plan.slides
    .filter((slide): slide is typeof slide & { image_need: ImageNeed } => Boolean(slide.image_need))
    .map((slide) => ({ slideIndex: slide.index, need: slide.image_need }));

  let assets: AssetEntry[];

  if (!accessKey) {
    if (slots.length > 0) {
      console.warn(
        `[fetch-assets] Warning: UNSPLASH_ACCESS_KEY is not set. Marking ${slots.length} image slot(s) as failed so Stage 3 falls back to non-image layouts.`
      );
    }
    assets = slots.map(({ slideIndex, need }) => ({
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed" as const,
      reason: "UNSPLASH_ACCESS_KEY is not configured",
    }));
  } else {
    assets = await Promise.all(
      slots.map(({ slideIndex, need }) =>
        resolveSlotFromUnsplash(slideIndex, need, accessKey, fetchImpl, timeoutMs)
      )
    );
  }

  return AssetsManifestSchema.parse({
    generated_at: new Date().toISOString(),
    provider: "unsplash",
    assets,
  });
}

export async function fetchAssets(options: FetchAssetsOptions): Promise<AssetsManifest> {
  const rawPlan = fs.readFileSync(options.planPath, "utf-8");
  const plan = DeckPlanSchema.parse(JSON.parse(rawPlan));

  const manifest = await fetchAssetsForPlan(plan, {
    unsplashAccessKey: options.unsplashAccessKey,
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs,
  });

  ensureParentDir(options.outPath);
  fs.writeFileSync(options.outPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf-8");
  return manifest;
}

async function runCli(): Promise<void> {
  dotenv.config();
  const args = process.argv.slice(2);
  const planPath = requireFlag(args, "--plan", USAGE);
  const outPath = requireFlag(args, "--out", USAGE);

  const manifest = await fetchAssets({ planPath, outPath });
  console.log(JSON.stringify(manifest, null, 2));
}

if (isDirectExecution(import.meta.url)) {
  runCli().catch((err: unknown) => {
    if (err instanceof CliUsageError) {
      console.error(err.message);
    } else {
      console.error(err);
    }
    process.exit(1);
  });
}
