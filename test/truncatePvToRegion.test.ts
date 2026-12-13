import { describe, expect, it } from 'vitest';
import { truncatePvToRegion } from '../src/store/gameTree';
import type { CandidateMove, RegionOfInterest } from '../src/types';

// Bottom-right 3x3 on a 9x9 board (x/y are zero-based from the top-left).
const ROI: RegionOfInterest = { xMin: 6, xMax: 8, yMin: 6, yMax: 8 };

const candidate = (pv: string[]): CandidateMove => ({
  x: 7,
  y: 7,
  winRate: 0.6,
  scoreLead: 2,
  visits: 10,
  pointsLost: 0,
  order: 0,
  pv,
  pvVisits: pv.map((_, i) => 10 - i),
  pvEdgeVisits: pv.map((_, i) => 10 - i),
});

describe('truncatePvToRegion', () => {
  it('cuts the line at the first move outside the region, visits included', () => {
    // A9 = (0,0) is outside; H3 = (7,6) and pass are inside/allowed before it.
    const move = candidate(['H3', 'pass', 'A9', 'H3']);
    const truncated = truncatePvToRegion(move, ROI, 9);

    expect(truncated.pv).toEqual(['H3', 'pass']);
    expect(truncated.pvVisits).toEqual([10, 9]);
    expect(truncated.pvEdgeVisits).toEqual([10, 9]);
  });

  it('leaves a fully-inside line untouched (same object)', () => {
    const move = candidate(['H3', 'G3', 'pass']);
    expect(truncatePvToRegion(move, ROI, 9)).toBe(move);
  });

  it('leaves a move with no PV untouched', () => {
    const move = candidate([]);
    expect(truncatePvToRegion(move, ROI, 9)).toBe(move);
  });
});
