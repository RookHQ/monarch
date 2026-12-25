'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { cx } from '../../../internal/cx.js';
import { CheckGlyph, WarningGlyph } from '../../../internal/icons.js';
import { Button } from '../../actions/button/index.js';
import { Popconfirm } from '../../overlays/popconfirm/index.js';
import { SecretField, type SecretFieldMessages } from '../../technical/secret-field/index.js';
import { AI_SOURCE_LINK_REL, aiSafeSourceUrl } from '../ai-citation/index.js';
import {
  aiCredentialMatches,
  aiCredentialPieces,
  aiCredentialsIn,
} from './ai-credential-setup.match.js';

/** One key the service needs. */
export interface AiCredentialField {
  id: string;
  /** What the service calls it, e.g. "Signing secret". */
  label: string;
  /**
   * What a complete key looks like, e.g. `/demo-bot-[a-z-]{6,}/`. Used to
   * recognise a pasted key and to check its format. Without it the key is
   * never moved or checked.
   */
  pattern?: RegExp | undefined;
  /** The format in plain words, e.g. "Starts with demo-bot-". Shown in the empty field and with a format error. */
  format?: string | undefined;
  /** Where to find the key in the service: the name of the page, and its address. */
  where?: { label: string; href: string } | undefined;
  /** The service works without it. Default false. */
  optional?: boolean | undefined;
}

/**
 * `idle`: the person fills in the keys. `verifying`: the service is checking
 * them. `failed`: it refused them. `connected`: it accepted them.
 */
export type AiCredentialSetupState = 'idle' | 'verifying' | 'failed' | 'connected';

/** Every visible and assistive-technology string. English defaults. None of them ever receives a key. */
export interface AiCredentialSetupMessages {
  /** Title of the card. */
  title: (service: string) => string;
  /** Link to the service. */
  open: (service: string) => string;
  /** Read after links that open a new tab. */
  newTab: string;
  /** Accessible name of the link that says where a key is found. */
  where: (label: string, place: string) => string;
  optional: string;
  /** Reads the clipboard and fills in every key it finds. Default "Paste keys". */
  paste: string;
  connect: string;
  verifying: string;
  cancel: string;
  /** Under a key that was pasted into another field, or found among several. */
  moved: (label: string) => string;
  /** Under a key whose format is right. */
  valid: string;
  /** Under a key that does not look right; `format` is the field's own text. */
  invalid: (label: string, format: string | undefined) => string;
  /** Under a key that is missing. */
  missing: (label: string) => string;
  /** Announced after keys were recognised. */
  recognised: (labels: string[]) => string;
  /** When nothing in the pasted text looks like one of the keys. */
  noneRecognised: string;
  /** When the browser does not let the page read the clipboard. */
  pasteBlocked: string;
  /** Shown when `state` is `failed` and there is no `error`. */
  failed: (service: string) => string;
  connected: string;
  /** Beside each key once connected. */
  saved: string;
  replace: string;
  disconnect: string;
  disconnectTitle: (service: string) => string;
  disconnectDescription: string;
}

export const AI_CREDENTIAL_SETUP_MESSAGES: AiCredentialSetupMessages = {
  title: (service) => `Connect ${service}`,
  open: (service) => `Open ${service}`,
  newTab: '(opens in a new tab)',
  where: (label, place) => `Where to find the ${label.toLowerCase()}: ${place}`,
  optional: 'Optional',
  paste: 'Paste keys',
  connect: 'Connect',
  verifying: 'Checking',
  cancel: 'Cancel',
  moved: (label) => `This is the ${label.toLowerCase()}, so it was placed here.`,
  valid: 'The format looks right.',
  invalid: (label, format) =>
    `This doesn’t look like the ${label.toLowerCase()}.${format ? ` ${format}.` : ''}`,
  missing: (label) => `Paste the ${label.toLowerCase()} to continue.`,
  recognised: (labels) => `Recognised: ${labels.join(', ')}`,
  noneRecognised: 'Nothing you pasted looks like one of these keys.',
  pasteBlocked: 'The browser didn’t allow it. Paste into any field instead.',
  failed: (service) => `${service} didn’t accept these keys.`,
  connected: 'Connected',
  saved: 'Saved',
  replace: 'Replace keys',
  disconnect: 'Disconnect',
  disconnectTitle: (service) => `Disconnect ${service}?`,
  disconnectDescription: 'The saved keys are removed. You can connect again with new ones.',
};

export interface AiCredentialSetupProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'title' | 'onPaste'
> {
  /** Name of the service, e.g. "Harbour Desk". */
  service: string;
  /** The service's mark. Decorative: the name is always written. */
  icon?: ReactNode;
  /** The service's own site, for the link in the header. */
  href?: string | undefined;
  /** The keys it needs. */
  fields: readonly AiCredentialField[];
  /** Default `idle`. Exposed as `data-state`. */
  state?: AiCredentialSetupState | undefined;
  /**
   * Called with the keys, by field id, when the person connects; an optional
   * key left empty is not included. Send them over HTTPS to your server and
   * keep them nowhere else: not in the page, a log or an analytics event.
   */
  onConnect: (values: Record<string, string>) => void;
  /** Removes the connection. Shows Disconnect, which asks first. A returned promise keeps the question open until it settles. */
  onDisconnect?: (() => unknown) | undefined;
  /** Called when the person leaves Replace keys. After a failed replacement, set `state` back to `connected`. */
  onCancel?: (() => void) | undefined;
  /** Why it failed, in plain words. Never include a key. */
  error?: ReactNode;
  /** What is wrong with single keys, by field id, when the service says so. */
  fieldErrors?: Readonly<Record<string, string>> | undefined;
  /** Once connected: what it is connected to, e.g. the account's name. */
  account?: ReactNode;
  /** Replaces any of the English strings. */
  messages?: Partial<AiCredentialSetupMessages> | undefined;
  /** The names of the show buttons. */
  secretMessages?: Partial<SecretFieldMessages> | undefined;
}

type Note = 'moved' | 'valid' | 'invalid' | 'missing';

/**
 * Puts text in an uncontrolled input as typing would. React writes the value
 * of a controlled input into the `value` attribute, where any script or saved
 * page can read it, so keys only ever live in the input's own state.
 */
function fill(input: HTMLInputElement, text: string) {
  const proto = Object.getPrototypeOf(input) as HTMLInputElement;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * Connects a service with its keys. Paste them in any order, one at a time or
 * all at once: each is recognised by what it looks like and placed in the
 * right field, which says so. Keys stay masked until the person shows them,
 * and are never written into the page's markup, an announcement or a message.
 */
export const AiCredentialSetup = forwardRef<HTMLDivElement, AiCredentialSetupProps>(
  function AiCredentialSetup(
    {
      service,
      icon,
      href,
      fields,
      state = 'idle',
      onConnect,
      onDisconnect,
      onCancel,
      error,
      fieldErrors,
      account,
      messages: messagesProp,
      secretMessages,
      className,
      ...rest
    },
    ref,
  ) {
    const m = { ...AI_CREDENTIAL_SETUP_MESSAGES, ...messagesProp };
    const id = useId();
    const titleId = `${id}-title`;
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRoot = useComposedRef(rootRef, ref);
    const inputs = useRef(new Map<string, HTMLInputElement>());
    const read = (fieldId: string) => inputs.current.get(fieldId)?.value.trim() ?? '';

    const [notes, setNotes] = useState<Readonly<Record<string, Note | undefined>>>({});
    const [notice, setNotice] = useState('');
    const [announcement, setAnnouncement] = useState('');
    /** Keys changed since the service last answered: its errors no longer apply to them. */
    const [changed, setChanged] = useState<ReadonlySet<string>>(() => new Set());
    const [replacing, setReplacing] = useState(false);

    const busy = state === 'verifying';
    const connected = state === 'connected' && !replacing;

    const seen = useRef(state);
    useEffect(() => {
      if (seen.current === state) return;
      seen.current = state;
      setChanged(new Set());
      if (state !== 'idle') setNotes({});
      setNotice('');
      if (state === 'connected') setReplacing(false);
      setAnnouncement(
        state === 'verifying' ? m.verifying : state === 'connected' ? m.connected : '',
      );
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once per state.
    }, [state]);

    // The clipboard can only be read in some browsers, and only on a secure page.
    const [canPaste, setCanPaste] = useState(false);
    useEffect(() => {
      setCanPaste(typeof navigator !== 'undefined' && Boolean(navigator.clipboard?.readText));
    }, []);

    // The button that was pressed goes away when the state changes, maybe much later:
    // keep focus in the card instead of dropping it on the page.
    const pressed = useRef<Element | null>(null);
    useEffect(() => {
      const button = pressed.current;
      if (!button) return;
      const active = document.activeElement;
      if (button.isConnected) {
        if (active !== button) pressed.current = null;
        return;
      }
      pressed.current = null;
      if (!active || active === document.body) rootRef.current?.focus();
    });

    const change = (fieldId: string) => {
      setNotes((all) => ({ ...all, [fieldId]: undefined }));
      setChanged((all) => (all.has(fieldId) ? all : new Set(all).add(fieldId)));
      setNotice('');
    };

    const check = (field: AiCredentialField): Note | undefined => {
      const text = read(field.id);
      if (!text) return undefined;
      const fits = aiCredentialMatches(field, text);
      return fits === undefined ? undefined : fits ? 'valid' : 'invalid';
    };

    /** Places every key found in `text`. Returns how many. */
    const place = (text: string, pastedInto?: string) => {
      const filled = new Set(fields.filter((f) => read(f.id)).map((f) => f.id));
      const found = aiCredentialsIn(text, fields, { pastedInto, filled });
      if (!found.size) return 0;
      for (const [fieldId, key] of found) {
        const input = inputs.current.get(fieldId);
        if (input) fill(input, key);
      }
      setNotes((all) => {
        const next = { ...all };
        for (const fieldId of found.keys())
          next[fieldId] = fieldId === pastedInto ? 'valid' : 'moved';
        return next;
      });
      setNotice('');
      setAnnouncement(m.recognised(fields.filter((f) => found.has(f.id)).map((f) => f.label)));
      return found.size;
    };

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>, field: AiCredentialField) => {
      if (busy) return;
      const text = e.clipboardData.getData('text');
      if (place(text, field.id)) {
        e.preventDefault();
      } else if (aiCredentialPieces(text) > 1) {
        // Several words that hold no key would run together in a one-line field.
        e.preventDefault();
        setNotice(m.noneRecognised);
      } else {
        // One unknown word: let it land here, then say what is off about it.
        setTimeout(() => setNotes((all) => ({ ...all, [field.id]: check(field) })), 0);
      }
    };

    const pasteAll = async () => {
      let text: string;
      try {
        text = await navigator.clipboard.readText();
      } catch {
        // The reason is dropped on purpose: nothing about the clipboard is logged.
        setNotice(m.pasteBlocked);
        return;
      }
      if (!place(text)) setNotice(m.noneRecognised);
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (busy) return;
      const next: Record<string, Note | undefined> = {};
      for (const f of fields)
        next[f.id] = read(f.id) ? check(f) : f.optional ? undefined : 'missing';
      const wrong = fields.find((f) => next[f.id] === 'missing' || next[f.id] === 'invalid');
      setNotes(next);
      if (wrong) {
        inputs.current.get(wrong.id)?.focus();
        return;
      }
      pressed.current = document.activeElement;
      onConnect(
        Object.fromEntries(fields.map((f) => [f.id, read(f.id)] as const).filter(([, v]) => v)),
      );
    };

    const siteHref = aiSafeSourceUrl(href);
    const newTab = <span className="mn-visually-hidden"> {m.newTab}</span>;
    const problem = state === 'failed' && changed.size === 0 ? (error ?? m.failed(service)) : null;

    return (
      <div
        role="group"
        aria-labelledby={titleId}
        aria-busy={busy || undefined}
        tabIndex={-1}
        {...rest}
        ref={setRoot}
        className={cx('mn-ai-credential-setup', className)}
        data-state={connected || state !== 'connected' ? state : 'idle'}
      >
        <div className="mn-ai-credential-setup__header">
          {icon ? (
            <span className="mn-ai-credential-setup__icon" aria-hidden>
              {icon}
            </span>
          ) : null}
          <p id={titleId} className="mn-ai-credential-setup__title" dir="auto">
            {connected ? service : m.title(service)}
          </p>
          {connected ? (
            <p className="mn-ai-credential-setup__status">
              <span className="mn-ai-credential-setup__status-icon" aria-hidden>
                <CheckGlyph />
              </span>
              {m.connected}
            </p>
          ) : siteHref ? (
            <a
              className="mn-ai-credential-setup__link"
              href={siteHref}
              target="_blank"
              rel={AI_SOURCE_LINK_REL}
            >
              {m.open(service)}
              {newTab}
            </a>
          ) : null}
        </div>

        {connected ? (
          <>
            {account ? (
              <p className="mn-ai-credential-setup__account" dir="auto">
                {account}
              </p>
            ) : null}
            <dl className="mn-ai-credential-setup__saved">
              {fields.map((f) => (
                <div key={f.id} className="mn-ai-credential-setup__saved-row">
                  <dt dir="auto">{f.label}</dt>
                  <dd>{m.saved}</dd>
                </div>
              ))}
            </dl>
            <div className="mn-ai-credential-setup__footer">
              {onDisconnect ? (
                <Popconfirm
                  trigger={
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mn-ai-credential-setup__first"
                      onClick={(e) => {
                        pressed.current = e.currentTarget;
                      }}
                    >
                      {m.disconnect}
                    </Button>
                  }
                  title={m.disconnectTitle(service)}
                  description={m.disconnectDescription}
                  tone="danger"
                  confirmLabel={m.disconnect}
                  cancelLabel={m.cancel}
                  onConfirm={onDisconnect}
                />
              ) : null}
              <Button
                size="sm"
                className="mn-ai-credential-setup__main"
                onClick={(e) => {
                  pressed.current = e.currentTarget;
                  setNotes({});
                  setReplacing(true);
                }}
              >
                {m.replace}
              </Button>
            </div>
          </>
        ) : (
          // No field has a `name`, so not even a submit before the page is ready can put a key in the address.
          <form
            className="mn-ai-credential-setup__form"
            noValidate
            autoComplete="off"
            onSubmit={submit}
          >
            {fields.map((f, i) => {
              const inputId = `${id}-field-${i}`;
              const noteId = `${inputId}-note`;
              const formatId = `${inputId}-format`;
              const refused =
                state === 'failed' && !changed.has(f.id) ? fieldErrors?.[f.id] : undefined;
              const note = notes[f.id];
              const bad = Boolean(refused) || note === 'invalid' || note === 'missing';
              const text =
                note === 'invalid'
                  ? m.invalid(f.label, f.format)
                  : note === 'missing'
                    ? m.missing(f.label)
                    : (refused ??
                      (note === 'moved' ? m.moved(f.label) : note === 'valid' ? m.valid : ''));
              const place = aiSafeSourceUrl(f.where?.href);
              return (
                <div key={f.id} className="mn-ai-credential-setup__field">
                  <div className="mn-ai-credential-setup__label-row">
                    <label htmlFor={inputId} className="mn-ai-credential-setup__label" dir="auto">
                      {f.label}
                      {f.optional ? (
                        <span className="mn-ai-credential-setup__optional"> {m.optional}</span>
                      ) : null}
                    </label>
                    {f.where && place ? (
                      <a
                        className="mn-ai-credential-setup__link"
                        href={place}
                        target="_blank"
                        rel={AI_SOURCE_LINK_REL}
                        aria-label={`${m.where(f.label, f.where.label)} ${m.newTab}`}
                      >
                        {f.where.label}
                      </a>
                    ) : null}
                  </div>
                  <SecretField
                    ref={(el) => {
                      if (el) inputs.current.set(f.id, el);
                      else inputs.current.delete(f.id);
                    }}
                    id={inputId}
                    label={f.label}
                    dir="ltr"
                    placeholder={f.format}
                    readOnly={busy}
                    invalid={bad}
                    aria-required={f.optional ? undefined : true}
                    aria-describedby={
                      cx(text ? noteId : undefined, f.format ? formatId : undefined) || undefined
                    }
                    messages={secretMessages}
                    onChange={() => change(f.id)}
                    onPaste={(e) => handlePaste(e, f)}
                    onBlur={(e) => {
                      // Only on the way to another field: a line appearing while a button is
                      // being pressed would move that button away from the pointer.
                      if (!(e.relatedTarget instanceof HTMLInputElement)) return;
                      const now = check(f);
                      if (now && !notes[f.id] && !refused)
                        setNotes((all) => ({ ...all, [f.id]: now }));
                    }}
                  />
                  {f.format ? (
                    <span id={formatId} className="mn-visually-hidden">
                      {f.format}
                    </span>
                  ) : null}
                  {text ? (
                    <p
                      id={noteId}
                      className="mn-ai-credential-setup__note"
                      data-tone={bad ? 'bad' : 'good'}
                    >
                      <span className="mn-ai-credential-setup__note-icon" aria-hidden>
                        {bad ? <WarningGlyph /> : <CheckGlyph />}
                      </span>
                      <span>{text}</span>
                    </p>
                  ) : null}
                </div>
              );
            })}

            {problem || notice ? (
              <p className="mn-ai-credential-setup__problem" role="alert">
                <span className="mn-ai-credential-setup__note-icon" aria-hidden>
                  <WarningGlyph />
                </span>
                <span>{notice || problem}</span>
              </p>
            ) : null}

            <div className="mn-ai-credential-setup__footer">
              {canPaste ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mn-ai-credential-setup__first"
                  disabled={busy}
                  onClick={() => void pasteAll()}
                >
                  {m.paste}
                </Button>
              ) : null}
              <div className="mn-ai-credential-setup__main">
                {replacing ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={(e) => {
                      pressed.current = e.currentTarget;
                      setReplacing(false);
                      onCancel?.();
                    }}
                  >
                    {m.cancel}
                  </Button>
                ) : null}
                <Button size="sm" variant="primary" type="submit" loading={busy}>
                  {busy ? m.verifying : m.connect}
                </Button>
              </div>
            </div>
          </form>
        )}
        <span role="status" className="mn-visually-hidden">
          {announcement}
        </span>
      </div>
    );
  },
);
