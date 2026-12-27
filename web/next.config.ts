import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeBasePath } from "./src/lib/asset-path";

const webDir = path.dirname(fileURLToPath(import.meta.url));
const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: webDir,
  images: {
    unoptimized: true,
  },
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
