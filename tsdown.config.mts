import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/*.ts"],
  outDir: "lib",
  format: ["esm", "cjs"],
  target: "es2020",
  platform: "neutral",
  // One output file per module: keeps "use client" and the `lib/*` imports working.
  unbundle: true,
  dts: true,
});
