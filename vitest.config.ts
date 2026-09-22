import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@atlas/contracts": new URL(
        "./packages/contracts/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/market-data-research": new URL(
        "./packages/market-data-research/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/hyperliquid-historical-candles": new URL(
        "./packages/hyperliquid-historical-candles/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/bitstamp-historical-candles": new URL(
        "./packages/bitstamp-historical-candles/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/atlas-core-strategy": new URL(
        "./packages/atlas-core-strategy/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/strategy-research-dataset": new URL(
        "./packages/strategy-research-dataset/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/decision-engine": new URL(
        "./packages/decision-engine/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/simulation-strategy": new URL(
        "./packages/simulation-strategy/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/strategy-research-replay": new URL(
        "./packages/strategy-research-replay/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/research-source-backed-review": new URL(
        "./packages/research-source-backed-review/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/research-tattoo-observation-detector": new URL(
        "./packages/research-tattoo-observation-detector/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/research-structure-exploration": new URL(
        "./packages/research-structure-exploration/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/source-backed-founder-fact-entry": new URL(
        "./packages/source-backed-founder-fact-entry/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/source-backed-multi-provider-packet-log": new URL(
        "./packages/source-backed-multi-provider-packet-log/src/index.ts",
        import.meta.url,
      ).pathname,
      "@atlas/source-backed-multi-provider-corpus": new URL(
        "./packages/source-backed-multi-provider-corpus/src/index.ts",
        import.meta.url,
      ).pathname,
    },
  },
  test: {
    include: ["apps/**/*.test.ts", "packages/**/*.test.ts"],
    environment: "node",
    root: rootDirectory,
  },
});
