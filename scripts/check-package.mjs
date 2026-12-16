// Load the built package in plain Node.js, the way next.config.mjs and next.config.js do.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

for (const id of ["", "/server-proxy", "/lib/server-proxy"]) {
  const name = `@socialgouv/matomo-next${id}`;
  assert.equal(typeof (await import(name)).withMatomoProxy, "function", name);
  assert.equal(typeof require(name).withMatomoProxy, "function", name);
}

for (const file of ["use-ab-test.mjs", "use-ab-test.js"]) {
  const code = readFileSync(new URL(`../lib/${file}`, import.meta.url), "utf8");
  assert.ok(code.startsWith('"use client"'), `${file} lost "use client"`);
}
