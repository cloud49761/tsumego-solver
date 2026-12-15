import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const noop = () => undefined;

vi.mock('../src/store/gameStore', () => ({
  useGameStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      board: Array.from({ length: 19 }, () => Array.from({ length: 19 }, () => null)),
      currentPlayer: 'black',
      tsumegoPlacement: 'off',
      tsumegoHintsVisible: false,
      analysisData: null,
      engineStatus: 'ready',
      komi: 6.5,
      settings: { gameRules: 'japanese' },
      regionOfInterest: null,
      isSelectingRegionOfInterest: false,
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

describe('TsumegoToolbar board-first layout', () => {
  it('starts with a slim rail and keeps full setup in a closed overlay', () => {
    const html = renderToStaticMarkup(<TsumegoToolbar />);

    expect(html).toContain('data-tsumego-toolbar="collapsed"');
    expect(html).toContain('Open Tsumego / Problem Setup');
    expect(html).toContain('>Tsumego setup<');
    expect(html).toContain('Show hints');
    expect(html).toContain('Solve');

    expect(html).not.toContain('data-tsumego-quick-actions="true"');

    // The board keeps its space until the reversible setup overlay is opened.
    expect(html).not.toContain('data-tsumego-panel="overlay"');
    expect(html).not.toContain('Stone placement mode');
    expect(html).not.toContain('Clear board');
    expect(html).not.toContain('Limit area');
  });

  it('hides the slim-rail hints toggle on phones', () => {
    const html = renderToStaticMarkup(<TsumegoToolbar isMobile />);

    expect(html).toContain('data-tsumego-toolbar="collapsed"');
    expect(html).toContain('Solve');
    expect(html).toContain('>Tsumego setup<');
    expect(html).toContain('flex-nowrap');
    expect(html).not.toContain('Show hints');
    expect(html).not.toContain('Hide hints');
  });

  it('puts place, limit and clear quick actions on the phone rail', () => {
    const html = renderToStaticMarkup(<TsumegoToolbar isMobile />);

    expect(html).toContain('data-tsumego-quick-actions="true"');
    expect(html).toContain('aria-label="Place black stones"');
    expect(html).toContain('aria-label="Place white stones"');
    expect(html).toContain('aria-label="Drag a rectangle on the board to limit the engine to that area"');
    expect(html).toContain('aria-label="Clear board"');
    expect(html).toContain('>Limit<');
    expect(html).toContain('>Clear<');
  });
});
