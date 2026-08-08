import { describe, expect, it } from 'vitest';
import { evaluateChain } from './chainEvaluator';
import type { Chain, Leg } from './types';

function leg(overrides: Partial<Leg> & Pick<Leg, 'id' | 'scheduledDep' | 'durationMin'>): Leg {
  return {
    mode: 'air',
    from: 'A',
    to: 'B',
    minTransferMin: 45,
    flex: false,
    contractGroup: null,
    bookingId: null,
    ...overrides,
  };
}

describe('evaluateChain', () => {
  it('handles a chain that crosses midnight', () => {
    const chain: Chain = {
      id: 'c1',
      title: 'Night crossing',
      legs: [
        leg({
          id: 'l1',
          scheduledDep: '2026-03-10T23:55:00+00:00',
          durationMin: 90, // arrives 01:25 the next day
          minTransferMin: 45,
        }),
        leg({
          id: 'l2',
          scheduledDep: '2026-03-11T02:30:00+00:00',
          durationMin: 60,
          minTransferMin: 45,
        }),
      ],
    };
    const result = evaluateChain(chain);
    // arrival of l1: 23:55 + 90min = 01:25 next day
    const l1 = result.legs[0];
    expect(new Date(l1.arrival).toISOString()).toBe('2026-03-11T01:25:00.000Z');
    // readyAt = 01:25 + 45min = 02:10; scheduled dep of l2 is 02:30 -> slack 20min
    const l2 = result.legs[1];
    expect(l2.slack).toBe(20);
    expect(result.broken).toBe(false);
    expect(result.thinnestSlack).toBe(20);
  });

  it('treats a flex first leg as unconstrained with null slack', () => {
    const chain: Chain = {
      id: 'c2',
      title: 'Flex start',
      legs: [
        leg({
          id: 'l1',
          mode: 'road',
          scheduledDep: '2026-03-10T08:00:00+00:00',
          durationMin: 30,
          flex: true,
        }),
        leg({
          id: 'l2',
          scheduledDep: '2026-03-10T09:30:00+00:00',
          durationMin: 60,
          minTransferMin: 45,
        }),
      ],
    };
    const result = evaluateChain(chain);
    expect(result.legs[0].slack).toBeNull();
    expect(result.legs[0].actualDep).toBe(Date.parse('2026-03-10T08:00:00+00:00'));
  });

  it('reports a broken chain when a shift eats the downstream connection', () => {
    const chain: Chain = {
      id: 'c3',
      title: 'Tight connection',
      legs: [
        leg({
          id: 'l1',
          scheduledDep: '2026-03-10T08:00:00+00:00',
          durationMin: 60, // arrives 09:00
          minTransferMin: 45,
        }),
        leg({
          id: 'l2',
          scheduledDep: '2026-03-10T09:50:00+00:00', // readyAt 09:45, slack 5min
          durationMin: 60,
          minTransferMin: 45,
        }),
      ],
    };
    const baseline = evaluateChain(chain);
    expect(baseline.broken).toBe(false);
    expect(baseline.thinnestSlack).toBe(5);

    // Shift leg 1's departure 20 minutes later -> arrival pushes past readyAt window.
    const shifted = evaluateChain(chain, [{ legId: 'l1', shiftMin: 20 }]);
    expect(shifted.legs[1].slack).toBe(-15);
    expect(shifted.broken).toBe(true);
  });

  it('never reports a flex leg as the thinnest link even when its window is tight', () => {
    const chain: Chain = {
      id: 'c4',
      title: 'Flex middle leg',
      legs: [
        leg({
          id: 'l1',
          scheduledDep: '2026-03-10T08:00:00+00:00',
          durationMin: 60, // arrives 09:00
          minTransferMin: 45,
        }),
        leg({
          id: 'l2',
          mode: 'road',
          scheduledDep: '2026-03-10T09:00:00+00:00', // readyAt 09:45, well before scheduled -> would be very negative if treated as non-flex
          durationMin: 20,
          minTransferMin: 10,
          flex: true,
        }),
        leg({
          id: 'l3',
          scheduledDep: '2026-03-10T10:00:00+00:00',
          durationMin: 60,
          minTransferMin: 30,
        }),
      ],
    };
    const result = evaluateChain(chain);
    expect(result.legs[1].slack).toBeNull();
    // Only l3's slack is a candidate for thinnestSlack.
    expect(result.thinnestSlack).toBe(result.legs[2].slack);
    expect(result.broken).toBe(false);
  });

  it('evaluates a single-leg chain without junctions', () => {
    const chain: Chain = {
      id: 'c5',
      title: 'Solo leg',
      legs: [
        leg({
          id: 'l1',
          scheduledDep: '2026-03-10T08:00:00+00:00',
          durationMin: 120,
          minTransferMin: 45,
        }),
      ],
    };
    const result = evaluateChain(chain);
    expect(result.legs).toHaveLength(1);
    expect(result.legs[0].slack).toBeNull();
    expect(result.thinnestSlack).toBe(Infinity);
    expect(result.broken).toBe(false);
    expect(result.lastSafeDeparture).toBe(
      Date.parse('2026-03-10T08:00:00+00:00') - 45 * 60_000,
    );
  });

  it('computes lastSafeDeparture backwards through preceding flex legs', () => {
    const chain: Chain = {
      id: 'c6',
      title: 'Taxi then flight',
      legs: [
        leg({
          id: 'taxi',
          mode: 'road',
          scheduledDep: '2026-03-10T05:00:00+00:00',
          durationMin: 40,
          minTransferMin: 0,
          flex: true,
        }),
        leg({
          id: 'flight',
          scheduledDep: '2026-03-10T08:00:00+00:00',
          durationMin: 180,
          minTransferMin: 45,
        }),
      ],
    };
    const result = evaluateChain(chain);
    // lastSafeDeparture = flight.actualDep - minTransferMin - taxi duration
    const expected = Date.parse('2026-03-10T08:00:00+00:00') - 45 * 60_000 - 40 * 60_000;
    expect(result.lastSafeDeparture).toBe(expected);
  });

  it('counts distinct contract groups and flags through-protection', () => {
    const chain: Chain = {
      id: 'c7',
      title: 'Mixed contracts',
      legs: [
        leg({
          id: 'l1',
          scheduledDep: '2026-03-10T08:00:00+00:00',
          durationMin: 60,
          contractGroup: 'AIRLINE-X',
        }),
        leg({
          id: 'l2',
          scheduledDep: '2026-03-10T10:00:00+00:00',
          durationMin: 60,
          contractGroup: 'FERRY-Y',
        }),
      ],
    };
    const result = evaluateChain(chain);
    expect(result.contractCount).toBe(2);
    expect(result.throughProtected).toBe(false);
  });

  it('applies delayMin to arrival without affecting the delayed leg itself', () => {
    const chain: Chain = {
      id: 'c8',
      title: 'Delayed leg',
      legs: [
        leg({
          id: 'l1',
          scheduledDep: '2026-03-10T08:00:00+00:00',
          durationMin: 60,
          minTransferMin: 45,
        }),
        leg({
          id: 'l2',
          scheduledDep: '2026-03-10T09:50:00+00:00',
          durationMin: 60,
          minTransferMin: 45,
        }),
      ],
    };
    const delayed = evaluateChain(chain, [{ legId: 'l1', delayMin: 20 }]);
    // l1 arrival pushed 20min later -> readyAt 10:05, l2 dep 09:50 -> slack -15
    expect(delayed.legs[1].slack).toBe(-15);
    expect(delayed.broken).toBe(true);
  });
});
