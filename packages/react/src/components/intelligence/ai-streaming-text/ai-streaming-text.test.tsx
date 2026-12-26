import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import { AiStreamingText, completeStreamingMarkdown } from './index.js';

afterEach(() => vi.useRealTimers());

const live = () => document.querySelector('.mn-ai-streaming-text > [role="status"]')!;

describe('completeStreamingMarkdown', () => {
  it('closes open emphasis and code spans, hides partial links and lone delimiters', () => {
    expect(completeStreamingMarkdown('This is **bol')).toBe('This is **bol**');
    expect(completeStreamingMarkdown('An *em and `co')).toBe('An *em and `co`');
    expect(completeStreamingMarkdown('~~gone and **both')).toBe('~~gone and **both**~~');
    expect(completeStreamingMarkdown('See [the docs](https://exa')).toBe('See the docs');
    expect(completeStreamingMarkdown('See [the do')).toBe('See the do');
    expect(completeStreamingMarkdown('Trailing **')).toBe('Trailing ');
    expect(completeStreamingMarkdown('2 * 3 and snake_case')).toBe('2 * 3 and snake_case');
  });

  it('holds back table rows until the delimiter row arrives', () => {
    expect(completeStreamingMarkdown('| a | b |')).toBe('');
    expect(completeStreamingMarkdown('| a | b |\n| -- |')).toBe('');
    expect(completeStreamingMarkdown('| a | b |\n| - | - |\n| 1')).toBe(
      '| a | b |\n| - | - |\n| 1',
    );
  });

  it('leaves an open fence alone', () => {
    expect(completeStreamingMarkdown('```ts\nconst **a')).toBe('```ts\nconst **a');
  });
});

describe('AiStreamingText', () => {
  it('re-renders only the last block as text grows', () => {
    const renderCode = vi.fn(() => undefined);
    const base = '```js\nlet a = 1;\n```\n\nFirst paragraph.\n\nSecond';
    const { rerender } = render(<AiStreamingText text={base} streaming renderCode={renderCode} />);
    const first = screen.getByText('First paragraph.');
    expect(renderCode).toHaveBeenCalledTimes(1);
    rerender(<AiStreamingText text={`${base} grows`} streaming renderCode={renderCode} />);
    rerender(<AiStreamingText text={`${base} grows more.`} streaming renderCode={renderCode} />);
    rerender(
      <AiStreamingText text={`${base} grows more.\n\nThird`} streaming renderCode={renderCode} />,
    );
    expect(renderCode).toHaveBeenCalledTimes(1);
    expect(screen.getByText('First paragraph.')).toBe(first);
    expect(screen.getByText('Third')).toBeInTheDocument();
  });

  it('renders a half-open fence as code with its actions disabled', () => {
    const onApply = vi.fn();
    const { rerender } = render(
      <AiStreamingText
        text={'Here:\n\n```ts\nconst a = 1'}
        streaming
        codeBlockProps={{ onApply }}
      />,
    );
    expect(screen.getByRole('region', { name: 'TypeScript code' })).toHaveTextContent(
      'const a = 1',
    );
    expect(screen.getByRole('button', { name: 'Apply TypeScript code' })).toBeDisabled();
    rerender(
      <AiStreamingText
        text={'Here:\n\n```ts\nconst a = 1\n```'}
        streaming={false}
        codeBlockProps={{ onApply }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Apply TypeScript code' })).toBeEnabled();
  });

  it('shows half-open emphasis and tables without raw syntax', () => {
    const { container, rerender } = render(<AiStreamingText text="Some **bold te" streaming />);
    expect(container.querySelector('strong')).toHaveTextContent('bold te');
    expect(container).not.toHaveTextContent('**');
    rerender(<AiStreamingText text={'Rows:\n\n| Name | Size |'} streaming />);
    expect(container).not.toHaveTextContent('|');
    rerender(<AiStreamingText text={'Rows:\n\n| Name | Size |\n| - | - |\n| A'} streaming />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
  });

  it('shows a caret and aria-busy only while streaming', () => {
    const { container, rerender } = render(<AiStreamingText text="Hello" streaming />);
    const content = container.querySelector('.mn-ai-streaming-text__content')!;
    expect(content).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('p .mn-ai-streaming-text__caret')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    rerender(<AiStreamingText text="Hello" streaming={false} />);
    expect(content).not.toHaveAttribute('aria-busy');
    expect(container.querySelector('.mn-ai-streaming-text__caret')).toBeNull();
  });

  it('announces complete sentences at most once a second, then "Response complete"', () => {
    vi.useFakeTimers();
    const { rerender } = render(<AiStreamingText text="Hello wor" streaming />);
    expect(live()).toBeEmptyDOMElement();
    rerender(<AiStreamingText text="Hello world. Next" streaming />);
    expect(live()).toHaveTextContent(/^Hello world\.$/);
    rerender(<AiStreamingText text="Hello world. Next part. More" streaming />);
    rerender(<AiStreamingText text="Hello world. Next part. More text! Tail" streaming />);
    expect(live()).toHaveTextContent(/^Hello world\.$/);
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(live()).toHaveTextContent(/^Hello world\.$/);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(live()).toHaveTextContent(/^Next part\. More text!$/);
    rerender(
      <AiStreamingText text="Hello world. Next part. More text! Tail end" streaming={false} />,
    );
    expect(live()).toHaveTextContent(/^Next part\. More text!$/);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(live()).toHaveTextContent(/^Tail end Response complete$/);
  });

  it('announces finished paragraphs and speaks code blocks by name', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <AiStreamingText text={'Intro without stop\n\n```js\nx'} streaming />,
    );
    expect(live()).toHaveTextContent(/^Intro without stop$/);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    rerender(
      <AiStreamingText
        text={'Intro without stop\n\n```js\nx\n```\n\nAfter'}
        streaming
        messages={{ codeBlock: 'Code sample' }}
      />,
    );
    expect(live()).toHaveTextContent(/^Code sample$/);
  });

  it('says "Response complete" when the reply finishes, not when this text part closes', () => {
    vi.useFakeTimers();
    const { rerender } = render(<AiStreamingText text="Looking it up." streaming />);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    // The text closes because a tool call started: the reply goes on.
    rerender(<AiStreamingText text="Looking it up." streaming={false} announceComplete={false} />);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(live()).not.toHaveTextContent('Response complete');
    rerender(<AiStreamingText text="Looking it up." streaming={false} announceComplete />);
    expect(live()).toHaveTextContent(/^Response complete$/);
  });

  it('reuses a streaming code block instead of parsing it again', () => {
    const { container, rerender } = render(
      <AiStreamingText text={'```js\nconst a = 1;\n'} streaming />,
    );
    const line = container.querySelector('.mn-ai-code-block__line');
    rerender(<AiStreamingText text={'```js\nconst a = 1;\nconst b = 2;\n'} streaming />);
    expect(container.querySelector('.mn-ai-code-block__line')).toBe(line);
  });

  it('does not announce an answer that was never streaming, or when announce is false', () => {
    const { rerender } = render(<AiStreamingText text="Old answer." streaming={false} />);
    expect(live()).toBeEmptyDOMElement();
    rerender(<AiStreamingText text="Old answer." streaming={false} announce={false} />);
    expect(document.querySelector('[role="status"]')).toBeNull();
  });

  it('has no axe violations while streaming', async () => {
    render(<AiStreamingText text={'## Steps\n\n1. One\n2. Two\n\nNow the **resu'} streaming />);
    await expectNoA11yViolations();
  });

  it('renders on the server', () => {
    const html = renderToString(<AiStreamingText text="Hello **wor" streaming />);
    expect(html).toContain('mn-ai-streaming-text');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('<strong>wor</strong>');
  });
});

describe('AiStreamingText: smooth', () => {
  const content = () => document.querySelector('.mn-ai-streaming-text__content')!;
  const motion = (reduce: boolean) => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: reduce && query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    })) as typeof window.matchMedia;
    return () => {
      window.matchMedia = original;
    };
  };

  it('reveals a burst steadily and ends on exactly the text that arrived', () => {
    vi.useFakeTimers();
    const restore = motion(false);
    try {
      const burst = 'The launch moved to May. ' + 'More detail follows here. '.repeat(8);
      const { rerender } = render(<AiStreamingText text="" streaming smooth announce={false} />);
      rerender(<AiStreamingText text={burst} streaming smooth announce={false} />);
      // Nothing jumps in at once.
      expect(content().textContent!.length).toBeLessThan(burst.trim().length);
      const seen: number[] = [];
      for (let i = 0; i < 12; i++) {
        act(() => {
          vi.advanceTimersByTime(48);
        });
        seen.push(content().textContent!.length);
      }
      // It only grows, in several steps, and what is drawn is always a prefix.
      expect(seen.every((n, i) => i === 0 || n >= seen[i - 1]!)).toBe(true);
      expect(new Set(seen).size).toBeGreaterThan(3);
      expect(burst.startsWith(content().textContent!.replace(/\s+$/, ''))).toBe(true);
      // It catches up within about a second, however large the burst.
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(content().textContent).toBe(burst.trim());

      // The end of the stream never cuts the text short.
      const final = burst + 'Done.';
      rerender(<AiStreamingText text={final} streaming={false} smooth announce={false} />);
      expect(document.querySelector('.mn-ai-streaming-text')).toHaveAttribute('data-revealing');
      // Still drawing: the caret and aria-busy stay until the reveal ends.
      expect(content()).toHaveAttribute('aria-busy', 'true');
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      expect(content().textContent).toBe(final);
      expect(content()).not.toHaveAttribute('aria-busy');
      expect(document.querySelector('.mn-ai-streaming-text')).not.toHaveAttribute('data-revealing');
    } finally {
      restore();
      vi.useRealTimers();
    }
  });

  it('announces what arrived, not what is drawn', () => {
    vi.useFakeTimers();
    const restore = motion(false);
    try {
      const { rerender } = render(<AiStreamingText text="" streaming smooth />);
      rerender(<AiStreamingText text="Hello world. Next sentence here. Tail" streaming smooth />);
      // The sentences are announced as without smoothing, before they are fully drawn.
      expect(live()).toHaveTextContent(/^Hello world\. Next sentence here\.$/);
      expect(content().textContent!.length).toBeLessThan(30);
    } finally {
      restore();
      vi.useRealTimers();
    }
  });

  it('is instant under reduced motion, for history, and without the prop', () => {
    vi.useFakeTimers();
    const restore = motion(true);
    try {
      const text = 'One sentence that arrives in a single chunk.';
      const { rerender, unmount } = render(<AiStreamingText text="" streaming smooth />);
      rerender(<AiStreamingText text={text} streaming smooth />);
      expect(content().textContent).toBe(text);
      unmount();
    } finally {
      restore();
    }
    const restoreMotion = motion(false);
    try {
      // Text that was never streaming here is drawn at once.
      const { unmount } = render(
        <AiStreamingText text="An old answer." streaming={false} smooth />,
      );
      expect(content().textContent).toBe('An old answer.');
      unmount();
      // Off by default.
      const { rerender } = render(<AiStreamingText text="" streaming />);
      rerender(<AiStreamingText text="Arrives at once." streaming />);
      expect(content().textContent).toBe('Arrives at once.');
    } finally {
      restoreMotion();
      vi.useRealTimers();
    }
  });

  it('never cuts an emoji in half, marks the fade, and renders whole on the server', () => {
    vi.useFakeTimers();
    const restore = motion(false);
    try {
      const text = '😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀';
      const { rerender } = render(
        <AiStreamingText text="" streaming smooth smoothFade smoothRate={30} announce={false} />,
      );
      rerender(
        <AiStreamingText
          text={text}
          streaming
          smooth
          smoothFade
          smoothRate={30}
          announce={false}
        />,
      );
      expect(document.querySelector('.mn-ai-streaming-text')).toHaveAttribute('data-fade');
      for (let i = 0; i < 6; i++) {
        act(() => {
          vi.advanceTimersByTime(32);
        });
        const drawn = content().textContent ?? '';
        // Whole emoji only: no lone surrogate.
        expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(drawn)).toBe(false);
      }
    } finally {
      restore();
      vi.useRealTimers();
    }
    expect(renderToString(<AiStreamingText text="Whole text." streaming smooth />)).toContain(
      'Whole text.',
    );
  });
});
