import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { useState } from 'react';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import {
  manualNetworkSource,
  mockTransport,
  textDeltas,
  useAiConversation,
  type AiNetworkSource,
  type AiTransport,
  type UseAiConversationResult,
} from '../ai-conversation/index.js';
import { AiLauncher } from '../ai-launcher/index.js';
import { AiAssistantPanel, type AiAssistantPanelProps } from './index.js';

const quick = mockTransport({
  delayMs: 0,
  reply: () => [
    { type: 'agent', agent: { name: 'Helper', role: 'Writing assistant' } },
    ...textDeltas('Here is the answer.'),
    { type: 'done' },
  ],
});

/** A transport that never finishes until aborted. */
const hanging: AiTransport = {
  async *stream(request) {
    yield { type: 'text-delta', text: 'Working on it' };
    await new Promise<void>((resolve) => {
      request.signal?.addEventListener('abort', () => resolve());
    });
  },
};

function Harness({
  transport = quick,
  initialOpen = false,
  onChat,
  ...props
}: Partial<AiAssistantPanelProps> & {
  transport?: AiTransport;
  initialOpen?: boolean;
  onChat?: (chat: UseAiConversationResult) => void;
}) {
  const chat = useAiConversation({ transport });
  onChat?.(chat);
  const [open, setOpen] = useState(initialOpen);
  return (
    <>
      <AiLauncher open={open} onOpenChange={setOpen} aria-controls="panel" position="inline" />
      <AiAssistantPanel
        id="panel"
        conversation={chat}
        title="Assistant"
        open={open}
        onOpenChange={setOpen}
        {...props}
      />
    </>
  );
}

describe('AiAssistantPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is a labelled dialog that is hidden while closed', async () => {
    render(<Harness context={[{ label: 'Page', items: 'Quarterly plan' }]} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Assistant' }));
    const panel = screen.getByRole('dialog', { name: 'Assistant' });
    expect(panel).toHaveClass('mn-ai-assistant-panel');
    expect(panel).not.toHaveAttribute('aria-modal');
    expect(panel).toHaveAttribute('data-side', 'right');
    expect(screen.getByRole('list', { name: 'Context' })).toHaveTextContent('Page Quarterly plan');
    expect(screen.getByRole('log', { name: 'Conversation' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('focuses the input on open and returns focus to the launcher on close', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const launcher = screen.getByRole('button', { name: 'Assistant' });
    await user.click(launcher);
    expect(screen.getByRole('textbox', { name: 'Message the assistant' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Close assistant' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(launcher).toHaveFocus();
  });

  it('the launcher shortcut toggles it and Escape closes it when idle', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.keyboard('{Control>}j{/Control}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sends with the prompt and shows the streamed reply', async () => {
    const user = userEvent.setup();
    render(<Harness initialOpen />);
    await user.type(screen.getByRole('textbox', { name: 'Message the assistant' }), 'Hello{Enter}');
    await waitFor(() => expect(screen.getByText('Here is the answer.')).toBeInTheDocument());
    expect(screen.getByText('Helper · Writing assistant')).toBeInTheDocument();
  });

  it('starters send their prompt', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initialOpen
        starters={['Summarise this page', { label: 'Draft', prompt: 'Draft a reply' }]}
      />,
    );
    expect(screen.getByText('How can I help?')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Suggested prompts' });
    expect(list).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Draft' }));
    await waitFor(() => expect(screen.getByText('Draft a reply')).toBeInTheDocument());
  });

  it('Escape stops a running reply instead of closing', async () => {
    const user = userEvent.setup();
    let chat: UseAiConversationResult | undefined;
    render(<Harness initialOpen transport={hanging} onChat={(c) => (chat = c)} />);
    await user.type(screen.getByRole('textbox', { name: 'Message the assistant' }), 'Go{Enter}');
    await waitFor(() => expect(chat?.busy).toBe(true));
    await user.click(screen.getByRole('button', { name: 'Minimize assistant' }));
    await user.click(screen.getByRole('button', { name: 'Expand assistant' }));
    // Focus is on the header's expand button: Escape still stops.
    screen.getByRole('button', { name: 'Minimize assistant' }).focus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(chat?.status).toBe('stopped'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('minimizes to its header and focuses the input when expanded', async () => {
    const user = userEvent.setup();
    const onMinimizedChange = vi.fn();
    render(<Harness initialOpen onMinimizedChange={onMinimizedChange} />);
    const toggle = screen.getByRole('button', { name: 'Minimize assistant' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggle);
    expect(onMinimizedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('dialog')).toHaveAttribute('data-minimized');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Expand assistant' }));
    expect(screen.getByRole('textbox', { name: 'Message the assistant' })).toHaveFocus();
  });

  it('is a modal sheet that keeps Tab inside below 640px', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: true,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    const user = userEvent.setup();
    render(<Harness initialOpen />);
    const panel = screen.getByRole('dialog');
    expect(panel).toHaveAttribute('aria-modal', 'true');
    expect(panel).toHaveAttribute('data-compact');
    screen.getByRole('button', { name: 'Minimize assistant' }).focus();
    await user.tab({ shift: true });
    expect(panel.contains(document.activeElement)).toBe(true);
  });

  it('can unmount while closed and accepts strings', () => {
    const { unmount } = render(<Harness keepMounted={false} />);
    expect(document.querySelector('.mn-ai-assistant-panel')).toBeNull();
    unmount();
    render(
      <Harness keepMounted={false} initialOpen messages={{ close: 'Schließen' }} side="left" />,
    );
    expect(screen.getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAttribute('data-side', 'left');
  });

  it('shows an offline notice, queues what is sent and sends it once back online', async () => {
    const user = userEvent.setup();
    const network = manualNetworkSource(false);
    function Offline() {
      const chat = useAiConversation({ transport: quick, network });
      return (
        <AiAssistantPanel conversation={chat} title="Assistant" open onOpenChange={() => {}} />
      );
    }
    render(<Offline />);
    const notice = () => document.querySelector('.mn-ai-thread__notice');
    expect(notice()).toHaveTextContent('You are offline.');
    expect(notice()?.closest('[role="status"]')).not.toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'Message the assistant' }), 'Hello{Enter}');
    expect(notice()).toHaveTextContent('1 message will send when you are back online.');
    expect(screen.getByText('Queued. It will send when you are back online.')).toBeInTheDocument();
    expect(screen.queryByText('Here is the answer.')).toBeNull();
    await expectNoA11yViolations();
    act(() => network.set(true));
    await waitFor(() => expect(screen.getByText('Here is the answer.')).toBeInTheDocument());
    await waitFor(() => expect(notice()).toBeNull());
    expect(screen.queryByText('Queued. It will send when you are back online.')).toBeNull();
  });

  it('a queued message can be cancelled from the thread', async () => {
    const user = userEvent.setup();
    const network: AiNetworkSource = manualNetworkSource(false);
    let chat: UseAiConversationResult | undefined;
    function Offline() {
      chat = useAiConversation({ transport: quick, network });
      return (
        <AiAssistantPanel conversation={chat} title="Assistant" open onOpenChange={() => {}} />
      );
    }
    render(<Offline />);
    await user.type(screen.getByRole('textbox', { name: 'Message the assistant' }), 'Hello{Enter}');
    expect(chat?.queued).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(chat?.queued).toHaveLength(0);
    expect(screen.queryByText('Hello')).toBeNull();
  });

  it('a starter whose send is refused does not raise an unhandled rejection', async () => {
    const user = userEvent.setup();
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const onSend = vi.fn(() => Promise.reject(new Error('refused')));
      render(<Harness initialOpen starters={['Same', 'Same']} onSend={onSend} />);
      const starters = screen.getAllByRole('button', { name: 'Same' });
      expect(starters).toHaveLength(2);
      await user.click(starters[0]!);
      expect(onSend).toHaveBeenCalledWith('Same', { files: [] });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('context values keep their own text direction', () => {
    render(<Harness initialOpen context={[{ label: 'Page', items: 'تقرير الربع' }]} />);
    expect(screen.getByText('تقرير الربع')).toHaveAttribute('dir', 'auto');
  });

  it('renders on the server', () => {
    function Server() {
      const chat = useAiConversation({ transport: quick });
      return (
        <AiAssistantPanel conversation={chat} title="Assistant" open onOpenChange={() => {}} />
      );
    }
    const html = renderToString(<Server />);
    expect(html).toContain('mn-ai-assistant-panel');
    expect(html).toContain('role="dialog"');
  });
});

/** A stand-in for `window.visualViewport` with the keyboard up: 300px of the window covered. */
function withKeyboard(run: () => void) {
  const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');
  const viewport = Object.assign(new EventTarget(), {
    height: window.innerHeight - 300,
    offsetTop: 0,
    scale: 1,
  });
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
  try {
    run();
  } finally {
    if (original) Object.defineProperty(window, 'visualViewport', original);
    else delete (window as { visualViewport?: unknown }).visualViewport;
  }
}

describe('AiAssistantPanel on a phone', () => {
  it('ends where the on-screen keyboard begins, and only while it is open', () => {
    withKeyboard(() => {
      const transport = mockTransport({ delayMs: 0, reply: [] });
      function Panel({ open }: { open: boolean }) {
        const conversation = useAiConversation({ transport });
        return (
          <AiAssistantPanel
            title="Assistant"
            conversation={conversation}
            open={open}
            onOpenChange={() => {}}
          />
        );
      }
      const { rerender } = render(<Panel open />);
      const panel = document.querySelector<HTMLElement>('.mn-ai-assistant-panel')!;
      expect(panel.style.getPropertyValue('--mn-keyboard-inset')).toBe('300px');
      expect(panel).toHaveAttribute('data-keyboard');
      rerender(<Panel open={false} />);
      expect(panel.style.getPropertyValue('--mn-keyboard-inset')).toBe('');
    });
  });

  it('shows several conversations as tabs with their state in words', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();
    const onNewConversation = vi.fn();
    function Tabbed() {
      const [active, setActive] = useState('a');
      return (
        <Harness
          initialOpen
          tabs={[
            { id: 'a', title: 'Venue options' },
            { id: 'b', title: 'Travel budget', state: 'working' },
            { id: 'c', title: 'Welcome note' },
          ]}
          activeTab={active}
          onTabChange={(next) => {
            setActive(next);
            onTabChange(next);
          }}
          onNewConversation={onNewConversation}
        />
      );
    }
    render(<Tabbed />);
    expect(screen.getByRole('tablist', { name: 'Conversations' })).toBeInTheDocument();
    const first = screen.getByRole('tab', { name: 'Venue options' });
    const second = screen.getByRole('tab', { name: 'Travel budget, Working' });
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(second).toHaveAttribute('tabindex', '-1');
    act(() => first.focus());
    await user.keyboard('{ArrowRight}');
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute('aria-selected', 'true');
    expect(onTabChange).toHaveBeenLastCalledWith('b');
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Welcome note' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(first).toHaveFocus();
    expect(screen.getByRole('tabpanel', { name: 'Venue options' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(onNewConversation).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations();
  });

  it('the stylesheet keeps the panel in the safe area and the dynamic viewport', () => {
    const css = readFileSync(join(__dirname, 'ai-assistant-panel.css'), 'utf8');
    for (const edge of ['top', 'bottom', 'left', 'right'])
      expect(css).toContain(`env(safe-area-inset-${edge}`);
    expect(css).toContain('100dvh');
    expect(css).toContain('var(--mn-keyboard-inset');
  });
});
