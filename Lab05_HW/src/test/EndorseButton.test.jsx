/* @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';

import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup,
} from '@testing-library/react';

import EndorseButton from '../components/EndorseButton.jsx';
import useEndorsement from '../hooks/useEndorsement.js';

vi.mock('../hooks/useEndorsement.js', () => ({
  default: vi.fn(),
}));

const endorse = vi.fn();

function setup(overrides = {}) {
  vi.mocked(useEndorsement).mockReturnValue({
    pending: false,
    endorsed: false,
    message: '',
    error: false,
    endorse,
    ...overrides,
  });

  return render(
    <EndorseButton
      reelId="test-reel"
      endorsements={100}
    />
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('EndorseButton', () => {
  it('displays the persisted counter', () => {
    setup();

    expect(
      screen.getByText('100')
    ).toBeInTheDocument();
  });

  it('calls endorsement on click', () => {
    setup();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Endorse',
      })
    );

    expect(endorse).toHaveBeenCalledTimes(1);
  });

  it('disables the button while pending', () => {
    setup({
      pending: true,
    });

    expect(
      screen.getByRole('button', {
        name: 'Submitting...',
      })
    ).toBeDisabled();
  });

  it('disables an already endorsed button', () => {
    setup({
      endorsed: true,
    });

    const button = screen.getByRole('button', {
      name: 'Endorsed',
    });

    expect(button).toBeDisabled();

    expect(button).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('displays duplicate feedback', () => {
    setup({
      endorsed: true,
      message:
        'You have already endorsed this reel.',
    });

    expect(
      screen.getByRole('status')
    ).toHaveTextContent(
      'You have already endorsed this reel.'
    );
  });

  it('allows retry after an error', () => {
    setup({
      error: true,
      message: 'Unable to submit endorsement',
    });

    expect(
      screen.getByRole('status')
    ).toHaveTextContent(
      'Unable to submit endorsement'
    );

    expect(
      screen.getByRole('button', {
        name: 'Endorse',
      })
    ).toBeEnabled();
  });
});
