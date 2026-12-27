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
  assert.equal(withBasePath("slides/a.png", ""), "/slides/a.png");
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

  // Exercise 1-arg production path reading NEXT_PUBLIC_BASE_PATH
  const prev = process.env.NEXT_PUBLIC_BASE_PATH;
  try {
    process.env.NEXT_PUBLIC_BASE_PATH = "/slide-generator/";
    assert.equal(withBasePath("/logo.svg"), "/slide-generator/logo.svg");
    delete process.env.NEXT_PUBLIC_BASE_PATH;
    assert.equal(withBasePath("/logo.svg"), "/logo.svg");
  } finally {
    if (prev === undefined) {
      delete process.env.NEXT_PUBLIC_BASE_PATH;
    } else {
      process.env.NEXT_PUBLIC_BASE_PATH = prev;
    }
  }

  assert.equal(
    fs.existsSync(path.join(webPublicDir, ".nojekyll")),
    true,
    "web/public/.nojekyll is kept as defensive marker for static Pages hosting"
  );
});
