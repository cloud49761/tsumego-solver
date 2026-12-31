import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const noop = () => undefined;

// Flipped per-test: the rail grows a Rotate button only in corner view.
const mockCorner = vi.hoisted(() => ({ value: false }));
const mockAnalysis = vi.hoisted(() => ({ value: null as Record<string, unknown> | null }));

vi.mock('../src/store/gameStore', () => ({
  useGameStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      board: Array.from({ length: 19 }, () => Array.from({ length: 19 }, () => null)),
      currentPlayer: 'black',
      tsumegoPlacement: 'off',
      tsumegoHintsVisible: false,
      analysisData: mockAnalysis.value,
      engineStatus: 'ready',
      komi: 6.5,
      settings: { gameRules: 'japanese' },
      regionOfInterest: null,
      isSelectingRegionOfInterest: false,
      cornerBoardView: mockCorner.value,
      boardCornerQuadrant: 'top-right',
      toggleCornerBoardView: noop,
      rotateCornerQuadrant: noop,
      setTsumegoPlacement: noop,
      setTsumegoHintsVisible: noop,
      setCurrentPlayerForSetup: noop,
      solveTsumegoPosition: noop,
      startNewGame: noop,
      resetGame: noop,
      setKomi: noop,
      startSelectRegionOfInterest: noop,
      setRegionOfInterest: noop,
    }),
}));

const { TsumegoToolbar } = await import('../src/components/TsumegoToolbar');

afterEach(() => {
  mockCorner.value = false;
  mockAnalysis.value = null;
});

describe('TsumegoToolbar board-first layout', () => {
  it('shows the setup controls and actions in one permanent panel on desktop', () => {
    const html = renderToStaticMarkup(<TsumegoToolbar />);

    expect(html).toContain('data-tsumego-toolbar="inline"');
    expect(html).toContain('data-tsumego-panel="inline"');
    // The setup controls are on screen without a click.
    expect(html).toContain('Stone placement mode');
    expect(html).toContain('Clear board');
    expect(html).toContain('Limit area');
    expect(html).toContain('aria-label="Who plays next"');

    // Hints and Solve share the panel instead of sitting on a separate rail.
    const panel = html.slice(html.indexOf('data-tsumego-panel="inline"'));
    expect(panel).toContain('aria-label="Tsumego solve actions"');
    expect(panel).toContain('Show hints');
    expect(panel).toContain('Solve');
    // Board view (rotate while in corner mode + corner/full toggle) is grouped
    // with the board-size buttons rather than out at the far right.
    expect(panel).toContain('aria-label="Board view"');
    expect(panel).toContain('aria-label="Show corner board only"');
    expect(html).not.toContain('aria-label="Rotate corner"');

    // The heading is gone; the section keeps its accessible name.
    expect(html).not.toContain('>Tsumego / Problem Setup<');
    expect(html).toContain('aria-label="Tsumego / Problem Setup"');

    // Instruction line, status line and candidate list are gone.
    expect(html).not.toContain('Choose Black, White or Remove');
    expect(html).not.toContain('Compose the position');
    expect(html).not.toContain('Top candidates');
    expect(html).not.toContain('to play</span>');

    // No phone rail, expander, overlay or quick row on the desktop shell.
    expect(html).not.toContain('aria-label="Tsumego quick controls"');
    expect(html).not.toContain('aria-expanded');
    expect(html).not.toContain('Open Tsumego / Problem Setup');
    expect(html).not.toContain('data-tsumego-panel="overlay"');
    expect(html).not.toContain('data-tsumego-quick-actions="true"');
    expect(html).not.toContain('Close and stop placing stones');
  });

  it('reserves the results tray before Solve and keeps the candidate row out', () => {
    const before = renderToStaticMarkup(<TsumegoToolbar />);
    expect(before).toContain('data-tsumego-results-tray="true"');
    expect(before).not.toContain('data-tsumego-results="true"');

    mockAnalysis.value = {
      rootWinRate: 0.52,
      rootScoreLead: 0.6,
      rootVisits: 2000,
      moves: [{ x: 15, y: 1, order: 0, winRate: 0.5, scoreLead: 0.4, visits: 1000 }],
    };
    const after = renderToStaticMarkup(<TsumegoToolbar />);
    expect(after).toContain('data-tsumego-results-tray="true"');
    expect(after).toContain('data-tsumego-results="true"');
    expect(after).toContain('Best move');
    expect(after).not.toContain('Top candidates');
    expect(after).not.toContain('Top candidate moves');
  });

  it('hides the slim-rail hints toggle on phones', () => {
    mockCorner.value = false;
    const html = renderToStaticMarkup(<TsumegoToolbar isMobile />);

    expect(html).toContain('data-tsumego-toolbar="collapsed"');
    expect(html).toContain('Solve');
    expect(html).toContain('>Tsumego setup<');
    expect(html).toContain('flex-nowrap');
    expect(html).not.toContain('Show hints');
    expect(html).not.toContain('Hide hints');
  });

  it('puts place, limit and clear quick actions on the phone rail', () => {
    mockCorner.value = false;
    const html = renderToStaticMarkup(<TsumegoToolbar isMobile />);

    expect(html).toContain('data-tsumego-quick-actions="true"');
    expect(html).toContain('aria-label="Place black stones"');
    expect(html).toContain('aria-label="Place white stones"');
    expect(html).toContain('aria-label="Drag a rectangle on the board to limit the engine to that area"');
    expect(html).toContain('aria-label="Clear board"');
    expect(html).toContain('>Limit<');
    expect(html).toContain('>Clear<');
  });

  it('offers Rotate corner only while corner view is on, with a way back to full board', () => {
    mockCorner.value = true;
    const html = renderToStaticMarkup(<TsumegoToolbar isMobile />);

    expect(html).toContain('aria-label="Rotate corner"');
    expect(html).toContain('aria-label="Show full board"');
    expect(html).toContain('aria-pressed="true"');
  });
});
