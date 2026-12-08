/* @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  render as renderBase,
  screen,
  fireEvent,
  cleanup,
  act,
} from '@testing-library/react';

import ReelCard from '../components/ReelCard.jsx';
import AppProvider from '../context/AppProvider.jsx';

function render(ui) {
  return renderBase(<AppProvider>{ui}</AppProvider>);
}

const reel = {
  _id: 'test-reel',
  title: 'Simulated playback test',
  playerTag: 'Himass',
  stage: 'Day 1',
  videoUrl: '/videos/demo-01.mp4',
  sourceUrl: 'https://example.com/',
  fps: 60,
  verticalRecoilDeg: 0.42,
  syncOffsetMs: 12,
  regionalVariance: 0.08,
  verificationStatus: 'simulated',
};

let observerCallback;
let observe;
let disconnect;
let play;
let pause;

beforeEach(() => {
  observe = vi.fn();
  disconnect = vi.fn();

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback) {
        observerCallback = callback;
      }

      observe = observe;
      disconnect = disconnect;
    }
  );

  play = vi.spyOn(
    HTMLMediaElement.prototype,
    'play'
  ).mockResolvedValue(undefined);

  pause = vi.spyOn(
    HTMLMediaElement.prototype,
    'pause'
  ).mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ReelCard playback', () => {
  it('renders telemetry and provenance', () => {
    render(<ReelCard reel={reel} />);

    expect(screen.getByText('NOMINAL'))
      .toBeInTheDocument();

    expect(screen.getByText('Telemetry: simulated'))
      .toBeInTheDocument();

    expect(screen.getByText('60 FPS'))
      .toBeInTheDocument();
  });

  it('observes the reel after mounting', () => {
    render(<ReelCard reel={reel} />);

    expect(observe).toHaveBeenCalled();
  });

  it('plays when visibility reaches 75 percent', async () => {
    render(<ReelCard reel={reel} />);

    await act(async () => {
      observerCallback([{
        isIntersecting: true,
        intersectionRatio: 0.75,
      }]);
    });

    expect(play).toHaveBeenCalled();
  });

  it('pauses below the visibility threshold', () => {
    render(<ReelCard reel={reel} />);

    act(() => {
      observerCallback([{
        isIntersecting: true,
        intersectionRatio: 0.5,
      }]);
    });

    expect(pause).toHaveBeenCalled();
  });

  it('disconnects the observer on unmount', () => {
    const { unmount } = render(
      <ReelCard reel={reel} />
    );

    unmount();

    expect(disconnect).toHaveBeenCalled();
    expect(pause).toHaveBeenCalled();
  });

  it('pauses when the browser tab is hidden', () => {
    render(<ReelCard reel={reel} />);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(pause).toHaveBeenCalled();
  });

  it('provides accessible mute controls', () => {
    render(<ReelCard reel={reel} />);

    const button = screen.getByRole('button', {
      name: 'Mute video',
    });

    expect(button).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    fireEvent.click(button);

    expect(button).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('handles rejected playback promises', async () => {
    play.mockRejectedValueOnce(
      new Error('Autoplay blocked')
    );

    render(<ReelCard reel={reel} />);

    await act(async () => {
      observerCallback([{
        isIntersecting: true,
        intersectionRatio: 1,
      }]);
    });

    expect(
      screen.getByText(
        'Playback unavailable. Press Play to retry.'
      )
    ).toBeInTheDocument();
  });

  it('handles unavailable videos', () => {
    render(
      <ReelCard reel={{ ...reel, videoUrl: null }} />
    );

    expect(
      screen.getByText('Original video unavailable')
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: 'Play video',
      })
    ).not.toBeInTheDocument();
  });
});
