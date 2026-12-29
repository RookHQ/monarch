import { useState } from 'react';
import {
  AiCredentialSetup,
  type AiCredentialField,
  type AiCredentialSetupState,
} from '@rookcom/monarch-react/ai';
import type { ComponentDocs } from '../../../internal/component-docs.js';

const FIELDS: AiCredentialField[] = [
  {
    id: 'bot',
    label: 'Bot key',
    pattern: /demo-bot-[a-z-]{6,}/,
    format: 'Starts with demo-bot-',
    where: { label: 'Apps and bots', href: 'https://example.com/apps' },
  },
  {
    id: 'signing',
    label: 'Signing key',
    pattern: /demo-sign-[a-z-]{6,}/,
    format: 'Starts with demo-sign-',
    where: { label: 'Basic details', href: 'https://example.com/details' },
  },
];

const Mark = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <circle cx="10" cy="10" r="8.25" />
    <path d="M5 12c1.7 0 1.7-1.5 3.3-1.5S10 12 11.7 12s1.7-1.5 3.3-1.5M10 9.5V5" />
  </svg>
);

function Connect() {
  const [state, setState] = useState<AiCredentialSetupState>('idle');
  return (
    <AiCredentialSetup
      service="Harbour Desk"
      icon={<Mark />}
      href="https://example.com"
      fields={FIELDS}
      state={state}
      account="Northfield workspace"
      onConnect={() => {
        setState('verifying');
        setTimeout(() => setState('connected'), 1200);
      }}
      onDisconnect={() => setState('idle')}
    />
  );
}

export default {
  id: 'ai-credential-setup',
  title: 'AiCredentialSetup',
  summary: 'Connects a service by pasting its keys in any order.',
  sections: {
    purpose: {
      summary:
        'Some services connect with keys copied from their settings. The person pastes them in any order, one by one or all at once. Each is recognised by what it looks like and placed in the right field, and the card says so.',
      useWhen: [
        'A service connects with one to four keys and has no sign-in flow of its own.',
        'The keys look different enough to tell apart, such as by how they start.',
      ],
      avoidWhen: [
        'The service offers a sign-in: use AiConnectorPicker and its connect button.',
        'One secret in a longer form: use SecretField.',
        'Showing a key your product has just made: use KeyCreatedDialog.',
      ],
    },
    designPrinciples: {
      items: [
        'The order in which people paste is never wrong.',
        'Keys are masked from the first moment and shown only when the person asks.',
        'A key lives in its input and nowhere else: not in the markup, a message, an announcement or a log.',
        'What is wrong is said beside the key it concerns, in plain words, with where to find the right one.',
      ],
    },
    apiReference: {
      source: 'typescript',
      notes: [
        'Native `<div>` attributes pass through and the ref is forwarded to the root.',
        'A field: `{ id, label, pattern?, format?, where?, optional? }`. `pattern` is tested against the whole key; without it the key is never moved or checked.',
        '`onConnect` gets the keys by field id. Send them over HTTPS to your server, store them there, and set `state`: `verifying`, then `connected` or `failed` with an `error`, and `fieldErrors` when the service names the key.',
        'Once `connected`, the form and the keys in it are gone from the page. Replace keys starts with empty fields.',
        '`aiCredentialsIn(text, fields)` and `aiCredentialMatches(field, text)` are the recognition on its own.',
      ],
    },
    typedProperties: { source: 'typescript' },
    variants: {
      items: [
        {
          prop: 'state',
          values: ['idle', 'verifying', 'failed', 'connected'],
          description:
            'The form while connecting, and a short record once connected. Exposed as `data-state`.',
        },
      ],
    },
    states: {
      items: [
        { name: 'Idle', attribute: 'data-state="idle"', description: 'The fields and Connect.' },
        {
          name: 'Recognised',
          attribute: 'data-tone="good" on the note',
          description:
            '“This is the signing key, so it was placed here.” under a key that was moved.',
        },
        {
          name: 'Format looks wrong or key missing',
          attribute: 'aria-invalid on the field, data-tone="bad" on the note',
          description: 'What is expected, in words. Connect moves focus to the first such field.',
        },
        {
          name: 'Verifying',
          attribute: 'data-state="verifying", aria-busy="true"',
          description: 'The fields are read-only and the button shows progress.',
        },
        {
          name: 'Failed',
          attribute: 'data-state="failed"',
          description: 'Why, until the person changes a key. The keys stay in place to correct.',
        },
        {
          name: 'Connected',
          attribute: 'data-state="connected"',
          description: 'What it is connected to, the saved keys by name, Replace and Disconnect.',
        },
      ],
    },
    interaction: {
      items: [
        'Pasting into any field finds every key in the text: separate lines, `NAME=value` lines and JSON all work.',
        'A single text that is no known key stays where it was pasted, with what is expected under it.',
        'Paste keys reads the clipboard once, when pressed. It is shown only where the browser allows it.',
        'Disconnect asks first.',
      ],
    },
    keyboard: {
      items: [
        { keys: 'Tab / Shift+Tab', action: 'Moves through links, fields, Show and the actions.' },
        { keys: 'Enter (in a field)', action: 'Connects.' },
        { keys: 'Escape', action: 'Closes the disconnect question.' },
      ],
      notes: [
        'Pasting never moves focus. When the pressed button goes away, focus moves to the card.',
      ],
    },
    accessibility: {
      role: 'group',
      name: 'The title, such as “Connect Harbour Desk”, via aria-labelledby',
      items: [
        'Recognised keys are announced by name only: “Recognised: Bot key, Signing key”.',
        'Notes and the expected format are linked to their field with aria-describedby; a refusal is a `role="alert"`.',
        'Each where-to-find link says which key it is for and that it opens a new tab.',
        'Saving, autofill, autocorrect and spellcheck are turned off, so no key reaches a dictionary or a password manager.',
      ],
    },
    responsive: {
      items: [
        'One column at every width. Links wrap under their label, and nothing scrolls sideways at 320px.',
        'Actions grow to 44px on coarse pointers.',
      ],
    },
    theme: {
      items: [
        'One neutral surface. Only the icon of a note carries a status colour.',
        'Keys are set in the monospace font and left to right in every language.',
        'Forced colours: CanvasText lines and icons, Highlight focus ring.',
      ],
    },
    examples: {
      items: [
        { title: 'Connect with two keys', stack: true, render: () => <Connect /> },
        {
          title: 'Refused by the service',
          stack: true,
          render: () => (
            <AiCredentialSetup
              service="Harbour Desk"
              icon={<Mark />}
              href="https://example.com"
              fields={FIELDS}
              state="failed"
              error="Harbour Desk didn’t accept these keys."
              fieldErrors={{ signing: 'This key belongs to another app.' }}
              onConnect={() => {}}
            />
          ),
        },
        {
          title: 'Connected',
          stack: true,
          render: () => (
            <AiCredentialSetup
              service="Harbour Desk"
              icon={<Mark />}
              fields={FIELDS}
              state="connected"
              account="Northfield workspace"
              onConnect={() => {}}
              onDisconnect={() => {}}
            />
          ),
        },
      ],
    },
    doDont: {
      do: [
        'Name each key exactly as the service does, and link to the page where it is found.',
        'Write `format` so it helps someone who has never seen such a key.',
        'Keep patterns loose: services change the length of their keys.',
      ],
      dont: [
        'Do not send, log or store a key in the browser, and never put one in an error message.',
        'Do not show a saved key again. Offer to replace it.',
        'Do not use real keys in examples or tests, even expired ones.',
      ],
    },
    related: {
      items: [
        { id: 'secret-field', reason: 'The masked field inside, for a single secret.' },
        { id: 'ai-connector-picker', reason: 'Choosing which connected services may be used.' },
        { id: 'connected-apps-list', reason: 'Apps that already have access to an account.' },
        { id: 'key-created-dialog', reason: 'Showing a new key once.' },
      ],
    },
    dependencies: {
      packages: ['react'],
      components: ['button', 'popconfirm', 'secret-field', 'ai-citation'],
    },
    testing: {
      unit: [
        'Masked, named fields with autofill and spellcheck off; ref and props forwarding.',
        'A key pasted into the wrong field moves to the right one and says so; several are placed at once, from lines, NAME=value and JSON.',
        'No key ever appears in the markup, an attribute, an announcement or the console.',
        'Unknown text: one word stays with format help, several words are refused.',
        'Connect asks for missing and malformed keys, focuses the first, and sends trimmed values.',
        'Paste keys reads the clipboard, and says so when it is blocked or holds no key.',
        'Verifying, failed, connected, replace, cancel and disconnect; focus stays in the card.',
      ],
      axe: true,
      ssr: true,
    },
  },
} satisfies ComponentDocs;
