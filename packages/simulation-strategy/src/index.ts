import {
  DECISION_CONTRACT_VERSION,
  type MarketObservation,
  type StrategyEvidence,
  type StrategySignal,
} from "@atlas/contracts";

const strategyId = "simulation-candle-momentum";
const strategyVersion = "v1";
const actionableThresholdBps = 25n;

export function evaluateSimulationStrategy(
  observation: MarketObservation,
): StrategyEvidence {
  const changeBps = calculateChangeBps(
    observation.candle.open,
    observation.candle.close,
  );
  const signal = determineSignal(changeBps);
  const confidence = determineConfidence(changeBps);

  return {
    kind: "strategy.evidence",
    schemaVersion: DECISION_CONTRACT_VERSION,
    evidenceId: `evidence-${observation.eventId}`,
    correlationId: observation.correlationId,
    causationEventId: observation.eventId,
    strategyId,
    strategyVersion,
    signal,
    confidence,
    rationale: [
      "Synthetic one-minute candle evaluated with exact decimal arithmetic.",
      `Open-to-close change: ${changeBps.toString()} basis points.`,
      "This is a simulation-only strategy sample, not Atlas Core Strategy.",
    ],
    producedAt: observation.ingestedAt,
  };
}

function determineSignal(changeBps: bigint): StrategySignal {
  if (changeBps >= actionableThresholdBps) {
    return "BULLISH";
  }

  if (changeBps <= -actionableThresholdBps) {
    return "BEARISH";
  }

  return "NEUTRAL";
}

function determineConfidence(changeBps: bigint): number {
  const absoluteChange = changeBps < 0n ? -changeBps : changeBps;
  const confidence = 50n + absoluteChange / 4n;
  return Number(confidence > 90n ? 90n : confidence);
}

function calculateChangeBps(open: string, close: string): bigint {
  const normalizedOpen = decimalToScaledInteger(open, 8);
  const normalizedClose = decimalToScaledInteger(close, 8);

  if (normalizedOpen <= 0n) {
    throw new Error("Simulation strategy requires a positive opening price.");
  }

  return ((normalizedClose - normalizedOpen) * 10_000n) / normalizedOpen;
}

function decimalToScaledInteger(value: string, scale: number): bigint {
  const [wholePart = "", fractionPart = ""] = value.split(".");

  if (wholePart.length === 0) {
    throw new Error("Decimal value must include a whole-number component.");
  }
  const sign = wholePart.startsWith("-") ? -1n : 1n;
  const unsignedWholePart = wholePart.replace("-", "");
  const paddedFraction = `${fractionPart}${"0".repeat(scale)}`.slice(0, scale);

  return (
    sign *
    (BigInt(unsignedWholePart) * 10n ** BigInt(scale) + BigInt(paddedFraction))
  );
}
