export type BoardCornerQuadrant = 'top-right' | 'bottom-right' | 'bottom-left' | 'top-left';

/** Clockwise order the corner view cycles through the board corners. */
export const BOARD_CORNER_QUADRANTS: readonly BoardCornerQuadrant[] = [
  'top-right',
  'bottom-right',
  'bottom-left',
  'top-left',
];

export function nextBoardCornerQuadrant(quadrant: BoardCornerQuadrant): BoardCornerQuadrant {
  const index = BOARD_CORNER_QUADRANTS.indexOf(quadrant);
  return BOARD_CORNER_QUADRANTS[(index + 1) % BOARD_CORNER_QUADRANTS.length]!;
}

export interface VisibleDisplayRange {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/**
 * The display-space intersections the board draws at full size. Corner view
 * shows one quadrant, centre point included (19x19 shows a 10x10 corner);
 * the quadrant cycles top-right -> bottom-right -> bottom-left -> top-left
 * without rotating the board itself. Full view shows every intersection.
 */
export function getVisibleDisplayRange(
  boardSize: number,
  cornerView: boolean,
  quadrant: BoardCornerQuadrant = 'top-right'
): VisibleDisplayRange {
  if (!cornerView) return { xMin: 0, xMax: boardSize - 1, yMin: 0, yMax: boardSize - 1 };
  const mid = Math.floor(boardSize / 2);
  const right = quadrant === 'top-right' || quadrant === 'bottom-right';
  const bottom = quadrant === 'bottom-right' || quadrant === 'bottom-left';
  return {
    xMin: right ? mid : 0,
    xMax: right ? boardSize - 1 : mid,
    yMin: bottom ? mid : 0,
    yMax: bottom ? boardSize - 1 : mid,
  };
}
