import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { normalizeBasePath, withBasePath } from "../asset-path";

const here = path.dirname(fileURLToPath(import.meta.url));
const webPublicDir = path.resolve(here, "../../../public");

test("normalizeBasePath trims whitespace and slashes safely", () => {
  assert.equal(normalizeBasePath(undefined), "");
  assert.equal(normalizeBasePath(""), "");
  assert.equal(normalizeBasePath("   "), "");
  assert.equal(normalizeBasePath("/"), "");
  assert.equal(normalizeBasePath("///"), "");
  assert.equal(normalizeBasePath("slide-generator"), "/slide-generator");
  assert.equal(normalizeBasePath("/slide-generator/"), "/slide-generator");
  assert.equal(normalizeBasePath(" /slide-generator/// "), "/slide-generator");
});

test("withBasePath prefixes local assets cleanly without double-prefixing or touching external URLs", () => {
  assert.equal(withBasePath("/logo.svg", ""), "/logo.svg");
  assert.equal(
    withBasePath("/logo.svg", "/slide-generator"),
    "/slide-generator/logo.svg"
  );
  assert.equal(
    withBasePath("slides/mission-brief-1.png", "/slide-generator/"),
    "/slide-generator/slides/mission-brief-1.png"
  );
  assert.equal(
    withBasePath("/slide-generator/slides/mission-brief-1.png", "/slide-generator"),
    "/slide-generator/slides/mission-brief-1.png"
  );
  assert.equal(
    withBasePath("https://example.com/img.png", "/slide-generator"),
    "https://example.com/img.png"
  );
  assert.equal(
    withBasePath("data:image/png;base64,abc", "/slide-generator"),
    "data:image/png;base64,abc"
  );
  assert.equal(
    fs.existsSync(path.join(webPublicDir, ".nojekyll")),
    true,
    "web/public/.nojekyll is required for GitHub Pages to serve _next/ assets"
  );
});
