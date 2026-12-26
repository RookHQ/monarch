import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { useRef } from 'react';
import { KEYBOARD_INSET_VAR, useKeyboardInset, type KeyboardInsetMode } from './keyboard-inset.js';

/** A stand-in for `window.visualViewport`: an event target with the fields the hook reads. */
function fakeViewport(height: number) {
  const target = new EventTarget() as EventTarget & {
    height: number;
    offsetTop: number;
    scale: number;
  };
  target.height = height;
  target.offsetTop = 0;
  target.scale = 1;
  return target;
}

function Box({ mode, enabled = true }: { mode: KeyboardInsetMode; enabled?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useKeyboardInset(ref, { mode, enabled });
  return <div ref={ref} data-testid="box" />;
}

const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');
function install(viewport: unknown) {
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
}

afterEach(() => {
  if (original) Object.defineProperty(window, 'visualViewport', original);
  else delete (window as { visualViewport?: unknown }).visualViewport;
  vi.restoreAllMocks();
});

const frame = () =>
  act(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  });

describe('useKeyboardInset', () => {
  it('writes what the keyboard covers and clears it when the keyboard goes', async () => {
    const viewport = fakeViewport(window.innerHeight);
    install(viewport);
    const { getByTestId, unmount } = render(<Box mode="viewport" />);
    const box = getByTestId('box');
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('');
    expect(box).not.toHaveAttribute('data-keyboard');

    viewport.height = window.innerHeight - 300;
    viewport.dispatchEvent(new Event('resize'));
    await frame();
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('300px');
    expect(box).toHaveAttribute('data-keyboard');

    viewport.height = window.innerHeight;
    viewport.dispatchEvent(new Event('resize'));
    await frame();
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('');
    expect(box).not.toHaveAttribute('data-keyboard');
    unmount();
  });

  it('ignores a pinch zoom, which also shrinks the visual viewport', async () => {
    const viewport = fakeViewport(window.innerHeight);
    install(viewport);
    const { getByTestId } = render(<Box mode="viewport" />);
    viewport.height = window.innerHeight / 2;
    viewport.scale = 2;
    viewport.dispatchEvent(new Event('resize'));
    await frame();
    expect(getByTestId('box').style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('');
  });

  it('measures from the element’s own bottom edge, and takes its own move back out', async () => {
    const viewport = fakeViewport(500);
    install(viewport);
    const { getByTestId, rerender } = render(<Box mode="box" enabled={false} />);
    const box = getByTestId('box');
    // The element ends 120px below what is visible.
    let moved = 0;
    vi.spyOn(box, 'getBoundingClientRect').mockImplementation(
      () => ({ bottom: 620 - moved }) as DOMRect,
    );
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('');
    rerender(<Box mode="box" />);
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('120px');

    // `shift`: once the element has moved up by 120px it still reports 120, not 0.
    rerender(<Box mode="shift" />);
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('120px');
    moved = 120;
    viewport.dispatchEvent(new Event('scroll'));
    await frame();
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('120px');
  });

  it('never reads an element further down the page as a covered one', async () => {
    const viewport = fakeViewport(window.innerHeight);
    install(viewport);
    const { getByTestId, rerender } = render(<Box mode="box" enabled={false} />);
    const box = getByTestId('box');
    vi.spyOn(box, 'getBoundingClientRect').mockImplementation(() => ({ bottom: 8800 }) as DOMRect);
    // No keyboard: the element is only below the fold.
    rerender(<Box mode="box" />);
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('');
    // A 300px keyboard covers 300px of it, however far it runs.
    viewport.height = window.innerHeight - 300;
    viewport.dispatchEvent(new Event('resize'));
    await frame();
    expect(box.style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('300px');
  });

  it('does nothing without visualViewport', () => {
    install(null);
    const { getByTestId } = render(<Box mode="viewport" />);
    expect(getByTestId('box').style.getPropertyValue(KEYBOARD_INSET_VAR)).toBe('');
  });
});
