export const DEFAULT_COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS = 30;

export interface CoinMarketCapCredentialRotationPolicyInput {
  /** Whether a non-empty Pro credential exists only in the server environment. */
  readonly credentialConfigured: boolean;
  /** ISO UTC time at which that credential was generated or rotated in CMC. */
  readonly rotatedAt?: string;
  /** Optional server-only policy override; default is 30 days. */
  readonly maximumAgeDays?: number;
  readonly now?: () => Date;
}

export interface CoinMarketCapCredentialRotationPolicyAssessment {
  readonly credentialMode: "KEYLESS_PUBLIC_API" | "SERVER_SIDE_PRO_API_KEY";
  readonly rotation: {
    readonly status: "NOT_REQUIRED" | "FRESH";
    readonly maximumAgeDays: number;
    readonly rotatedAt?: string;
    readonly expiresAt?: string;
  };
}

/**
 * Enforces rotation metadata without accepting, returning, logging, or
 * fingerprinting a credential. The keyless CMC path needs no rotation record;
 * a server-side Pro credential must carry a recent, locally held timestamp.
 */
export function assessCoinMarketCapCredentialRotationPolicy(
  input: CoinMarketCapCredentialRotationPolicyInput,
): CoinMarketCapCredentialRotationPolicyAssessment {
  const maximumAgeDays =
    input.maximumAgeDays ?? DEFAULT_COINMARKETCAP_CREDENTIAL_MAX_AGE_DAYS;
  if (
    !Number.isSafeInteger(maximumAgeDays) ||
    maximumAgeDays < 1 ||
    maximumAgeDays > 90
  ) {
    throw new Error(
      "CoinMarketCap credential maximum age must be a whole number from 1 to 90 days.",
    );
  }
  if (!input.credentialConfigured) {
    return {
      credentialMode: "KEYLESS_PUBLIC_API",
      rotation: { status: "NOT_REQUIRED", maximumAgeDays },
    };
  }

  const rotatedAt = assertUtcTimestamp(input.rotatedAt, "rotatedAt");
  const now = input.now ?? (() => new Date());
  const nowAt = now();
  if (!Number.isFinite(nowAt.getTime())) {
    throw new Error("CoinMarketCap credential rotation clock is invalid.");
  }
  const rotatedAtMillis = Date.parse(rotatedAt);
  if (rotatedAtMillis > nowAt.getTime()) {
    throw new Error(
      "CoinMarketCap credential rotation timestamp cannot be in the future.",
    );
  }
  const expiresAt = new Date(
    rotatedAtMillis + maximumAgeDays * 24 * 60 * 60 * 1_000,
  );
  if (nowAt.getTime() >= expiresAt.getTime()) {
    throw new Error(
      "CoinMarketCap credential rotation is overdue. Rotate the key in the CMC dashboard and update only the server environment.",
    );
  }
  return {
    credentialMode: "SERVER_SIDE_PRO_API_KEY",
    rotation: {
      status: "FRESH",
      maximumAgeDays,
      rotatedAt,
      expiresAt: expiresAt.toISOString(),
    },
  };
}

function assertUtcTimestamp(value: string | undefined, field: string): string {
  if (
    value === undefined ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u.test(value) ||
    !Number.isFinite(Date.parse(value))
  ) {
    throw new Error(`${field} must be a valid UTC ISO timestamp.`);
  }
  return value;
}
