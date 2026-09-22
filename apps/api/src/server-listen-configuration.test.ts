import { describe, expect, it } from "vitest";

import { resolveApiServerListenConfiguration } from "./server-listen-configuration.js";

describe("API listen configuration", () => {
  it("keeps a local run loopback-only by default", () => {
    expect(resolveApiServerListenConfiguration({})).toEqual({
      host: "127.0.0.1",
      port: 3000,
    });
  });

  it("supports an explicit Docker network binding", () => {
    expect(
      resolveApiServerListenConfiguration({ HOST: "0.0.0.0", PORT: "3100" }),
    ).toEqual({ host: "0.0.0.0", port: 3100 });
  });

  it("fails closed for an invalid externally supplied port", () => {
    expect(() =>
      resolveApiServerListenConfiguration({ PORT: "not-a-port" }),
    ).toThrow("PORT must be");
  });
});
