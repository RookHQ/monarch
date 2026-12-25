import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import { AiCodeBlock, tokenizeCode, tokenizeCodeIncremental } from './index.js';

const SAMPLE = 'const greeting = "hello"; // say hi\nlet count = 42;\n';

afterEach(() => vi.restoreAllMocks());

describe('tokenizeCode', () => {
  it('finds keywords, strings, comments and numbers', () => {
    const types = (code: string, lang: string) =>
      tokenizeCode(code, lang)
        .filter((t) => t.type !== 'plain')
        .map((t) => `${t.type}:${t.text}`);
    expect(types(SAMPLE, 'ts')).toEqual([
      'keyword:const',
      'string:"hello"',
      'comment:// say hi',
      'keyword:let',
      'number:42',
    ]);
    expect(types('def f():\n    return """doc"""  # c', 'python')).toEqual([
      'keyword:def',
      'keyword:return',
      'string:"""doc"""',
      'comment:# c',
    ]);
    expect(types('{"a": 1, "b": true}', 'json')).toEqual([
      'property:"a"',
      'number:1',
      'property:"b"',
      'keyword:true',
    ]);
    expect(types('SELECT id FROM t -- note', 'sql')).toEqual([
      'keyword:SELECT',
      'keyword:FROM',
      'comment:-- note',
    ]);
    expect(types('<a href="/x">hi</a>', 'html')).toEqual([
      'tag:<a',
      'attr:href',
      'string:"/x"',
      'tag:>',
      'tag:</a>',
    ]);
    expect(types('a { color: red; }', 'css')).toEqual(['property:color']);
    expect(types('echo $HOME # c', 'bash')).toEqual(['keyword:echo', 'comment:# c']);
    expect(types('fn main() {}', 'rust')).toEqual(['keyword:fn']);
    expect(types('func main() {}', 'go')).toEqual(['keyword:func']);
  });

  it('returns one plain token for unknown languages', () => {
    expect(tokenizeCode('x = 1', 'cobol')).toEqual([{ type: 'plain', text: 'x = 1' }]);
  });
});

describe('AiCodeBlock', () => {
  it('shows the language, highlighted code in a labelled focusable region, and forwards props', async () => {
    render(<AiCodeBlock data-testid="root" code={SAMPLE} language="ts" />);
    const root = screen.getByTestId('root');
    expect(root).toHaveClass('mn-ai-code-block');
    expect(root).toHaveTextContent('TypeScript');
    const region = screen.getByRole('region', { name: 'TypeScript code' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region.querySelectorAll('.mn-ai-code-block__line')).toHaveLength(2);
    expect(region.querySelector('[data-token="keyword"]')).toHaveTextContent('const');
    await userEvent.setup().tab();
    expect(screen.getByRole('button', { name: 'Wrap lines' })).toHaveFocus();
    await expectNoA11yViolations();
  });

  it('names the block after the filename', () => {
    render(<AiCodeBlock code="x" language="ts" filename="app.ts" onApply={() => {}} />);
    expect(screen.getByRole('region', { name: 'app.ts' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy app.ts' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply app.ts' })).toBeInTheDocument();
  });

  it('copies the exact code and confirms it', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<AiCodeBlock code={SAMPLE} language="ts" />);
    await user.click(screen.getByRole('button', { name: 'Copy TypeScript code' }));
    expect(writeText).toHaveBeenCalledWith(SAMPLE);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Copied to clipboard'),
    );
  });

  it('toggles wrapping with a pressed button (uncontrolled and controlled)', async () => {
    const user = userEvent.setup();
    const onWrapChange = vi.fn();
    const { container } = render(<AiCodeBlock code="x" onWrapChange={onWrapChange} />);
    const toggle = screen.getByRole('button', { name: 'Wrap lines' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(container.firstChild).toHaveAttribute('data-wrap');
    expect(onWrapChange).toHaveBeenCalledWith(true);

    function Controlled() {
      const [wrap, setWrap] = useState(true);
      return (
        <AiCodeBlock code="y" wrap={wrap} onWrapChange={setWrap} showWrapToggle data-testid="c" />
      );
    }
    render(<Controlled />);
    const toggles = screen.getAllByRole('button', { name: 'Wrap lines' });
    await user.click(toggles[1]!);
    expect(screen.getByTestId('c')).not.toHaveAttribute('data-wrap');
  });

  it('shows the code and its changes in one block', async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    const before = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'old'].join('\n');
    const after = before.replace('old', 'new');
    const { container } = render(
      <AiCodeBlock code={after} previousCode={before} onViewChange={onViewChange} lineNumbers />,
    );
    const root = container.firstChild as HTMLElement;
    expect(root).toHaveAttribute('data-view', 'code');
    expect(root).toHaveTextContent('Added +1');
    expect(root).toHaveTextContent('Removed −1');
    expect(container.querySelector('[data-diff="add"]')).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'Changes' }));
    expect(onViewChange).toHaveBeenCalledExactlyOnceWith('changes');
    expect(root).toHaveAttribute('data-view', 'changes');
    expect(container.querySelector('[data-diff="add"]')).toHaveTextContent('new');
    expect(container.querySelector('[data-diff="remove"]')).toHaveTextContent('old');
    // The long unchanged run is folded.
    expect(container.querySelectorAll('[data-diff="gap"]')).toHaveLength(1);
    await expectNoA11yViolations(container);
  });

  it('offers no comparison without an earlier version', () => {
    const { container } = render(<AiCodeBlock code="a" />);
    expect(screen.queryByRole('radio')).toBeNull();
    expect(container.firstChild).not.toHaveAttribute('data-view');
  });

  it('renders diffs with markers and hidden added/removed text, not colour alone', () => {
    const code = '--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old line\n+new line\n same';
    render(<AiCodeBlock code={code} language="diff" lineNumbers />);
    const lines = [...document.querySelectorAll('.mn-ai-code-block__line')];
    expect(lines.map((l) => l.getAttribute('data-diff'))).toEqual([
      'meta',
      'meta',
      'hunk',
      'remove',
      'add',
      'context',
    ]);
    expect(lines[3]!.querySelector('.mn-ai-code-block__marker')).toHaveTextContent('−');
    expect(lines[4]!.querySelector('.mn-ai-code-block__marker')).toHaveTextContent('+');
    expect(lines[3]).toHaveTextContent('Removed: old line');
    expect(lines[4]).toHaveTextContent('Added: new line');
    expect(lines[4]!.querySelector('.mn-ai-code-block__number')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(lines[4]!.querySelector('.mn-ai-code-block__number')).toHaveTextContent('5');
  });

  it('calls onApply and onInsert with the code, disabled while incomplete', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onInsert = vi.fn();
    const { rerender } = render(
      <AiCodeBlock code="a()" language="js" onApply={onApply} onInsert={onInsert} incomplete />,
    );
    expect(screen.getByRole('button', { name: 'Apply JavaScript code' })).toBeDisabled();
    rerender(<AiCodeBlock code="a()" language="js" onApply={onApply} onInsert={onInsert} />);
    await user.click(screen.getByRole('button', { name: 'Apply JavaScript code' }));
    await user.click(screen.getByRole('button', { name: 'Insert JavaScript code' }));
    expect(onApply).toHaveBeenCalledWith('a()');
    expect(onInsert).toHaveBeenCalledWith('a()');
  });

  it('accepts messages', () => {
    render(
      <AiCodeBlock
        code="x"
        onApply={() => {}}
        messages={{ apply: 'Use', wrap: 'Wrap', copy: 'Duplicate', label: () => 'Snippet' }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Use Snippet' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wrap' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Duplicate Snippet' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Snippet' })).toBeInTheDocument();
  });

  it('renders on the server', () => {
    const html = renderToString(<AiCodeBlock code={SAMPLE} language="ts" lineNumbers />);
    expect(html).toContain('mn-ai-code-block');
    expect(html).toContain('data-token="keyword"');
  });
});

describe('tokenizeCodeIncremental', () => {
  const samples: [string, string][] = [
    [
      'ts',
      'const a = `multi\nline ${x}`;\n/* block\ncomment */\nfunction f(n: number) {\n  return n + 0x1f; // done\n}\n' +
        'const s = "str";\n'.repeat(30),
    ],
    ['json', '{\n  "key": "value",\n  "n": 12,\n  "nested": { "a": [true, null] }\n}\n'.repeat(8)],
    ['html', '<div class="a">\n  <!-- note\n  -->\n  <p id=\'x\'>Hi</p>\n</div>\n'.repeat(8)],
    ['css', '.a {\n  color: #fff;\n  @media x {}\n}\n'.repeat(12)],
  ];

  it('gives exactly the tokens of tokenizeCode for every prefix as code streams in', () => {
    for (const [language, code] of samples) {
      let state = null as ReturnType<typeof tokenizeCodeIncremental> | null;
      for (let end = 0; end <= code.length; end += 7) {
        const prefix = code.slice(0, end);
        state = tokenizeCodeIncremental(prefix, language, state);
        expect(state.tokens).toEqual(tokenizeCode(prefix, language));
      }
    }
  });

  it('reuses earlier tokens instead of tokenizing from the start', () => {
    const code = 'const x = 1;\n'.repeat(40);
    const first = tokenizeCodeIncremental(code, 'ts');
    const next = tokenizeCodeIncremental(`${code}const y = 2;\n`, 'ts', first);
    expect(next.tokens[0]).toBe(first.tokens[0]);
    expect(next.tokens).toEqual(tokenizeCode(`${code}const y = 2;\n`, 'ts'));
    // Unrelated code starts over.
    expect(tokenizeCodeIncremental('let z', 'ts', first).tokens).toEqual(
      tokenizeCode('let z', 'ts'),
    );
  });

  it('a streaming block keeps finished lines rendered', () => {
    const base = 'const a = 1;\nconst b = 2;\n';
    const { container, rerender } = render(<AiCodeBlock code={base} language="ts" />);
    const firstLine = container.querySelector('.mn-ai-code-block__line');
    rerender(<AiCodeBlock code={`${base}const c = 3;`} language="ts" />);
    expect(container.querySelector('.mn-ai-code-block__line')).toBe(firstLine);
    expect(container.querySelectorAll('.mn-ai-code-block__line')).toHaveLength(3);
  });
});
