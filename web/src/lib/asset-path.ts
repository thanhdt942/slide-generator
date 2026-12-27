export function normalizeBasePath(raw?: string): string {
  const trimmed = (raw ?? "").trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}` : "";
}

export function withBasePath(
  assetPath: string,
  basePathOverride?: string
): string {
  if (/^(?:https?:|data:|\/\/)/i.test(assetPath)) {
    return assetPath;
  }

  const normalizedAsset = assetPath.startsWith("/")
    ? assetPath
    : `/${assetPath}`;

  const base = normalizeBasePath(
    basePathOverride ?? process.env.NEXT_PUBLIC_BASE_PATH
  );
  if (!base) {
    return normalizedAsset;
  }

  if (normalizedAsset === base || normalizedAsset.startsWith(`${base}/`)) {
    return normalizedAsset;
  }

  return `${base}${normalizedAsset}`;
}
