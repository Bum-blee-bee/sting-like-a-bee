import { describe, expect, it } from "vitest";

import {
  assessCoinMarketCapCredentialRotationPolicy,
  DEFAULT_COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS,
} from "../src/index.js";

describe("CoinMarketCap credential rotation policy", () => {
  const now = () => new Date("2026-09-09T12:00:00.000Z");

  it("keeps the keyless public path free of a rotation requirement", () => {
    expect(
      assessCoinMarketCapCredentialRotationPolicy({
        credentialConfigured: false,
        now,
      }),
    ).toEqual({
      credentialMode: "KEYLESS_PUBLIC_API",
      rotation: {
        status: "NOT_REQUIRED",
        maximumAgeDays: DEFAULT_COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS,
      },
    });
  });

  it("permits a recent server-side credential without receiving its value", () => {
    expect(
      assessCoinMarketCapCredentialRotationPolicy({
        credentialConfigured: true,
        rotatedAt: "2026-09-01T12:00:00.000Z",
        now,
      }),
    ).toMatchObject({
      credentialMode: "SERVER_SIDE_PRO_API_KEY",
      rotation: {
        status: "FRESH",
        maximumAgeDays: 30,
        expiresAt: "2026-10-01T12:00:00.000Z",
      },
    });
  });

  it("fails closed when rotation evidence is absent, stale, or impossible", () => {
    expect(() =>
      assessCoinMarketCapCredentialRotationPolicy({
        credentialConfigured: true,
        now,
      }),
    ).toThrow("rotatedAt");
    expect(() =>
      assessCoinMarketCapCredentialRotationPolicy({
        credentialConfigured: true,
        rotatedAt: "2026-08-10T12:00:00.000Z",
        now,
      }),
    ).toThrow("rotation is overdue");
    expect(() =>
      assessCoinMarketCapCredentialRotationPolicy({
        credentialConfigured: true,
        rotatedAt: "2026-09-10T12:00:00.000Z",
        now,
      }),
    ).toThrow("cannot be in the future");
  });
});
