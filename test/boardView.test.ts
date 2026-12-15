import { describe, expect, it } from 'vitest';
import { getVisibleDisplayRange, nextBoardCornerQuadrant } from '../src/utils/boardView';
import { useGameStore } from '../src/store/gameStore';

describe('corner board view range', () => {
  it('shows the whole board in full view', () => {
    expect(getVisibleDisplayRange(19, false)).toEqual({ xMin: 0, xMax: 18, yMin: 0, yMax: 18 });
    expect(getVisibleDisplayRange(9, false)).toEqual({ xMin: 0, xMax: 8, yMin: 0, yMax: 8 });
  });

  it('shows the centre-through-corner quadrant for each corner', () => {
    expect(getVisibleDisplayRange(19, true, 'top-right')).toEqual({ xMin: 9, xMax: 18, yMin: 0, yMax: 9 });
    expect(getVisibleDisplayRange(19, true, 'bottom-right')).toEqual({ xMin: 9, xMax: 18, yMin: 9, yMax: 18 });
    expect(getVisibleDisplayRange(19, true, 'bottom-left')).toEqual({ xMin: 0, xMax: 9, yMin: 9, yMax: 18 });
    expect(getVisibleDisplayRange(19, true, 'top-left')).toEqual({ xMin: 0, xMax: 9, yMin: 0, yMax: 9 });
    expect(getVisibleDisplayRange(9, true, 'bottom-left')).toEqual({ xMin: 0, xMax: 4, yMin: 4, yMax: 8 });
  });

  it('cycles top-right -> bottom-right -> bottom-left -> top-left', () => {
    expect(nextBoardCornerQuadrant('top-right')).toBe('bottom-right');
    expect(nextBoardCornerQuadrant('bottom-right')).toBe('bottom-left');
    expect(nextBoardCornerQuadrant('bottom-left')).toBe('top-left');
    expect(nextBoardCornerQuadrant('top-left')).toBe('top-right');
  });
});

describe('cornerBoardView store toggle', () => {
  it('flips between full and corner view and cycles the quadrant', () => {
    useGameStore.setState({ cornerBoardView: false, boardCornerQuadrant: 'top-right' });
    expect(useGameStore.getState().cornerBoardView).toBe(false);

    useGameStore.getState().toggleCornerBoardView();
    expect(useGameStore.getState().cornerBoardView).toBe(true);

    useGameStore.getState().rotateCornerQuadrant();
    expect(useGameStore.getState().boardCornerQuadrant).toBe('bottom-right');
    useGameStore.getState().rotateCornerQuadrant();
    expect(useGameStore.getState().boardCornerQuadrant).toBe('bottom-left');

    useGameStore.getState().toggleCornerBoardView();
    expect(useGameStore.getState().cornerBoardView).toBe(false);
    useGameStore.setState({ boardCornerQuadrant: 'top-right' });
  });
});
