import React from 'react';
import {
  FaBrain,
  FaChevronDown,
  FaCompress,
  FaCropAlt,
  FaEraser,
  FaExpand,
  FaEye,
  FaEyeSlash,
  FaPlay,
  FaSyncAlt,
  FaTimes,
  FaTrash,
} from 'react-icons/fa';
import { shallow } from 'zustand/shallow';
import { useGameStore } from '../store/gameStore';
import type { BoardSize, Player, TsumegoPlacementMode } from '../types';
import { formatBoardMoveLabel } from '../lib/gtp';
import {
  formatCandidateScore,
  formatCandidateVisits,
  formatCandidateWinRate,
} from '../utils/candidateMoveFormat';
import { formatReadableScoreLead } from '../utils/analysisSummary';

const BOARD_SIZE_OPTIONS: Array<{ size: BoardSize; label: string }> = [
  { size: 9, label: '9×9' },
  { size: 13, label: '13×13' },
  { size: 19, label: '19×19' },
];

const placementButtonClass = (active: boolean) =>
  [
    'inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors touch-manipulation',
    active
      ? 'border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]'
      : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] not-disabled:hover:bg-[var(--ui-surface-2)] not-disabled:hover:text-[var(--ui-text)]',
  ].join(' ');

const plainButtonClass =
  'inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 text-xs font-semibold text-[var(--ui-text-muted)] transition-colors not-disabled:hover:bg-[var(--ui-surface-2)] not-disabled:hover:text-[var(--ui-text)] touch-manipulation disabled:cursor-not-allowed disabled:opacity-50';

const StoneGlyph: React.FC<{ color: 'black' | 'white' }> = ({ color }) => (
  <span
    aria-hidden="true"
    className={[
      'inline-block h-3 w-3 rounded-full border',
      color === 'black'
        ? 'border-black bg-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]'
        : 'border-slate-400 bg-white shadow-[inset_0_-1px_1px_rgba(0,0,0,0.15)]',
    ].join(' ')}
  />
);

const PlayerGlyph: React.FC<{ player: Player }> = ({ player }) => <StoneGlyph color={player} />;

export const TsumegoToolbar: React.FC<{ isMobile?: boolean }> = ({ isMobile = false }) => {
  const {
    board,
    currentPlayer,
    tsumegoPlacement,
    tsumegoHintsVisible,
    analysisData,
    engineStatus,
    komi,
    gameRules,
    regionOfInterest,
    isSelectingRegionOfInterest,
    cornerBoardView,
    toggleCornerBoardView,
    rotateCornerQuadrant,
    setTsumegoPlacement,
    setTsumegoHintsVisible,
    setCurrentPlayerForSetup,
    solveTsumegoPosition,
    startNewGame,
    resetGame,
    setKomi,
    startSelectRegionOfInterest,
    setRegionOfInterest,
  } = useGameStore(
    (state) => ({
      board: state.board,
      currentPlayer: state.currentPlayer,
      tsumegoPlacement: state.tsumegoPlacement,
      tsumegoHintsVisible: state.tsumegoHintsVisible,
      analysisData: state.analysisData,
      engineStatus: state.engineStatus,
      komi: state.komi,
      gameRules: state.settings.gameRules,
      regionOfInterest: state.regionOfInterest,
      isSelectingRegionOfInterest: state.isSelectingRegionOfInterest,
      cornerBoardView: state.cornerBoardView,
      toggleCornerBoardView: state.toggleCornerBoardView,
      rotateCornerQuadrant: state.rotateCornerQuadrant,
      setTsumegoPlacement: state.setTsumegoPlacement,
      setTsumegoHintsVisible: state.setTsumegoHintsVisible,
      setCurrentPlayerForSetup: state.setCurrentPlayerForSetup,
      solveTsumegoPosition: state.solveTsumegoPosition,
      startNewGame: state.startNewGame,
      resetGame: state.resetGame,
      setKomi: state.setKomi,
      startSelectRegionOfInterest: state.startSelectRegionOfInterest,
      setRegionOfInterest: state.setRegionOfInterest,
    }),
    shallow
  );

  // Board first on phones: a slim rail, the quick-actions row and a reversible
  // overlay with the full setup. Desktop shows that full setup in a permanent
  // in-flow panel above the board instead -- always reachable without a click,
  // and it pushes the board down rather than floating over the stones.
  const [expanded, setExpanded] = React.useState(false);
  const [solving, setSolving] = React.useState(false);
  const [solveError, setSolveError] = React.useState<string | null>(null);
  // The analysis that was on screen when Solve was pressed. The search streams
  // progress long before the promise settles, so the first fresh result clears
  // the busy state instead of leaving the button saying "Solving…" after the
  // numbers have already arrived.
  const analysisBeforeSolveRef = React.useRef<typeof analysisData>(null);

  React.useEffect(() => {
    if (!solving) return;
    if (analysisData && analysisData !== analysisBeforeSolveRef.current) {
      setSolving(false);
    }
  }, [analysisData, solving]);

  const boardSize = board.length;
  const placementActive = tsumegoPlacement !== 'off';
  const stoneCount = React.useMemo(
    () => board.reduce((total, row) => total + row.reduce((count, cell) => count + (cell ? 1 : 0), 0), 0),
    [board]
  );

  const analysis = analysisData;
  const bestMove = React.useMemo(() => {
    const moves = analysis?.moves ?? [];
    if (moves.length === 0) return null;
    return [...moves].sort((a, b) => a.order - b.order)[0] ?? null;
  }, [analysis]);
  const topCandidates = React.useMemo(
    () => (analysis?.moves ?? []).slice().sort((a, b) => a.order - b.order).slice(0, 5),
    [analysis]
  );

  const regionLabel = React.useMemo(() => {
    if (!regionOfInterest) return null;
    const from = formatBoardMoveLabel({ x: regionOfInterest.xMin, y: regionOfInterest.yMin }, boardSize);
    const to = formatBoardMoveLabel({ x: regionOfInterest.xMax, y: regionOfInterest.yMax }, boardSize);
    return `${from}–${to}`;
  }, [boardSize, regionOfInterest]);

  const beginAreaSelection = () => {
    // Region selection is a drag gesture on the board; stop placing stones so
    // the press starts a rectangle instead of a setup stone.
    setTsumegoPlacement('off');
    setSolveError(null);
    startSelectRegionOfInterest();
  };

  const clearArea = () => {
    setRegionOfInterest(null);
    setSolveError(null);
  };

  const closeToolbar = React.useCallback(() => {
    setTsumegoPlacement('off');
    setExpanded(false);
  }, [setTsumegoPlacement]);

  const choosePlacement = (mode: TsumegoPlacementMode) => {
    setSolveError(null);
    // Clicking the active mode again stops placement, so a click on the board
    // can go back to normal play without hunting for a separate Off button.
    setTsumegoPlacement(tsumegoPlacement === mode ? 'off' : mode);
  };

  const handleClearBoard = () => {
    const placement = tsumegoPlacement;
    const previousKomi = komi;
    resetGame();
    if (previousKomi !== 6.5) setKomi(previousKomi);
    // resetGame is a fresh game and turns placement off; the toolbar is still
    // here, so keep the tool the player had chosen active.
    if (placement !== 'off') setTsumegoPlacement(placement);
    setSolveError(null);
  };

  const handleBoardSize = (size: BoardSize) => {
    if (size === boardSize) return;
    const placement = tsumegoPlacement;
    startNewGame({ komi, rules: gameRules, boardSize: size, handicap: 0 });
    if (placement !== 'off') setTsumegoPlacement(placement);
    setSolveError(null);
  };

  const handleSolve = async () => {
    // Solving is a read-only step: stop placing so the next board click can
    // play the suggested move / explore the solution instead of overwriting it.
    setTsumegoPlacement('off');
    analysisBeforeSolveRef.current = analysisData;
    setSolving(true);
    setSolveError(null);
    try {
      await solveTsumegoPosition();
    } catch (error) {
      setSolveError(error instanceof Error ? error.message : 'The engine could not analyze this position.');
    } finally {
      setSolving(false);
    }
  };

  const sideToMoveWinRate =
    typeof analysis?.rootWinRate === 'number'
      ? currentPlayer === 'black'
        ? analysis.rootWinRate
        : 1 - analysis.rootWinRate
      : null;
  const sideToMoveLabel = currentPlayer === 'black' ? 'Black' : 'White';
  const solverBusy = solving || engineStatus === 'loading';

  return (
    <div
      className="relative w-full shrink-0 px-1 pb-1"
      data-tsumego-toolbar={isMobile ? (expanded ? 'expanded' : 'collapsed') : 'inline'}
    >
      {/* Phones keep a slim in-flow rail: the setup expander, corner view and
          Solve on one row. Desktop has no rail -- its actions sit at the end
          of the permanent panel below, so nothing is hidden behind a click. */}
      {/* Phones keep the rail on one row: the toggle label truncates instead
          of wrapping Solve underneath when the PLACING badge appears. */}
      {isMobile && (
      <div className={`flex shrink-0 items-center gap-1.5 ${isMobile ? 'flex-nowrap' : 'flex-wrap'}`} role="group" aria-label="Tsumego quick controls">
        <button
          type="button"
          className={`${plainButtonClass} mr-auto min-w-0`}
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          title={expanded ? 'Close Tsumego / Problem Setup' : 'Open Tsumego / Problem Setup'}
        >
          <FaBrain aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 truncate">Tsumego setup</span>
          <FaChevronDown aria-hidden="true" className={`shrink-0 ${expanded ? 'rotate-180 opacity-70' : 'opacity-70'}`} />
          {placementActive && (
            <span className="shrink-0 rounded bg-[var(--ui-accent-soft)] px-1.5 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-[var(--ui-accent)]">
              placing
            </span>
          )}
        </button>

        {/* Corner view shows one quadrant, enlarged, board upright. Rotate
            cycles the quadrant: top-right -> bottom-right -> bottom-left ->
            top-left. It only earns rail width while corner view is on. */}
        {cornerBoardView && (
          <button
            type="button"
            className={`${plainButtonClass} min-w-9 justify-center px-0`}
            onClick={rotateCornerQuadrant}
            aria-label="Rotate corner"
            title="Rotate corner"
          >
            <FaSyncAlt aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className={`${placementButtonClass(cornerBoardView)} min-w-9 justify-center px-0`}
          aria-pressed={cornerBoardView}
          onClick={toggleCornerBoardView}
          aria-label={cornerBoardView ? 'Show full board' : 'Show corner board only'}
          title={cornerBoardView ? 'Show full board' : 'Show corner board only'}
        >
          {cornerBoardView ? <FaCompress aria-hidden="true" /> : <FaExpand aria-hidden="true" />}
        </button>

        <button
          type="button"
          className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-md border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 text-xs font-bold text-[var(--ui-accent-contrast)] transition-opacity not-disabled:hover:brightness-110 touch-manipulation disabled:cursor-wait disabled:opacity-70"
          onClick={() => void handleSolve()}
          disabled={solverBusy}
          title="Run KataGo on this custom position"
        >
          <FaPlay aria-hidden="true" className="shrink-0" />
          <span>{solverBusy ? 'Solving…' : 'Solve'}</span>
        </button>
      </div>
      )}

      {/* Mobile quick row in the match strip's old place: the placement and
          limit/clear actions a phone reaches for most, without opening the
          setup panel. Compact labels keep all four on one row; the full
          names live in aria-label/title and in the expanded panel. */}
      {isMobile && (
        <div className="mt-1 flex shrink-0 items-center gap-1.5" role="group" aria-label="Tsumego quick actions" data-tsumego-quick-actions="true">
          {(['black', 'white'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`${placementButtonClass(tsumegoPlacement === mode)} min-w-0 flex-1 justify-center`}
              aria-pressed={tsumegoPlacement === mode}
              aria-label={`Place ${mode} stones`}
              onClick={() => choosePlacement(mode)}
              title={`Place ${mode} stones; click again to stop placing`}
            >
              <StoneGlyph color={mode} />
              <span>{mode === 'black' ? 'B' : 'W'}</span>
            </button>
          ))}
          <button
            type="button"
            className={`${placementButtonClass(isSelectingRegionOfInterest || !!regionOfInterest)} min-w-0 flex-1 justify-center`}
            aria-pressed={isSelectingRegionOfInterest}
            aria-label="Drag a rectangle on the board to limit the engine to that area"
            onClick={beginAreaSelection}
            title="Drag a rectangle on the board to limit the engine to that area"
          >
            <FaCropAlt aria-hidden="true" />
            <span>{isSelectingRegionOfInterest ? 'Drag…' : regionLabel ?? 'Limit'}</span>
          </button>
          <button
            type="button"
            className={`${plainButtonClass} min-w-0 flex-1 justify-center`}
            aria-label="Clear board"
            onClick={handleClearBoard}
            title="Clear all stones and start an empty board"
          >
            <FaTrash aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      )}

      {solveError && (
        <div className="mt-1 rounded border border-[var(--ui-danger,var(--ui-warning))] bg-[var(--ui-surface-2)] px-2 py-1 text-[0.6875rem] text-[var(--ui-warning)]" role="alert">
          {solveError}
        </div>
      )}

      {(isMobile ? expanded : true) && (
        <section
          className={
            isMobile
              ? 'absolute inset-x-0 top-full z-50 mt-1 max-h-[60vh] overflow-y-auto rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-1.5 shadow-2xl'
              : 'mt-1 rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-1.5'
          }
          aria-label="Tsumego / Problem Setup"
          data-tsumego-panel={isMobile ? 'overlay' : 'inline'}
        >
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Stone placement mode">
          <span className="text-[0.625rem] font-semibold uppercase tracking-wide text-[var(--ui-text-muted)]">Place</span>
          {(['black', 'white', 'remove'] as const).map((mode) => {
            const active = tsumegoPlacement === mode;
            return (
              <button
                key={mode}
                type="button"
                className={placementButtonClass(active)}
                aria-pressed={active}
                onClick={() => choosePlacement(mode)}
                title={
                  mode === 'remove'
                    ? 'Remove the stone under the next click'
                    : `Place ${mode} stones; click again to stop placing`
                }
              >
                {mode === 'black' ? <StoneGlyph color="black" /> : mode === 'white' ? <StoneGlyph color="white" /> : <FaEraser aria-hidden="true" />}
                <span>{mode === 'remove' ? 'Remove' : mode === 'black' ? 'Black' : 'White'}</span>
              </button>
            );
          })}
        </div>

        <span className="mx-1 hidden h-6 w-px bg-[var(--ui-border)] sm:inline-block" aria-hidden="true" />

        <button type="button" className={plainButtonClass} onClick={handleClearBoard} title="Clear all stones and start an empty board">
          <FaTrash aria-hidden="true" />
          <span>Clear board</span>
        </button>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Board size">
          <span className="text-[0.625rem] font-semibold uppercase tracking-wide text-[var(--ui-text-muted)]">Board</span>
          {BOARD_SIZE_OPTIONS.map(({ size, label }) => (
            <button
              key={size}
              type="button"
              className={placementButtonClass(boardSize === size)}
              aria-pressed={boardSize === size}
              onClick={() => handleBoardSize(size)}
              title={`Start an empty ${label} board`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Engine area">
          <span className="text-[0.625rem] font-semibold uppercase tracking-wide text-[var(--ui-text-muted)]">Area</span>
          <button
            type="button"
            className={placementButtonClass(isSelectingRegionOfInterest || !!regionOfInterest)}
            aria-pressed={isSelectingRegionOfInterest}
            onClick={beginAreaSelection}
            title="Drag a rectangle on the board to limit the engine to that area"
          >
            <FaCropAlt aria-hidden="true" />
            <span>{isSelectingRegionOfInterest ? 'Drag on board…' : regionLabel ?? 'Limit area'}</span>
          </button>
          {regionOfInterest && (
            <button
              type="button"
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-2)] hover:text-[var(--ui-text)] touch-manipulation"
              onClick={clearArea}
              aria-label="Remove the area limit"
              title="Remove the area limit"
            >
              <FaTimes aria-hidden="true" />
            </button>
          )}
        </div>

        <span className="mx-1 hidden h-6 w-px bg-[var(--ui-border)] sm:inline-block" aria-hidden="true" />

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Who plays next">
          <span className="text-[0.625rem] font-semibold uppercase tracking-wide text-[var(--ui-text-muted)]">To play</span>
          {(['black', 'white'] as const).map((player) => (
            <button
              key={player}
              type="button"
              className={placementButtonClass(currentPlayer === player)}
              aria-pressed={currentPlayer === player}
              onClick={() => setCurrentPlayerForSetup(player)}
              title={`Evaluate this position with ${player} to play`}
            >
              <PlayerGlyph player={player} />
              <span>{player === 'black' ? 'Black' : 'White'}</span>
            </button>
          ))}
        </div>

        {/* Desktop: the actions that used to sit on a rail above the panel fill
            the free right-hand end of the same row, pushed right by ml-auto
            and wrapping onto the next line only when the column gets narrow. */}
        {!isMobile && (
          <>
            <span className="mx-1 hidden h-6 w-px bg-[var(--ui-border)] sm:inline-block" aria-hidden="true" />
            <div className="ml-auto flex flex-wrap items-center gap-1" role="group" aria-label="Tsumego solve and board view">
              <button
                type="button"
                className={placementButtonClass(tsumegoHintsVisible)}
                aria-pressed={tsumegoHintsVisible}
                onClick={() => setTsumegoHintsVisible(!tsumegoHintsVisible)}
                disabled={!analysis}
                title={
                  analysis
                    ? tsumegoHintsVisible
                      ? 'Hide the solved candidate marks on the board'
                      : 'Show the solved candidate marks on the board'
                    : 'Solve the position first'
                }
              >
                {tsumegoHintsVisible ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                <span>{tsumegoHintsVisible ? 'Hide hints' : 'Show hints'}</span>
              </button>
              {cornerBoardView && (
                <button
                  type="button"
                  className={`${plainButtonClass} min-w-9 justify-center px-0`}
                  onClick={rotateCornerQuadrant}
                  aria-label="Rotate corner"
                  title="Rotate corner"
                >
                  <FaSyncAlt aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className={`${placementButtonClass(cornerBoardView)} min-w-9 justify-center px-0`}
                aria-pressed={cornerBoardView}
                onClick={toggleCornerBoardView}
                aria-label={cornerBoardView ? 'Show full board' : 'Show corner board only'}
                title={cornerBoardView ? 'Show full board' : 'Show corner board only'}
              >
                {cornerBoardView ? <FaCompress aria-hidden="true" /> : <FaExpand aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-md border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 text-xs font-bold text-[var(--ui-accent-contrast)] transition-opacity not-disabled:hover:brightness-110 touch-manipulation disabled:cursor-wait disabled:opacity-70"
                onClick={() => void handleSolve()}
                disabled={solverBusy}
                title="Run KataGo on this custom position"
              >
                <FaPlay aria-hidden="true" className="shrink-0" />
                <span>{solverBusy ? 'Solving…' : 'Solve'}</span>
              </button>
            </div>
          </>
        )}

        {/* Phones only: their rail has no hints toggle and the overlay needs
            its own close affordance. Desktop renders hints and Solve in the
            same row of the permanent panel above. */}
        {isMobile && (
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              className={placementButtonClass(tsumegoHintsVisible)}
              aria-pressed={tsumegoHintsVisible}
              onClick={() => setTsumegoHintsVisible(!tsumegoHintsVisible)}
              disabled={!analysis}
              title={
                analysis
                  ? tsumegoHintsVisible
                    ? 'Hide the solved candidate marks on the board'
                    : 'Show the solved candidate marks on the board'
                  : 'Solve the position first'
              }
            >
              {tsumegoHintsVisible ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
              <span>{tsumegoHintsVisible ? 'Hide hints' : 'Show hints'}</span>
            </button>
            <button
              type="button"
              className="inline-flex min-h-9 items-center gap-2 rounded-md border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-3 text-xs font-bold text-[var(--ui-accent-contrast)] transition-opacity not-disabled:hover:brightness-110 touch-manipulation disabled:cursor-wait disabled:opacity-70"
              onClick={() => void handleSolve()}
              disabled={solverBusy}
              title="Run KataGo on this custom position"
            >
              <FaPlay aria-hidden="true" />
              <span>{solverBusy ? 'Solving…' : 'Solve'}</span>
            </button>
            <button
              type="button"
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-muted)] transition-colors hover:bg-[var(--ui-surface-2)] hover:text-[var(--ui-text)] touch-manipulation"
              onClick={closeToolbar}
              aria-label="Close and stop placing stones"
              title="Close and stop placing stones"
            >
              <FaTimes aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6875rem] text-[var(--ui-text-muted)]">
        <span>
          {isSelectingRegionOfInterest
            ? 'Drag a rectangle on the board to limit where the engine may play. Press Esc to cancel.'
            : placementActive
              ? `Click intersections to ${tsumegoPlacement === 'remove' ? 'clear stones' : `place ${tsumegoPlacement} stones`}. Clicking the active stone button again stops placing.`
              : 'Choose Black, White or Remove, then click the board to compose the problem.'}
        </span>
        <span className="font-mono text-[var(--ui-text)]">{stoneCount} stones · {boardSize}×{boardSize}</span>
        {regionLabel && <span>Engine area {regionLabel}</span>}
        <span>{sideToMoveLabel} to play</span>
      </div>

      {analysis ? (
        <div className="mt-1.5 space-y-1.5" data-tsumego-results="true">
          <div className="flex flex-wrap items-center gap-2 text-[0.6875rem]">
            <span className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1">
              <span className="text-[var(--ui-text-muted)]">Best move </span>
              <strong className="font-mono text-sm text-[var(--ui-text)]">
                {bestMove ? formatBoardMoveLabel(bestMove, boardSize) : '—'}
              </strong>
            </span>
            <span className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1">
              <span className="text-[var(--ui-text-muted)]">{sideToMoveLabel} win </span>
              <strong className="text-[var(--ui-text)]">{formatCandidateWinRate(sideToMoveWinRate ?? undefined)}</strong>
              <span className="text-[var(--ui-text-muted)]"> · Black {formatCandidateWinRate(analysis.rootWinRate)}</span>
            </span>
            <span className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1">
              <span className="text-[var(--ui-text-muted)]">Score lead </span>
              <strong className="text-[var(--ui-text)]">{formatReadableScoreLead(analysis.rootScoreLead)}</strong>
            </span>
            <span className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-1">
              <span className="text-[var(--ui-text-muted)]">Visits </span>
              <strong className="text-[var(--ui-text)]">{formatCandidateVisits(analysis.rootVisits)}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" aria-label="Top candidate moves">
            <span className="text-[0.625rem] font-semibold uppercase tracking-wide text-[var(--ui-text-muted)]">Top candidates</span>
            {topCandidates.map((move, index) => (
              <span
                key={`${move.x},${move.y},${index}`}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] px-2 py-0.5 font-mono text-[0.6875rem] text-[var(--ui-text)]"
                title={`${move.visits} visits, Black win rate ${formatCandidateWinRate(move.winRate)}, score ${formatCandidateScore(move.scoreLead)}`}
              >
                <span className="text-[var(--ui-accent)]">#{index + 1}</span>
                <strong>{formatBoardMoveLabel(move, boardSize)}</strong>
                <span className="text-[var(--ui-text-muted)]">B {formatCandidateWinRate(move.winRate)}</span>
                <span className="text-[var(--ui-text-muted)]">{formatCandidateScore(move.scoreLead)}</span>
              </span>
            ))}
            {topCandidates.length === 0 && <span className="text-[0.6875rem] text-[var(--ui-text-muted)]">No candidate moves returned.</span>}
            <span className="text-[0.625rem] text-[var(--ui-text-muted)]">
              {tsumegoHintsVisible ? 'Shown as labelled circles on the board.' : 'Use Show hints to draw them on the board.'}
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-1 text-[0.6875rem] text-[var(--ui-text-muted)]">
          {isMobile ? '' : 'Compose the position, choose who plays next, then press Solve.'}
        </div>
      )}
        </section>
      )}
    </div>
  );
};

TsumegoToolbar.displayName = 'TsumegoToolbar';
