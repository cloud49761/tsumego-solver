import { describe, expect, it } from 'vitest';
import { getVisibleDisplayRange } from '../src/utils/boardView';
import { useGameStore } from '../src/store/gameStore';

describe('corner board view range', () => {
  it('shows the whole board in full view', () => {
    expect(getVisibleDisplayRange(19, false)).toEqual({ min: 0, max: 18 });
    expect(getVisibleDisplayRange(9, false)).toEqual({ min: 0, max: 8 });
  });

  it('shows the centre-through-corner quadrant in corner view', () => {
    expect(getVisibleDisplayRange(19, true)).toEqual({ min: 9, max: 18 });
    expect(getVisibleDisplayRange(13, true)).toEqual({ min: 6, max: 12 });
    expect(getVisibleDisplayRange(9, true)).toEqual({ min: 4, max: 8 });
    expect(getVisibleDisplayRange(18, true)).toEqual({ min: 9, max: 17 });
  });
});

describe('cornerBoardView store toggle', () => {
  it('flips between full and corner view', () => {
    useGameStore.setState({ cornerBoardView: false });
    expect(useGameStore.getState().cornerBoardView).toBe(false);

    useGameStore.getState().toggleCornerBoardView();
    expect(useGameStore.getState().cornerBoardView).toBe(true);

    useGameStore.getState().toggleCornerBoardView();
    expect(useGameStore.getState().cornerBoardView).toBe(false);
  });
});
