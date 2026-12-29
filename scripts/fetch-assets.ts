import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import dotenv from "dotenv";
import {
  AssetsManifestSchema,
  DeckPlanSchema,
  type AssetEntry,
  type AssetsManifest,
  type DeckPlan,
  type ImageNeed,
} from "./lib/schemas.js";
import {
  CliUsageError,
  ensureDir,
  ensureParentDir,
  getFlag,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const USAGE =
  "npx tsx scripts/fetch-assets.ts --plan <plan.json> --out <assets.json> [--provider auto|unsplash|pexels|wikimedia] [--download] [--assets-dir <dir>]";
const DEFAULT_FETCH_TIMEOUT_MS = 10_000;
const VALID_PROVIDERS = new Set<AssetProvider>(["auto", "unsplash", "pexels", "wikimedia"]);
const LOCAL_IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".svg",
  ".avif",
]);

export type AssetProvider = "auto" | "unsplash" | "pexels" | "wikimedia";

export interface FetchAssetsOptions {
  planPath: string;
  outPath: string;
  provider?: AssetProvider;
  download?: boolean;
  assetsDir?: string;
  baseDir?: string;
  unsplashAccessKey?: string;
  pexelsApiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface FetchAssetsForPlanOptions {
  provider?: AssetProvider;
  download?: boolean;
  assetsDir?: string;
  baseDir?: string;
  unsplashAccessKey?: string;
  pexelsApiKey?: string;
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

interface PexelsPhotoResult {
  alt?: string | null;
  photographer?: string | null;
  src?: {
    large2x?: string;
    large?: string;
    original?: string;
  };
}

interface PexelsSearchResponse {
  photos?: PexelsPhotoResult[];
}

interface WikimediaImageInfo {
  url?: string;
  thumburl?: string;
  mime?: string;
  width?: number;
  height?: number;
  extmetadata?: {
    Artist?: { value?: string };
    ImageDescription?: { value?: string };
    LicenseShortName?: { value?: string };
  };
}

interface WikimediaSearchResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        imageinfo?: WikimediaImageInfo[];
      }
    >;
  };
}

interface RemoteCandidate {
  url: string;
  alt: string;
  credit?: string;
}

function mapAspectRatioToUnsplashOrientation(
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

function mapAspectRatioToPexelsOrientation(
  aspectRatio: ImageNeed["aspect_ratio"]
): "landscape" | "portrait" | "square" {
  switch (aspectRatio) {
    case "16:9":
    case "4:3":
      return "landscape";
    case "1:1":
      return "square";
    case "3:4":
      return "portrait";
    default: {
      const _exhaustive: never = aspectRatio;
      return _exhaustive;
    }
  }
}

function sanitizeSlotFileName(slotId: string): string {
  const cleaned = slotId.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^\.+/, "");
  return cleaned || "asset";
}

function formatManifestPath(absPath: string): string {
  const rel = path.relative(process.cwd(), absPath);
  const chosen = rel && !rel.startsWith("..") && !path.isAbsolute(rel) ? rel : absPath;
  return chosen.replace(/\\/g, "/");
}

function stripHtmlTags(raw: string | undefined): string {
  if (!raw) return "";
  return raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function inferImageExtension(contentType: string | null, url: string): string {
  const ct = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (ct === "image/png") return ".png";
  if (ct === "image/jpeg" || ct === "image/jpg") return ".jpg";
  if (ct === "image/webp") return ".webp";
  if (ct === "image/gif") return ".gif";
  if (ct === "image/svg+xml") return ".svg";
  if (ct === "image/avif") return ".avif";
  try {
    const pathname = new URL(url).pathname;
    const ext = path.extname(pathname).toLowerCase();
    if (LOCAL_IMAGE_EXTENSIONS.has(ext)) return ext;
  } catch {
    // Ignore malformed URL path
  }
  return ".jpg";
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

async function downloadImageToCache(
  url: string,
  slotId: string,
  downloadDir: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string> {
  const resp = await fetchImpl(url, {
    method: "GET",
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!resp.ok) {
    await resp.body?.cancel();
    throw new Error(`Failed to download image (${resp.status}) from ${url}`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  if (buf.length === 0) {
    throw new Error(`Downloaded empty image payload from ${url}`);
  }
  const ext = inferImageExtension(resp.headers.get("content-type"), url);
  ensureDir(downloadDir);
  const destAbs = path.join(downloadDir, `${sanitizeSlotFileName(slotId)}${ext}`);
  fs.writeFileSync(destAbs, buf);
  return destAbs;
}

function resolveLocalImageSlot(
  slideIndex: number,
  need: ImageNeed,
  baseDir: string,
  downloadDir: string | undefined
): AssetEntry {
  const rawLocal = need.local_path!.trim();
  const resolvedAbs = path.isAbsolute(rawLocal)
    ? path.resolve(rawLocal)
    : path.resolve(baseDir, rawLocal);

  if (!fs.existsSync(resolvedAbs) || !fs.statSync(resolvedAbs).isFile()) {
    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed",
      reason: `Local image file not found: ${resolvedAbs}`,
    };
  }

  const ext = path.extname(resolvedAbs).toLowerCase();
  if (!LOCAL_IMAGE_EXTENSIONS.has(ext)) {
    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed",
      reason: `Unsupported local image extension "${ext}" for ${resolvedAbs}`,
    };
  }

  let finalAbs = resolvedAbs;
  if (downloadDir) {
    ensureDir(downloadDir);
    const destAbs = path.join(downloadDir, `${sanitizeSlotFileName(need.slot_id)}${ext}`);
    if (path.resolve(destAbs).toLowerCase() !== resolvedAbs.toLowerCase()) {
      fs.copyFileSync(resolvedAbs, destAbs);
    }
    finalAbs = destAbs;
  }

  return {
    slot_id: need.slot_id,
    slide_index: slideIndex,
    query: need.query,
    status: "ok",
    url: pathToFileURL(finalAbs).href,
    local_path: formatManifestPath(finalAbs),
    provider: "local",
    alt: need.query.trim() || path.basename(resolvedAbs, ext),
  };
}

async function queryUnsplashCandidates(
  need: ImageNeed,
  accessKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<{ candidates: RemoteCandidate[]; error?: string }> {
  const orientation = mapAspectRatioToUnsplashOrientation(need.aspect_ratio);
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
      return { candidates: [], error: `Unsplash API returned HTTP ${response.status}` };
    }

    const payload = (await response.json()) as UnsplashSearchResponse;
    const candidates: RemoteCandidate[] = [];
    for (const item of payload.results ?? []) {
      const url = item.urls?.regular ?? item.urls?.full;
      if (!url) continue;
      candidates.push({
        url,
        alt: item.alt_description ?? item.description ?? need.query,
        credit: item.user?.name ? `Photo by ${item.user.name} on Unsplash` : undefined,
      });
    }
    return {
      candidates,
      ...(candidates.length === 0 ? { error: "No matching Unsplash images found" } : {}),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { candidates: [], error: `Network error while querying Unsplash: ${message}` };
  }
}

async function queryPexelsCandidates(
  need: ImageNeed,
  apiKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<{ candidates: RemoteCandidate[]; error?: string }> {
  const orientation = mapAspectRatioToPexelsOrientation(need.aspect_ratio);
  const searchUrl = new URL("https://api.pexels.com/v1/search");
  searchUrl.searchParams.set("query", need.query);
  searchUrl.searchParams.set("per_page", "3");
  searchUrl.searchParams.set("orientation", orientation);

  try {
    const response = await fetchImpl(searchUrl.toString(), {
      headers: {
        Authorization: apiKey,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      await response.body?.cancel();
      return { candidates: [], error: `Pexels API returned HTTP ${response.status}` };
    }

    const payload = (await response.json()) as PexelsSearchResponse;
    const candidates: RemoteCandidate[] = [];
    for (const item of payload.photos ?? []) {
      const url = item.src?.large2x ?? item.src?.large ?? item.src?.original;
      if (!url) continue;
      candidates.push({
        url,
        alt: item.alt?.trim() || need.query,
        credit: item.photographer ? `Photo by ${item.photographer} on Pexels` : undefined,
      });
    }
    return {
      candidates,
      ...(candidates.length === 0 ? { error: "No matching Pexels images found" } : {}),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { candidates: [], error: `Network error while querying Pexels: ${message}` };
  }
}

async function queryWikimediaCandidates(
  need: ImageNeed,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<{ candidates: RemoteCandidate[]; error?: string }> {
  const searchUrl = new URL("https://commons.wikimedia.org/w/api.php");
  searchUrl.searchParams.set("action", "query");
  searchUrl.searchParams.set("generator", "search");
  searchUrl.searchParams.set("gsrnamespace", "6");
  searchUrl.searchParams.set("gsrsearch", `${need.query} filetype:bitmap`);
  searchUrl.searchParams.set("gsrlimit", "6");
  searchUrl.searchParams.set("prop", "imageinfo");
  searchUrl.searchParams.set("iiprop", "url|mime|size|extmetadata");
  searchUrl.searchParams.set("iiurlwidth", "1600");
  searchUrl.searchParams.set("format", "json");

  try {
    const response = await fetchImpl(searchUrl.toString(), {
      headers: {
        "User-Agent": "slide-generator-skill/1.0 (https://github.com/thanhdt942/slide-generator)",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      await response.body?.cancel();
      return { candidates: [], error: `Wikimedia Commons API returned HTTP ${response.status}` };
    }

    const payload = (await response.json()) as WikimediaSearchResponse;
    const pages = Object.values(payload.query?.pages ?? {});
    const candidates: RemoteCandidate[] = [];

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = (info.mime ?? "").toLowerCase();
      if (mime && !["image/jpeg", "image/png", "image/webp"].includes(mime)) continue;
      if (info.width !== undefined && info.width < 400) continue;
      const url = info.thumburl ?? info.url;
      if (!url) continue;

      const artist = stripHtmlTags(info.extmetadata?.Artist?.value);
      const license = stripHtmlTags(info.extmetadata?.LicenseShortName?.value);
      const desc = stripHtmlTags(info.extmetadata?.ImageDescription?.value);
      const creditParts = [
        artist ? `Image by ${artist}` : "Wikimedia Commons",
        license ? `(${license})` : "",
      ].filter(Boolean);

      candidates.push({
        url,
        alt: desc || need.query,
        credit: creditParts.join(" "),
      });
    }

    return {
      candidates,
      ...(candidates.length === 0 ? { error: "No matching Wikimedia Commons images found" } : {}),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { candidates: [], error: `Network error while querying Wikimedia Commons: ${message}` };
  }
}

async function resolveRemoteSlotWithProvider(
  slideIndex: number,
  need: ImageNeed,
  provider: "unsplash" | "pexels" | "wikimedia",
  keys: { unsplashAccessKey: string; pexelsApiKey: string },
  downloadDir: string | undefined,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<AssetEntry> {
  if (provider === "unsplash" && !keys.unsplashAccessKey) {
    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed",
      reason:
        "UNSPLASH_ACCESS_KEY is not configured (set UNSPLASH_ACCESS_KEY/PEXELS_API_KEY, pass --provider auto|wikimedia for keyless Wikimedia Commons fallback, or set image_need.local_path)",
    };
  }
  if (provider === "pexels" && !keys.pexelsApiKey) {
    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed",
      reason: "PEXELS_API_KEY is not configured",
    };
  }

  const queryRes =
    provider === "unsplash"
      ? await queryUnsplashCandidates(need, keys.unsplashAccessKey, fetchImpl, timeoutMs)
      : provider === "pexels"
        ? await queryPexelsCandidates(need, keys.pexelsApiKey, fetchImpl, timeoutMs)
        : await queryWikimediaCandidates(need, fetchImpl, timeoutMs);

  if (queryRes.candidates.length === 0) {
    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "failed",
      reason: queryRes.error ?? `No matching ${provider} images found`,
    };
  }

  for (const candidate of queryRes.candidates) {
    const reachable = await verifyImageUrlHttp200(candidate.url, fetchImpl, timeoutMs);
    if (!reachable) continue;

    let localPath: string | undefined;
    if (downloadDir) {
      try {
        const downloadedAbs = await downloadImageToCache(
          candidate.url,
          need.slot_id,
          downloadDir,
          fetchImpl,
          timeoutMs
        );
        localPath = formatManifestPath(downloadedAbs);
      } catch {
        continue;
      }
    }

    return {
      slot_id: need.slot_id,
      slide_index: slideIndex,
      query: need.query,
      status: "ok",
      url: candidate.url,
      ...(localPath ? { local_path: localPath } : {}),
      provider,
      alt: candidate.alt,
      ...(candidate.credit ? { credit: candidate.credit } : {}),
    };
  }

  return {
    slot_id: need.slot_id,
    slide_index: slideIndex,
    query: need.query,
    status: "failed",
    reason: downloadDir
      ? "No candidate image URL passed HTTP 200 verification and offline download"
      : "No candidate image URL passed HTTP 200 verification",
  };
}

function buildProviderChain(
  requestedProvider: AssetProvider | undefined,
  keys: { unsplashAccessKey: string; pexelsApiKey: string }
): Array<"unsplash" | "pexels" | "wikimedia"> {
  if (requestedProvider === "unsplash") return ["unsplash"];
  if (requestedProvider === "pexels") return ["pexels"];
  if (requestedProvider === "wikimedia") return ["wikimedia"];
  if (requestedProvider === "auto") {
    const chain: Array<"unsplash" | "pexels" | "wikimedia"> = [];
    if (keys.unsplashAccessKey) chain.push("unsplash");
    if (keys.pexelsApiKey) chain.push("pexels");
    chain.push("wikimedia");
    return chain;
  }
  // Default when omitted: preserve strict offline-safe behavior unless a key is configured
  if (keys.unsplashAccessKey) return ["unsplash"];
  if (keys.pexelsApiKey) return ["pexels"];
  return ["unsplash"];
}

export async function fetchAssetsForPlan(
  plan: DeckPlan,
  options: FetchAssetsForPlanOptions = {}
): Promise<AssetsManifest> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const unsplashAccessKey = (
    options.unsplashAccessKey ??
    process.env.UNSPLASH_ACCESS_KEY ??
    ""
  ).trim();
  const pexelsApiKey = (options.pexelsApiKey ?? process.env.PEXELS_API_KEY ?? "").trim();
  const baseDir = path.resolve(options.baseDir ?? process.cwd());
  const downloadDir = options.assetsDir
    ? path.resolve(options.assetsDir)
    : options.download
      ? path.resolve(baseDir, "assets")
      : undefined;

  const slots = plan.slides
    .filter((slide): slide is typeof slide & { image_need: ImageNeed } => Boolean(slide.image_need))
    .map((slide) => ({ slideIndex: slide.index, need: slide.image_need }));

  const providerChain = buildProviderChain(options.provider, {
    unsplashAccessKey,
    pexelsApiKey,
  });

  const remoteSlots = slots.filter(({ need }) => !need.local_path);
  if (
    remoteSlots.length > 0 &&
    providerChain.length === 1 &&
    providerChain[0] === "unsplash" &&
    !unsplashAccessKey
  ) {
    console.warn(
      `[fetch-assets] Warning: UNSPLASH_ACCESS_KEY is not set. Marking ${remoteSlots.length} remote image slot(s) as failed (pass --provider auto|wikimedia for keyless fallback or set image_need.local_path).`
    );
  }

  const assets: AssetEntry[] = await Promise.all(
    slots.map(async ({ slideIndex, need }) => {
      if (need.local_path) {
        return resolveLocalImageSlot(slideIndex, need, baseDir, downloadDir);
      }
      let lastFailure: AssetEntry | null = null;
      for (const provider of providerChain) {
        const res = await resolveRemoteSlotWithProvider(
          slideIndex,
          need,
          provider,
          { unsplashAccessKey, pexelsApiKey },
          downloadDir,
          fetchImpl,
          timeoutMs
        );
        if (res.status === "ok") {
          return res;
        }
        lastFailure = res;
      }
      return (
        lastFailure ?? {
          slot_id: need.slot_id,
          slide_index: slideIndex,
          query: need.query,
          status: "failed",
          reason: "No image provider resolved this slot",
        }
      );
    })
  );

  const okProviders = new Set(
    assets
      .filter((a): a is Extract<AssetEntry, { status: "ok" }> => a.status === "ok")
      .map((a) => a.provider)
      .filter((p): p is string => Boolean(p))
  );
  const manifestProvider =
    okProviders.size === 1
      ? Array.from(okProviders)[0]
      : okProviders.size > 1
        ? "mixed"
        : options.provider ?? providerChain[0] ?? "unsplash";

  return AssetsManifestSchema.parse({
    generated_at: new Date().toISOString(),
    provider: manifestProvider,
    assets,
  });
}

export async function fetchAssets(options: FetchAssetsOptions): Promise<AssetsManifest> {
  const absPlanPath = path.resolve(options.planPath);
  const rawPlan = fs.readFileSync(absPlanPath, "utf-8");
  const plan = DeckPlanSchema.parse(JSON.parse(rawPlan));

  const baseDir = options.baseDir ?? path.dirname(absPlanPath);
  const assetsDir =
    options.assetsDir ??
    (options.download ? path.join(path.dirname(path.resolve(options.outPath)), "assets") : undefined);

  const manifest = await fetchAssetsForPlan(plan, {
    provider: options.provider,
    download: options.download,
    assetsDir,
    baseDir,
    unsplashAccessKey: options.unsplashAccessKey,
    pexelsApiKey: options.pexelsApiKey,
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs,
  });

  ensureParentDir(options.outPath);
  fs.writeFileSync(options.outPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf-8");
  return manifest;
}

function parseProviderFlag(raw: string | undefined): AssetProvider | undefined {
  if (!raw) return undefined;
  const norm = raw.trim().toLowerCase();
  if (!VALID_PROVIDERS.has(norm as AssetProvider)) {
    throw new CliUsageError(
      `Invalid --provider "${raw}". Expected one of: auto, unsplash, pexels, wikimedia.\nUsage: ${USAGE}`
    );
  }
  return norm as AssetProvider;
}

async function runCli(): Promise<void> {
  dotenv.config();
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: ${USAGE}`);
    return;
  }
  const planPath = requireFlag(args, "--plan", USAGE);
  const outPath = requireFlag(args, "--out", USAGE);
  const provider = parseProviderFlag(getFlag(args, "--provider"));
  const assetsDir = getFlag(args, "--assets-dir");
  const download = args.includes("--download") || Boolean(assetsDir);

  const manifest = await fetchAssets({ planPath, outPath, provider, download, assetsDir });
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
