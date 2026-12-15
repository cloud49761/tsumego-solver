export interface VisibleDisplayRange {
  min: number;
  max: number;
}

/**
 * The display-space intersections the board draws at full size. Corner view
 * shows the bottom-right display quadrant (corner point through the centre,
 * so 19x19 shows 10x10); board rotation decides which internal corner lands
 * there. Full view shows every intersection.
 */
export function getVisibleDisplayRange(boardSize: number, cornerView: boolean): VisibleDisplayRange {
  if (!cornerView) return { min: 0, max: boardSize - 1 };
  return { min: Math.floor(boardSize / 2), max: boardSize - 1 };
}
