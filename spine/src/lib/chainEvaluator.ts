import type { Chain, Leg } from './types';

export type LegOverride = { legId: string; shiftMin?: number; delayMin?: number };

export type EvaluatedLeg = Leg & {
  actualDep: number; // epoch ms
  arrival: number; // epoch ms
  slack: number | null; // minutes; null for the first leg and for flex legs
};

export type ChainResult = {
  legs: EvaluatedLeg[];
  thinnestSlack: number; // minutes; Infinity if the chain has no junctions with slack
  broken: boolean;
  lastSafeDeparture: number; // epoch ms
  contractCount: number;
  throughProtected: boolean;
};

const MIN_MS = 60_000;

export function evaluateChain(chain: Chain, overrides: LegOverride[] = []): ChainResult {
  const overrideByLeg = new Map<string, { shiftMin: number; delayMin: number }>();
  for (const o of overrides) {
    const entry = overrideByLeg.get(o.legId) ?? { shiftMin: 0, delayMin: 0 };
    if (o.shiftMin !== undefined) entry.shiftMin = o.shiftMin;
    if (o.delayMin !== undefined) entry.delayMin = o.delayMin;
    overrideByLeg.set(o.legId, entry);
  }

  const legs: EvaluatedLeg[] = [];
  let prevArrival: number | null = null;

  for (let i = 0; i < chain.legs.length; i++) {
    const leg = chain.legs[i];
    const { shiftMin, delayMin } = overrideByLeg.get(leg.id) ?? { shiftMin: 0, delayMin: 0 };
    const scheduledDepMs = Date.parse(leg.scheduledDep) + shiftMin * MIN_MS;

    let actualDep: number;
    let slack: number | null;

    if (i === 0 || prevArrival === null) {
      // No junction before the first leg: nothing to be ready against.
      actualDep = scheduledDepMs;
      slack = null;
    } else {
      const readyAt = prevArrival + leg.minTransferMin * MIN_MS;
      if (leg.flex) {
        // Departs when you're ready — never the constraint, never the thinnest link.
        actualDep = Math.max(scheduledDepMs, readyAt);
        slack = null;
      } else {
        actualDep = scheduledDepMs;
        slack = (actualDep - readyAt) / MIN_MS;
      }
    }

    const arrival = actualDep + leg.durationMin * MIN_MS + delayMin * MIN_MS;
    prevArrival = arrival;
    legs.push({ ...leg, actualDep, arrival, slack });
  }

  const nonNullSlacks = legs.map((l) => l.slack).filter((s): s is number => s !== null);
  const thinnestSlack = nonNullSlacks.length ? Math.min(...nonNullSlacks) : Infinity;
  const broken = nonNullSlacks.some((s) => s < 0);

  const firstNonFlexIdx = chain.legs.findIndex((l) => !l.flex);
  let lastSafeDeparture: number;
  if (firstNonFlexIdx === -1) {
    // No hard deadline anywhere in the chain — every leg departs when ready.
    lastSafeDeparture = legs[0]?.actualDep ?? NaN;
  } else {
    const flexDurationBeforeMs = chain.legs
      .slice(0, firstNonFlexIdx)
      .reduce((sum, l) => sum + l.durationMin, 0) * MIN_MS;
    const targetLeg = legs[firstNonFlexIdx];
    lastSafeDeparture = targetLeg.actualDep - targetLeg.minTransferMin * MIN_MS - flexDurationBeforeMs;
  }

  const contractGroups = new Set(
    chain.legs.map((l) => l.contractGroup).filter((g): g is string => g !== null),
  );
  const contractCount = contractGroups.size;
  const throughProtected = contractCount <= 1;

  return { legs, thinnestSlack, broken, lastSafeDeparture, contractCount, throughProtected };
}
