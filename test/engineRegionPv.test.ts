import { beforeEach, describe, expect, it } from 'vitest';
import { MctsSearch } from '../src/engine/katago/analyzeMcts';
import { setBoardSize } from '../src/engine/katago/fastBoard';
import { hasModel, loadHarnessModel } from './helpers/engineHarness';
import { parseGtpMove } from '../src/lib/gtp';
import type { BoardState, RegionOfInterest } from '../src/types';

// The region limit binds every ply: a solved line's replies stay inside the
// area the user drew, not just the move at the root.
const ROI: RegionOfInterest = { xMin: 6, xMax: 8, yMin: 0, yMax: 2 };
const emptyBoard = (): BoardState => Array.from({ length: 9 }, () => Array(9).fill(null));
const inRegion = (x: number, y: number) => x >= ROI.xMin && x <= ROI.xMax && y >= ROI.yMin && y <= ROI.yMax;

describe.skipIf(!hasModel())('region of interest across the whole principal variation', () => {
  beforeEach(() => setBoardSize(9));

  it('keeps root moves and every continuation move inside the region', async () => {
    const search = await MctsSearch.create({
      model: await loadHarnessModel(), board: emptyBoard(), currentPlayer: 'black',
      moveHistory: [], komi: 7, rules: 'japanese', nnRandomize: false, conservativePass: true,
      ownershipMode: 'none', maxChildren: 32, wideRootNoise: 0, rootSymmetryPruning: false,
      regionOfInterest: ROI,
    });
    await search.run({ visits: 32, maxTimeMs: 30000, batchSize: 2 });
    const analysis = search.getAnalysis({ topK: 10, analysisPvLen: 10 });

    expect(analysis.moves.length).toBeGreaterThan(0);
    let sawContinuation = false;
    for (const move of analysis.moves) {
      if (move.x >= 0) expect(inRegion(move.x, move.y)).toBe(true);
      if ((move.pv?.length ?? 0) > 1) sawContinuation = true;
      for (const vertex of move.pv ?? []) {
        const parsed = parseGtpMove(vertex, 9);
        expect(parsed).not.toBeNull();
        if (parsed?.kind === 'move') expect(inRegion(parsed.x, parsed.y)).toBe(true);
      }
    }
    expect(sawContinuation).toBe(true);
  }, 60000);

  it('still confines the line after re-rooting a tree grown without a region', async () => {
    const model = await loadHarnessModel();
    const board = emptyBoard();
    const search = await MctsSearch.create({
      model, board, currentPlayer: 'black', moveHistory: [], komi: 7, rules: 'japanese',
      nnRandomize: false, conservativePass: true, ownershipMode: 'none', maxChildren: 32,
      wideRootNoise: 0, rootSymmetryPruning: false,
    });
    await search.run({ visits: 32, maxTimeMs: 30000, batchSize: 2 });
    const first = search.getAnalysis({ topK: 5, analysisPvLen: 0 });
    const played = first.moves.find((m) => m.x >= 0 && m.y >= 0);
    expect(played).toBeTruthy();

    const after: BoardState = board.map((row) => row.slice());
    after[played!.y]![played!.x] = 'black';
    const rerooted = await search.reRootToChild({
      move: played!.y * 9 + played!.x, board: after, previousBoard: board,
      currentPlayer: 'white', moveHistory: [{ x: played!.x, y: played!.y, player: 'black' }],
      komi: 7, rules: 'japanese', regionOfInterest: ROI,
    });
    expect(rerooted).toBe(true);

    await search.run({ visits: 32, maxTimeMs: 30000, batchSize: 2 });
    const analysis = search.getAnalysis({ topK: 10, analysisPvLen: 10 });
    for (const move of analysis.moves) {
      if (move.x >= 0) expect(inRegion(move.x, move.y)).toBe(true);
      for (const vertex of move.pv ?? []) {
        const parsed = parseGtpMove(vertex, 9);
        if (parsed?.kind === 'move') expect(inRegion(parsed.x, parsed.y)).toBe(true);
      }
    }
  }, 60000);
});
