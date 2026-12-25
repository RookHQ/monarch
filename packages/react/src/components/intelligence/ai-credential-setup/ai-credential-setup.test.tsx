import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { expectNoA11yViolations } from '../../../../test/a11y.js';
import {
  AiCredentialSetup,
  aiCredentialMatches,
  aiCredentialsIn,
  type AiCredentialField,
  type AiCredentialSetupProps,
} from './index.js';

const fields: AiCredentialField[] = [
  {
    id: 'bot',
    label: 'Bot key',
    pattern: /demo-bot-[a-z-]{6,}/g,
    format: 'Starts with demo-bot-',
    where: { label: 'Apps and bots', href: 'https://example.com/apps' },
  },
  {
    id: 'signing',
    label: 'Signing key',
    pattern: /demo-sign-[a-z-]{6,}/,
    format: 'Starts with demo-sign-',
  },
];
// Obviously not keys.
const BOT = 'demo-bot-not-a-real-key';
const SIGN = 'demo-sign-not-a-real-key';

const setup = (props: Partial<AiCredentialSetupProps> = {}) => {
  const onConnect = vi.fn();
  const view = (more: Partial<AiCredentialSetupProps> = {}) => (
    <AiCredentialSetup
      service="Harbour Desk"
      fields={fields}
      onConnect={onConnect}
      {...props}
      {...more}
    />
  );
  // user-event installs its own clipboard; tests that need another one replace it afterwards.
  const user = userEvent.setup();
  const { rerender } = render(view());
  return {
    user,
    onConnect,
    update: (more: Partial<AiCredentialSetupProps>) => rerender(view(more)),
  };
};
const bot = () => screen.getByLabelText<HTMLInputElement>('Bot key');
const signing = () => screen.getByLabelText<HTMLInputElement>('Signing key');
const connect = () => screen.getByRole('button', { name: 'Connect' });
/** Everything a script, a saved page or a screen reader's live regions could read. */
const markup = () => document.documentElement.outerHTML;

afterEach(() => vi.restoreAllMocks());

describe('AiCredentialSetup', () => {
  it('shows masked, named fields that nothing fills, saves or checks', async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <AiCredentialSetup
        ref={ref}
        className="x"
        service="Harbour Desk"
        href="https://example.com"
        fields={fields}
        onConnect={() => {}}
      />,
    );
    const root = screen.getByRole('group', { name: 'Connect Harbour Desk' });
    expect(root).toBe(ref.current);
    expect(root).toHaveClass('mn-ai-credential-setup', 'x');
    expect(root).toHaveAttribute('data-state', 'idle');
    expect(bot()).toHaveAttribute('type', 'password');
    expect(bot()).toHaveAttribute('autocomplete', 'new-password');
    expect(bot()).toHaveAttribute('spellcheck', 'false');
    expect(bot()).not.toHaveAttribute('name');
    expect(bot()).toHaveAccessibleDescription('Starts with demo-bot-');
    expect(
      screen.getByRole('link', {
        name: 'Where to find the bot key: Apps and bots (opens in a new tab)',
      }),
    ).toHaveAttribute('href', 'https://example.com/apps');
    await expectNoA11yViolations();
  });

  it('moves a key pasted into the wrong field, says so, and connects', async () => {
    const { user, onConnect } = setup();
    await user.click(signing());
    await user.paste(` ${BOT}\n`);
    expect(bot().value).toBe(BOT);
    expect(signing().value).toBe('');
    expect(signing()).toHaveFocus();
    expect(screen.getByText('This is the bot key, so it was placed here.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Recognised: Bot key');
    await user.paste(SIGN);
    expect(signing()).toHaveAccessibleDescription('The format looks right. Starts with demo-sign-');
    await user.keyboard('{Enter}');
    expect(onConnect).toHaveBeenCalledWith({ bot: BOT, signing: SIGN });
  });

  it('never writes a key into the markup, an announcement or the console', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) =>
      vi.spyOn(console, k).mockImplementation(() => {}),
    );
    const { user, update } = setup();
    await user.click(bot());
    await user.paste(`${SIGN}\n${BOT}`);
    expect(bot().value).toBe(BOT);
    await user.click(screen.getByRole('button', { name: 'Show Bot key' }));
    expect(bot()).toHaveAttribute('type', 'text');
    expect(bot().value).toBe(BOT);
    update({ state: 'verifying' });
    update({ state: 'failed' });
    expect(bot().value).toBe(BOT);
    expect(markup()).not.toContain('not-a-real-key');
    for (const log of logs)
      expect(JSON.stringify(log.mock.calls.map((c) => c.map(String)))).not.toContain(
        'not-a-real-key',
      );
    update({ state: 'connected' });
    expect(document.querySelector('input')).toBeNull();
    expect(markup()).not.toContain('not-a-real-key');
  });

  it('one unknown word stays with help; several words are refused', async () => {
    const { user } = setup();
    await user.click(bot());
    await user.paste('something-else');
    expect(bot().value).toBe('something-else');
    await waitFor(() => expect(bot()).toBeInvalid());
    expect(bot()).toHaveAccessibleDescription(/doesn’t look like the bot key/);
    await expectNoA11yViolations();
    await user.click(signing());
    await user.paste('just a sentence');
    expect(signing().value).toBe('');
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing you pasted looks like');
    // Typing again clears what was said.
    await user.clear(bot());
    expect(bot()).toBeValid();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks for what is missing or malformed and focuses the first', async () => {
    const { user, onConnect } = setup({
      fields: [...fields, { id: 'region', label: 'Region', optional: true }],
    });
    await user.click(signing());
    await user.keyboard('nope');
    await user.click(connect());
    expect(onConnect).not.toHaveBeenCalled();
    expect(bot()).toHaveFocus();
    expect(screen.getByText('Paste the bot key to continue.')).toBeInTheDocument();
    expect(signing()).toBeInvalid();
    expect(screen.getByLabelText(/^Region/)).toBeValid();
    await user.paste(`${BOT} ${SIGN}`);
    await user.click(connect());
    expect(onConnect).toHaveBeenCalledWith({ bot: BOT, signing: SIGN });
  });

  it('checks the format on the way to the next field', async () => {
    const { user } = setup({ fields: fields.map((f) => ({ ...f, where: undefined })) });
    await user.click(bot());
    await user.keyboard('demo');
    signing().focus();
    await waitFor(() => expect(bot()).toBeInvalid());
  });

  it('Paste keys fills in every key, and says when it cannot', async () => {
    const { user } = setup();
    const readText = vi.spyOn(navigator.clipboard, 'readText');
    const button = screen.getByRole('button', { name: 'Paste keys' });
    readText.mockRejectedValueOnce(new Error('denied'));
    await user.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('The browser didn’t allow it');
    readText.mockResolvedValueOnce('hello there');
    await user.click(button);
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Nothing you pasted looks like'),
    );
    readText.mockResolvedValueOnce(`SIGNING_KEY=${SIGN}\nBOT_KEY=${BOT}`);
    await user.click(button);
    await waitFor(() => expect(bot().value).toBe(BOT));
    expect(signing().value).toBe(SIGN);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Recognised: Bot key, Signing key');
  });

  it('verifying, failed and connected; focus stays in the card', async () => {
    const { user, update } = setup();
    const root = screen.getByRole('group');
    await user.click(bot());
    await user.paste(`${BOT} ${SIGN}`);
    await user.click(connect());
    update({ state: 'verifying' });
    expect(root).toHaveAttribute('aria-busy', 'true');
    expect(bot()).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Checking' })).toHaveFocus();
    update({ state: 'failed', fieldErrors: { signing: 'It belongs to another app.' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Harbour Desk didn’t accept these keys.');
    expect(signing()).toBeInvalid();
    expect(signing()).toHaveAccessibleDescription(/It belongs to another app\./);
    await expectNoA11yViolations();
    await user.type(signing(), 'x');
    expect(signing()).toBeValid();
    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(connect());
    update({ state: 'verifying' });
    update({ state: 'connected', account: 'Northfield workspace' });
    expect(root).toHaveAttribute('data-state', 'connected');
    expect(root).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Connected');
    expect(screen.getByText('Northfield workspace')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('replaces with empty fields, cancels, and disconnects after asking', async () => {
    const onDisconnect = vi.fn();
    const onCancel = vi.fn();
    const { user, update } = setup({ state: 'connected', onDisconnect, onCancel });
    const root = screen.getByRole('group');
    await user.click(screen.getByRole('button', { name: 'Replace keys' }));
    expect(bot().value).toBe('');
    expect(root).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(screen.queryByLabelText('Bot key')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Disconnect' }));
    const ask = screen.getByRole('alertdialog', { name: 'Disconnect Harbour Desk?' });
    expect(onDisconnect).not.toHaveBeenCalled();
    await user.click(
      [...ask.querySelectorAll('button')].find((b) => b.textContent === 'Disconnect')!,
    );
    expect(onDisconnect).toHaveBeenCalledOnce();
    act(() => update({ state: 'idle' }));
    expect(bot()).toBeInTheDocument();
  });

  it('renders on the server', () => {
    expect(
      renderToString(
        <AiCredentialSetup service="Harbour Desk" fields={fields} onConnect={() => {}} />,
      ),
    ).toContain('Bot key');
  });
});

describe('aiCredentialsIn', () => {
  const find = (text: string, options?: Parameters<typeof aiCredentialsIn>[2]) =>
    Object.fromEntries(aiCredentialsIn(text, fields, options));

  it('reads lines, NAME=value, labels and JSON in any order', () => {
    const both = { bot: BOT, signing: SIGN };
    expect(find(`${SIGN}\n${BOT}`)).toEqual(both);
    expect(find(`export SIGN="${SIGN}"; BOT=${BOT}`)).toEqual(both);
    expect(find(`Signing key: ${SIGN}, Bot key: ${BOT}.`.replace('.', ''))).toEqual(both);
    expect(find(JSON.stringify({ signing: SIGN, bot: BOT }))).toEqual(both);
    expect(find('nothing here')).toEqual({});
    expect(find('  ')).toEqual({});
  });

  it('matches the whole key, and gives the same answer every time', () => {
    expect(aiCredentialMatches(fields[0]!, BOT)).toBe(true);
    expect(aiCredentialMatches(fields[0]!, BOT)).toBe(true);
    expect(aiCredentialMatches(fields[0]!, `x${BOT}`)).toBe(false);
    expect(aiCredentialMatches({ id: 'a', label: 'A' }, BOT)).toBeUndefined();
  });

  it('when keys look alike, a name decides, then the field pasted into, then the free one', () => {
    const alike = [
      { id: 'public', label: 'Public key', pattern: /demo-[a-z-]+/ },
      { id: 'private', label: 'Private key', pattern: /demo-[a-z-]+/ },
    ];
    const at = (text: string, options?: Parameters<typeof aiCredentialsIn>[2]) =>
      Object.fromEntries(aiCredentialsIn(text, alike, options));
    expect(at('PRIVATE_KEY=demo-one PUBLIC_KEY=demo-two')).toEqual({
      private: 'demo-one',
      public: 'demo-two',
    });
    expect(at('demo-one', { pastedInto: 'private' })).toEqual({ private: 'demo-one' });
    expect(at('demo-one', { filled: new Set(['public']) })).toEqual({ private: 'demo-one' });
  });
});
